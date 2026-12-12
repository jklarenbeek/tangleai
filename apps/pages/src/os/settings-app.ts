/**
 * Settings: the assistant's providers (each with its own key, region or
 * address), the models (starred ones are one click away), the desktop's
 * appearance, the host's web reader, and what this browser keeps. Shipped code in the desktop's own
 * page; a key is shown only in a password field and sent only to its own
 * provider.
 */
import { PROVIDERS, probeProvider } from '@tangleai/models/providers';
import type { SettingsSection } from '@tangleai/os/settings';
import { emptyDock, type Kernel } from '@tangleai/os';
import { appearanceMount } from '@tangleai/os/appearance';

import {
  PROVIDER_KINDS, RECOMMENDED_MODELS, VENICE_BASE, toAiSettings,
  type Preferences, type ProviderKind,
} from './preferences.ts';
import { englishOf, localizedKeywords, localizedText, t } from './i18n.ts';
import { LANGUAGES, resolveLanguage } from './language.ts';
import { WEB_READER_EXAMPLE, localNetworkAccess, testWebReader, webReaderAddress } from './web-access.ts';
import { background as backgroundWork } from './background.ts';
import { JOB_QUEUE_EXAMPLE, jobQueueAddress, testJobQueue } from './job-access.ts';

/** A provider's name as the person reads it: product names as written, the generic endpoint in their language. */
export const providerLabel = (kind: ProviderKind) => kind === 'custom' ? t('providers/custom') : PROVIDER_KINDS[kind].label;

type ModelRow = { id: string, name: string, context?: number, prompt?: number, completion?: number, tools: boolean, privacy?: string };

const OPENROUTER = 'https://openrouter.ai/api/v1';
/**
 * OpenRouter has no base URL to type, only a region: any region (it may use
 * every provider of a model, wherever it runs), or in-region routing (Business
 * and Enterprise plans) that keeps inference in Europe or the United States
 * and fails rather than leave it.
 */
export const OPENROUTER_REGIONS = ['', 'https://eu.openrouter.ai/api/v1', 'https://us.openrouter.ai/api/v1'] as const;
/** The region menu: each region's address and its label. */
const regionChoices = (): [string, string][] => [
  ['', t('providers/region-any')],
  [OPENROUTER_REGIONS[1], t('providers/region-eu', { host: 'eu.openrouter.ai' })],
  [OPENROUTER_REGIONS[2], t('providers/region-us', { host: 'us.openrouter.ai' })],
];
const regionOf = (baseUrl: string) => OPENROUTER_REGIONS.some(url => url && url === baseUrl) ? baseUrl : '';
const LIST_LIMIT = 80;

/** Where a provider's requests go, for the sentence that says so. */
export function hostOf(kind: ProviderKind, baseUrl: string) {
  const raw = kind === 'venice' ? VENICE_BASE : baseUrl.trim() || (PROVIDERS as any)[kind]?.baseUrl || '';
  try { return new URL(raw).host; } catch { return ''; }
}

