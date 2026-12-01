/**
 * Several registries on ONE store, as applications sharing one database run:
 * each registry's schedules fire every run with its own handler, none twice;
 * each product's queue (`only: 'registry'`) answers for its own registry only,
 * while a provider of a store's one runtime still answers for the whole store;
 * a store whose schedules an older runtime wrote
 * (`ops.fire`) moves over without a lost or doubled run; and a crashed
 * attempt is recorded as lost by its own registry only.
 *
 * Before 0.81 every registry fired `ops.fire`: on a shared store a runtime
 * claimed another registry's fire, found no such job and dropped it (two
 * registries, 24 hours: 50 fires, one run).
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '@jarenjs/db';
import { jobSchedules } from '@jarenjs/db/schedules';
import { nodeDriver } from '@jarenjs/db/node';
import { createRuntime } from '@jarenjs/core/runtime';
import { createIntlZoneProvider } from '@jarenjs/locales/intl-zones';
import { createOpsRuntime, jobQueueProvider, OPS_EVENTS_COLLECTIONS, FIRE_KIND, fireKindOf, seriesOf, maxAttemptsOf, type JobRegistry } from '@tangleai/ops';

const HOUR = 3_600_000, T0 = Date.parse('2027-01-04T00:00:00Z');
const zoneProvider = createIntlZoneProvider({ revision: 'test ICU' });
const HOURLY = { utc: '2027-01-01T00:00:00Z', rrule: 'FREQ=HOURLY', missed: { catchUp: 1000 } } as const;

async function suite() {
  const clock = { t: T0 };
  const store: any = await openStore({ $model: '0.1', collections: { ...OPS_EVENTS_COLLECTIONS } } as any, {
    driver: nodeDriver(), runtime: createRuntime({ zoneProvider: zoneProvider as any, now: () => clock.t }), jobs: { schedules: jobSchedules() },
  } as any);
  const calls: Record<string, string[]> = {};
  const registry = (name: string, extra: any[] = []): JobRegistry => ({ $registry: '0.1', name, zone: 'UTC', jobs: [
    { kind: `${name}.pull`, title: { en: name }, handler: { code: name }, safety: 'safe-read', schedule: HOURLY as any }, ...extra] });
  const runtime = (reg: JobRegistry) => createOpsRuntime({
    store, registry: reg, id: `${reg.name}@product`, now: () => clock.t, heartbeatMs: HOUR, worker: { pollInterval: 1, concurrency: 1 },
    handlers: Object.fromEntries(reg.jobs.map(j => [(j.handler as any).code, async (_p: unknown, { job }: any) => { (calls[`${reg.name}:${job.kind}`] ??= []).push(job.id); return {}; }])),
  });
  const spin = async (n = 400) => { for (let i = 0; i < n; i++) await new Promise(r => setTimeout(r, 0)); };
  /** Wait (capped) until every runtime's worker ticked twice and the queue is idle, as `simulateRegistry` does. */
  const settle = async (runtimes: any[]) => {
    const ticks = () => runtimes.map(r => r.health().stats?.ticks ?? 0);
    const before = ticks();
    const idle = async () => { const c = await store.jobs.counts(); return c.pending === 0 && c.leased === 0 && runtimes.every(r => (r.health().stats?.inFlight ?? 0) === 0); };
    for (let n = 0; n < 50_000; n++) {
      if (ticks().every((t, i) => t >= before[i] + 2) && await idle()) return;
      await new Promise(r => setTimeout(r, 0));
    }
    throw new Error('the queue did not settle');
  };
  const hours = async (n: number, runtimes: any[]) => { await settle(runtimes); for (let h = 0; h < n; h++) { clock.t += HOUR; await settle(runtimes); } };
  const all = async () => { const out: any[] = []; for await (const job of store.jobs.page({ limit: 1_000_000 })) out.push(job); return out; };
  return { clock, store, calls, registry, runtime, hours, spin, settle, all };
}

