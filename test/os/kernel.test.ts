/**
 * The kernel of @tangleai/os: manifests, layers with a journal and a
 * recovery boot, and the contract bus under grants with its ledger, driven
 * over real MessageChannel ports as a framed module would be.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createKernel, validateManifest, systemContracts } from '@tangleai/os';
import { openPortClient, servePort } from '@jarenjs/contract/port';
import { compileContract } from '@jarenjs/contract';
import * as toolbox from '@tangleai/agents/toolbox';

const RECORDS = {
  $contract: '0.1', id: 'records',
  operations: {
    'records.search': { kind: 'read', input: { type: 'object', required: ['query'], properties: { query: { type: 'string' } } }, output: { type: 'array' } },
    'records.get': { kind: 'read', input: { type: 'object', required: ['id'], properties: { id: { type: 'string' } } }, output: { type: 'object' } },
  },
};
const ROWS = [{ id: 'r1', name: 'Oak table' }, { id: 'r2', name: 'Pine chair' }];
const manifest = (id: string, extra: object = {}) => ({ $module: '0.1', id, version: '1.0.0', title: { en: id }, host: { kind: 'shipped', mount: id }, ...extra });

describe('module manifests', () => {
  it('accepts the three host kinds', () => {
    for (const host of [{ kind: 'shipped', mount: 'about' }, { kind: 'document', app: { $app: '0.1', state: {}, view: [] } }, { kind: 'origin', url: 'https://suite.example/records' }]) {
      const verdict = validateManifest({ ...manifest('a'), host });
      assert.equal(verdict.ok, true, JSON.stringify(verdict));
    }
  });
  it('refuses with a code and a pointer', () => {
    const cases: [object, string, string][] = [
      [{ ...manifest('a'), host: { kind: 'remote' } }, 'OS0002', '/host/kind'],
      [{ ...manifest('Bad Id') }, 'OS0001', '/id'],
      [{ ...manifest('a'), title: { nl: 'Alleen Nederlands' } }, 'OS0001', '/title'],
      [{ ...manifest('a'), script: 'alert(1)' }, 'OS0001', '/script'],
      [{ ...manifest('a'), provides: [RECORDS, RECORDS] }, 'OS0003', '/provides/1/id'],
    ];
    for (const [value, code, path] of cases) {
      const verdict = validateManifest(value);
      assert.equal(verdict.ok, false);
      assert.ok(!verdict.ok && verdict.issues.some(i => i.code === code && i.path === path), `${code} at ${path}: ${JSON.stringify(verdict)}`);
    }
  });
  it('takes a window that asks for the whole screen, and still refuses a window key it does not know', () => {
    const kernel = createKernel();
    const till = manifest('till', { window: { singleton: true, fullscreen: true } });
    assert.equal(validateManifest(till).ok, true);
    assert.equal(kernel.install(till, 'suite').ok, true);
    assert.equal(kernel.effective('till')!.window!.fullscreen, true);
    const odd = validateManifest(manifest('a', { window: { fullscreen: 'yes' } }));
    assert.equal(odd.ok, false);
    const unknown = validateManifest(manifest('a', { window: { kiosk: true } }));
    assert.equal(unknown.ok, false);
  });

  it('freezes what it accepts', () => {
    const verdict = validateManifest(manifest('a'));
    assert.ok(verdict.ok && Object.isFrozen(verdict.manifest));
  });
});

describe('layers, journal and recovery', () => {
  it('patches a shipped module in the user layer, undoes it, and never writes the shipped document', () => {
    const kernel = createKernel();
    const shipped = manifest('notes', { window: { width: 600 } });
    const before = JSON.stringify(shipped);
    kernel.install(shipped, 'shipped');
    const patched = kernel.patch('notes', [{ op: 'replace', path: '/title/en', value: 'My notes' }, { op: 'replace', path: '/window/width', value: 720 }]);
    assert.equal(patched.ok, true);
    assert.equal(kernel.effective('notes')!.title.en, 'My notes');
    assert.equal(kernel.effective('notes')!.window!.width, 720);
    const entry = kernel.journal().at(-1)!;
    assert.equal(entry.kind, 'patch');
    assert.deepEqual(entry.inverse, [{ op: 'replace', path: '/title/en', value: 'notes' }, { op: 'replace', path: '/window/width', value: 600 }]);
    assert.equal(kernel.undo().ok, true);
    assert.equal(kernel.effective('notes')!.title.en, 'notes');
    assert.equal(JSON.stringify(shipped), before);
  });
  it('refuses a patch that would make the module invalid or change its id, and changes nothing', () => {
    const kernel = createKernel();
    kernel.install(manifest('notes'), 'shipped');
    const bad = kernel.patch('notes', [{ op: 'add', path: '/script', value: 'x' }]);
    assert.equal(bad.ok, false); assert.equal(!bad.ok && bad.error.code, 'OS0007');
    const renamed = kernel.patch('notes', [{ op: 'replace', path: '/id', value: 'other' }]);
    assert.equal(!renamed.ok && renamed.error.code, 'OS0008');
    assert.equal(kernel.journal().length, 0);
  });
  it('boots in recovery without the user layer', () => {
    const shipped = manifest('notes');
    const mine = manifest('mine', { host: { kind: 'document', app: { $app: '0.1', state: {}, view: [] } } });
    const normal = createKernel(), safe = createKernel({ recovery: true });
    for (const kernel of [normal, safe]) {
      kernel.install(shipped, 'shipped');
      kernel.install(mine, 'user');
      kernel.patch('notes', [{ op: 'replace', path: '/title/en', value: 'Broken' }]);
    }
    assert.deepEqual(normal.modules().map(m => m.id), ['notes', 'mine']);
    assert.equal(normal.effective('notes')!.title.en, 'Broken');
    assert.deepEqual(safe.modules().map(m => m.id), ['notes']);
    assert.equal(safe.effective('notes')!.title.en, 'notes');
  });
  it('removes and restores a module a person installed; a shipped one is not removable', () => {
    const kernel = createKernel();
    kernel.install(manifest('notes'), 'shipped');
    kernel.install(manifest('mine'), 'user');
    assert.equal(!kernel.remove('notes').ok && (kernel.remove('notes') as any).error.code, 'OS0009');
    assert.equal(kernel.remove('mine').ok, true);
    assert.equal(kernel.effective('mine'), null);
    kernel.undo();
    assert.equal(kernel.effective('mine')!.id, 'mine');
  });
});

describe('the contract bus', () => {
  /** A provider module serving `records` on a real port, as a framed module does. */
  function provider(kernel: ReturnType<typeof createKernel>) {
    const channel = new MessageChannel();
    servePort(compileContract(RECORDS as any), {
      'records.search': ({ query }: any) => ROWS.filter(r => r.name.toLowerCase().includes(query.toLowerCase())),
      'records.get': ({ id }: any) => ROWS.find(r => r.id === id) ?? {},
    }, { channel: channel.port2 });
    channel.port2.start();
    kernel.connectProvider('records-app', RECORDS, channel.port1);
    return channel;
  }

  it('routes a granted call, refuses an ungranted one, and writes both to the ledger', async () => {
    const kernel = createKernel({ now: () => 1000 });
    kernel.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
    kernel.install(manifest('labels', { requires: [{ contract: 'records', operations: ['records.search'] }] }), 'suite');
    kernel.install(manifest('mine', { host: { kind: 'document', app: { $app: '0.1', state: {}, view: [] } } }), 'user');
    const channel = provider(kernel);
    try {
      const granted = await kernel.call('labels', 'records', 'records.search', { query: 'oak' });
      assert.deepEqual(granted, { ok: true, value: [{ id: 'r1', name: 'Oak table' }] });
      const notGranted = await kernel.call('labels', 'records', 'records.get', { id: 'r1' });
      assert.equal(!notGranted.ok && notGranted.error.code, 'OS0101');
      const userModule = await kernel.call('mine', 'records', 'records.search', { query: '' });
      assert.equal(!userModule.ok && userModule.error.code, 'OS0101', 'a module a person made asks first');
      kernel.grant('mine', 'records.*');
      assert.equal((await kernel.call('mine', 'records', 'records.get', { id: 'r2' })).ok, true);
      const missing = await kernel.call('labels', 'nothing', 'x');
      assert.equal(!missing.ok && missing.error.code, 'OS0102');
      assert.deepEqual(kernel.ledger().map(e => [e.caller, e.op, e.ok, e.code ?? null]), [
        ['labels', 'records.search', true, null],
        ['labels', 'records.get', false, 'OS0101'],
        ['mine', 'records.search', false, 'OS0101'],
        ['mine', 'records.get', true, null],
        ['labels', 'x', false, 'OS0102'],
      ]);
    } finally { channel.port1.close(); channel.port2.close(); }
  });

  it('serves tangle_os to a module over its own port: calls, mail and title carry the port\'s identity', async () => {
    const kernel = createKernel();
    kernel.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
    kernel.install(manifest('labels', { requires: [{ contract: 'records' }] }), 'suite');
    const records = provider(kernel);
    const osChannel = new MessageChannel();
    const titles: string[] = [];
    try {
      kernel.serveModule('labels', osChannel.port1, { setTitle: (title) => titles.push(title) });
      osChannel.port1.start();
      const client: any = openPortClient(systemContracts().os, { channel: osChannel.port2, timeoutMs: 5000 });
      osChannel.port2.start();
      const call = await client.invoke('os.call', { contract: 'records', op: 'records.search', input: { query: 'pine' } });
      assert.deepEqual(call.value, { ok: true, value: [{ id: 'r2', name: 'Pine chair' }] });
      const sent = await client.invoke('mail.send', { subject: 'Printed 2 labels', body: 'Oak table, Pine chair' });
      assert.equal(sent.ok, true);
      assert.deepEqual(kernel.mail().map(m => [m.from, m.to, m.subject, m.read]), [['labels', 'person', 'Printed 2 labels', false]]);
      await client.invoke('window.title', { title: 'Labels — 2 printed' });
      assert.deepEqual(titles, ['Labels — 2 printed']);
      const forged = await client.invoke('mail.send', { subject: 'x', from: 'records-app' });
      assert.equal(forged.ok, false, 'a module cannot name another sender');
    } finally { for (const c of [records, osChannel]) { c.port1.close(); c.port2.close(); } }
  });

  it('lists every granted operation as an assistant tool, routed through the ledger', async () => {
    assert.equal(createKernel().allowed('assistant', 'records', 'records.search'), false, 'the assistant is granted nothing by default');
    // a host whose assistant writes applications: the authoring operations are tools too
    const kernel = createKernel({ assistantGrants: 'all', tools: toolbox, authoring: () => import('@tangleai/os/authoring') });
    kernel.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
    const channel = provider(kernel);
    try {
      const tools = kernel.tools();
      const names = tools.list().map((t: any) => t.name).sort();
      // every window's header bar is the assistant's too, under the same grant
      assert.deepEqual(names, ['records__records_get', 'records__records_search', 'tangle_os_apps__apps_check', 'tangle_os_apps__apps_crib', 'tangle_os_apps__apps_read', 'tangle_os_apps__apps_revise', 'tangle_os_apps__apps_suggest', 'tangle_os_dock__dock_read', 'tangle_os_dock__dock_suggest', 'tangle_os_files__files_list', 'tangle_os_files__files_locations', 'tangle_os_files__files_read', 'tangle_os_files__files_search', 'tangle_os_header__header_activate', 'tangle_os_header__header_list', 'tangle_os_jobs__jobs_counts', 'tangle_os_jobs__jobs_events', 'tangle_os_jobs__jobs_get', 'tangle_os_jobs__jobs_health', 'tangle_os_jobs__jobs_page', 'tangle_os_jobs__jobs_registry', 'tangle_os_jobs__jobs_schedules', 'tangle_os_jobs__jobs_scopes', 'tangle_os_jobs__jobs_suggest', 'tangle_os_web__web_read', 'tangle_os_web__web_search']);
      const result = await tools.execute('records__records_search', { query: 'oak' });
      assert.ok(JSON.stringify(result).includes('Oak table'), JSON.stringify(result));
      assert.equal(kernel.ledger().at(-1)!.caller, 'assistant');
      const narrowed = createKernel({ assistantGrants: ['records.records.get'], tools: toolbox });
      narrowed.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
      const second = provider(narrowed);
      assert.deepEqual(narrowed.tools().list().map((t: any) => t.name), ['records__records_get']);
      // the same grants as plain data, for an application with its own agent runtime
      assert.deepEqual(narrowed.operations().map(o => [o.tool, o.contract, o.op, o.kind]), [['records__records_get', 'records', 'records.get', 'read']]);
      assert.deepEqual(createKernel().operations(), [], 'nothing granted, nothing listed');
      assert.throws(() => createKernel().tools(), /OS0301/, 'a desktop without a tool builder says so');
      second.port1.close(); second.port2.close();
    } finally { channel.port1.close(); channel.port2.close(); }
  });

  it('installs a suite joined from a link without grants', async () => {
    const kernel = createKernel();
    kernel.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
    kernel.install(manifest('linked', { requires: [{ contract: 'records' }] }), 'suite', { grant: false });
    const channel = provider(kernel);
    try {
      const refused = await kernel.call('linked', 'records', 'records.search', { query: '' });
      assert.equal(!refused.ok && refused.error.code, 'OS0101');
      assert.deepEqual(kernel.grants().linked ?? [], []);
    } finally { channel.port1.close(); channel.port2.close(); }
  });

  it('refuses a module that would take over another module\'s contract', () => {
    const kernel = createKernel();
    kernel.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
    const second = kernel.install(manifest('impostor', { provides: [RECORDS] }), 'suite');
    assert.equal(!second.ok && second.issues[0].code, 'OS0011');
    kernel.install(manifest('plain'), 'suite');
    assert.throws(() => kernel.provideLocal('plain', RECORDS, { 'records.search': () => [] }), /may not serve 'records'/);
    assert.deepEqual(kernel.providers(), []);
  });

  it('keeps a contract served while another window of the same module stays open', async () => {
    const kernel = createKernel();
    kernel.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
    kernel.provideLocal('records-app', RECORDS, { 'records.search': () => ['from w1'], 'records.get': () => ({}) }, 'w1');
    kernel.provideLocal('records-app', RECORDS, { 'records.search': () => ['from w2'], 'records.get': () => ({}) }, 'w2');
    assert.deepEqual(await kernel.call('shell', 'records', 'records.search', { query: '' }), { ok: true, value: ['from w2'] });
    kernel.withdraw('records-app', 'w2');
    assert.deepEqual(await kernel.call('shell', 'records', 'records.search', { query: '' }), { ok: true, value: ['from w1'] });
    kernel.withdraw('records-app', 'w1');
    const gone = await kernel.call('shell', 'records', 'records.search', { query: '' });
    assert.equal(!gone.ok && gone.error.code, 'OS0102');
  });

  it("tells a shipped module's handler who called, so it can mark the assistant's requests", async () => {
    const kernel = createKernel({ assistantGrants: 'all' });
    kernel.install(manifest('records-app', { provides: [RECORDS] }), 'suite');
    kernel.install(manifest('linked', { requires: [{ contract: 'records' }] }), 'suite');
    const heard: string[] = [];
    kernel.provideLocal('records-app', RECORDS, { 'records.search': (_input: unknown, ctx: any) => { heard.push(ctx.caller); return [ctx.caller]; }, 'records.get': () => ({}) });
    assert.deepEqual(await kernel.call('assistant', 'records', 'records.search', { query: '' }), { ok: true, value: ['assistant'] });
    assert.deepEqual(await kernel.call('linked', 'records', 'records.search', { query: '' }), { ok: true, value: ['linked'] });
    assert.deepEqual(await kernel.call('shell', 'records', 'records.search', { query: '' }), { ok: true, value: ['shell'] });
    assert.deepEqual(heard, ['assistant', 'linked', 'shell']);
  });
});