/** OpenRouter's public catalogue: no key is sent to read it. */
async function openRouterModels(base: string, signal: AbortSignal): Promise<ModelRow[]> {
  const response = await fetch(`${base}/models`, { credentials: 'omit', signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  return (Array.isArray(body?.data) ? body.data : []).filter((m: any) => typeof m?.id === 'string').map((m: any): ModelRow => {
    const prompt = Number(m.pricing?.prompt), completion = Number(m.pricing?.completion);
    return {
      id: m.id, name: typeof m.name === 'string' ? m.name : m.id,
      context: Number.isFinite(m.context_length) ? m.context_length : undefined,
      prompt: Number.isFinite(prompt) ? prompt * 1e6 : undefined, completion: Number.isFinite(completion) ? completion * 1e6 : undefined,
      tools: Array.isArray(m.supported_parameters) && m.supported_parameters.includes('tools'),
    };
  });
}

/** Venice's public catalogue of text models: no key is sent to read it. */
async function veniceModels(signal: AbortSignal): Promise<ModelRow[]> {
  const response = await fetch(`${VENICE_BASE}/models?type=text`, { credentials: 'omit', signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body = await response.json();
  return (Array.isArray(body?.data) ? body.data : []).filter((m: any) => typeof m?.id === 'string' && m?.model_spec?.offline !== true).map((m: any): ModelRow => {
    const spec = m.model_spec ?? {}, input = Number(spec.pricing?.input?.usd), output = Number(spec.pricing?.output?.usd);
    return {
      id: m.id, name: typeof spec.name === 'string' ? spec.name : m.id,
      context: Number.isFinite(spec.availableContextTokens) ? spec.availableContextTokens : Number.isFinite(m.context_length) ? m.context_length : undefined,
      prompt: Number.isFinite(input) ? input : undefined, completion: Number.isFinite(output) ? output : undefined,
      tools: spec.capabilities?.supportsFunctionCalling === true,
      privacy: typeof spec.privacy === 'string' ? spec.privacy : undefined,
    };
  });
}

const money = (perMillion?: number) => perMillion === undefined ? '' : perMillion === 0 ? t('models/free') : `$${perMillion.toFixed(perMillion < 10 ? 2 : 0)}`;
/** Venice's privacy mark of a model, in the person's language when it is one of the two Venice names. */
const privacyLabel = (mark: string) => mark === 'private' ? t('models/private') : mark === 'anonymized' ? t('models/anonymized') : mark;
const tokens = (n?: number) => n === undefined ? '' : n >= 1_000_000 ? `${Math.round(n / 100_000) / 10}M` : `${Math.round(n / 1000)}k`;

type SectionId = 'providers' | 'model' | 'appearance' | 'web' | 'jobs' | 'privacy';
const keyReady = (prefs: Preferences) => { const k = prefs.active(); return !PROVIDER_KINDS[k].needsKey || prefs.connection(k).apiKey !== ''; };

/**
 * The site's own sections of the desktop's Settings (`@tangleai/os/settings`):
 * providers and keys, models, appearance, web access, background work, privacy. Each draws into the pane
 * Settings gives it and redraws itself when its preferences change.
 */
export function settingsSections(prefs: Preferences, kernel?: Kernel): SettingsSection[] {
  return [
    { id: 'providers', title: localizedText(englishOf('providers/title'), t('providers/title')), keywords: localizedKeywords(englishOf('providers/keywords'), t('providers/keywords')), mount: sectionMount(prefs, 'providers') },
    { id: 'model', title: localizedText(englishOf('models/title'), t('models/title')), keywords: localizedKeywords(englishOf('models/keywords'), t('models/keywords')), mount: sectionMount(prefs, 'model') },
    { id: 'appearance', title: localizedText(englishOf('appearance/title'), t('appearance/title')), keywords: localizedKeywords(englishOf('appearance/keywords'), t('appearance/keywords')), mount: appearance(prefs, kernel) },
    { id: 'web', title: localizedText(englishOf('web/title'), t('web/title')), keywords: localizedKeywords(englishOf('web/keywords'), t('web/keywords')), mount: sectionMount(prefs, 'web') },
    { id: 'jobs', title: localizedText(englishOf('jobhost/title'), t('jobhost/title')), keywords: localizedKeywords(englishOf('jobhost/keywords'), t('jobhost/keywords')), mount: sectionMount(prefs, 'jobs') },
    { id: 'privacy', title: localizedText(englishOf('privacy/title'), t('privacy/title')), keywords: localizedKeywords(englishOf('privacy/keywords'), t('privacy/keywords')), mount: sectionMount(prefs, 'privacy') },
  ];
}
/** Settings opens on the models once a provider is ready, on the providers before. */
export const initialSection = (prefs: Preferences): SectionId => keyReady(prefs) ? 'model' : 'providers';

// Language controls navigation on this host alone. Choosing one removes an
// explicit language carried by the link before restarting the desktop.
function languagePicker(doc: Document, prefs: Preferences) {
  const { navigator, location } = doc.defaultView!;
  const browser = LANGUAGES.find(l => l.code === resolveLanguage('system', navigator.languages ?? [navigator.language]))!;
  const current = prefs.desktop().language;
  const row = doc.createElement('div');
  row.className = 'tos-field';
  const select = doc.createElement('select');
  select.id = 'tos-language';
  const label = doc.createElement('label');
  label.htmlFor = select.id;
  label.textContent = t('appearance/language');
  for (const language of [{ code: 'system', name: t('appearance/language-system', { language: browser.name }) }, ...LANGUAGES]) {
    const option = doc.createElement('option');
    option.value = language.code;
    option.selected = current === language.code;
    if (language.code !== 'system') option.lang = language.code;
    option.textContent = language.name;
    select.append(option);
  }
  select.addEventListener('change', () => {
    prefs.writeDesktop({ language: select.value });
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    location.replace(url.href);
  });
  const note = doc.createElement('p');
  note.className = 'tos-muted';
  note.textContent = t('appearance/language-note');
  row.append(label, select, note);
  return row;
}

function appearance(prefs: Preferences, kernel?: Kernel) {
  return appearanceMount({
    read: prefs.desktop, write: prefs.writeDesktop, effectiveScheme: prefs.effectiveScheme, translate: t,
    languagePicker: doc => languagePicker(doc, prefs),
    resetDock: kernel ? () => kernel.setDock(emptyDock()).ok : undefined,
    subscribe: refresh => prefs.subscribe((what, source) => {
      if (source === 'reset' || (what === 'desktop' && source !== 'settings')) refresh();
    }),
  });
}

function sectionMount(prefs: Preferences, id: Exclude<SectionId, 'appearance'>): SettingsSection['mount'] {
  return (node) => {
    const doc = node.ownerDocument;
    const win = doc.defaultView!;
    const lifetime = new AbortController();
    type Child = Node | string | null | undefined | false;
    const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Record<string, any> = {}, ...children: Child[]) => {
      const el = doc.createElement(tag);
      for (const [k, v] of Object.entries(props)) {
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (k in el && typeof v !== 'string') (el as any)[k] = v;
        else el.setAttribute(k, v === true ? '' : String(v));
      }
      for (const c of children) if (c !== null && c !== undefined && c !== false) el.append(c);
      return el;
    };

    // Settings gives this section its pane; the section owns everything in it
    const pane = node;
    /** Append to the pane, skipping the `false` a conditional row leaves. */
    const put = (...items: Child[]) => { for (const item of items) if (item !== null && item !== undefined && item !== false) pane.append(item); };
    const current = id;
    const renders: Record<typeof current, () => void> = { providers: () => renderProviders(), model: () => renderModel(), web: () => renderWeb(), jobs: () => renderJobs(), privacy: () => renderPrivacy() };
    /** Every change this section makes redraws this section. */
    function show(_section: SectionId) {
      pane.replaceChildren();
      renders[current]();
    }

    // ── providers ──────────────────────────────────────────────────────────
    function renderProviders() {
      const kind = prefs.active(), info = PROVIDER_KINDS[kind], label = providerLabel(kind), conn = prefs.connection(kind), desk = prefs.desktop();
      const status = h('p', { class: 'tos-settings-status', role: 'status' });
      const say = (text: string, tone: 'ok' | 'fail' | 'muted' = 'muted') => { status.textContent = text; status.dataset.tone = tone; };

      const provider = h('select', { id: 'tos-provider', onchange: () => { prefs.use(provider.value as ProviderKind); show('providers'); } },
        ...(Object.keys(PROVIDER_KINDS) as ProviderKind[]).map(k => h('option', { value: k, selected: k === kind }, providerLabel(k)))) as HTMLSelectElement;

      const key = h('input', {
        id: 'tos-key', type: 'password', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off',
        placeholder: kind === 'openrouter' ? 'sk-or-v1-…' : t('providers/key-placeholder'), value: conn.apiKey,
        'data-lpignore': 'true', 'data-1p-ignore': 'true',
        oninput: () => say(t('providers/not-saved')),
        onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); saveKey(); } },
      }) as HTMLInputElement;
      const reveal = h('button', { type: 'button', class: 'tos-btn', 'aria-pressed': 'false', onclick: () => {
        const shown = key.type === 'text'; key.type = shown ? 'password' : 'text';
        reveal.textContent = shown ? t('providers/show') : t('providers/hide'); reveal.setAttribute('aria-pressed', String(!shown));
      } }, t('providers/show'));
      function saveKey() {
        key.value = key.value.trim();
        const ok = prefs.setConnection(kind, { apiKey: key.value });
        say(ok ? (key.value ? t('providers/key-saved', { provider: label }) : t('providers/key-removed')) : t('providers/save-refused'), ok ? 'ok' : 'fail');
        renderOverview();
      }
      const save = h('button', { type: 'button', class: 'tos-btn primary', onclick: saveKey }, t('providers/save'));
      const check = h('button', { type: 'button', class: 'tos-btn', onclick: () => checkKey() }, info.needsKey && kind !== 'custom' ? t('providers/check') : t('providers/test'));
      const forget = h('button', { type: 'button', class: 'tos-btn', onclick: () => { prefs.forgetKey(kind); key.value = ''; say(t('providers/key-forgotten', { provider: label }), 'ok'); renderOverview(); } }, t('providers/forget'));

      async function checkKey() {
        const apiKey = key.value.trim(), c = prefs.connection(kind);
        if (info.needsKey && kind !== 'custom' && !apiKey) { say(t('providers/enter-key'), 'fail'); return; }
        say(t('providers/checking'));
        try {
          if (kind === 'openrouter') {
            const r = await fetch(`${regionOf(c.baseUrl) || OPENROUTER}/key`, { headers: { Authorization: `Bearer ${apiKey}` }, credentials: 'omit', signal: lifetime.signal });
            if (r.status === 401 || r.status === 403) { say(t('providers/key-refused', { provider: 'OpenRouter' }), 'fail'); return; }
            if (!r.ok) { say(t('providers/http-status', { provider: 'OpenRouter', status: r.status }), 'fail'); return; }
            const data = (await r.json())?.data ?? {};
            const used = typeof data.usage === 'number' ? `$${data.usage.toFixed(2)}` : undefined;
            const limit = typeof data.limit === 'number' ? `$${data.limit.toFixed(2)}` : data.limit === null ? null : undefined;
            say(t('providers/key-works', { used, limit, freeTier: !!data.is_free_tier }), 'ok');
          } else if (kind === 'venice') {
            const r = await fetch(`${VENICE_BASE}/api_keys/rate_limits`, { headers: { Authorization: `Bearer ${apiKey}` }, credentials: 'omit', signal: lifetime.signal });
            if (r.status === 401 || r.status === 403) { say(t('providers/key-refused', { provider: 'Venice' }), 'fail'); return; }
            say(r.ok ? t('providers/key-works', {}) : t('providers/http-status', { provider: 'Venice', status: r.status }), r.ok ? 'ok' : 'fail');
          } else {
            const s = toAiSettings(kind, { ...c, apiKey });
            const result = await probeProvider({ provider: s.provider, baseUrl: s.baseUrl, apiKey: s.apiKey });
            say(result.ok ? t('providers/connected', { count: result.models.length }) : t('providers/no-connection', { detail: String(result.error) }), result.ok ? 'ok' : 'fail');
          }
        } catch (error: any) { if (error?.name !== 'AbortError') say(t('providers/no-connection', { detail: String(error?.message ?? error) }), 'fail'); }
      }

      // what else a provider needs: OpenRouter a region, a local runtime its
      // server's address, a generic endpoint its base URL; Venice nothing
      const preset = (((PROVIDERS as any)[kind]?.baseUrl as string | null) ?? '').replace(/\/v1$/, '');
      const region = h('select', { id: 'tos-region', onchange: () => { prefs.setConnection(kind, { baseUrl: region.value }); say(t('providers/region-saved'), 'ok'); } },
        ...regionChoices().map(([value, text]) => h('option', { value, selected: value === regionOf(conn.baseUrl) }, text))) as HTMLSelectElement;
      const baseUrl = h('input', {
        id: 'tos-base-url', type: 'url', spellcheck: 'false', autocomplete: 'off',
        placeholder: info.local ? preset : 'https://api.example.com/v1', value: conn.baseUrl,
        onchange: () => { prefs.setConnection(kind, { baseUrl: baseUrl.value.trim() }); show('providers'); },
      }) as HTMLInputElement;
      const origin = win.location.origin;
      const endpoint =
        kind === 'openrouter' ? h('div', { class: 'tos-field' },
          h('label', { for: 'tos-region' }, t('providers/region')), region,
          h('p', { class: 'tos-muted' }, t('providers/region-hint')))
        : kind === 'venice' ? h('p', { class: 'tos-muted' }, t('providers/venice-hint'))
        : info.local ? h('div', { class: 'tos-field' },
          h('label', { for: 'tos-base-url' }, t('providers/server-address')), baseUrl,
          h('p', { class: 'tos-muted' }, kind === 'ollama'
            ? t('providers/ollama-hint', { origin, address: preset })
            : t('providers/lmstudio-hint', { address: preset })))
        : h('div', { class: 'tos-field' },
          h('label', { for: 'tos-base-url' }, t('providers/base-url')), baseUrl,
          h('p', { class: 'tos-muted' }, t('providers/custom-hint')));

      const remember = h('input', { id: 'tos-remember', type: 'checkbox', checked: desk.rememberKey, onchange: () => {
        prefs.writeDesktop({ rememberKey: remember.checked });
        say(remember.checked ? t('providers/remembered') : t('providers/session-only'), 'ok');
      } }) as HTMLInputElement;

      const overview = h('div', { class: 'tos-overview' });
      function renderOverview() {
        const active = prefs.active();
        overview.replaceChildren(h('table', { class: 'tos-table' },
          h('thead', {}, h('tr', {}, h('th', {}, t('providers/column-provider')), h('th', {}, t('providers/column-key')), h('th', {}, t('providers/column-model')))),
          h('tbody', {}, ...(Object.keys(PROVIDER_KINDS) as ProviderKind[]).map(k => {
            const c = prefs.connection(k);
            return h('tr', { class: k === active ? 'is-active' : '', 'data-provider': k },
              h('td', {}, providerLabel(k), k === active ? h('span', { class: 'tos-badge-soft' }, t('providers/badge-in-use')) : null),
              h('td', {}, PROVIDER_KINDS[k].needsKey ? (c.apiKey ? t('providers/key-present') : '—') : t('providers/key-not-needed')),
              h('td', {}, c.model ? h('code', {}, c.model) : '—'));
          }))));
      }
      renderOverview();

      const host = hostOf(kind, conn.baseUrl);
      put(
        h('h2', {}, t('providers/title')),
        h('p', { class: 'tos-muted' }, t('providers/lead')),
        h('label', { class: 'tos-field', for: 'tos-provider' }, h('span', {}, t('providers/in-use')), provider),
        info.needsKey && h('div', { class: 'tos-field' },
          h('label', { for: 'tos-key' }, t('providers/key-label', { provider: label })),
          h('div', { class: 'tos-row' }, key, reveal),
          kind === 'openrouter' && h('p', { class: 'tos-muted' }, t('providers/openrouter-hint'))),
        info.needsKey && h('div', { class: 'tos-row' }, save, check, forget),
        !info.needsKey && h('div', { class: 'tos-row' }, check),
        endpoint,
        h('label', { class: 'tos-check' }, remember, h('span', {}, t('providers/remember'))),
        status,
        host && h('p', { class: 'tos-note' }, info.needsKey
          ? t('providers/requests-key', { host })
          : t('providers/requests-local', { host })),
        h('h3', {}, t('providers/yours')),
        overview,
      );
    }

    // ── models ─────────────────────────────────────────────────────────────
    /** One loaded catalogue per provider and address, kept while the window is open. */
    const catalogues = new Map<string, { rows: ModelRow[] | null, error: string }>();
    function renderModel() {
      const kind = prefs.active(), conn = prefs.connection(kind);
      const cacheKey = `${kind} ${kind === 'openrouter' ? regionOf(conn.baseUrl) : conn.baseUrl}`;
      const entry = catalogues.get(cacheKey) ?? { rows: null, error: '' };
      catalogues.set(cacheKey, entry);
      const chosen = h('p', { class: 'tos-chosen' });
      const favs = h('div', { class: 'tos-row tos-wrap' });
      const refresh = () => {
        const active = prefs.active(), c = prefs.connection(active);
        chosen.replaceChildren(t('models/in-use'), h('strong', {}, providerLabel(active)), ' · ', h('code', {}, c.model || t('models/none-yet')));
        const list = prefs.favourites();
        favs.replaceChildren(...(list.length ? list.map(f => h('button', {
          type: 'button', class: `tos-chip${f.kind === active && f.model === c.model ? ' is-chosen' : ''}`, 'data-favourite': `${f.kind}:${f.model}`,
          title: t('models/use-favourite', { model: f.model, provider: providerLabel(f.kind) }),
          onclick: () => { prefs.use(f.kind, f.model); show('model'); },
        }, f.model, h('span', { class: 'tos-chip-provider' }, providerLabel(f.kind)))) : [h('p', { class: 'tos-muted' }, t('models/no-favourites'))]));
      };
      refresh();
      const pick = (id: string) => { prefs.setConnection(kind, { model: id }); refresh(); renderList(); };

      const search = h('input', { id: 'tos-model-search', type: 'search', placeholder: t('models/search'), spellcheck: 'false', autocomplete: 'off', oninput: () => renderList() }) as HTMLInputElement;
      const toolsOnly = h('input', { type: 'checkbox', checked: true, onchange: () => renderList() }) as HTMLInputElement;
      const list = h('div', { class: 'tos-models', role: 'list', 'aria-label': t('models/list') });
      const note = h('p', { class: 'tos-muted', role: 'status' });
      const listed = PROVIDER_KINDS[kind].local || kind === 'custom';

      function renderList() {
        const query = search.value.trim().toLowerCase();
        const model = prefs.connection(kind).model;
        list.replaceChildren();
        const rows = (entry.rows ?? []).filter(m => (!toolsOnly.checked || m.tools) && (!query || m.id.toLowerCase().includes(query) || m.name.toLowerCase().includes(query)));
        rows.sort((a, b) => Number(RECOMMENDED_MODELS.includes(b.id)) - Number(RECOMMENDED_MODELS.includes(a.id)) || a.name.localeCompare(b.name));
        for (const m of rows.slice(0, LIST_LIMIT)) {
          const meta = [m.context ? t('models/context', { tokens: tokens(m.context) }) : '', m.prompt !== undefined ? t('models/price', { prompt: money(m.prompt), completion: money(m.completion) }) : '', m.tools ? t('models/tools') : ''].filter(Boolean).join(' · ');
          const starred = prefs.isFavourite(kind, m.id);
          list.append(h('div', { class: 'tos-model-row', role: 'listitem' },
            h('button', {
              type: 'button', class: `tos-model${m.id === model ? ' is-chosen' : ''}`, 'aria-pressed': String(m.id === model),
              'data-model': m.id, onclick: () => pick(m.id),
            }, h('span', { class: 'tos-model-name' }, m.name,
              RECOMMENDED_MODELS.includes(m.id) && kind === 'openrouter' ? h('span', { class: 'tos-badge-soft' }, t('models/recommended')) : null,
              m.privacy ? h('span', { class: `tos-badge-soft${m.privacy === 'private' ? '' : ' is-muted'}` }, privacyLabel(m.privacy)) : null),
            h('code', {}, m.id), meta ? h('span', { class: 'tos-muted' }, meta) : null),
            h('button', {
              type: 'button', class: `tos-star${starred ? ' is-on' : ''}`, 'aria-pressed': String(starred), 'data-star': m.id,
              'aria-label': starred ? t('models/unstar', { model: m.name }) : t('models/star', { model: m.name }), title: starred ? t('models/unstar-title') : t('models/star-title'),
              onclick: () => { prefs.toggleFavourite(kind, m.id); refresh(); renderList(); },
            }, starred ? '★' : '☆')));
        }
        if (entry.error) note.textContent = t('models/list-failed', { detail: entry.error });
        else if (!entry.rows) note.textContent = listed ? t('models/load-hint') : t('models/loading');
        else note.textContent = rows.length > LIST_LIMIT ? t('models/match-limited', { count: rows.length, limit: LIST_LIMIT }) : t('models/match', { count: rows.length });
        if (query && !rows.some(m => m.id.toLowerCase() === query)) {
          const id = search.value.trim();
          list.prepend(h('div', { class: 'tos-model-row' }, h('button', { type: 'button', class: 'tos-model', onclick: () => pick(id) }, h('span', { class: 'tos-model-name' }, t('models/use-id')), h('code', {}, id))));
        }
      }

      async function load() {
        entry.error = ''; note.textContent = t('models/loading');
        try {
          if (kind === 'openrouter') entry.rows = await openRouterModels(regionOf(conn.baseUrl) || OPENROUTER, lifetime.signal);
          else if (kind === 'venice') entry.rows = await veniceModels(lifetime.signal);
          else {
            const s = toAiSettings(kind, conn);
            const r = await probeProvider({ provider: s.provider, baseUrl: s.baseUrl, apiKey: s.apiKey });
            if (!r.ok) throw new Error(r.error);
            entry.rows = r.models.map(id => ({ id, name: id, tools: true }));
          }
        } catch (error: any) { if (error?.name === 'AbortError') return; entry.error = String(error?.message ?? error); }
        if (current === 'model' && prefs.active() === kind) renderList();
      }

      put(
        h('h2', {}, t('models/title')),
        h('p', { class: 'tos-muted' }, t('models/lead')),
        chosen,
        h('div', { class: 'tos-field' }, h('span', {}, t('models/yours')), favs),
        h('label', { class: 'tos-field', for: 'tos-model-search' }, h('span', {}, t('models/search-label', { provider: providerLabel(kind) })), search),
        h('label', { class: 'tos-check' }, toolsOnly, h('span', {}, t('models/tools-only'))),
        note, list,
        listed && h('div', { class: 'tos-row' }, h('button', { type: 'button', class: 'tos-btn', onclick: load }, t('models/load'))),
      );
      if (!listed && !entry.rows && !entry.error) void load(); else renderList();
    }

    // ── web access ─────────────────────────────────────────────────────────
    function renderWeb() {
      const status = h('p', { class: 'tos-settings-status', role: 'status' });
      const say = (text: string, tone: 'ok' | 'fail' | 'muted' = 'muted') => { status.textContent = text; status.dataset.tone = tone; };
      const stored = prefs.desktop().webReader;
      const address = h('input', {
        id: 'tos-web-reader', type: 'url', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off',
        placeholder: WEB_READER_EXAMPLE, value: stored, dir: 'ltr',
        onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } },
      }) as HTMLInputElement;
      /** The address in the field, held to what a reader address may be; `null` (and a refusal said) when it is not one. */
      function chosen(): string | null {
        const value = webReaderAddress(address.value);
        if (value === null || value === '') { say(t('web/invalid', { address: WEB_READER_EXAMPLE }), 'fail'); return null; }
        return value;
      }
      function save() {
        const value = chosen();
        if (value === null) return;
        address.value = value;
        prefs.writeDesktop({ webReader: value });
        say(t('web/saved'), 'ok');
      }
      async function test() {
        const value = chosen();
        if (value === null) return;
        // a public page reaching this computer needs the browser's leave: say so before it asks, and wait for the person
        const access = await localNetworkAccess(value, { origin: win.location.origin, permissions: win.navigator.permissions });
        if (access === 'denied') { say(t('web/local-denied'), 'fail'); return; }
        const asking = access === 'prompt' || access === 'unknown';
        say(access === 'prompt' ? t('web/local-ask') : t('web/testing'));
        const answer = await testWebReader(value, asking ? { timeoutMs: 90_000 } : {});
        if (answer.ok) say(t('web/works'), 'ok');
        else say(asking ? t('web/no-answer-local', { detail: answer.detail }) : t('web/no-answer', { detail: answer.detail }), 'fail');
      }
      put(
        h('h2', {}, t('web/title')),
        h('p', { class: 'tos-muted' }, t('web/lead', { address: WEB_READER_EXAMPLE })),
        h('div', { class: 'tos-field' }, h('label', { for: 'tos-web-reader' }, t('web/address')), address),
        h('div', { class: 'tos-row tos-wrap' },
          h('button', { type: 'button', class: 'tos-btn primary', onclick: save }, t('web/save')),
          h('button', { type: 'button', class: 'tos-btn', onclick: () => { void test(); } }, t('web/test')),
          h('button', { type: 'button', class: 'tos-btn', onclick: () => { address.value = ''; prefs.writeDesktop({ webReader: '' }); say(t('web/removed'), 'ok'); } }, t('web/remove'))),
        status,
        h('p', { class: 'tos-muted' }, t('web/privacy')),
      );
      if (stored) say(t('web/in-use', { address: stored })); else say(t('web/none'));
    }

    // ── background work ────────────────────────────────────────────────────
    function renderJobs() {
      const status = h('p', { class: 'tos-settings-status', role: 'status' });
      const say = (text: string, tone: 'ok' | 'fail' | 'muted' = 'muted') => { status.textContent = text; status.dataset.tone = tone; };
      const stored = prefs.desktop().jobQueue;
      const address = h('input', {
        id: 'tos-job-queue', type: 'url', inputmode: 'url', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off',
        placeholder: JOB_QUEUE_EXAMPLE, value: stored, dir: 'ltr',
        onkeydown: (e: KeyboardEvent) => { if (e.key === 'Enter') { e.preventDefault(); save(); } },
      }) as HTMLInputElement;
      /** The address in the field, held to what a job host address may be; `null` (and a refusal said) when it is not one. */
      function chosen(): string | null {
        const value = jobQueueAddress(address.value);
        if (value === null || value === '') { say(t('jobhost/invalid', { address: JOB_QUEUE_EXAMPLE }), 'fail'); return null; }
        return value;
      }
      function save() {
        const value = chosen();
        if (value === null) return;
        address.value = value;
        prefs.writeDesktop({ jobQueue: value });
        say(t('jobhost/saved'), 'ok');
      }
      async function test() {
        const value = chosen();
        if (value === null) return;
        // a public page reaching this computer needs the browser's leave: say so before it asks, and wait for the person
        const access = await localNetworkAccess(value, { origin: win.location.origin, permissions: win.navigator.permissions });
        if (access === 'denied') { say(t('jobhost/local-denied'), 'fail'); return; }
        const asking = access === 'prompt' || access === 'unknown';
        say(access === 'prompt' ? t('jobhost/local-ask') : t('jobhost/testing'));
        const answer = await testJobQueue(value, asking ? { timeoutMs: 90_000 } : {});
        if (answer.ok) say(t('jobhost/works'), 'ok');
        else say(asking ? t('jobhost/no-answer-local', { detail: answer.detail }) : t('jobhost/no-answer', { detail: answer.detail }), 'fail');
      }
      put(
        h('h2', {}, t('jobhost/title')),
        h('p', { class: 'tos-muted' }, t('jobhost/lead', { address: JOB_QUEUE_EXAMPLE })),
        h('div', { class: 'tos-field' }, h('label', { for: 'tos-job-queue' }, t('jobhost/address')), address),
        h('div', { class: 'tos-row tos-wrap' },
          h('button', { type: 'button', class: 'tos-btn primary', onclick: save }, t('jobhost/save')),
          h('button', { type: 'button', class: 'tos-btn', onclick: () => { void test(); } }, t('jobhost/test')),
          h('button', { type: 'button', class: 'tos-btn', onclick: () => { address.value = ''; prefs.writeDesktop({ jobQueue: '' }); say(t('jobhost/removed'), 'ok'); } }, t('jobhost/remove'))),
        status,
        h('p', { class: 'tos-muted' }, t('jobhost/privacy')),
      );
      if (stored) say(t('jobhost/in-use', { address: stored })); else say(t('jobhost/none'));
    }

    function renderPrivacy() {
      const status = h('p', { class: 'tos-settings-status', role: 'status' });
      // Forget everything resets the preferences, which redraws this section: the status said after it is the one now shown
      const done = (text: string) => { const live = (pane.querySelector('.tos-settings-status[role="status"]') as HTMLElement | null) ?? status; live.textContent = text; live.dataset.tone = 'ok'; };
      let armed = false, timer = 0;
      const everything = h('button', { type: 'button', class: 'tos-btn danger', onclick: () => {
        if (!armed) { armed = true; everything.textContent = t('privacy/confirm'); timer = win.setTimeout(() => { armed = false; everything.textContent = t('privacy/forget-everything'); }, 4000); return; }
        win.clearTimeout(timer); armed = false; everything.textContent = t('privacy/forget-everything');
        prefs.forgetEverything(); done(t('privacy/everything-removed'));
        // the background work this browser keeps goes too (the twin's store), said once it is gone
        void backgroundWork.forget().then((removed) => { if (removed) done(`${t('privacy/everything-removed')} ${t('jobhost/forgotten')}`); }, () => {});
      } }, t('privacy/forget-everything'));
      put(
        h('h2', {}, t('privacy/title')),
        h('ul', { class: 'tos-facts' },
          h('li', {}, t('privacy/fact-storage')),
          h('li', {}, t('privacy/fact-header')),
          h('li', {}, t('privacy/fact-frames')),
          h('li', {}, t('privacy/fact-shared')),
          h('li', {}, t('jobhost/privacy-fact'))),
        h('div', { class: 'tos-row tos-wrap' },
          h('button', { type: 'button', class: 'tos-btn', onclick: () => { for (const k of Object.keys(PROVIDER_KINDS) as ProviderKind[]) prefs.forgetKey(k); done(t('privacy/keys-removed')); } }, t('privacy/forget-keys')),
          h('button', { type: 'button', class: 'tos-btn', onclick: () => { prefs.chat.clear(); prefs.use(prefs.active(), undefined, 'chat'); done(t('privacy/chat-cleared')); } }, t('privacy/clear-chat')),
          everything),
        status,
      );
    }

    const unsubscribe = prefs.subscribe((what, source) => {
      // a change made elsewhere (the dock's theme switch, the assistant window) shows here
      if (source === 'settings') return;
      if (source === 'reset' || (what === 'desktop' ? current === 'web' || current === 'jobs' : current === 'providers' || current === 'model')) show(current);
    });
    show(current);
    return () => { unsubscribe(); lifetime.abort(); pane.replaceChildren(); };
  };
}
