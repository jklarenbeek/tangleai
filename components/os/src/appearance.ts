/**
 * Appearance is a host section of Settings. The host owns the preference
 * record and applies each change to its desktop. The section needs no
 * storage, account, application catalogue or navigation authority.
 */
import { format } from './messages.ts';
import { THEME_KITS, composeTheme, type ThemeCustom } from './themes.ts';
import { PATTERNS, patternBackground } from './wallpaper.ts';
import { appearanceMessagesEn, appearanceMessagesNl, type AppearanceMessageKey } from './appearance-messages.ts';

export { appearanceMessagesEn, appearanceMessagesNl, type AppearanceMessageKey };

export type Appearance = { scheme: 'system' | 'light' | 'dark', kit: string, custom: ThemeCustom };
type Translate = (key: AppearanceMessageKey, params?: Record<string, string | number>) => string;

export type AppearanceOptions = {
  /** The current preferences, including edits made elsewhere in the desktop. */
  read: () => Appearance;
  /** Merge synchronously and apply the result. A custom patch replaces the entire custom object. */
  write: (patch: Partial<Appearance>) => void;
  /** The scheme the host is showing now, for the previews. Defaults to the choice or the system scheme. */
  effectiveScheme?: () => 'light' | 'dark';
  /** Notify on changes such as a dock switch. Return the function that unsubscribes. */
  subscribe?: (refresh: () => void) => () => void;
  /** The built-in catalogues are English and Dutch. A host translator takes precedence. */
  locale?: string;
  translate?: Translate;
  /** A host may place its language choice just after the scheme controls. */
  languagePicker?: (doc: Document) => Node;
  /** Offer the dock reset only when the host can do it. */
  resetDock?: () => boolean;
  /** A random number in [0, 1) for the wallpaper shuffle. */
  random?: () => number;
};

const ACCENT_SWATCHES = ['#0a6d67', '#2d6959', '#b81c5c', '#1f5fa8', '#1b6a85', '#6d28d9', '#9a4708', '#334155'];
const hex = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const object = (raw: unknown): Record<string, unknown> =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string, unknown> : {};
const isScheme = (s: unknown): s is Appearance['scheme'] => s === 'system' || s === 'light' || s === 'dark';
const isKit = (id: unknown): id is string => THEME_KITS.some(k => k.id === id);

function cleanCustom(value: unknown): ThemeCustom {
  const raw = object(value), c: ThemeCustom = {};
  if (hex(raw.accent)) c.accent = raw.accent;
  if (hex(raw.knot)) c.knot = raw.knot;
  if (typeof raw.pattern === 'string' && Object.hasOwn(PATTERNS, raw.pattern)) c.pattern = raw.pattern;
  if (typeof raw.seed === 'number' && Number.isInteger(raw.seed) && raw.seed >= 0 && raw.seed < 2 ** 31) c.seed = raw.seed;
  if (typeof raw.density === 'number' && raw.density >= 0.3 && raw.density <= 2) c.density = raw.density;
  if (typeof raw.glass === 'number' && raw.glass >= 0 && raw.glass <= 1) c.glass = raw.glass;
  if (raw.corners === 'sharp' || raw.corners === 'soft' || raw.corners === 'round') c.corners = raw.corners;
  if (raw.spacing === 'compact' || raw.spacing === 'comfortable') c.spacing = raw.spacing;
  return c;
}

/** Read the appearance fields alone from a stored record, ignoring unknown values. */
export function cleanAppearance(value?: unknown): Appearance {
  const raw = object(value);
  return {
    scheme: isScheme(raw.scheme) ? raw.scheme : 'system',
    kit: isKit(raw.kit) ? raw.kit : THEME_KITS[0].id,
    custom: cleanCustom(raw.custom),
  };
}

/** A file may change the scheme only if it names a known choice. */
function imported(value: unknown): Partial<Appearance> | null {
  const raw = object(value);
  if (raw.$tangletheme !== '0.1' || !isKit(raw.kit)) return null;
  return { kit: raw.kit, custom: cleanCustom(raw.custom), ...(isScheme(raw.scheme) ? { scheme: raw.scheme } : {}) };
}

type Child = Node | string | null | undefined | false;
type Props = Record<string, string | boolean | (() => void)>;