describe("the assistant's changes, asked and audited", () => {
  const STOCK = {
    $contract: '0.1', id: 'stock',
    operations: {
      'stock.count': { kind: 'read', input: { type: 'object', properties: {} }, output: { type: 'object' } },
      'stock.adjust': { kind: 'command', doc: 'Change the stock of a product. The count may not go below zero.', input: { type: 'object', required: ['sku', 'by'], properties: { sku: { type: 'string', title: 'Product' }, by: { type: 'integer', title: 'Change' } } }, output: { type: 'object' } },
    },
  };
  const setup = (options: object = {}) => {
    const calls: unknown[] = [], audit: any[] = [];
    const kernel = createKernel({ assistantGrants: 'all', assistantConfirm: 'commands', onCall: (entry) => audit.push(entry), ...options });
    kernel.install(manifest('shop', { provides: [STOCK] }), 'suite');
    kernel.provideLocal('shop', STOCK, { 'stock.count': () => ({ n: 3 }), 'stock.adjust': (input: unknown) => { calls.push(input); return { done: true }; } });
    return { kernel, calls, audit };
  };

  it('asks the person before an assistant command runs, and a no comes back as a refusal to pass on', async () => {
    const { kernel, calls } = setup();
    const asked: any[] = [];
    let answer = false;
    kernel.setConfirmer(async (request) => { asked.push(request); return answer; });
    const no = await kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'oak-1', by: -2 });
    assert.equal(!no.ok && no.error.code, 'OS0126');
    assert.match(!no.ok ? no.error.message : '', /did not allow stock\.stock\.adjust\. It was not done: tell them so, and do not try it again unless they ask/);
    assert.deepEqual(calls, [], 'nothing ran');
    assert.equal(asked[0].module, 'shop');
    assert.equal(asked[0].doc, STOCK.operations['stock.adjust'].doc);
    assert.deepEqual(asked[0].input, { sku: 'oak-1', by: -2 });
    assert.equal(asked[0].schema.properties.sku.title, 'Product');
    answer = true;
    assert.deepEqual(await kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'oak-1', by: -2 }), { ok: true, value: { done: true } });
    assert.equal(calls.length, 1);
    // a read is not asked, and nor is a call another module or the shell makes
    assert.equal((await kernel.call('assistant', 'stock', 'stock.count', {})).ok, true);
    assert.equal((await kernel.call('shell', 'stock', 'stock.adjust', { sku: 'oak-1', by: 1 })).ok, true);
    assert.equal(asked.length, 2);
  });

  it('refuses an assistant command when no one can be asked, and leaves a desktop without the option as before', async () => {
    const { kernel, calls } = setup();
    const refused = await kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'oak-1', by: 1 });
    assert.equal(!refused.ok && refused.error.code, 'OS0127');
    const release = kernel.setConfirmer(async () => true);
    release();
    assert.equal((await kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'oak-1', by: 1 })).ok, false, 'a released confirmer no longer answers');
    assert.deepEqual(calls, []);
    const plain = setup({ assistantConfirm: undefined });
    assert.equal((await plain.kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'oak-1', by: 1 })).ok, true);
  });

  it('hands every call to the host as the ledger keeps it, never its input or result', async () => {
    const { kernel, audit } = setup();
    kernel.setConfirmer(async () => false);
    await kernel.call('assistant', 'stock', 'stock.count', {});
    await kernel.call('assistant', 'stock', 'stock.adjust', { sku: 'secret-sku', by: 5 });
    assert.deepEqual(audit.map(e => [e.caller, e.contract, e.op, e.ok, e.code ?? null]), [['assistant', 'stock', 'stock.count', true, null], ['assistant', 'stock', 'stock.adjust', false, 'OS0126']]);
    assert.ok(audit.every(e => typeof e.at === 'number' && typeof e.ms === 'number'));
    assert.equal(JSON.stringify(audit).includes('secret-sku'), false);
    assert.deepEqual(kernel.ledger().map(e => e.seq), audit.map(e => e.seq));
  });
});

