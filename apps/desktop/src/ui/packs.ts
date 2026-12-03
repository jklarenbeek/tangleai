/** The desktop app's language packs, by language code. English is the catalogue itself. */
import type { DesktopCatalogue } from './messages.ts';
import type { DesktopLanguage } from './language.ts';
import { ar } from './messages/ar.ts';
import { de } from './messages/de.ts';
import { es } from './messages/es.ts';
import { fr } from './messages/fr.ts';
import { ja } from './messages/ja.ts';
import { ko } from './messages/ko.ts';
import { nl } from './messages/nl.ts';
import { pt } from './messages/pt.ts';
import { ru } from './messages/ru.ts';
import { tr } from './messages/tr.ts';
import { bn } from './messages/bn.ts';
import { et } from './messages/et.ts';
import { hi } from './messages/hi.ts';
import { hu } from './messages/hu.ts';
import { ta } from './messages/ta.ts';
import { ur } from './messages/ur.ts';
import { zhTW } from './messages/zh-tw.ts';

export const DESKTOP_PACKS: Record<Exclude<DesktopLanguage, 'en'>, DesktopCatalogue> = { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, 'zh-TW': zhTW };
