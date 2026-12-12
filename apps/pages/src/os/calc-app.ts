/** Pages supplies the full set of language packs to the shared calculator. */
import { calcMount as shippedCalculator } from '@tangleai/os/calculator';
import { compileMessageCatalog } from '@jarenjs/core/message';
import { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, zhTW } from '@jarenjs/locales';

const PACKS: Record<string, Record<string, unknown>> = { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, 'zh-TW': zhTW };
const compiled = new Map<string, Readonly<Record<string, unknown>>>();
/** Jaren's catalogue for a language, compiled once; English is the component's own. */
function messagesFor(locale: string) {
  const pack = PACKS[locale] ?? PACKS[locale.split('-')[0]];
  if (!pack) return undefined;
  let catalogue = compiled.get(locale);
  if (!catalogue) { catalogue = compileMessageCatalog(pack as any); compiled.set(locale, catalogue); }
  return catalogue;
}

export function calcMount(kind: 'calculator' | 'converter') {
  return shippedCalculator(kind, { messagesFor });
}