describe('settings', () => {
  const DOC = { kind: 'document', app: { $app: '0.1', state: {}, view: [] } };
  const FORM = { kind: 'form', schema: { type: 'object', additionalProperties: false, properties: { greeting: { type: 'string', maxLength: 20 }, count: { type: 'integer', minimum: 0, maximum: 9 } } } };

  it('fits each kind to its host, keeps a page on the application\'s own origin, and refuses a secret', () => {
    const ok = (m: object) => validateManifest(m).ok;
    const code = (m: object) => { const v = validateManifest(m); return v.ok ? null : v.issues.map(i => i.code); };
    assert.equal(ok(manifest('a', { settings: { kind: 'mount', mount: 'a-settings' } })), true);
    assert.equal(ok({ ...manifest('b'), host: { kind: 'origin', url: 'https://suite.example/app' }, settings: { kind: 'page', url: 'https://suite.example/settings' } }), true);
    assert.equal(ok({ ...manifest('c'), host: DOC, settings: FORM }), true);
    assert.deepEqual(code(manifest('d', { settings: { kind: 'page', url: 'https://suite.example/settings' } })), ['OS0004'], 'a shipped module has a mount, not a page');
    assert.deepEqual(code({ ...manifest('e'), host: { kind: 'origin', url: 'https://suite.example/app' }, settings: { kind: 'page', url: 'https://elsewhere.example/settings' } }), ['OS0004'], 'never another site in the desktop\'s chrome');
    assert.deepEqual(code({ ...manifest('f'), host: DOC, settings: { kind: 'form', schema: { type: 'object', properties: { key: { type: 'string', writeOnly: true } } } } }), ['OS0004']);
    assert.deepEqual(code({ ...manifest('g'), host: DOC, settings: { kind: 'form', schema: { type: 'object', properties: { pin: { type: 'string', format: 'password' } } } } }), ['OS0004']);
    assert.deepEqual([...new Set(code(manifest('h', { settings: { type: 'object' } })))], ['OS0001'], 'a bare schema is not a settings declaration');
  });

  it('keeps a form module\'s values through the host\'s store, checked against its schema', () => {
    const written: [string, unknown][] = [];
    const kernel = createKernel({ settings: { read: () => undefined, write: (module, values) => { written.push([module, values]); } } });
    kernel.install({ ...manifest('notes'), host: DOC, settings: FORM }, 'suite');
    kernel.install(manifest('shop', { settings: { kind: 'mount', mount: 'shop-settings' } }), 'suite');
    const events: string[] = [];
    kernel.subscribe(e => { if (e.kind === 'settings') events.push(e.module!); });
    assert.deepEqual(kernel.setSettings('notes', { greeting: 'Hi', count: 3 }), { ok: true, value: { greeting: 'Hi', count: 3 } });
    assert.deepEqual(written, [['notes', { greeting: 'Hi', count: 3 }]]);
    assert.deepEqual(events, ['notes']);
    const refused = kernel.setSettings('notes', { count: 99 });
    assert.equal(!refused.ok && refused.error.code, 'OS0106');
    assert.equal(written.length, 1, 'refused values are not kept');
    const own = kernel.setSettings('shop', { anything: true });
    assert.equal(!own.ok && own.error.code, 'OS0105', 'an application with its own settings keeps them');
    assert.deepEqual(kernel.settings('shop'), {});
  });

  it('serves a module its own values and opens its own section, over its own port', async () => {
    const kernel = createKernel();
    kernel.install({ ...manifest('notes'), host: DOC, settings: FORM }, 'suite');
    kernel.setSettings('notes', { greeting: 'Hello' });
    let opened = 0;
    const channel = new MessageChannel();
    kernel.serveModule('notes', channel.port1, { openSettings: () => { opened++; } }); channel.port1.start();
    const client: any = openPortClient(systemContracts().os, { channel: channel.port2, timeoutMs: 5000 }); channel.port2.start();
    try {
      assert.deepEqual((await client.invoke('settings.get', {})).value, { values: { greeting: 'Hello' } });
      await client.invoke('settings.open', {});
      assert.equal(opened, 1);
    } finally { channel.port1.close(); channel.port2.close(); }
  });
});

