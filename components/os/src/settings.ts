/**
 * The desktop's Settings: the one place a person finds the settings of the
 * desktop and of every application on it. A host adds its own sections; each
 * module whose manifest declares `settings` gets one:
 *
 * - `mount` (a shipped module): the host's own settings screen, rendered in
 *   the pane with a module context; the application keeps its values.
 * - `page` (an origin module): the application's settings page, framed from
 *   its own origin, joined like its window (theme and language, its own `os`
 *   port) but given no contract ports; the application keeps its values.
 * - `form` (a document module, with no server of its own): a form from the
 *   module's JSON Schema, whose values the desktop keeps (`kernel.setSettings`)
 *   and pushes to the module's windows.
 *
 * A host with many sections may gather them in named groups that open one at a
 * time (`groups`): the group of the section shown is open, a search goes
 * through every section whatever is open, and what no group names stays below
 * them as it was.
 *
 * A module opens its own section with `openSettings()` (its own port, so no
 * grant is needed); the shell's menus offer it too. Kept apart from the shell
 * so the forms machinery loads only where Settings is installed.
 */
import { createApp, createFormActions, createFormView, formEventFields } from '@jarenjs/app';
import { buildFormModel, buildFormViewModel, createInitialData } from '@jarenjs/forms';
import { openPortClientLazily, loadPorts, portsLoaded } from './ports.ts';
import { localized, type LocalizedText, type ModuleManifest } from './manifest.ts';
import { CONNECT, HELLO, PROTOCOL, systemContracts, type ConnectMessage } from './contracts.ts';
import { createOsMessages, type OsCatalogue } from './messages.ts';
import { DOCK_HIDING, type Kernel } from './kernel.ts';
import { mountAccess } from './access.ts';
import type { ShippedContext, ShippedMount } from './shell.ts';

/** What the shell calls to show a section: `module:<id>` for a module's, a host section's own id otherwise. */
export const SETTINGS_CONTRACT = {
  $contract: '0.1',
  id: 'tangle_os_settings',
  operations: {
    'settings.show': {
      kind: 'command',
      doc: 'Show a section of the desktop\'s Settings.',
      input: { type: 'object', additionalProperties: false, required: ['section'], properties: { section: { type: 'string', minLength: 1, maxLength: 200 } } },
      output: { type: 'object' },
    },
  },
} as const;

/** A host's own section: its id stays stable (a deep link, a test), its title is localized. */
export type SettingsSection = {
  id: string;
  title: LocalizedText;
  keywords?: string[];
  mount: (node: HTMLElement, context: ShippedContext) => (() => void) | void;
};

/** Sections under one heading that opens: by id, a module's as `module:<id>`, the desktop's own `dock` and `access`. */
export type SettingsGroup = {
  id: string;
  title: LocalizedText;
  sections: readonly string[];
};

export type SettingsOptions = {
  kernel: Kernel;
  /** The host's shipped mounts, where a `mount` module's settings screen is found. */
  shipped?: Record<string, ShippedMount>;
  /** The host's own sections, first, in this order. */
  sections?: SettingsSection[];
  /** Groups that open one at a time, in this order; a section is in the first that names it, in the group's own order. */
  groups?: readonly SettingsGroup[];
  /** With fewer sections than this the list stays plain, whatever `groups` says (1 by default). */
  groupsFrom?: number;
  /** The section shown when Settings opens without one; the first by default. */
  initial?: () => string;
  /** How long a settings page has to say hello (15 s by default). */
  connectTimeoutMs?: number;
  messages?: Partial<OsCatalogue>;
  /** The language `messages` is in: the desktop's own title of Settings. */
  locale?: string;
  /** The module id of Settings itself (`settings` by default). */
  id?: string;
};

type Entry = { id: string, title: string, keywords: string[], kind: 'host' | 'access' | 'dock' | 'mount' | 'page' | 'form', manifest?: ModuleManifest, section?: SettingsSection };

