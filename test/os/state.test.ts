/**
 * The desktop's state: keyed documents loaded once and saved through, kept by
 * whatever store the host chooses (the browser, its server over the
 * `tangle_os_state` contract, or the signed-in application over its port).
 * Nothing is written before it is read, a moved document is taken rather than
 * overwritten, and a failed save is tried again without losing a newer value.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createKernel, memoryStore, webStorageStore, contractStore, STATE_CONTRACT, systemContracts, type DesktopStore, type StateDocument } from '@tangleai/os';
import { openLocalClient } from '@jarenjs/contract/local';
import { compileContract } from '@jarenjs/contract';
import { serveDesktopState, memoryStateRepository, stateRefusal, DESKTOP_STATE_MODEL, STATE_CONTRACT as SERVED_CONTRACT, STATE_REFUSALS, type StateRepository } from '@tangleai/os/state-server';
import { createServer } from 'node:http';
import { serveHttp } from '@jarenjs/contract/http';
import { toNodeHandler } from '@jarenjs/contract/node';
import { openHttpClient } from '@jarenjs/contract/client';

const app = (id: string, extra: object = {}) => ({ $module: '0.1', id, version: '1.0.0', title: { en: id }, host: { kind: 'shipped', mount: id }, ...extra });
const formApp = app('notes', { host: { kind: 'document', app: { $app: '0.1', state: {}, view: [] } }, settings: { kind: 'form', schema: { type: 'object', properties: { greeting: { type: 'string' } } } } });

/** A store whose answers the test releases one at a time. */
function heldStore(inner = memoryStore()) {
  const waiting: (() => void)[] = [];
  let failing = false;
  const store: DesktopStore & { release(): void, fail(on: boolean): void, saves: number } = {
    saves: 0,
    async load() { await new Promise<void>(resolve => waiting.push(resolve)); if (failing) throw new Error('offline'); return inner.load(); },
    async save(doc, ifRevision) { store.saves++; await new Promise<void>(resolve => waiting.push(resolve)); if (failing) throw new Error('offline'); return inner.save(doc, ifRevision); },
    release() { waiting.shift()?.(); },
    fail(on) { failing = on; },
  };
  return { store, inner };
}
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