/** The mount of a SettingsSection. Call the returned disposer before reusing its pane. */
export function appearanceMount(options: AppearanceOptions): (pane: HTMLElement) => () => void {
  const catalogue = options.locale?.split('-')[0] === 'nl' ? appearanceMessagesNl : appearanceMessagesEn;
  const t: Translate = options.translate ?? ((key, params) => format(catalogue[key], params));
  return pane => {
    const doc = pane.ownerDocument, win = doc.defaultView!;
    const h = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]) => {
      const element = doc.createElement(tag);
      for (const [key, value] of Object.entries(props)) {
        if (typeof value === 'function') element.addEventListener(key.slice(2), value);
        else if (value !== false) element.setAttribute(key, value === true ? '' : value);
      }
      for (const child of children) if (child) element.append(child);
      return element;
    };
    const read = () => cleanAppearance(options.read());
    let writing = false, disposed = false, revision = 0;
    function write(patch: Partial<Appearance>, redraw = true) {
      if (disposed) return;
      writing = true;
      try { options.write(patch); } finally { writing = false; }
      if (redraw) render();
    }

    function render() {
      if (disposed || writing) return;
      const frame = ++revision;
      const desk = read(), custom = desk.custom;
      const scheme = options.effectiveScheme?.() ?? (desk.scheme === 'system'
        ? win.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        : desk.scheme);
      // A slider keeps the pointer across edits. Always patch the current values.
      const setCustom = (patch: ThemeCustom, redraw = true) => write({ custom: cleanCustom({ ...read().custom, ...patch }) }, redraw);
      const put = (...items: Child[]) => {
        pane.replaceChildren();
        for (const item of items) if (item) pane.append(item);
      };
      /** A theme kit's name and line in the desktop's language (a kit a host adds keeps its own). */
      const kitText: Record<string, [string, string]> = {
        loom: [t('appearance/kit-loom'), t('appearance/kit-loom-about')],
        topograph: [t('appearance/kit-topograph'), t('appearance/kit-topograph-about')],
        risograph: [t('appearance/kit-risograph'), t('appearance/kit-risograph-about')],
        cyanotype: [t('appearance/kit-cyanotype'), t('appearance/kit-cyanotype-about')],
        tide: [t('appearance/kit-tide'), t('appearance/kit-tide-about')],
      };
      const patternNames = {
        weave: t('appearance/pattern-weave'), contours: t('appearance/pattern-contours'), halftone: t('appearance/pattern-halftone'),
        sunprint: t('appearance/pattern-sunprint'), moire: t('appearance/pattern-moire'),
      };
      const composed = composeTheme(desk.kit, scheme, custom);
      const preview = (kitId: string, extra: ThemeCustom = {}) => {
        const sample = h('span', { class: 'tos-preview', 'aria-hidden': 'true' });
        // A host can forbid inline style attributes. Set only the CSS property we own.
        sample.style.background = patternBackground(composeTheme(kitId, scheme, { ...extra, density: 0.8 }).tokens) ?? 'none';
        return sample;
      };
      const choices = <T extends string>(name: string, legend: string, options: [T, string][], value: T, onPick: (v: T) => void) =>
        h('fieldset', { class: 'tos-choices' }, h('legend', {}, legend),
          ...options.map(([v, label]) => h('label', { class: 'tos-choice' },
            h('input', { type: 'radio', name, value: v, checked: v === value, onchange: () => onPick(v) }), h('span', {}, label))));
      const slider = (label: string, min: number, max: number, step: number, value: number, onInput: (v: number) => void) => {
        const input = h('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(value) });
        input.addEventListener('input', () => onInput(Number(input.value)));
        return h('label', { class: 'tos-field tos-slider' }, h('span', {}, label), input);
      };

      // the kits, each previewed with its own wallpaper in the current scheme
      const gallery = h('div', { class: 'tos-kits', role: 'radiogroup', 'aria-label': t('appearance/theme') },
        ...THEME_KITS.map(kit => h('button', {
          type: 'button', role: 'radio', class: 'tos-kit', 'aria-checked': String(kit.id === desk.kit), 'data-kit': kit.id,
          onclick: () => write({ kit: kit.id, custom: {} }),
        }, preview(kit.id), h('span', { class: 'tos-kit-name' }, kitText[kit.id]?.[0] ?? kit.name), h('span', { class: 'tos-kit-text' }, kitText[kit.id]?.[1] ?? kit.description))));

      const accentPicker = h('input', { type: 'color', value: custom.accent ?? composed.tokens['--accent'].slice(0, 7), 'aria-label': t('appearance/accent-colour') });
      accentPicker.addEventListener('input', () => setCustom({ accent: accentPicker.value }, false));
      accentPicker.addEventListener('change', render);
      const knotPicker = h('input', { type: 'color', value: custom.knot ?? composed.tokens['--os-knot'], 'aria-label': t('appearance/knot-colour') });
      knotPicker.addEventListener('input', () => setCustom({ knot: knotPicker.value }, false));
      knotPicker.addEventListener('change', render);
      const accents = h('div', { class: 'tos-field' }, h('span', {}, t('appearance/accent')),
        h('div', { class: 'tos-swatches' },
          ...ACCENT_SWATCHES.map(colour => {
            const swatch = h('button', { type: 'button', class: 'tos-swatch-btn', 'aria-label': colour, 'aria-pressed': String(custom.accent === colour), onclick: () => setCustom({ accent: colour }) });
            swatch.style.backgroundColor = colour;
            return swatch;
          }),
          accentPicker,
          custom.accent && h('button', { type: 'button', class: 'tos-link', onclick: () => setCustom({ accent: undefined }) }, t('appearance/theme-own'))));
      const knot = h('div', { class: 'tos-field' }, h('span', {}, t('appearance/highlights')), h('div', { class: 'tos-swatches' }, knotPicker,
        custom.knot && h('button', { type: 'button', class: 'tos-link', onclick: () => setCustom({ knot: undefined }) }, t('appearance/theme-own'))));

      const kit = THEME_KITS.find(k => k.id === desk.kit)!;
      const pattern = custom.pattern ?? kit.pattern;
      const patterns = h('div', { class: 'tos-field' }, h('span', {}, t('appearance/wallpaper')),
        h('div', { class: 'tos-patterns', role: 'radiogroup', 'aria-label': t('appearance/wallpaper-pattern') },
          ...Object.entries(patternNames).map(([id, label]) => h('button', {
            type: 'button', role: 'radio', class: 'tos-pattern', 'aria-checked': String(id === pattern),
            onclick: () => setCustom({ pattern: id }),
          }, preview(desk.kit, { ...custom, pattern: id }), h('span', {}, label)))),
        h('div', { class: 'tos-row' },
          h('button', { type: 'button', class: 'tos-btn', onclick: () => setCustom({ seed: Math.floor((options.random ?? win.Math.random)() * 2 ** 31) }) }, t('appearance/shuffle')),
          h('span', { class: 'tos-muted' }, t('appearance/pattern-number', { number: custom.seed ?? 7 }))));
      const { shape } = kit;

      // Only appearance values may leave the host. Read again for changes
      // made by a slider or colour picker since this pane was last drawn.
      const status = h('p', { class: 'tos-muted', role: 'status' });
      const exportTheme = () => {
        const { kit, custom, scheme } = read();
        const text = JSON.stringify({ $tangletheme: '0.1', kit, custom, scheme }, null, 2);
        const url = win.URL.createObjectURL(new win.Blob([text], { type: 'application/json' }));
        const link = h('a', { href: url, download: `tangle-theme-${kit}.json` });
        try { doc.body.append(link); link.click(); }
        finally { link.remove(); win.setTimeout(() => win.URL.revokeObjectURL(url), 0); }
        status.textContent = t('appearance/exported');
      };
      const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
      file.addEventListener('change', async () => {
        const picked = file.files?.[0];
        if (!picked) return;
        file.value = '';
        try {
          const patch = imported(JSON.parse(await picked.text()));
          if (disposed || revision !== frame) return;
          if (!patch) throw new Error(t('appearance/not-a-theme'));
          write(patch);
        } catch (error) {
          if (!disposed && revision === frame)
            status.textContent = t('appearance/import-failed', { detail: error instanceof Error ? error.message : String(error) });
        }
      });

      put(
        h('h2', {}, t('appearance/title')),
        choices<Appearance['scheme']>('tos-scheme', t('appearance/mode'), [['system', t('appearance/mode-system')], ['light', t('appearance/mode-light')], ['dark', t('appearance/mode-dark')]], desk.scheme, scheme => write({ scheme })),
        options.languagePicker?.(doc),
        h('h3', {}, t('appearance/theme')), gallery,
        h('h3', {}, t('appearance/make-yours')),
        accents, knot, patterns,
        slider(t('appearance/density'), 0.3, 2, 0.1, custom.density ?? 1, (v) => setCustom({ density: v }, false)),
        slider(t('appearance/glass'), 0, 1, 0.05, custom.glass ?? shape.glass, (v) => setCustom({ glass: v }, false)),
        choices('tos-corners', t('appearance/corners'), [['sharp', t('appearance/corners-sharp')], ['soft', t('appearance/corners-soft')], ['round', t('appearance/corners-round')]], custom.corners ?? shape.corners, (v) => setCustom({ corners: v })),
        choices('tos-spacing', t('appearance/spacing'), [['compact', t('appearance/spacing-compact')], ['comfortable', t('appearance/spacing-comfortable')]], custom.spacing ?? shape.spacing, (v) => setCustom({ spacing: v })),
        h('div', { class: 'tos-row' },
          h('button', { type: 'button', class: 'tos-btn', onclick: exportTheme }, t('appearance/export')),
          h('button', { type: 'button', class: 'tos-btn', onclick: () => file.click() }, t('appearance/import')),
          h('button', { type: 'button', class: 'tos-btn', onclick: () => write({ custom: {} }) }, t('appearance/reset'))),
        file, status,
        options.resetDock && h('h3', {}, t('appearance/dock')),
        options.resetDock && h('p', { class: 'tos-muted' }, t('appearance/dock-note')),
        // an empty layout is the default: every icon is placed again as its manifest says
        options.resetDock && h('div', { class: 'tos-row' }, h('button', { type: 'button', class: 'tos-btn', id: 'tos-dock-reset', onclick: () => {
          status.textContent = options.resetDock!() ? t('appearance/dock-reset-done') : t('appearance/dock-reset-failed');
        } }, t('appearance/dock-reset'))),
      );
    }

    render();
    const unsubscribe = options.subscribe?.(render);
    return () => {
      if (disposed) return;
      disposed = true;
      unsubscribe?.();
      pane.replaceChildren();
    };
  };
}