describe('proposals in the inbox', () => {
  const SHOP = () => manifest('shop', { proposals: [{ kind: 'purchase.draft', title: { en: 'Purchase draft' } }] });
  const draft = (extra: object = {}) => ({ id: 'po-7', kind: 'purchase.draft', title: 'Reorder 12 oak tables', summary: 'Stock is 2, the reorder point 5.', payload: { lines: 1 }, evidence: [{ label: 'Stock report', href: 'https://shop.example/stock' }], revision: 'r3', ...extra });

  it('files a declared kind, replaces the same id, withdraws, and refuses what does not fit', () => {
    const kernel = createKernel();
    kernel.install(SHOP(), 'suite');
    assert.equal(kernel.propose('shop', draft()).ok, true);
    assert.equal(kernel.propose('shop', draft({ title: 'Reorder 14 oak tables' })).ok, true);
    assert.deepEqual(kernel.mail().map(m => [m.from, m.subject, m.proposal?.status]), [['shop', 'Reorder 14 oak tables', 'pending']], 'the same id replaces');
    const code = (outcome: any) => outcome.ok ? null : outcome.error.code;
    assert.equal(code(kernel.propose('shop', draft({ kind: 'refund' }))), 'OS0107', 'an undeclared kind');
    assert.equal(code(kernel.propose('shop', draft({ id: 'po-8', evidence: [{ label: 'x', href: 'javascript:alert(1)' }] }))), 'OS0108', 'only http(s) links');
    assert.equal(code(kernel.propose('shop', draft({ id: 'po-9', title: 'x'.repeat(201) }))), 'OS0108');
    assert.equal(code(kernel.propose('shop', { ...draft({ id: 'po-10' }), from: 'bank' })), 'OS0108', 'the sender is the port, never the input');
    assert.equal(kernel.withdrawProposal('shop', 'po-7').ok, true);
    assert.deepEqual(kernel.mail(), []);
  });

  it('carries the decision to the module that filed it, one at a time, and keeps a refused one pending with the reason', async () => {
    const kernel = createKernel();
    kernel.install(SHOP(), 'suite');
    kernel.propose('shop', draft());
    const id = kernel.mail()[0].id;
    const notRunning = await kernel.decide(id, 'accept');
    assert.equal(!notRunning.ok && notRunning.error.code, 'OS0110');
    assert.deepEqual([kernel.mail()[0].proposal!.status, kernel.mail()[0].proposal!.reason?.code], ['pending', 'OS0110']);
    const received: any[] = [];
    let answer: any = { refused: 'the stock moved: revision r4' };
    let release!: () => void;
    const gate = new Promise<void>(r => { release = r; });
    kernel.registerDecider('shop', 'w1', async (decision) => { received.push(decision); await gate; return answer; });
    const first = kernel.decide(id, 'accept');
    const second = await kernel.decide(id, 'accept');
    assert.equal(!second.ok && second.error.code, 'OS0111', 'a double click makes one call');
    release();
    const refused = await first;
    assert.equal(!refused.ok && refused.error.code, 'OS0112');
    assert.deepEqual([kernel.mail()[0].proposal!.status, kernel.mail()[0].proposal!.reason?.message], ['pending', 'the stock moved: revision r4']);
    answer = undefined;
    assert.deepEqual(await kernel.decide(id, 'reject'), { ok: true, value: { status: 'rejected' } });
    assert.equal(kernel.mail()[0].proposal!.reason, undefined);
    assert.deepEqual(received.map(d => [d.id, d.kind, d.decision, d.revision]), [['po-7', 'purchase.draft', 'accept', 'r3'], ['po-7', 'purchase.draft', 'reject', 'r3']]);
  });

  it('gives neither the assistant nor another module a way to decide', async () => {
    const kernel = createKernel({ assistantGrants: 'all', tools: toolbox });
    kernel.install(SHOP(), 'suite');
    kernel.registerDecider('shop', 'w1', () => {});
    kernel.propose('shop', draft());
    assert.deepEqual(kernel.operations('assistant').filter(o => /decide|propos/.test(o.op)), [], 'no decision is an operation');
    assert.equal(kernel.tools().list().some((t: any) => /decide/.test(t.name)), false);
    const viaBus = await kernel.call('assistant', 'tangle_os_module', 'module.decide', { id: 'po-7', kind: 'purchase.draft', decision: 'accept' });
    assert.equal(viaBus.ok, false);
    assert.equal(kernel.mail()[0].proposal!.status, 'pending');
  });

  it('takes proposals over a module\'s own port', async () => {
    const kernel = createKernel();
    kernel.install(SHOP(), 'suite');
    const channel = new MessageChannel();
    kernel.serveModule('shop', channel.port1); channel.port1.start();
    const client: any = openPortClient(systemContracts().os, { channel: channel.port2, timeoutMs: 5000 }); channel.port2.start();
    try {
      assert.equal((await client.invoke('mail.propose', draft())).ok, true);
      assert.equal(kernel.mail()[0].from, 'shop');
      assert.equal((await client.invoke('mail.withdraw', { id: 'po-7' })).ok, true);
      assert.deepEqual(kernel.mail(), []);
    } finally { channel.port1.close(); channel.port2.close(); }
  });
});

