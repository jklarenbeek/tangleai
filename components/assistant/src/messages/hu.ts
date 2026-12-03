/**
 * The assistant's sentences in Hungarian, formal (`Ön`), key for key with the
 * English catalogue: pass it as `messages` and every key renders Hungarian. The
 * setting examples and product names stay as written; text another package
 * wrote still arrives verbatim inside `error/detail`.
 */
import type { AssistantCatalogue } from '../messages.ts';

const plural = new Intl.PluralRules('hu-HU');
const number = new Intl.NumberFormat('hu-HU');
/** A count in Hungarian digits with the noun form it takes (Hungarian keeps the noun singular after a number). */
const count = (value: number, one: string, other: string) => `${number.format(value)} ${plural.select(value) === 'one' ? one : other}`;

export const hu = {
  'launcher/label': ' Asszisztens',
  'launcher/title': 'Asszisztens megnyitása',
  'panel/title': 'Asszisztens',
  'panel/settings-title': 'Beállítások',
  'panel/settings-label': 'Az asszisztens beállításai',
  'panel/clear-title': 'A beszélgetés törlése',
  'panel/clear-label': 'Beszélgetés törlése',
  'panel/close-title': 'Bezárás',
  'panel/close-label': 'Asszisztens bezárása',
  'settings/hint': 'A szolgáltatónak küldött kérések az Ön beállításait használják. A helyi tárolásról ez a gazdagép dönt.',
  'settings/provider': 'Szolgáltató',
  'settings/api-key': 'API-kulcs',
  'settings/api-key-example': 'sk-…',
  'settings/base-url': 'Alap-URL',
  'settings/base-url-example': 'http://localhost:11434 · https://…/v1',
  'settings/model': 'Modell',
  'settings/model-example': 'anthropic/claude-haiku-5.5 · qwen/qwen3.8-27b · …',
  'settings/save': 'Mentés',
  'settings/test': 'Kapcsolat tesztelése',
  'settings/testing': 'Tesztelés…',
  'settings/probe-connected': (p: { count: number }) => `Kapcsolódva — ${count(p.count, 'modell', 'modell')} érhető el.`,
  'provider/openrouter': 'OpenRouter',
  'provider/ollama': 'Ollama',
  'provider/lmstudio': 'LM Studio',
  'provider/custom': 'OpenAI-kompatibilis',
  'intro/text': 'Írja le, mit szeretne elvégezni. Az asszisztens használhatja azokat az eszközöket, amelyeket ez a gazdagép biztosít.',
  'intro/setup': 'Válasszon fent egy szolgáltatót, adjon meg egy modellt (OpenRouter esetén egy kulcsot is), majd mentsen — a csevegés itt nyílik meg. Az Ön böngészőjéből semmi sem jut ki, csak a választott szolgáltatónak küldött kérések.',
  'intro/setup-host': 'Az asszisztens ezen a telepítésen még nincs beállítva. Kérje meg a rendszer kezelőjét, hogy válassza ki a szolgáltatót és a modellt.',
  'composer/placeholder': 'Kérdezze az asszisztenst…',
  'composer/send': 'Küldés',
  'composer/cancel': 'Mégse',
  'activity/running': 'Futtatás: {tool}',
  'activity/thinking': 'Gondolkodik…',
  'activity/thinking-count': (p: { count: number }) => `Gondolkodik… (${count(p.count, 'karakternyi', 'karakternyi')} érvelés)`,
  'goal/placeholder': 'Adjon meg egy célt, amelyet az asszisztens munkameneteken át megőriz…',
  'goal/set': 'Beállítás',
  'goal/objective': 'Cél',
  'goal/clear-title': 'A cél törlése',
  'goal/clear-label': 'A cél törlése',
  'goal/more': (p: { count: number }) => `…és még ${count(p.count, 'korábbi bejegyzés', 'korábbi bejegyzés')}`,
  'goal/checkpoint': (p: { count: number }) => `${count(p.count, 'korábbi előrehaladási bejegyzés', 'korábbi előrehaladási bejegyzés')} megőrizve a bizonyítékaival együtt.`,
  'goal/remember': 'A munkamenet megőrzése',
  'goal/remembering': 'Megőrzés folyamatban…',
  'ledger/memories': (p: { count: number }) => count(p.count, 'megjegyzett tény', 'megjegyzett tény'),
  'ledger/storage-failed': 'A tárolás nem sikerült: {detail}',
  'ledger/single-writer': 'A megjegyzett állapot frissítéséhez egyszerre csak egy lapot használjon.',
  'ledger/evicted': (p: { count: number }) => `${count(p.count, 'korábbi archívumcím', 'korábbi archívumcím')} törölve a tárhelykeret miatt.`,
  'ledger/archived': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `${count(p.count, 'korábbi kör', 'korábbi kör')} archiválva — az asszisztens a recall eszközzel visszahozhatja.`
    : `${count(p.count, 'korábbi kör', 'korábbi kör')} archiválva — az asszisztens a recall eszközzel bármelyiket visszahozhatja.`,
  'note/send-unconfigured': 'Először adjon meg a beállításokban egy szolgáltatót, egy modellt és (OpenRouter esetén) egy API-kulcsot.',
  'note/reasoning-only': '*A modell a teljes kört érveléssel töltötte, végső válasz nélkül — a folytatáshoz küldjön egy újabb üzenetet.*',
  'note/empty-reply': '*A modell válasz nélkül fejezte be a körét — amit betöltött, az a képernyőn látható; a folytatáshoz küldjön egy újabb üzenetet.*',
  'note/remember-no-run': 'Még nincs mit megjegyezni — először küldjön egy üzenetet.',
  'note/remember-unconfigured': 'Először adjon meg a beállításokban egy szolgáltatót, egy modellt és egy kulcsot.',
  'note/remember-refused': 'Semmi sem lett tárolva — {detail}',
  'note/remember-nothing': 'Az asszisztens ebben a munkamenetben semmi olyat nem talált, amit érdemes megjegyezni.',
  'note/remembered': (p: { count: number }) => `${count(p.count, 'alátámasztott elem', 'alátámasztott elem')} megjegyezve.`,
  'note/settings-not-saved': 'Az asszisztens beállításait nem sikerült menteni.',
  'note/transcript-not-saved': 'Az asszisztenssel folytatott beszélgetést nem sikerült menteni.',
  'error/detail': 'Hiba: {detail}',
  'md/footnotes': 'Lábjegyzetek',
  'md/page-break': 'Oldaltörés',
  'md/permalink': 'Állandó hivatkozás ide: „{text}”',
  'md/permalink-section': 'Állandó hivatkozás erre a szakaszra',
  'md/backref': 'Vissza a hivatkozáshoz: {number}',
  'md/backref-occurrence': 'Vissza a hivatkozáshoz: {number}, előfordulás: {occurrence}',
  'view/status/idle': 'Készen áll egy új kérésre.',
  'view/status/starting': 'A kérés indul…',
  'view/status/running': 'Dolgozik…',
  'view/status/cancelling': 'A kérés megszakítása…',
  'view/status/succeeded': 'Az asszisztens befejezte ezt a kérést.',
  'view/status/failed': 'Az asszisztens nem tudta befejezni ezt a kérést.',
  'view/status/cancelled': 'Ez a kérés megszakadt.',
  'view/progress': (p: { step?: number, stage?: string }) => p.step === undefined ? p.stage ?? ''
    : p.stage ? `Lépés: ${number.format(p.step)} — ${p.stage}` : `Lépés: ${number.format(p.step)}`,
  'view/start-failed': (p: { detail?: string }) => p.detail ? `A kérést nem sikerült elindítani: ${p.detail}` : 'A kérést nem sikerült elindítani.',
  'view/cancel-failed': (p: { detail?: string }) => p.detail ? `A kérést nem sikerült megszakítani: ${p.detail}` : 'A kérést nem sikerült megszakítani.',
  'view/retry': 'Próbálja újra',
} satisfies Required<AssistantCatalogue>;