describe('the desktop state in the kernel', () => {
  it('changes nothing until it is loaded, and nothing at all when it cannot be', async () => {
    const { store, inner } = heldStore(memoryStore([{ scope: 'person', key: 'dock', value: { $dock: '0.1', items: ['b', 'a'], hidden: [] }, revision: 4 }]));
    const kernel = createKernel({ state: store });
    assert.equal(kernel.stateStatus().status, 'loading');
    const early = kernel.setDock({ $dock: '0.1', items: ['a'], hidden: [] });
    assert.ok(!early.ok && early.error.code === 'OS0121', 'a dock edit before the load would overwrite the stored one');
    store.release(); await kernel.ready();
    assert.deepEqual(kernel.dock()!.items, ['b', 'a']);
    assert.equal(kernel.stateStatus().status, 'ready');

    const offline = heldStore(inner);
    offline.store.fail(true);
    const cut = createKernel({ state: offline.store });
    offline.store.release(); await cut.ready();
    assert.equal(cut.stateStatus().status, 'unavailable');
    assert.ok(!cut.setDock({ $dock: '0.1', items: ['a'], hidden: [] }).ok);
    offline.store.fail(false);
    const again = cut.reloadState(); offline.store.release(); await again;
    assert.equal(cut.stateStatus().status, 'ready');
  });

  it('saves one at a time per document, the latest value winning, and tries a failed save again', async () => {
    const { store, inner } = heldStore();
    const kernel = createKernel({ state: store });
    store.release(); await kernel.ready();
    kernel.setState('prefs', { theme: 'one' });
    kernel.setState('prefs', { theme: 'two' });
    kernel.setState('prefs', { theme: 'three' });
    assert.deepEqual(kernel.state('prefs'), { theme: 'three' }, 'the desktop shows a change at once');
    assert.equal(store.saves, 1, 'one save in flight');
    store.release(); await tick();
    assert.equal(store.saves, 2, 'then only the latest value');
    store.fail(true); store.release(); await tick();
    assert.equal(kernel.stateStatus().failed, 'offline');
    store.fail(false);
    const done = kernel.flushState(); await tick();
    store.release(); await done;
    // the first value was saved, then only the latest: two revisions, never the one in between
    assert.deepEqual((await inner.load()).map(d => [d.key, d.value, d.revision]), [['prefs', { theme: 'three' }, 2]]);
    assert.equal(kernel.stateStatus().failed, null);
  });

  it('does not ask again by itself for a save the store refused for good; the next change or a retry asks once', async () => {
    const inner = memoryStore();
    let saves = 0, refuse = true;
    const store: DesktopStore = {
      load: () => inner.load(),
      async save(doc, ifRevision) {
        saves++;
        if (refuse) throw Object.assign(new Error('operation state.save failed with too-large'), { code: 'too-large', retryable: false });
        return inner.save(doc, ifRevision);
      },
    };
    const kernel = createKernel({ state: store });
    await kernel.ready();
    kernel.setState('prefs', { big: 'x' });
    await kernel.flushState();
    assert.equal(saves, 1);
    assert.deepEqual(kernel.stateStatus(), { status: 'ready', saving: 0, failed: 'operation state.save failed with too-large', refused: 'too-large' });
    // a failure that may pass is tried again after a second; a refusal is not
    await new Promise(resolve => setTimeout(resolve, 1200));
    assert.equal(saves, 1, 'not asked again by itself');
    kernel.setState('prefs', { big: 'y' });
    await kernel.flushState();
    assert.equal(saves, 2, "the person's next change asks once");
    refuse = false;
    await kernel.flushState();
    assert.equal(saves, 3, 'a retry asks once');
    assert.deepEqual(kernel.stateStatus(), { status: 'ready', saving: 0, failed: null, refused: null });
    assert.deepEqual((await inner.load()).map(d => d.value), [{ big: 'y' }]);
  });

  it('hands a store that can send without waiting every unsaved change as the page goes, a newer value behind a save on its way included', async () => {
    const { store, inner } = heldStore();
    const sent: { key: string, value: unknown, ifRevision: number }[][] = [];
    const leaving: DesktopStore = { load: () => store.load(), save: (d, r) => store.save(d, r), saveNow: saves => { sent.push(saves.map(({ key, value, ifRevision }) => ({ key, value, ifRevision }))); } };
    const kernel = createKernel({ state: leaving });
    store.release(); await kernel.ready();
    kernel.setState('prefs', { theme: 'one' });
    store.release(); await tick();
    kernel.setState('prefs', { theme: 'two' });
    kernel.setState('prefs', { theme: 'three' });
    kernel.setState('layout', { cols: 2 }, 'application');
    // 'two' is on its way on revision 1, 'three' waits behind it, 'layout' is on its way on revision 0
    kernel.leaveState();
    assert.deepEqual(sent, [[
      { key: 'prefs', value: { theme: 'three' }, ifRevision: 2 },
      { key: 'prefs', value: { theme: 'three' }, ifRevision: 1 },
      { key: 'layout', value: { cols: 2 }, ifRevision: 0 },
    ]], 'the copy most likely kept first: the newest value on the revision the save on its way makes, then on the one it started from, then the save on its way again');
    // whichever lands first, the newest value is what stays (compare-and-set refuses the copies that came too late)
    for (const order of [['first', 'r', 'r+1'], ['r', 'first', 'r+1'], ['r', 'r+1', 'first'], ['first', 'r+1', 'r'], ['r+1', 'r', 'first']]) {
      const server = memoryStore([{ scope: 'person', key: 'prefs', value: { theme: 'one' }, revision: 1 }]);
      const copy = { first: [{ theme: 'two' }, 1], r: [{ theme: 'three' }, 1], 'r+1': [{ theme: 'three' }, 2] } as const;
      for (const name of order) await server.save({ scope: 'person', key: 'prefs', value: copy[name as keyof typeof copy][0] }, copy[name as keyof typeof copy][1] as number);
      assert.deepEqual(server.documents()[0].value, { theme: 'three' }, order.join(' → '));
    }
    assert.equal(kernel.stateStatus().saving, 3, 'still waiting for their answers: a page the browser keeps sends them again');
    // a store without saveNow: leaving starts the saves as flushState() does
    const plain = createKernel({ state: inner });
    await plain.ready();
    plain.setState('prefs', { theme: 'four' });
    plain.leaveState();
    await plain.flushState();
    assert.deepEqual((await inner.load()).map(d => d.value), [{ theme: 'four' }]);
  });

  it("writes the browser's storage before the page goes, the newer value on the revision the first save made", async () => {
    const entries = new Map<string, string>();
    const storage = { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => { entries.set(k, v); }, removeItem: (k: string) => { entries.delete(k); }, key: (i: number) => [...entries.keys()][i] ?? null, get length() { return entries.size; } };
    const store = webStorageStore(storage);
    await store.save({ scope: 'person', key: 'dock', value: { a: 1 } }, 0);
    store.saveNow!([{ scope: 'person', key: 'dock', value: { a: 2 }, ifRevision: 1 }, { scope: 'person', key: 'dock', value: { a: 9 }, ifRevision: 1 }]);
    assert.deepEqual((await store.load()).map(d => [d.value, d.revision]), [[{ a: 2 }, 2]], 'compare-and-set: the second copy on the same revision is refused');
    const calls: unknown[][] = [];
    const sending = contractStore({ invoke: async () => ({ ok: true, value: { revision: 1 } }) }, { send: (op, input) => { calls.push([op, input]); } });
    sending.saveNow!([{ scope: 'person', key: 'dock', value: 1, ifRevision: 3 }]);
    assert.deepEqual(calls, [['state.save', { scope: 'person', key: 'dock', value: 1, ifRevision: 3 }]]);
    assert.equal(contractStore({ invoke: async () => null }).saveNow, undefined);
  });

  it('takes a document another device changed instead of overwriting it, and a suggestion made before goes stale', async () => {
    const inner = memoryStore();
    const kernel = createKernel({ state: inner, assistantGrants: ['tangle_os_dock.*'] });
    for (const id of ['a', 'b']) kernel.install(app(id));
    await kernel.ready();
    kernel.setDock({ $dock: '0.1', items: ['a', 'b'], hidden: [] });
    await kernel.flushState();
    await kernel.call('assistant', 'tangle_os_dock', 'dock.suggest', { layout: { $dock: '0.1', items: ['b', 'a'], hidden: [] } });
    // another device saves first
    await inner.save({ scope: 'person', key: 'dock', value: { $dock: '0.1', items: ['b', 'a'], hidden: [] } }, 1);
    kernel.setDock({ $dock: '0.1', items: ['a'], hidden: ['b'] });
    await kernel.flushState();
    assert.deepEqual(kernel.dock(), { $dock: '0.1', items: ['b', 'a'], hidden: [] }, 'the stored document wins');
    const suggestion = kernel.mail().find(m => m.from === 'desktop')!;
    const decided = await kernel.decide(suggestion.id, 'accept');
    assert.ok(!decided.ok && decided.error.code === 'OS0112');
  });

  it("keeps a form application's settings and the host's own documents, but never a key of the desktop's", async () => {
    const inner = memoryStore();
    const kernel = createKernel({ state: inner });
    kernel.install(formApp);
    await kernel.ready();
    assert.equal(kernel.setSettings('notes', { greeting: 'Hoi' }).ok, true);
    assert.equal(kernel.setState('preferences', { scheme: 'dark' }).ok, true);
    assert.equal(kernel.setState('appearance', { density: 'compact' }, 'application').ok, true);
    const reserved = kernel.setState('dock', {});
    assert.ok(!reserved.ok && reserved.error.code === 'OS0120');
    await kernel.flushState();
    const fresh = createKernel({ state: inner });
    fresh.install(formApp);
    await fresh.ready();
    assert.deepEqual([fresh.settings('notes'), fresh.state('preferences'), fresh.state('appearance', 'application')], [{ greeting: 'Hoi' }, { scheme: 'dark' }, { density: 'compact' }]);
  });

  it("keeps when the person's dock hides as a document of theirs, which only the kernel writes", async () => {
    const store = memoryStore();
    const kernel = createKernel({ state: store });
    await kernel.ready();
    assert.equal(kernel.dockHiding(), 'overlap');
    assert.deepEqual(store.documents(), [], 'the default needs no stored preference');
    assert.equal(kernel.setDockHiding('always').ok, true);
    assert.equal(kernel.dockHiding(), 'always');
    await kernel.flushState();
    assert.deepEqual(store.documents().map(d => [d.scope, d.key, d.value]), [['person', 'dock-hiding', 'always']]);
    const refused = kernel.setDockHiding('sometimes');
    assert.equal(refused.ok, false);
    assert.equal(!refused.ok && refused.error.code, 'OS0119');
    const host = kernel.setState('dock-hiding', 'never');
    assert.equal(!host.ok && host.error.code, 'OS0120', "the host's own documents never take the desktop's key");
    // another device's desktop reads it; a recovery boot ignores it
    const again = createKernel({ state: store }); await again.ready();
    assert.equal(again.dockHiding(), 'always');
    const recovery = createKernel({ state: store, recovery: true }); await recovery.ready();
    assert.equal(recovery.dockHiding(), 'overlap');
    for (const mode of ['maximized', 'app', 'never', 'overlap']) {
      assert.equal(again.setDockHiding(mode).ok, true);
      await again.flushState();
      const fresh = createKernel({ state: store }); await fresh.ready();
      assert.equal(fresh.dockHiding(), mode);
    }
  });

  it("turns the dock off for the host and on again, as session state that is never the person's or kept", async () => {
    const store = memoryStore();
    const kernel = createKernel({ state: store });
    await kernel.ready();
    const events: string[] = [];
    kernel.subscribe(e => { if (e.kind === 'dock') events.push(String(kernel.dockEnabled())); });
    assert.equal(kernel.dockEnabled(), true);
    kernel.setDockEnabled(false);
    kernel.setDockEnabled(false);
    kernel.setDockEnabled(true);
    assert.deepEqual(events, ['false', 'true'], 'one event per change');
    await kernel.flushState();
    assert.deepEqual(store.documents(), [], 'nothing is kept');
  });

  it('a browser store keeps one entry per document', async () => {
    const entries = new Map<string, string>();
    const storage = { getItem: (k: string) => entries.get(k) ?? null, setItem: (k: string, v: string) => { entries.set(k, v); }, removeItem: (k: string) => { entries.delete(k); }, key: (i: number) => [...entries.keys()][i] ?? null, get length() { return entries.size; } };
    const store = webStorageStore(storage);
    assert.deepEqual(await store.save({ scope: 'person', key: 'dock', value: { x: 1 } }, 0), { revision: 1 });
    assert.ok('conflict' in await store.save({ scope: 'person', key: 'dock', value: { x: 2 } }, 0));
    assert.deepEqual([...entries.keys()], ['tangle-os-state:person:dock']);
    assert.deepEqual((await store.load()).map(d => d.value), [{ x: 1 }]);
  });
});