describe('several registries on one store', () => {
  it('fires every run of three registries with its own handler, none twice', async () => {
    const s = await suite();
    const runtimes = ['alpha', 'beta', 'gamma'].map(name => s.runtime(s.registry(name)));
    for (const r of runtimes) await r.start();
    await s.hours(24, runtimes);
    for (const r of runtimes) await r.stop({ graceMs: 500 });
    for (const name of ['alpha', 'beta', 'gamma']) {
      const ran = s.calls[`${name}:${name}.pull`] ?? [];
      assert.equal(ran.length, 25, `${name}: one run per hour, the first at the start`);
      assert.equal(new Set(ran).size, 25, `${name}: none twice`);
    }
    // no registry's handler ran another's job
    assert.deepEqual(Object.keys(s.calls).sort(), ['alpha:alpha.pull', 'beta:beta.pull', 'gamma:gamma.pull']);
    const kinds = new Set((await s.all()).map(j => j.kind));
    assert.ok(['alpha', 'beta', 'gamma'].every(n => kinds.has(fireKindOf(n))) && !kinds.has(FIRE_KIND), [...kinds].join(' '));
  });

  it("answers each product's queue for its own registry only; a provider without a runtime sees the store", async () => {
    const s = await suite();
    const alpha = s.runtime(s.registry('alpha')), beta = s.runtime(s.registry('beta'));
    await alpha.start(); await beta.start();
    await s.hours(2, [alpha, beta]);
    await alpha.stop({ graceMs: 500 }); await beta.stop({ graceMs: 500 });
    await s.store.jobs.enqueue('beta.pull', {}, { id: 'beta-own' });
    const a = jobQueueProvider(s.store, { runtime: alpha, scope: 'alpha', only: 'registry' }), whole = jobQueueProvider(s.store);
    // a store's one runtime (a supervised worker, the browser twin): its provider answers for the whole store, as before
    assert.equal((await jobQueueProvider(s.store, { runtime: alpha }).get({ id: 'beta-own' })).kind, 'beta.pull');
    const page = await a.page({ limit: 100 });
    assert.ok(page.items.length > 0 && page.items.every(j => j.kind === 'alpha.pull' || j.kind === fireKindOf('alpha')), JSON.stringify(page.items.map(j => j.kind)));
    const counts = await a.counts({ scope: 'alpha' });
    assert.equal(counts.done, page.items.filter(j => j.state === 'done').length);
    assert.equal(counts.pending, 0, 'the pending beta job is not alpha\'s');
    assert.equal((await whole.counts()).pending, 1);
    await assert.rejects(a.get({ id: 'beta-own' }), (e: any) => e.code === 'OS0190' || /there is no job beta-own/.test(e.message));
    await assert.rejects(a.cancel({ id: 'beta-own' }), /there is no job beta-own/);
    assert.equal((await whole.get({ id: 'beta-own' })).kind, 'beta.pull');
    assert.deepEqual((await a.schedules({})).schedules.map(x => x.id), ['ops:alpha:alpha.pull']);
    await assert.rejects(a.unschedule({ id: 'ops:beta:beta.pull' }), /there is no schedule/);
    assert.deepEqual((await a.health({})).runtimes.map(r => r.runtime), ['alpha@product']);
    assert.ok((await a.events({ limit: 500 })).events.every(e => e.kind === 'alpha.pull'));
    // paged with a small limit, the id order holds across the registry's kinds
    const first = await a.page({ limit: 2 }), second = await a.page({ limit: 2, after: first.next });
    const ids = [...first.items, ...second.items].map(j => j.id);
    assert.deepEqual(ids, [...ids].sort());
  });

  it('moves a store whose schedules an older runtime wrote, with no run lost or doubled', async () => {
    const s = await suite();
    // what 0.80 wrote: both registries' schedules fire `ops.fire`, and a fire of each is pending
    for (const name of ['alpha', 'beta']) {
      const job = s.registry(name).jobs[0];
      await s.store.jobs.schedule({ id: `ops:${name}:${job.kind}`, kind: FIRE_KIND, payload: { kind: job.kind, fingerprint: JSON.stringify([job.schedule, null, null, maxAttemptsOf(job)]) },
        series: seriesOf(job.schedule!), policy: undefined, missed: (job.schedule as any).missed });
    }
    // an old worker ticks them for two hours without running a fire: the fires it materialised are left pending
    const legacy = s.store.jobs.createWorker({ handlers: { 'legacy.idle': async () => {} }, tick: true, pollInterval: 1 });
    legacy.start();
    await s.spin(); s.clock.t += HOUR; await s.spin();
    await legacy.stop({ graceMs: 0 });
    const pendingLegacy = (await s.all()).filter(j => j.kind === FIRE_KIND && j.state === 'pending').length;
    assert.ok(pendingLegacy >= 2, `older fires are pending: ${pendingLegacy}`);
    const alpha = s.runtime(s.registry('alpha')), beta = s.runtime(s.registry('beta'));
    await alpha.start(); await beta.start();
    await s.hours(5, [alpha, beta]);
    await alpha.stop({ graceMs: 500 }); await beta.stop({ graceMs: 500 });
    const schedules = await s.store.jobs.schedules();
    assert.deepEqual(schedules.map((x: any) => [x.id, x.kind]).sort(), [['ops:alpha:alpha.pull', fireKindOf('alpha')], ['ops:beta:beta.pull', fireKindOf('beta')]]);
    for (const name of ['alpha', 'beta']) {
      const ran = s.calls[`${name}:${name}.pull`] ?? [];
      assert.equal(new Set(ran).size, ran.length, `${name}: none twice`);
      assert.equal(ran.length, 7, `${name}: every hour from the start to six hours on, each once`);
    }
    assert.equal((await s.all()).filter(j => j.kind === FIRE_KIND && j.state === 'pending').length, 0, 'no older fire is left waiting');
  });

  it('records a crashed attempt as lost by its own registry only', async () => {
    const s = await suite();
    const at = s.clock.t - HOUR;
    await s.store.collection('ops_events').put({ id: 'beta-job#1:started', at, event: 'started', kind: 'beta.pull', jobId: 'beta-job', attempt: 1, day: '2027-01-03' });
    const alpha = s.runtime(s.registry('alpha'));
    await alpha.start(); await alpha.stop({ graceMs: 500 });
    assert.equal(await s.store.collection('ops_events').get('beta-job#1:lost'), undefined, "alpha leaves beta's attempt alone");
    const beta = s.runtime(s.registry('beta'));
    await beta.start(); await beta.stop({ graceMs: 500 });
    assert.equal((await s.store.collection('ops_events').get('beta-job#1:lost'))?.event, 'lost');
  });
});