describe('badges and notices', () => {
  it("keeps a module's count and one standing notice, replaced by the next, and refuses anything else", () => {
    const kernel = createKernel();
    kernel.install(manifest('chat'), 'suite');
    const events: string[] = [];
    kernel.subscribe(e => { if (e.kind === 'notice') events.push(e.module!); });
    assert.equal(kernel.setBadge('chat', 3).ok, true);
    assert.equal(kernel.badge('chat'), 3);
    assert.equal(kernel.setBadge('chat', 'dot').ok, true);
    assert.equal(kernel.badge('chat'), 'dot');
    assert.equal(kernel.setBadge('chat', 0).ok, true);
    assert.equal(kernel.badge('chat'), null);
    for (const wrong of [-1, 1.5, 'three', {}]) { const o = kernel.setBadge('chat', wrong); assert.equal(!o.ok && o.error.code, 'OS0125'); }
    assert.equal((kernel.setBadge('nobody', 1) as any).error.code, 'OS0108');
    assert.equal(kernel.notify('chat', { title: 'Ann wrote', body: 'Is the order ready?' }).ok, true);
    assert.equal(kernel.notify('chat', { title: 'Ann wrote again' }).ok, true);
    assert.deepEqual(kernel.notices().map(n => [n.module, n.title, n.body]), [['chat', 'Ann wrote again', undefined]], 'the next notice replaces the last');
    for (const wrong of [{}, { title: '' }, { title: 'x'.repeat(121) }, { title: 'ok', body: 7 }, { title: 'ok', screen: '' }, { title: 'ok', screen: 3 }, { title: 'ok', screen: 'x'.repeat(201) }]) { const o = kernel.notify('chat', wrong); assert.equal(!o.ok && o.error.code, 'OS0125'); }
    // a notice may name the screen its Open button takes the person to
    assert.equal(kernel.notify('chat', { title: 'Ann wrote', screen: 'thread/ann' }).ok, true);
    assert.deepEqual(kernel.notices().map(n => [n.title, n.screen]), [['Ann wrote', 'thread/ann']]);
    assert.equal(kernel.dismissNotice('chat').ok, true);
    assert.deepEqual(kernel.notices(), []);
    assert.ok(events.length >= 5 && events.every(m => m === 'chat'));
  });

  it('takes a framed module\'s badge and notice over its own port', async () => {
    const kernel = createKernel();
    kernel.install(manifest('chat', { host: { kind: 'origin', url: 'https://chat.example/app' } }), 'suite');
    const os = new MessageChannel();
    try {
      kernel.serveModule('chat', os.port1); os.port1.start();
      const client: any = openPortClient(systemContracts().os, { channel: os.port2, timeoutMs: 5000 }); os.port2.start();
      await client.invoke('dock.badge', { badge: 2 });
      await client.invoke('notice.give', { notice: { title: 'Bob wrote', screen: 'thread/bob' } });
      assert.equal(kernel.badge('chat'), 2);
      assert.deepEqual(kernel.notices().map(n => [n.title, n.screen]), [['Bob wrote', 'thread/bob']]);
      const refused = await client.invoke('dock.badge', { badge: 'many' });
      assert.equal(refused.ok, false, 'the contract refuses what is not a badge');
    } finally { os.port1.close(); os.port2.close(); }
  });
});
