/**
 * The desktop app's sentences at run time: the English catalogue
 * (`./messages.ts`) with a language pack merged over it, compiled once by
 * Jaren's message contract. Every sentence is read when it is drawn, so a
 * pack set before the app mounts reaches every page.
 * `setDesktopMessages('sentinel')` renders every key as `⟦key⟧`, to find
 * text that is not in the catalogue.
 */
import { compileMessageCatalog } from '@jarenjs/core/message';
import { desktopMessagesEn, type DesktopCatalogue, type DesktopMessageKey } from './messages.ts';

type Compiled = Readonly<Record<DesktopMessageKey, (params?: any) => string>>;

const compile = (catalogue: DesktopCatalogue) => compileMessageCatalog({ ...desktopMessagesEn, ...catalogue } as Record<string, string | ((params: any) => string)>) as Compiled;
const english = compile({});
let messages: Compiled = english;
let language = 'en';

/** Every key rendering as `⟦key⟧`, followed by the values it was given (a sentence passed as a value shows its own key). */
export function sentinelMessages(): DesktopCatalogue {
  return Object.fromEntries(Object.keys(desktopMessagesEn).map(key =>
    [key, (params: Record<string, unknown> = {}) => `⟦${key}⟧${Object.values(params).map(value => ` ${String(value)}`).join('')}`])) as DesktopCatalogue;
}

/** Merge a pack over English and compile it once; no argument restores English. An unknown key is refused. */
export function setDesktopMessages(catalogue?: DesktopCatalogue | 'sentinel', lang = catalogue === undefined ? 'en' : language) {
  if (catalogue === undefined) { messages = english; language = 'en'; return; }
  const pack = catalogue === 'sentinel' ? sentinelMessages() : catalogue;
  for (const key of Object.keys(pack))
    if (!Object.hasOwn(desktopMessagesEn, key)) throw new TypeError(`unknown desktop message key: ${key}`);
  messages = compile(pack);
  language = lang;
}

/** The sentence for a key, its `{name}` placeholders filled as text. */
export function t(key: DesktopMessageKey, params?: Record<string, unknown>): string {
  return messages[key](params ?? {});
}

/** The language code the app speaks ('en' until a pack is set). */
export const desktopLanguage = () => language;
