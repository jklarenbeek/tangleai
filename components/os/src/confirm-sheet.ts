/**
 * The person's yes before the assistant changes something (`assistantConfirm`):
 * a sheet over the desktop that names the application, the operation and its
 * documented purpose, and shows the input as fields the person can read,
 * labelled by the operation's own schema. The keyboard starts on "Do not
 * allow", Escape answers no, and one sheet shows at a time: the requests
 * queue in order.
 */
import { localized, type ModuleManifest } from './manifest.ts';
import type { OsMessageKey } from './messages.ts';
import type { ConfirmRequest } from './kernel.ts';

type Context = {
  doc: Document, node: HTMLElement, locale: string,
  t: (key: OsMessageKey, values?: Record<string, string | number>) => string,
  manifest: (module: string) => ModuleManifest | null,
};

const MAX_TEXT = 300, MAX_FIELDS = 24;
const clip = (text: string) => text.length > MAX_TEXT ? `${text.slice(0, MAX_TEXT - 1)}…` : text;
/** A value as a person reads it: text as written, a list of plain values joined, anything else as compact JSON. */
function readable(value: unknown): string {
  if (typeof value === 'string') return clip(value);
  if (typeof value === 'number' || typeof value === 'boolean') return String(value);
  if (value === null || value === undefined) return '—';
  if (Array.isArray(value) && value.every(v => typeof v !== 'object' || v === null)) return clip(value.map(v => String(v)).join(', '));
  try { return clip(JSON.stringify(value)); } catch { return clip(String(value)); }
}
/** The first sentence of an operation's documentation, as its title. */
const sentence = (doc: string | undefined) => doc ? clip(doc.split(/(?<=[.!?])\s/)[0]) : '';

/** A queue of sheets: each request waits for the one before it. */
export function createConfirmer(ctx: Context): (request: ConfirmRequest) => Promise<boolean> {
  let chain: Promise<unknown> = Promise.resolve();
  return (request) => {
    const answer = chain.then(() => ask(ctx, request));
    chain = answer.catch(() => false);
    return answer;
  };
}

function ask(ctx: Context, request: ConfirmRequest): Promise<boolean> {
  const { doc, node, t, locale } = ctx;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const manifest = ctx.manifest(request.module);
  const app = manifest ? localized(manifest.title, locale) : request.module;
  const previous = doc.activeElement as HTMLElement | null;
  const scrim = el('div', 'tos-sheet-scrim tos-confirm-scrim');
  const sheet = el('section', 'tos-sheet tos-confirm');
  sheet.setAttribute('role', 'alertdialog');
  sheet.setAttribute('aria-modal', 'true');
  sheet.dataset.contract = request.contract;
  sheet.dataset.op = request.op;
  const heading = el('h2', 'tos-sheet-title', t('confirm/title'));
  heading.id = `tos-confirm-${Math.random().toString(36).slice(2, 8)}`;
  sheet.setAttribute('aria-labelledby', heading.id);
  const head = el('p', 'tos-sheet-lead tos-confirm-what');
  const glyph = el('span', 'tos-glyph'); glyph.dataset.glyph = manifest?.icon?.glyph ?? 'app';
  if (manifest?.icon?.hue !== undefined) glyph.style.setProperty('--hue', String(manifest.icon.hue));
  head.append(glyph, el('span', undefined, t('confirm/what', { app, operation: sentence(request.doc) || request.op })));
  const lead = el('p', 'tos-muted', t('confirm/lead'));
  lead.id = `${heading.id}-lead`;
  sheet.setAttribute('aria-describedby', lead.id);
  sheet.append(heading, head, lead);

  // the input, labelled as its schema names each member
  const properties = ((request.schema as any)?.properties ?? {}) as Record<string, { title?: string }>;
  const entries = request.input && typeof request.input === 'object' && !Array.isArray(request.input) ? Object.entries(request.input as Record<string, unknown>) : [];
  if (entries.length) {
    const fields = el('dl', 'tos-confirm-fields');
    for (const [key, value] of entries.slice(0, MAX_FIELDS)) {
      const label = typeof properties[key]?.title === 'string' ? properties[key].title! : key;
      fields.append(el('dt', undefined, label), el('dd', undefined, readable(value)));
    }
    if (entries.length > MAX_FIELDS) {
      const count = new Intl.NumberFormat(locale).format(entries.length - MAX_FIELDS);
      fields.append(el('dt', undefined, '…'), el('dd', undefined, t('confirm/more', { count })));
    }
    sheet.append(fields);
  } else if (request.input !== undefined && (typeof request.input !== 'object' || Array.isArray(request.input))) {
    sheet.append(el('p', 'tos-confirm-value', readable(request.input)));
  } else {
    sheet.append(el('p', 'tos-muted', t('confirm/nothing')));
  }

  const actions = el('div', 'tos-sheet-actions');
  const deny = el('button', 'tos-button', t('confirm/deny')); deny.type = 'button'; deny.dataset.answer = 'no';
  const allow = el('button', 'tos-button is-primary', t('confirm/allow')); allow.type = 'button'; allow.dataset.answer = 'yes';
  actions.append(deny, allow);
  sheet.append(actions);
  scrim.append(sheet);
  node.append(scrim);
  // a stray Enter must not consent: the keyboard starts on "Do not allow"
  deny.focus();

  return new Promise((resolve) => {
    const done = (yes: boolean) => {
      scrim.remove();
      doc.removeEventListener('keydown', onKey, true);
      try { previous?.focus?.(); } catch { /* gone */ }
      resolve(yes);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { event.preventDefault(); done(false); return; }
      if (event.key !== 'Tab') return;
      // the sheet keeps the keyboard until it is answered
      if (event.shiftKey && doc.activeElement === deny) { event.preventDefault(); allow.focus(); }
      else if (!event.shiftKey && doc.activeElement === allow) { event.preventDefault(); deny.focus(); }
    };
    doc.addEventListener('keydown', onKey, true);
    deny.addEventListener('click', () => done(false));
    allow.addEventListener('click', () => done(true));
  });
}
