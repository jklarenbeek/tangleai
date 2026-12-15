/**
 * A host's drawing of an inbox item: what a module's proposal would change,
 * or what its standing notice is about, drawn by the host that knows the
 * domain (a flow as a diagram, a table as rows) where the desktop itself only
 * has the item's text. The render is trusted host code, registered with the
 * kernel (`previewProposal`, `previewNotice`); it gets an empty container and
 * a frozen copy of the item. The preview sits in a disclosure the person can
 * fold, open by default; when the render throws, rejects or draws nothing,
 * the item is exactly what it is without one.
 */
import type { Notice, Proposal } from './kernel.ts';

/** What a preview is drawn for: the module, the desktop's language, and the proposal or the notice (frozen). */
export type InboxPreviewSubject = {
  readonly module: string,
  readonly locale: string,
  readonly dir: 'ltr' | 'rtl',
  readonly proposal?: Readonly<Proposal>,
  readonly notice?: Readonly<Notice>,
};

/**
 * Draw a preview into `node`. Return something truthy when it drew one (a
 * function is kept and called when the item is drawn again or goes), nothing
 * when there is none to draw; or a promise of either, for a preview that
 * reads first. A render that throws or rejects is reported and shows nothing.
 */
export type InboxPreview = (node: HTMLElement, subject: InboxPreviewSubject) => unknown;

/** A JSON value copied and frozen to its leaves, so a render cannot change the inbox's own. */
export function frozenCopy<T>(value: T): T {
  const freeze = (v: any): any => {
    if (v && typeof v === 'object') { for (const key of Object.keys(v)) freeze(v[key]); Object.freeze(v); }
    return v;
  };
  return value === undefined ? value : freeze(JSON.parse(JSON.stringify(value)));
}

const thenable = (value: unknown): value is PromiseLike<unknown> =>
  value !== null && (typeof value === 'object' || typeof value === 'function') && typeof (value as { then?: unknown }).then === 'function';

/**
 * Draw one preview: a `<details>` (`open` unless the person folded this item
 * before) with `label` as its summary, and the render's container under it.
 * Returns the element to place and its disposer, or `null` when there is
 * nothing to show (the render threw or drew nothing). A render that answers
 * later keeps the element hidden until it says it drew, and takes it away
 * when it did not.
 */
export function drawInboxPreview(doc: Document, render: InboxPreview, subject: InboxPreviewSubject, options: {
  label: string, open: boolean, onToggle?: (open: boolean) => void, onError?: (error: unknown) => void,
}): { el: HTMLElement, dispose: () => void } | null {
  const report = (error: unknown) => { try { options.onError?.(error); } catch { /* the inbox stays drawn */ } };
  const details = doc.createElement('details'); details.className = 'tos-inbox-preview'; details.open = options.open;
  const label = doc.createElement('summary'); label.textContent = options.label;
  const body = doc.createElement('div'); body.className = 'tos-inbox-preview-body';
  details.append(label, body);
  details.addEventListener('toggle', () => options.onToggle?.(details.open));
  let disposed = false;
  let release: (() => void) | undefined;
  const run = (fn: () => void) => { try { fn(); } catch (error) { report(error); } };
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    const fn = release; release = undefined;
    if (fn) run(fn);
  };
  /** Keep what the render answered; whether it drew. */
  const settle = (drawn: unknown) => {
    if (typeof drawn === 'function') { if (disposed) run(drawn as () => void); else release = drawn as () => void; }
    return Boolean(drawn);
  };
  let drawn: unknown;
  try { drawn = render(body, subject); } catch (error) { report(error); return null; }
  if (thenable(drawn)) {
    details.hidden = true;
    Promise.resolve(drawn).then((value) => {
      if (settle(value) && !disposed) details.hidden = false;
      else details.remove();
    }, (error) => { details.remove(); report(error); });
    return { el: details, dispose };
  }
  return settle(drawn) ? { el: details, dispose } : null;
}
