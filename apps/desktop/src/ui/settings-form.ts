/**
 * The settings inputs, generated from the settings schema by Jaren's forms
 * (`buildFormModel` → `buildFormViewModel` → `createFormRenderer`), as plain
 * vnodes the view model splices in like every other page.
 *
 * The wire contract's `SETTINGS_SCHEMA` stays as it is (the contract gate
 * diffs it against a frozen release); the form reads a copy of it with what
 * only the form needs: the profile left out (the profile group above the form
 * draws it, with its preview), and the three credentials marked `writeOnly`, so
 * no renderer ever shows a stored key back. Every word comes from the desktop's
 * catalogue through the model's translation hook, so the model is built once
 * per language; validation messages come from Jaren's own pack for it.
 */
import { buildFormModel, buildFormViewModel } from '@jarenjs/forms';
import { createFormRenderer } from '@jarenjs/app';
import { compileMessageCatalog } from '@jarenjs/core/message';
import { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, zhTW } from '@jarenjs/locales';
import { SETTINGS_SCHEMA } from '../contract.ts';
import { desktopLanguage, t } from './i18n.ts';
import type { DesktopMessageKey } from './messages.ts';
import { SETTINGS_FORM_NAMES } from './actions.ts';

const { profile: _profile, ...wire } = SETTINGS_SCHEMA.properties;
const secret = (schema: object) => ({ ...schema, writeOnly: true });

/** The settings schema as the form reads it. */
export const SETTINGS_FORM_SCHEMA = {
  type: 'object',
  properties: {
    ...wire,
    chat: { ...wire.chat, properties: { ...wire.chat.properties, apiKey: secret(wire.chat.properties.apiKey) } },
    embed: { ...wire.embed, properties: { ...wire.embed.properties, apiKey: secret(wire.embed.properties.apiKey) } },
    browser: { ...wire.browser, properties: { ...wire.browser.properties, token: secret(wire.browser.properties.token) } },
  },
} as const;

/** Each field's words, by data pointer: its label, help line and placeholder. */
const WORDS: Record<string, { label?: DesktopMessageKey, description?: DesktopMessageKey, placeholder?: DesktopMessageKey | { text: string } }> = {
  '/folder': { label: 'settings/folder', description: 'settings/folder-hint', placeholder: 'settings/path-placeholder' },
  '/chat': { label: 'settings/chat-model', description: 'settings/chat-hint' },
  '/chat/provider': { label: 'settings/provider' },
  '/chat/baseUrl': { label: 'settings/base-url', placeholder: { text: 'http://localhost:11434' } },
  '/chat/model': { label: 'settings/model', placeholder: { text: 'qwen3.8:27b' } },
  '/chat/apiKey': { label: 'settings/api-key' },
  '/chat/maxTokens': { label: 'settings/max-tokens', placeholder: 'settings/max-tokens-default' },
  '/chat/maxTokensField': { label: 'settings/max-field' },
  '/embed': { label: 'settings/embeddings', description: 'settings/embed-hint' },
  '/embed/provider': { label: 'settings/provider' },
  '/embed/baseUrl': { label: 'settings/base-url', placeholder: { text: 'http://localhost:11434' } },
  '/embed/model': { label: 'settings/model', placeholder: { text: 'nomic-embed-text' } },
  '/embed/apiKey': { label: 'settings/api-key' },
  '/documents': { label: 'settings/corpus', description: 'settings/corpus-hint' },
  '/documents/chunker': { label: 'settings/chunker' },
  '/documents/maxTokens': { label: 'settings/max-chunk', placeholder: { text: '450' } },
  '/documents/overlapTokens': { label: 'settings/overlap', placeholder: { text: '48' } },
  '/browser': { label: 'settings/fallback', description: 'settings/fallback-hint' },
  '/browser/mode': { label: 'settings/mode' },
  '/browser/endpoint': { label: 'settings/endpoint', placeholder: { text: 'http://127.0.0.1:4720' } },
  '/browser/token': { label: 'settings/renderer-token' },
  '/browser/allowUnsafeLocal': { label: 'settings/unsafe-local' },
  '/search': { label: 'settings/discovery' },
  '/search/searxngUrl': { label: 'settings/searxng', placeholder: { text: 'http://127.0.0.1:8080' } },
};

/** The model's translation hook: `<pointer>#label`, `#description`, `#placeholder`; the root has no title. */
function translate(id: string, fallback: string | undefined): string | undefined {
  const at = id.lastIndexOf('#');
  const pointer = id.slice(0, at), role = id.slice(at + 1);
  if (pointer === '' && role === 'label') return '';
  const words = WORDS[pointer];
  const word = role === 'label' ? words?.label : role === 'description' ? words?.description : role === 'placeholder' ? words?.placeholder : undefined;
  if (word === undefined) return fallback;
  return typeof word === 'string' ? t(word).trim() : word.text;
}

/** Jaren's pack for each desktop language: the validation messages and the form's own words. */
const JAREN_PACKS: Record<string, Record<string, unknown>> = { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, 'zh-TW': zhTW };

/** One language's form: its model, its compiled Jaren catalogue and its renderer (which keeps unchanged subtrees' references). */
interface LanguageForm { model: any, catalog: any, render: (tree: any, context?: any) => any }
const forms = new Map<string, LanguageForm>();

/** The three credentials: their stored-slot name and their clear action. */
const SECRETS: Record<string, { slot: 'chatKey' | 'embedKey' | 'browserToken', clear: string }> = {
  '/chat/apiKey': { slot: 'chatKey', clear: 'settings/clear-chat-key' },
  '/embed/apiKey': { slot: 'embedKey', clear: 'settings/clear-embed-key' },
  '/browser/token': { slot: 'browserToken', clear: 'settings/clear-browser-token' },
};

function formFor(language: string): LanguageForm {
  const known = forms.get(language);
  if (known !== undefined) return known;
  const pack = JAREN_PACKS[language];
  const catalog = pack === undefined ? undefined : compileMessageCatalog(pack as any);
  const render = createFormRenderer({
    classPrefix: 'sf',
    ...(catalog === undefined ? {} : { messages: catalog }),
    actions: SETTINGS_FORM_NAMES,
    noneLabel: t('settings/none'),
    labels: {
      secretConfigured: t('settings/secret-configured'),
      secretMissing: t('settings/secret-missing'),
      secretClear: t('settings/secret-clear').trim(),
      configured: t('settings/configured'),
      notConfigured: t('settings/not-configured'),
    },
    // the clear checkbox is the desktop's own: it marks the slot for removal on the next save
    bind: (node: any, kind: string) => kind === 'clear' && SECRETS[node.pointer] !== undefined
      ? { action: SECRETS[node.pointer].clear, event: ['checked'] }
      : undefined,
    secret: (node: any, settings: any) => {
      const known = SECRETS[node.pointer];
      if (known === undefined) return undefined;
      return {
        configured: settings.draft?.slots?.[known.slot] === true,
        clearing: settings.clear?.[known.slot] === true,
        epoch: settings.saveCount,
      };
    },
  } as any);
  const made = { model: buildFormModel(SETTINGS_FORM_SCHEMA, { t: translate }), catalog, render };
  forms.set(language, made);
  return made;
}

/** The settings inputs for the current draft, in the desktop's language. */
export function settingsForm(settings: any): any {
  const form = formFor(desktopLanguage());
  const tree = buildFormViewModel(form.model, settings.draft, { validateFields: true, ...(form.catalog === undefined ? {} : { catalog: form.catalog }) });
  return form.render(tree, settings);
}
