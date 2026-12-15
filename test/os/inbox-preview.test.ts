/**
 * A host's preview of an inbox item: registered with the kernel by module and
 * kind (a notice by module), refused for the desktop's own items, drawn in a
 * disclosure that is open unless folded, and never in the way: a render that
 * throws, rejects or draws nothing leaves the item as it is without one.
 */
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createKernel, type InboxPreview, type KernelEvent } from '@tangleai/os';
import { drawInboxPreview } from '@tangleai/os/shell';

/** Just the element surface the preview touches. */
class El {
  children: El[] = []; parent: El | null = null; className = ''; textContent = ''; open = false; hidden = false;
  listeners = new Map<string, (() => void)[]>();
  tagName: string;
  constructor(tagName: string) { this.tagName = tagName; }
  append(...nodes: El[]) { for (const n of nodes) { n.parent = this; this.children.push(n); } }
  remove() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); this.parent = null; }
  addEventListener(type: string, fn: () => void) { this.listeners.set(type, [...(this.listeners.get(type) ?? []), fn]); }
  fire(type: string) { for (const fn of this.listeners.get(type) ?? []) fn(); }
}
const doc = { createElement: (tag: string) => new El(tag) } as unknown as Document;
const runner = { $module: '0.1', id: 'runner', version: '1.0.0', title: { en: 'Runner' }, host: { kind: 'shipped', mount: 'runner' }, proposals: [{ kind: 'flow.change', title: { en: 'A flow change' } }] };
const subject = { module: 'runner', locale: 'en', dir: 'ltr' as const, proposal: Object.freeze({ id: 'p1', kind: 'flow.change', status: 'pending' as const, summary: 'Two steps become one' }) };
const options = (more: Partial<Parameters<typeof drawInboxPreview>[3]> = {}) => ({ label: 'Preview', open: true, ...more });
const tick = () => new Promise(resolve => setTimeout(resolve, 0));

describe('the kernel keeps the host\'s inbox previews', () => {
  it('finds a proposal kind\'s preview and a notice\'s, replaces and releases them, and redraws the inbox', () => {
    const kernel = createKernel();
    kernel.install(runner);
    const events: KernelEvent[] = [];
    kernel.subscribe(e => events.push(e));
    assert.equal(kernel.previewOf('runner', 'flow.change'), undefined, 'no hook: the inbox draws what it drew before');
    assert.equal(kernel.previewOf('runner'), undefined);
    const first: InboxPreview = () => true, second: InboxPreview = () => true, notice: InboxPreview = () => true;
    const releaseFirst = kernel.previewProposal('runner', 'flow.change', first);
    assert.equal(kernel.previewOf('runner', 'flow.change'), first);
    assert.equal(kernel.previewOf('runner'), undefined, 'a proposal kind\'s preview is not the notice\'s');
    const releaseSecond = kernel.previewProposal('runner', 'flow.change', second);
    releaseFirst();
    assert.equal(kernel.previewOf('runner', 'flow.change'), second, 'a replaced registration\'s release leaves the newer one');
    const releaseNotice = kernel.previewNotice('runner', notice);
    assert.equal(kernel.previewOf('runner'), notice);
    releaseSecond(); releaseNotice();
    assert.equal(kernel.previewOf('runner', 'flow.change'), undefined);
    assert.equal(kernel.previewOf('runner'), undefined);
    assert.ok(events.filter(e => e.kind === 'mail' && e.module === 'runner').length >= 4, 'each change redraws the inbox');
  });
  it('leaves the desktop\'s own items to the shell, and refuses what is not a preview', () => {
    const kernel = createKernel();
    for (const kind of ['dock.layout', 'app.add', 'app.revise', 'job.change', 'job.failed', 'runtime.silent']) {
      assert.throws(() => kernel.previewProposal('desktop', kind, () => true), /desktop draws its own items/);
      assert.equal(kernel.previewOf('desktop', kind), undefined);
    }
    assert.throws(() => kernel.previewNotice('desktop', () => true), /desktop draws its own items/);
    assert.throws(() => kernel.previewProposal('runner', '', () => true), TypeError);
    assert.throws(() => kernel.previewProposal('runner', 'flow.change', 'draw' as any), /is a function/);
  });
});

describe('drawing a preview', () => {
  it('calls the render with its container and the item, inside an open disclosure with the label', () => {
    const calls: unknown[][] = [];
    const drawn = drawInboxPreview(doc, (node, s) => { calls.push([node, s]); (node as unknown as El).append(new El('svg')); return true; }, subject, options())!;
    const el = drawn.el as unknown as El;
    assert.equal(calls.length, 1);
    assert.equal(el.tagName, 'details');
    assert.equal(el.open, true);
    assert.equal(el.hidden, false);
    assert.deepEqual(el.children.map(c => c.tagName), ['summary', 'div']);
    assert.equal(el.children[0].textContent, 'Preview');
    assert.equal(calls[0][0], el.children[1], 'the render draws into the body, under the summary');
    assert.equal(calls[0][1], subject);
    assert.deepEqual(el.children[1].children.map(c => c.tagName), ['svg']);
  });
  it('keeps a fold: closed when folded before, and tells each toggle', () => {
    const toggles: boolean[] = [];
    const drawn = drawInboxPreview(doc, () => true, subject, options({ open: false, onToggle: open => toggles.push(open) }))!;
    const el = drawn.el as unknown as El;
    assert.equal(el.open, false);
    el.open = true; el.fire('toggle');
    assert.deepEqual(toggles, [true]);
  });
  it('shows nothing, and reports, when the render throws; shows nothing when it draws nothing', () => {
    const reported: unknown[] = [];
    assert.equal(drawInboxPreview(doc, () => { throw new Error('broken host'); }, subject, options({ onError: e => reported.push(e) })), null);
    assert.match(String(reported[0]), /broken host/);
    assert.equal(drawInboxPreview(doc, () => undefined, subject, options()), null);
    assert.equal(drawInboxPreview(doc, () => false, subject, options()), null);
    assert.equal(drawInboxPreview(doc, () => { throw new Error('x'); }, subject, options({ onError: () => { throw new Error('a throwing reporter'); } })), null, 'a reporter that throws does not break the inbox');
  });
  it('waits for a render that reads first: hidden until it drew, taken away when it did not or failed', async () => {
    const parent = new El('li');
    const late = drawInboxPreview(doc, async () => true, subject, options())!;
    parent.append(late.el as unknown as El);
    assert.equal((late.el as unknown as El).hidden, true);
    await tick();
    assert.equal((late.el as unknown as El).hidden, false);
    const nothing = drawInboxPreview(doc, async () => undefined, subject, options())!;
    parent.append(nothing.el as unknown as El);
    const reported: unknown[] = [];
    const failing = drawInboxPreview(doc, () => Promise.reject(new Error('unreachable')), subject, options({ onError: e => reported.push(e) }))!;
    parent.append(failing.el as unknown as El);
    await tick();
    assert.deepEqual(parent.children, [late.el], 'only the drawn preview stays');
    assert.match(String(reported[0]), /unreachable/);
  });
  it('calls the render\'s disposer once, also when it answers after the item went', async () => {
    let released = 0;
    const drawn = drawInboxPreview(doc, () => () => { released += 1; }, subject, options())!;
    drawn.dispose(); drawn.dispose();
    assert.equal(released, 1);
    let releasedLate = 0;
    const late = drawInboxPreview(doc, async () => () => { releasedLate += 1; }, subject, options())!;
    late.dispose();
    await tick();
    assert.equal(releasedLate, 1, 'a disposer that arrives after the item went is called at once');
  });
});