/** The Settings module: its manifest for the kernel and its mount for the shell. */
export function settingsModule(options: SettingsOptions): { manifest: ModuleManifest, mount: ShippedMount } {
  const id = options.id ?? 'settings';
  const manifest: ModuleManifest = {
    $module: '0.1', id, version: '1.0.0', category: 'system',
    title: { en: 'Settings', ...(options.locale && options.locale !== 'en' && options.messages ? { [options.locale]: createOsMessages(options.messages)('menu/settings') } : {}) }, icon: { glyph: 'gear', hue: 215 },
    host: { kind: 'shipped', mount: id },
    provides: [SETTINGS_CONTRACT as any],
    window: { width: 900, height: 620, minWidth: 560, minHeight: 420, singleton: true },
  };
  return { manifest, mount: (node, context) => mountSettings(node, context, options) };
}

function mountSettings(node: HTMLElement, context: ShippedContext, options: SettingsOptions) {
  const { kernel } = options;
  const doc = node.ownerDocument, win: any = doc.defaultView;
  const t = createOsMessages(options.messages);
  const locale = context.locale;
  const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, string> = {}) => {
    const e = doc.createElement(tag);
    for (const [k, v] of Object.entries(props)) k === 'class' ? (e.className = v) : e.setAttribute(k, v);
    return e;
  };
  const root = el('div', { class: 'tos-settings' });
  const side = el('div', { class: 'tos-settings-side' });
  // the search sits in the window's header bar, where the person (and the assistant) find it
  let query = '';
  const nav = el('nav', { class: 'tos-settings-nav', 'aria-label': t('settings/sections') });
  const pane = el('div', { class: 'tos-settings-pane' });
  side.append(nav);
  root.append(side, pane);
  node.append(root);

  const entries = (): Entry[] => [
    ...(options.sections ?? []).map(section => ({ id: section.id, title: localized(section.title, locale), keywords: section.keywords ?? [], kind: 'host' as const, section })),
    // the desktop's own: what every application may use, and the ones the person added
    { id: 'dock', title: t('dockhide/title'), keywords: [t('dockhide/legend'), t('dock/reveal'), t('dockhide/always'), t('dockhide/overlap'), t('dockhide/maximized')], kind: 'dock' as const },
    { id: 'access', title: t('access/title'), keywords: [t('access/remove'), t('join/assistant')], kind: 'access' as const },
    ...kernel.modules().filter(m => m.settings && m.id !== context.module.id).map(m => ({
      id: `module:${m.id}`, title: localized(m.settings!.title ?? m.title, locale), keywords: m.settings!.keywords ?? [], kind: m.settings!.kind, manifest: m,
    })),
  ];
  let current = '', dispose: (() => void) | void = undefined;
  /** The group that is open; one at a time. */
  let opened = '';

  /** The groups that hold a section the person has, each with those sections; none while the list is short. */
  const grouped = (all: Entry[]) => {
    if (!options.groups?.length || all.length < (options.groupsFrom ?? 1)) return [];
    const left = new Map(all.map(e => [e.id, e]));
    return options.groups.map(group => ({
      group, entries: group.sections.flatMap(id => { const e = left.get(id); left.delete(id); return e ? [e] : []; }),
    })).filter(g => g.entries.length);
  };

  function renderNav() {
    const wanted = query.trim().toLocaleLowerCase(locale);
    const all = entries();
    const shown = wanted ? all.filter(e => [e.title, ...e.keywords].some(word => word.toLocaleLowerCase(locale).includes(wanted))) : all;
    const button = (e: Entry) => {
      const b = el('button', { type: 'button', 'data-section': e.id });
      if (e.id === current) { b.className = 'is-current'; b.setAttribute('aria-current', 'page'); }
      if (e.manifest) {
        const glyph = el('span', { class: 'tos-glyph' }); glyph.dataset.glyph = e.manifest.icon?.glyph ?? 'app';
        if (e.manifest.icon?.hue !== undefined) glyph.style.setProperty('--hue', String(e.manifest.icon.hue));
        b.append(glyph);
      }
      b.append(e.title);
      b.addEventListener('click', () => show(e.id));
      return b;
    };
    const own = (e: Entry) => e.kind === 'host' || e.kind === 'access' || e.kind === 'dock';
    const gathered = grouped(all), inGroup = new Set(gathered.flatMap(g => g.entries));
    const rest = shown.filter(e => !inGroup.has(e));
    const host = rest.filter(own), apps = rest.filter(e => !own(e));
    const groups: Node[] = [];
    for (const { group, entries } of gathered) {
      const title = localized(group.title, locale);
      if (wanted) {
        // what a search found stands under its group's name, all of it in sight
        const found = entries.filter(e => shown.includes(e));
        if (found.length) { const heading = el('h3', { class: 'tos-settings-group' }); heading.textContent = title; groups.push(heading, ...found.map(button)); }
        continue;
      }
      const open = group.id === opened, items = `${context.module.id}-group-${group.id}`;
      const fold = el('button', { type: 'button', class: 'tos-settings-fold', 'data-group': group.id, 'aria-expanded': String(open), 'aria-controls': items });
      if (entries.some(e => e.id === current)) fold.dataset.current = '';
      fold.append(title);
      fold.addEventListener('click', () => { opened = open ? '' : group.id; renderNav(); });
      const list = el('div', { class: 'tos-settings-items', id: items, role: 'group', 'aria-label': title });
      list.hidden = !open;
      list.append(...entries.map(button));
      groups.push(fold, list);
    }
    groups.push(...host.map(button));
    if (apps.length) { const heading = el('h3', { class: 'tos-settings-group' }); heading.textContent = t('settings/applications'); groups.push(heading, ...apps.map(button)); }
    if (!shown.length) { const none = el('p', { class: 'tos-muted' }); none.textContent = t('settings/no-match'); groups.push(none); }
    // the list is drawn anew: who was on one of its buttons stays on it
    const at = nav.contains(doc.activeElement) ? (doc.activeElement as HTMLElement).dataset : null;
    const held = at ? { section: at.section, group: at.group } : null;
    nav.classList.toggle('is-grouped', gathered.length > 0 && !wanted);
    nav.replaceChildren(...groups);
    if (held) [...nav.querySelectorAll('button')].find(b => b.dataset.section === held.section && b.dataset.group === held.group)?.focus({ preventScroll: true });
  }

  function show(section: string) {
    const all = entries();
    const entry = all.find(e => e.id === section) ?? all.find(e => e.id === options.initial?.()) ?? all[0];
    try { dispose?.(); } catch (error) { win.console?.error?.(error); }
    dispose = undefined;
    pane.replaceChildren();
    current = entry?.id ?? '';
    // the group of what is shown is open, wherever it was asked from
    opened = grouped(all).find(g => g.entries.some(e => e.id === current))?.group.id ?? opened;
    renderNav();
    nav.querySelector('.is-current')?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    if (!entry) { const empty = el('p', { class: 'tos-muted' }); empty.textContent = t('settings/empty'); pane.append(empty); return; }
    pane.dataset.showing = entry.id;
    // the pane says which module's section it shows, so a host scopes that module's stylesheet as in its windows
    if (entry.manifest) pane.dataset.module = entry.manifest.id; else delete pane.dataset.module;
    if (entry.kind === 'host') dispose = entry.section!.mount(pane, context);
    else if (entry.kind === 'access') dispose = mountAccess(pane, { kernel, doc, locale, t, self: context.module.id });
    else if (entry.kind === 'dock') dispose = dockSection();
    else if (entry.kind === 'mount') dispose = mountSection(entry.manifest!);
    else if (entry.kind === 'page') dispose = pageSection(entry.manifest!);
    else dispose = formSection(entry.manifest!);
  }

  /** Three choices. If an older host selected a reserved strip, show that choice until it is changed. */
  function dockSection() {
    const root = el('section', { class: 'tos-access tos-dock-hiding' });
    const title = el('h2', { class: 'tos-access-title' }); title.textContent = t('dockhide/title');
    const set = el('fieldset', {}); const legend = el('legend', {}); legend.textContent = t('dockhide/legend'); set.append(legend);
    const status = el('p', { class: 'tos-muted', role: 'status' });
    const labels = { always: t('dockhide/always'), overlap: t('dockhide/overlap'), maximized: t('dockhide/maximized'), app: t('dockhide/app'), never: t('dockhide/never') };
    const details = { always: t('dockhide/request-note'), overlap: t('dockhide/overlap-note'), maximized: t('dockhide/floating-note') };
    const inputs = DOCK_HIDING.map(mode => {
      const label = el('label', {}), input = el('input', { type: 'radio', name: 'tos-dock-hiding', value: mode }) as HTMLInputElement;
      const text = el('span'), name = el('strong');
      name.textContent = labels[mode];
      text.append(name);
      const legacy = mode === 'app' || mode === 'never';
      if (!legacy) {
        const detail = el('small'); detail.textContent = details[mode]; text.append(detail);
      }
      input.addEventListener('change', () => {
        const outcome = kernel.setDockHiding(mode);
        if (!outcome.ok) sync();
        status.textContent = outcome.ok ? t('settings/saved') : t('settings/refused', { detail: outcome.error.message });
      });
      label.append(input, text);
      if (!legacy) set.append(label);
      return { label, input, legacy };
    });
    const hint = el('p', { class: 'tos-muted' }); hint.textContent = t('dockhide/hint');
    const sync = () => {
      const mode = kernel.dockHiding();
      for (const { input, label, legacy } of inputs) {
        input.checked = input.value === mode;
        if (legacy && !input.checked) label.remove();
        else if (!label.parentElement) set.append(label);
      }
    };
    sync();
    root.append(title, set, hint, status);
    pane.append(root);
    return kernel.subscribe(event => { if (event.kind === 'dock' || event.kind === 'state') sync(); });
  }

  /** A shipped module's own settings screen, with a context of that module's own. */
  function mountSection(manifest: ModuleManifest) {
    const name = (manifest.settings as { mount: string }).mount, mount = options.shipped?.[name];
    if (!mount) { const missing = el('p', { class: 'tos-muted' }); missing.textContent = t('window/failed', { title: localized(manifest.title, locale), detail: `no shipped component '${name}'` }); pane.append(missing); return; }
    return mount(pane, {
      ...context, module: manifest,
      call: (contract, op, input) => kernel.call(manifest.id, contract, op, input),
      sendMail: (envelope) => { kernel.sendMail(manifest.id, envelope); },
      // the section's badge and notice are its module's own, not Settings'
      setBadge: (badge) => { kernel.setBadge(manifest.id, badge); },
      notify: (notice) => { kernel.notify(manifest.id, notice); },
      setTitle: () => {},
      // the Settings window's header bar is the desktop's own; a section draws none
      setHeader: () => {},
      onHeader: () => () => {},
      onOpen: () => () => {},
      provide: () => { throw new Error('a settings section provides no contract; its module window does'); },
      openSettings: () => show(`module:${manifest.id}`),
    });
  }

  /** An application's settings page, from its own origin: joined for theme and language, given no contract ports. */
  function pageSection(manifest: ModuleManifest) {
    const url = (manifest.settings as { url: string }).url, origin = new URL(url).origin;
    loadPorts().catch(() => { /* the hello retries the fetch and reports it */ });
    const frame = el('iframe', { class: 'tos-frame tos-settings-frame', title: localized(manifest.settings!.title ?? manifest.title, locale) }) as HTMLIFrameElement;
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
    frame.setAttribute('referrerpolicy', 'strict-origin');
    const ports: MessagePort[] = [];
    let served: { close?: () => void } | undefined, deadline: any, notice: HTMLElement | null = null;
    const release = () => { try { served?.close?.(); } catch { /* closing */ } for (const p of ports.splice(0)) p.close(); served = undefined; };
    const arm = () => { win.clearTimeout(deadline); deadline = win.setTimeout(unanswered, options.connectTimeoutMs ?? 15_000); };
    function unanswered() {
      release();
      notice = el('div', { class: 'tos-notice', role: 'alert' });
      const text = el('p'); text.textContent = t('window/unanswered', { title: localized(manifest.title, locale) });
      const retry = el('button', { type: 'button' }); retry.textContent = t('window/retry');
      retry.addEventListener('click', () => { notice?.remove(); notice = null; arm(); frame.src = url; });
      notice.append(text, retry);
      pane.append(notice);
    }
    const onHello = (event: MessageEvent) => {
      if (event.source !== frame.contentWindow || (event.data as any)?.type !== HELLO || event.origin !== origin) return;
      win.clearTimeout(deadline);
      if (!portsLoaded()) {
        loadPorts().then(() => { if (frame.isConnected) connect(); }, () => { if (frame.isConnected) unanswered(); });
        return;
      }
      connect();
    };
    const connect = () => {
      release(); notice?.remove(); notice = null;
      const os = new MessageChannel(), control = new MessageChannel();
      served = kernel.serveModule(manifest.id, os.port1, { openSettings: () => show(`module:${manifest.id}`) });
      os.port1.start();
      openPortClientLazily(systemContracts().module, { channel: control.port1, timeoutMs: 10_000 }); control.port1.start();
      ports.push(os.port1, control.port1);
      const theme = context.theme;
      const message: ConnectMessage = { type: CONNECT, protocol: PROTOCOL, module: manifest.id, ports: ['os', 'module'], theme: { tokens: theme.tokens, scheme: theme.scheme ?? 'light' }, locale: { locale: context.locale, dir: context.dir } };
      frame.contentWindow!.postMessage(message, origin, [os.port2, control.port2]);
    };
    win.addEventListener('message', onHello);
    arm();
    frame.src = url;
    pane.append(frame);
    return () => { win.clearTimeout(deadline); win.removeEventListener('message', onHello); release(); frame.remove(); };
  }

  /** A document module's settings: a form from its schema; the desktop keeps the values. */
  function formSection(manifest: ModuleManifest) {
    const schema = (manifest.settings as { schema: Record<string, unknown> }).schema;
    const model = buildFormModel(schema);
    const host = el('div', { class: 'tos-settings-form' });
    const status = el('p', { class: 'tos-settings-status', role: 'status' });
    pane.append(host, status);
    const stored = kernel.settings(manifest.id) as Record<string, unknown>;
    const app = createApp({
      state: { data: Object.keys(stored ?? {}).length ? stored : createInitialData(model) },
      view: [...createFormView() as any[], { match: '$', body: ['div', {}, { $apply: '$.form' }] }],
      actions: createFormActions({ dataPointer: '/data' }),
    } as any, {
      node: host, document: doc, eventFields: { ...formEventFields() },
      viewModel: (state: any) => ({ form: buildFormViewModel(model, state.data, { validateFields: true }) }),
      // a render that fails after boot keeps the form as it was; the section says so instead of the page raising it
      onError: (error: unknown) => {
        win.console?.error?.(error);
        status.textContent = t('window/render-failed', { title: localized(manifest.settings?.title ?? manifest.title, locale), detail: String((error as any)?.message ?? error) });
        status.dataset.tone = 'fail';
        status.setAttribute('role', 'alert');
      },
    } as any);
    const stop = app.subscribe((state: any) => {
      const outcome = kernel.setSettings(manifest.id, state.data);
      status.setAttribute('role', 'status');
      status.textContent = outcome.ok ? t('settings/saved') : t('settings/refused', { detail: outcome.error.message });
      status.dataset.tone = outcome.ok ? 'ok' : 'fail';
    });
    return () => { stop?.(); app.destroy(); };
  }

  context.setHeader({ center: { kind: 'search', id: 'search', label: t('settings/search') } });
  context.onHeader(({ item, value }) => { if (item === 'search' && typeof value === 'string') { query = value; renderNav(); } });
  const unsubscribe = kernel.subscribe((event) => { if (event.kind === 'modules') renderNav(); });
  context.provide(SETTINGS_CONTRACT, { 'settings.show': ({ section }: { section: string }) => { show(section); return {}; } });
  show(options.initial?.() ?? '');
  return () => { unsubscribe(); try { dispose?.(); } catch { /* closing */ } root.remove(); };
}
