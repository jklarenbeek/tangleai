/**
 * The assistant's sentences in Estonian, formal (`teie`), key for key with the
 * English catalogue: pass it as `messages` and every key renders Estonian. The
 * setting examples and product names stay as written; text another package
 * wrote still arrives verbatim inside `error/detail`.
 */
import type { AssistantCatalogue } from '../messages.ts';

const plural = new Intl.PluralRules('et-EE');
const number = new Intl.NumberFormat('et-EE');
/** A count in Estonian digits with the noun form it takes: nominative after one, partitive singular otherwise. */
const count = (value: number, one: string, other: string) => `${number.format(value)} ${plural.select(value) === 'one' ? one : other}`;

export const et = {
  'launcher/label': ' Assistent',
  'launcher/title': 'Avage assistent',
  'panel/title': 'Assistent',
  'panel/settings-title': 'Seaded',
  'panel/settings-label': 'Assistendi seaded',
  'panel/clear-title': 'Tühjendage vestlus',
  'panel/clear-label': 'Tühjendage vestlus',
  'panel/close-title': 'Sulgege',
  'panel/close-label': 'Sulgege assistent',
  'settings/hint': 'Teenusepakkuja päringud kasutavad teie seadeid. Mida kohalikult säilitatakse, otsustab see host.',
  'settings/provider': 'Teenusepakkuja',
  'settings/api-key': 'API-võti',
  'settings/api-key-example': 'sk-…',
  'settings/base-url': 'Baas-URL',
  'settings/base-url-example': 'http://localhost:11434 · https://…/v1',
  'settings/model': 'Mudel',
  'settings/model-example': 'anthropic/claude-haiku-5.5 · qwen/qwen3.8-27b · …',
  'settings/save': 'Salvestage',
  'settings/test': 'Testige ühendust',
  'settings/testing': 'Testimine…',
  'settings/probe-connected': (p: { count: number }) => `Ühendatud — saadaval ${count(p.count, 'mudel', 'mudelit')}.`,
  'provider/openrouter': 'OpenRouter',
  'provider/ollama': 'Ollama',
  'provider/lmstudio': 'LM Studio',
  'provider/custom': 'OpenAI-ühilduv',
  'intro/text': 'Kirjeldage, mida soovite teha. Assistent saab kasutada tööriistu, mida see host pakub.',
  'intro/setup': 'Valige ülal teenusepakkuja, lisage mudel (ja OpenRouteri jaoks võti) ning salvestage — vestlus avaneb siinsamas. Teie brauserist ei lahku midagi peale päringute teie valitud teenusepakkujale.',
  'intro/setup-host': 'Assistent pole selles paigalduses veel seadistatud. Paluge haldajal valida teenusepakkuja ja mudel.',
  'composer/placeholder': 'Küsige assistendilt…',
  'composer/send': 'Saatke',
  'composer/cancel': 'Tühistage',
  'activity/running': 'Käitatakse: {tool}',
  'activity/thinking': 'Mõtleb…',
  'activity/thinking-count': (p: { count: number }) => `Mõtleb… (arutluskäik: ${count(p.count, 'märk', 'märki')})`,
  'goal/placeholder': 'Määrake eesmärk, mida assistent seansside vältel meeles peab…',
  'goal/set': 'Määrake',
  'goal/objective': 'Eesmärk',
  'goal/clear-title': 'Tühjendage eesmärk',
  'goal/clear-label': 'Tühjendage eesmärk',
  'goal/more': (p: { count: number }) => `…ja veel ${count(p.count, 'varasem kirje', 'varasemat kirjet')}`,
  'goal/checkpoint': (p: { count: number }) => `${count(p.count, 'varasem edenemiskirje', 'varasemat edenemiskirjet')} on säilitatud koos tõenditega.`,
  'goal/remember': 'Jätke see seanss meelde',
  'goal/remembering': 'Meelde jätmine…',
  'ledger/memories': (p: { count: number }) => count(p.count, 'meelde jäetud fakt', 'meelde jäetud fakti'),
  'ledger/storage-failed': 'Salvestamine nurjus: {detail}',
  'ledger/single-writer': 'Meelde jäetud oleku värskendamiseks kasutage korraga ainult üht kaarti.',
  'ledger/evicted': (p: { count: number }) => `${count(p.count, 'varasem arhiiviaadress', 'varasemat arhiiviaadressi')} eemaldati salvestuseelarve tõttu.`,
  'ledger/archived': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `${count(p.count, 'varasem voor', 'varasemat vooru')} arhiveeriti — assistent saab selle recall-tööriistaga tagasi tuua.`
    : `${count(p.count, 'varasem voor', 'varasemat vooru')} arhiveeriti — assistent saab neist igaühe recall-tööriistaga tagasi tuua.`,
  'note/send-unconfigured': 'Lisage esmalt seadetes teenusepakkuja, mudel ja (OpenRouteri puhul) API-võti.',
  'note/reasoning-only': '*Mudel kulutas kogu käigu arutlemisele ilma lõppvastuseta — jätkamiseks saatke uus sõnum.*',
  'note/empty-reply': '*Mudel lõpetas oma käigu ilma vastuseta — mida see laadis, on ekraanil; jätkamiseks saatke uus sõnum.*',
  'note/remember-no-run': 'Veel pole midagi meelde jätta — saatke esmalt sõnum.',
  'note/remember-unconfigured': 'Lisage esmalt seadetes teenusepakkuja, mudel ja võti.',
  'note/remember-refused': 'Midagi ei salvestatud — {detail}',
  'note/remember-nothing': 'Assistent ei leidnud sellest seansist midagi, mida tasuks meelde jätta.',
  'note/remembered': (p: { count: number }) => `Meelde jäetud: ${count(p.count, 'tõenditega kirje', 'tõenditega kirjet')}.`,
  'note/settings-not-saved': 'Assistendi seadeid ei saanud salvestada.',
  'note/transcript-not-saved': 'Assistendi vestlust ei saanud salvestada.',
  'error/detail': 'Viga: {detail}',
  'md/footnotes': 'Joonealused märkused',
  'md/page-break': 'Leheküljepiir',
  'md/permalink': 'Püsilink: {text}',
  'md/permalink-section': 'Püsilink sellele jaotisele',
  'md/backref': 'Tagasi viite {number} juurde',
  'md/backref-occurrence': 'Tagasi viite {number} juurde, esinemine {occurrence}',
  'view/status/idle': 'Valmis uueks päringuks.',
  'view/status/starting': 'Päring saadetakse…',
  'view/status/running': 'Töötab…',
  'view/status/cancelling': 'Päring tühistatakse…',
  'view/status/succeeded': 'Assistent lõpetas selle päringu.',
  'view/status/failed': 'Assistent ei saanud seda päringut lõpetada.',
  'view/status/cancelled': 'See päring tühistati.',
  'view/progress': (p: { step?: number, stage?: string }) => p.step === undefined ? p.stage ?? ''
    : p.stage ? `Samm ${number.format(p.step)} — ${p.stage}` : `Samm ${number.format(p.step)}`,
  'view/start-failed': (p: { detail?: string }) => p.detail ? `Päringut ei saanud saata: ${p.detail}` : 'Päringut ei saanud saata.',
  'view/cancel-failed': (p: { detail?: string }) => p.detail ? `Päringut ei saanud tühistada: ${p.detail}` : 'Päringut ei saanud tühistada.',
  'view/retry': 'Proovige uuesti',
} satisfies Required<AssistantCatalogue>;
