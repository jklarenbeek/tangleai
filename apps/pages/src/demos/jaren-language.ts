/**
 * The desktop's language as Jaren's own applications take it. Studio, Flow and
 * Data speak through a compiled catalogue of Jaren's locale pack (their
 * `studio/...` ids live there, in every language); Play keeps a lowercase code
 * of its own (`zh-tw`) and a reader's own choice on its Messages pane. The packs
 * are the ones the playground's validator already bundles, so naming them here
 * adds nothing to the site.
 */
import { compileMessageCatalog } from '@jarenjs/core/message';
import { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, zhTW } from '@jarenjs/locales';

const PACKS: Record<string, Record<string, unknown>> = { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, 'zh-tw': zhTW };

/** A desktop language (`nl`, `zh-TW`) as Jaren's code for it (`nl`, `zh-tw`); null for English or a language Jaren has no pack for. */
export function jarenLanguage(lang: string | null | undefined): string | null {
  const code = (lang ?? '').toLowerCase();
  return Object.hasOwn(PACKS, code) ? code : null;
}

const compiled = new Map<string, Readonly<Record<string, (params?: any) => string>>>();
/** Jaren's compiled catalogue for a desktop language, compiled once; undefined for English, where every application speaks its own English. */
export function jarenMessages(lang: string | null | undefined) {
  const code = jarenLanguage(lang);
  if (code === null) return undefined;
  if (!compiled.has(code)) compiled.set(code, compileMessageCatalog(PACKS[code] as any) as any);
  return compiled.get(code);
}
