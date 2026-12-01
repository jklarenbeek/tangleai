/**
 * The adoption kit's parity fixture: a product's own scheduler, moved onto a
 * job registry's Jaren schedules, must fire at exactly the same instants. The
 * simulation runs the registry on its own clock over a week around each
 * clock change (Europe/Amsterdam, 2027: 28 March and 31 October), and
 * `checkFireParity` compares every fire with the instants the product's
 * scheduler gives: here a wall-clock cron that fires whenever the wall time
 * matches, as most cron implementations with a time zone do.
 *
 * What it shows: a cron at a wall time that always exists, and an interval in
 * elapsed time, move with no instant changed. A night job inside the hour a
 * clock change moves cannot: the cron skips the spring gap and fires twice in
 * the autumn fold, and no Jaren policy does both. `rfc5545` and `later` each
 * differ by one run per change; `reject` stalls the schedule at the first
 * change (as Jaren's JOBS-FORMAT states), so every run after it is missing.
 * The product's team settles which, or moves the job out of that hour.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { nodeDriver } from '@jarenjs/db/node';
import { createIntlZoneProvider } from '@jarenjs/locales/intl-zones';
import { simulateRegistry, checkFireParity } from '@tangleai/ops/simulate';
import type { JobRegistry } from '@tangleai/ops';

const zoneProvider = createIntlZoneProvider({ revision: 'test ICU' });
const ZONE = 'Europe/Amsterdam';
const SPRING = Date.parse('2027-03-24T23:00:00Z');   // 25 March 00:00 in Amsterdam: the gap is on the 28th
const AUTUMN = Date.parse('2027-10-27T22:00:00Z');   // 28 October 00:00 in Amsterdam: the fold is on the 31st
const MINUTE = 60_000;

const parts = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', weekday: 'short' });
const wall = (at: number) => {
  const p = Object.fromEntries(parts.formatToParts(at).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`, weekday: p.weekday };
};
/** The product's own scheduler: a cron with a time zone fires at every minute whose wall time matches. */
const cron = (from: number, to: number, matches: (w: ReturnType<typeof wall>) => boolean) => {
  const out: number[] = [];
  for (let at = from; at < to; at += MINUTE) if (matches(wall(at))) out.push(at);
  return out;
};
const job = (kind: string, schedule: any) => ({ kind, title: { en: kind }, handler: { code: kind }, safety: 'safe-read' as const, schedule });

describe('fire parity across both clock changes', () => {
  const REGISTRY: JobRegistry = { $registry: '0.1', name: 'shop', zone: ZONE, jobs: [
    // cron "*/15 * * * *": every 15 minutes, as an interval in elapsed time from a local midnight
    job('orders.pull', { utc: '2027-03-01T23:00:00Z', rrule: 'FREQ=MINUTELY;INTERVAL=15' }),
    // cron "0 3 * * *": daily at a wall time that exists on every day
    job('stock.full', { at: { date: '2027-03-01', time: '03:00' }, rrule: 'FREQ=DAILY', zone: ZONE }),
    // cron "0 6 * * 1": Mondays at 06:00
    job('picklist.weekly', { at: { date: '2027-03-01', time: '06:00' }, rrule: 'FREQ=WEEKLY;BYDAY=MO', zone: ZONE }),
  ] };
  const expected = (from: number, to: number) => ({
    'orders.pull': cron(from, to, w => Number(w.time.slice(3)) % 15 === 0),
    'stock.full': cron(from, to, w => w.time === '03:00'),
    'picklist.weekly': cron(from, to, w => w.time === '06:00' && w.weekday === 'Mon'),
  });

  for (const [name, from] of [['spring', SPRING], ['autumn', AUTUMN]] as const) {
    it(`moves a 15-minute interval, a daily and a weekly cron with no instant changed, in the ${name} week`, async () => {
      const sim = await simulateRegistry(REGISTRY, { driver: nodeDriver(), from, days: 7, zoneProvider });
      const parity = checkFireParity(sim, expected(sim.from, sim.to));
      assert.equal(parity.equal, true, JSON.stringify(parity.kinds));
      // the week has one 23- or 25-hour day: 4 runs an hour of real time, every one fired once
      assert.equal(sim.fires['orders.pull'].length, (sim.to - sim.from) / (15 * MINUTE));
      assert.equal(sim.fires['stock.full'].length, 7);
    });
  }

  it('shows how a night job inside the moved hour differs under each policy, so its team can settle it', async () => {
    const night = (policy: 'rfc5545' | 'later' | 'reject'): JobRegistry => ({ $registry: '0.1', name: 'shop', zone: ZONE, jobs: [
      job('night.export', { at: { date: '2027-03-01', time: '02:30' }, rrule: 'FREQ=DAILY', zone: ZONE, policy })] });
    const differences = async (policy: 'rfc5545' | 'later' | 'reject', from: number) => {
      const sim = await simulateRegistry(night(policy), { driver: nodeDriver(), from, days: 7, zoneProvider });
      const parity = checkFireParity(sim, { 'night.export': cron(sim.from, sim.to, w => w.time === '02:30') });
      const show = (list: number[]) => list.map(at => new Date(at).toISOString().slice(5, 16));
      return { equal: parity.equal, missing: show(parity.kinds['night.export'].missing), extra: show(parity.kinds['night.export'].extra) };
    };
    // spring: the cron skips the 28th (02:30 does not exist); Jaren binds it to 03:30 summer time
    assert.deepEqual(await differences('rfc5545', SPRING), { equal: false, missing: [], extra: ['03-28T01:30'] });
    assert.deepEqual(await differences('later', SPRING), { equal: false, missing: [], extra: ['03-28T01:30'] });
    // autumn: the cron fires at both 02:30s of the 31st; rfc5545 keeps the first, later the second
    assert.deepEqual(await differences('rfc5545', AUTUMN), { equal: false, missing: ['10-31T01:30'], extra: [] });
    assert.deepEqual(await differences('later', AUTUMN), { equal: false, missing: ['10-31T00:30'], extra: [] });
    // reject stalls the schedule at the change: every run from it on is missing
    // (the 28th itself is skipped as the cron skips it; the 29th, 30th and 31st never fire)
    assert.deepEqual(await differences('reject', SPRING), { equal: false, missing: ['03-29T00:30', '03-30T00:30', '03-31T00:30'], extra: [] });
  });
});