describe('a server keeps the desktop state', () => {
  it("serves the contract over a compare-and-set repository, each person's own documents and the application's", async () => {
    const repository = memoryStateRepository();
    const contract = compileContract(STATE_CONTRACT as any);
    const as = (owner: { person: string, application: string }) => contractStore(openLocalClient(contract, serveDesktopState(repository, () => owner) as any) as any);
    const ann = as({ person: 'ann', application: 'acme' }), bob = as({ person: 'bob', application: 'acme' });
    assert.deepEqual(await ann.save({ scope: 'person', key: 'dock', value: { a: 1 } }, 0), { revision: 1 });
    assert.deepEqual(await ann.save({ scope: 'application', key: 'tiles', value: { t: 1 } }, 0), { revision: 1 });
    assert.deepEqual((await bob.load()).map((d: StateDocument) => [d.scope, d.key]), [['application', 'tiles']], "Bob reads the application's documents, not Ann's");
    const moved = await bob.save({ scope: 'application', key: 'tiles', value: { t: 2 } }, 0);
    assert.ok('conflict' in moved && moved.conflict.revision === 1);
    assert.deepEqual(await ann.save({ scope: 'person', key: 'dock', value: null }, 1), { revision: 2 });
    assert.deepEqual((await ann.load()).map((d: StateDocument) => d.key), ['tiles']);
    assert.equal(DESKTOP_STATE_MODEL.$model, '0.1');
    assert.ok(DESKTOP_STATE_MODEL.collections.desktop_state.indexes.some((i: any) => i.name === 'by_owner'));
  });

  it('answers its declared refusals over HTTP, and a desktop on that server hears them as final', async () => {
    assert.equal(SERVED_CONTRACT, STATE_CONTRACT, 'the server entry carries the same contract');
    const repository = memoryStateRepository();
    // a host's limits around the repository: application documents are not a person's to write, values stay small
    const limited: StateRepository = {
      ...repository,
      list: owner => repository.list(owner),
      swap: (owner, document, ifRevision) => {
        if (document.scope === 'application') throw stateRefusal('forbidden');
        if (JSON.stringify(document.value).length > 64) throw stateRefusal('too-large');
        return repository.swap(owner, document, ifRevision);
      },
    };
    let signedIn = true;
    const dispatcher = serveHttp(compileContract(STATE_CONTRACT as any), serveDesktopState(limited, () => {
      if (!signedIn) throw stateRefusal('signed-out');
      return { person: 'ann', application: 'acme' };
    }) as any, { validateOutput: 'always' });
    const server = createServer(toNodeHandler(dispatcher));
    await new Promise<void>(done => server.listen(0, '127.0.0.1', done));
    const base = `http://127.0.0.1:${(server.address() as any).port}/`;
    try {
      const store = contractStore(openHttpClient(compileContract(STATE_CONTRACT as any), { baseUrl: base.replace(/\/$/, '') }) as any);
      assert.deepEqual(await store.save({ scope: 'person', key: 'dock', value: { a: 1 } }, 0), { revision: 1 });
      await assert.rejects(store.save({ scope: 'application', key: 'tiles', value: {} }, 0), { code: 'forbidden', retryable: false });
      await assert.rejects(store.save({ scope: 'person', key: 'notes', value: 'x'.repeat(100) }, 0), { code: 'too-large', retryable: false });
      signedIn = false;
      await assert.rejects(store.load(), { code: 'signed-out', retryable: false });
      const answer = await fetch(base + 'state.save', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ scope: 'person', key: 'dock', value: 1, ifRevision: 1 }) });
      assert.equal(answer.status, STATE_REFUSALS['signed-out'].status);
      assert.throws(() => stateRefusal('nope' as any), TypeError);
    } finally { server.close(); await dispatcher.close(); }
  });

  it('the signed-in application serves the state over its port; the desktop loads it once it connects', async () => {
    const repository = memoryStateRepository();
    const kernel = createKernel({ state: { module: 'suite' } });
    kernel.install(app('suite', { host: { kind: 'origin', url: 'https://suite.example/' }, provides: [STATE_CONTRACT] }), 'suite');
    assert.equal(kernel.stateStatus().status, 'loading');
    kernel.provideLocal('suite', STATE_CONTRACT, serveDesktopState(repository, () => ({ person: 'ann', application: 'acme' })) as any);
    await kernel.ready();
    assert.equal(kernel.stateStatus().status, 'ready');
    kernel.setDock({ $dock: '0.1', items: ['suite'], hidden: [] });
    await kernel.flushState();
    assert.deepEqual((await repository.list({ person: 'ann', application: 'acme' })).map(d => d.key), ['dock']);
    assert.ok(systemContracts());
  });
});
