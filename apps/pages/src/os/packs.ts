/** The Pages applications' own language packs, by language code. */
import type { PagesCatalogue } from './messages.ts';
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
import { readerPacks } from './messages/reader.ts';
import { enginesPacks } from './messages/engines.ts';
import { webPacks } from './messages/web.ts';
import { jobsPacks } from './messages/jobs.ts';
import { surfacesPacks } from './messages/surfaces.ts';
import { gamePacks } from './messages/game.ts';

const BASE: Record<keyof typeof readerPacks, PagesCatalogue> = { ar, bn, de, es, et, fr, hi, hu, ja, ko, nl, pt, ru, ta, tr, ur, 'zh-TW': zhTW };
/** Each language's pack with the Docs/Benchmarks, Charts/Collections, Web access, Background work, authoring surfaces' and Adventure game's sentences merged in. */
export const PAGES_PACKS: Record<string, PagesCatalogue> = Object.fromEntries(Object.entries(BASE)
  .map(([lang, pack]) => [lang, { ...pack, ...readerPacks[lang as keyof typeof readerPacks], ...enginesPacks[lang as keyof typeof enginesPacks], ...webPacks[lang as keyof typeof webPacks], ...jobsPacks[lang as keyof typeof jobsPacks], ...surfacesPacks[lang as keyof typeof surfacesPacks], ...gamePacks[lang as keyof typeof gamePacks] } as PagesCatalogue]));
