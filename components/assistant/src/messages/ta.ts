/**
 * The assistant's sentences in Tamil, formal (`நீங்கள்`), key for key with the
 * English catalogue: pass it as `messages` and every key renders Tamil. The
 * setting examples and product names stay as written; text another package
 * wrote still arrives verbatim inside `error/detail`.
 */
import type { AssistantCatalogue } from '../messages.ts';

const plural = new Intl.PluralRules('ta-IN');
const number = new Intl.NumberFormat('ta-IN', { numberingSystem: 'latn' });
const isOne = (value: number) => plural.select(value) === 'one';
/** A count in ASCII digits with the noun form it takes. */
const count = (value: number, one: string, other: string) => `${number.format(value)} ${isOne(value) ? one : other}`;

export const ta = {
  'launcher/label': ' உதவியாளர்',
  'launcher/title': 'உதவியாளரைத் திறக்கவும்',
  'panel/title': 'உதவியாளர்',
  'panel/settings-title': 'அமைப்புகள்',
  'panel/settings-label': 'உதவியாளர் அமைப்புகள்',
  'panel/clear-title': 'இந்த உரையாடலை அழிக்கவும்',
  'panel/clear-label': 'உரையாடலை அழிக்கவும்',
  'panel/close-title': 'மூடவும்',
  'panel/close-label': 'உதவியாளரை மூடவும்',
  'settings/hint': 'வழங்குநருக்கான கோரிக்கைகள் உங்கள் அமைப்புகளைப் பயன்படுத்துகின்றன. உள்ளூரில் எது சேமிக்கப்படும் என்பதை இந்த ஹோஸ்ட் கட்டுப்படுத்துகிறது.',
  'settings/provider': 'வழங்குநர்',
  'settings/api-key': 'API விசை',
  'settings/api-key-example': 'sk-…',
  'settings/base-url': 'அடிப்படை URL',
  'settings/base-url-example': 'http://localhost:11434 · https://…/v1',
  'settings/model': 'மாடல்',
  'settings/model-example': 'anthropic/claude-haiku-5.5 · qwen/qwen3.8-27b · …',
  'settings/save': 'சேமிக்கவும்',
  'settings/test': 'இணைப்பைச் சோதிக்கவும்',
  'settings/testing': 'சோதிக்கிறது…',
  'settings/probe-connected': (p: { count: number }) => isOne(p.count)
    ? `இணைக்கப்பட்டது — ${count(p.count, 'மாடல்', 'மாடல்கள்')} கிடைக்கிறது.`
    : `இணைக்கப்பட்டது — ${count(p.count, 'மாடல்', 'மாடல்கள்')} கிடைக்கின்றன.`,
  'provider/openrouter': 'OpenRouter',
  'provider/ollama': 'Ollama',
  'provider/lmstudio': 'LM Studio',
  'provider/custom': 'OpenAI-இணக்கமானது',
  'intro/text': 'நீங்கள் என்ன செய்து முடிக்க விரும்புகிறீர்கள் என்பதை விவரியுங்கள். இந்த ஹோஸ்ட் வழங்கும் கருவிகளை உதவியாளர் பயன்படுத்தலாம்.',
  'intro/setup': 'மேலே ஒரு வழங்குநரைத் தேர்ந்தெடுத்து, ஒரு மாடலைச் சேர்த்து (OpenRouter என்றால் ஒரு விசையையும்), பின்னர் சேமியுங்கள் — உரையாடல் இங்கேயே திறக்கும். நீங்கள் தேர்ந்தெடுக்கும் வழங்குநருக்கான அழைப்புகளைத் தவிர வேறு எதுவும் உங்கள் உலாவியை விட்டு வெளியேறாது.',
  'intro/setup-host': 'இந்த நிறுவலில் உதவியாளர் இன்னும் அமைக்கப்படவில்லை. அதன் வழங்குநரையும் மாடலையும் தேர்ந்தெடுக்கும்படி இதை நிர்வகிப்பவரிடம் கேளுங்கள்.',
  'composer/placeholder': 'உதவியாளரிடம் கேளுங்கள்…',
  'composer/send': 'அனுப்பவும்',
  'composer/cancel': 'ரத்துசெய்யவும்',
  'activity/running': 'இயங்கும் கருவி: {tool}',
  'activity/thinking': 'சிந்திக்கிறது…',
  'activity/thinking-count': (p: { count: number }) => `சிந்திக்கிறது… (சிந்தனை: ${count(p.count, 'எழுத்து', 'எழுத்துகள்')})`,
  'goal/placeholder': 'அமர்வுகள் கடந்தும் உதவியாளர் நினைவில் வைத்திருக்கும் ஒரு குறிக்கோளை அமையுங்கள்…',
  'goal/set': 'அமைக்கவும்',
  'goal/objective': 'குறிக்கோள்',
  'goal/clear-title': 'குறிக்கோளை அழிக்கவும்',
  'goal/clear-label': 'குறிக்கோளை அழிக்கவும்',
  'goal/more': (p: { count: number }) => `…மேலும் ${count(p.count, 'முந்தைய பதிவு', 'முந்தைய பதிவுகள்')}`,
  'goal/checkpoint': (p: { count: number }) => isOne(p.count)
    ? `${count(p.count, 'முந்தைய முன்னேற்றப் பதிவு', 'முந்தைய முன்னேற்றப் பதிவுகள்')} அதன் சான்றுடன் வைக்கப்பட்டுள்ளது.`
    : `${count(p.count, 'முந்தைய முன்னேற்றப் பதிவு', 'முந்தைய முன்னேற்றப் பதிவுகள்')} அவற்றின் சான்றுகளுடன் வைக்கப்பட்டுள்ளன.`,
  'goal/remember': 'இந்த அமர்வை நினைவில் வைக்கவும்',
  'goal/remembering': 'நினைவில் வைக்கிறது…',
  'ledger/memories': (p: { count: number }) => `நினைவில் உள்ள உண்மைகள்: ${number.format(p.count)}`,
  'ledger/storage-failed': 'சேமிப்பு தோல்வியடைந்தது: {detail}',
  'ledger/single-writer': 'நினைவில் உள்ள நிலையைப் புதுப்பிக்க, ஒரே நேரத்தில் ஒரு தாவலை மட்டும் பயன்படுத்துங்கள்.',
  'ledger/evicted': (p: { count: number }) => isOne(p.count)
    ? `சேமிப்பக வரம்பின் காரணமாக ${count(p.count, 'முந்தைய காப்பக முகவரி', 'முந்தைய காப்பக முகவரிகள்')} நீக்கப்பட்டது.`
    : `சேமிப்பக வரம்பின் காரணமாக ${count(p.count, 'முந்தைய காப்பக முகவரி', 'முந்தைய காப்பக முகவரிகள்')} நீக்கப்பட்டன.`,
  'ledger/archived': (p: { count: number }) => isOne(p.count)
    ? `${count(p.count, 'முந்தைய சுற்று', 'முந்தைய சுற்றுகள்')} காப்பகப்படுத்தப்பட்டது — உதவியாளர் recall மூலம் அதைத் திரும்பப் பெறலாம்.`
    : `${count(p.count, 'முந்தைய சுற்று', 'முந்தைய சுற்றுகள்')} காப்பகப்படுத்தப்பட்டன — உதவியாளர் recall மூலம் அவற்றில் எதையும் திரும்பப் பெறலாம்.`,
  'note/send-unconfigured': 'முதலில் அமைப்புகளில் ஒரு வழங்குநர், ஒரு மாடல், (OpenRouter என்றால்) ஒரு API விசை ஆகியவற்றைச் சேருங்கள்.',
  'note/reasoning-only': '*மாடல் இறுதிப் பதில் இல்லாமல் முழுத் திருப்பத்தையும் சிந்தனையில் செலவிட்டது — தொடர, மற்றொரு செய்தியை அனுப்புங்கள்.*',
  'note/empty-reply': '*மாடல் பதில் இல்லாமல் தனது திருப்பத்தை முடித்தது — அது ஏற்றியவை திரையில் உள்ளன; தொடர, மற்றொரு செய்தியை அனுப்புங்கள்.*',
  'note/remember-no-run': 'நினைவில் வைக்க இன்னும் எதுவும் இல்லை — முதலில் ஒரு செய்தியை அனுப்புங்கள்.',
  'note/remember-unconfigured': 'முதலில் அமைப்புகளில் ஒரு வழங்குநர், ஒரு மாடல், ஒரு விசை ஆகியவற்றைச் சேருங்கள்.',
  'note/remember-refused': 'எதுவும் சேமிக்கப்படவில்லை — {detail}',
  'note/remember-nothing': 'இந்த அமர்விலிருந்து நினைவில் வைக்கத் தகுந்த எதையும் உதவியாளர் காணவில்லை.',
  'note/remembered': (p: { count: number }) => isOne(p.count)
    ? `சான்றுடன் கூடிய ${count(p.count, 'உருப்படி', 'உருப்படிகள்')} நினைவில் வைக்கப்பட்டது.`
    : `சான்றுடன் கூடிய ${count(p.count, 'உருப்படி', 'உருப்படிகள்')} நினைவில் வைக்கப்பட்டன.`,
  'note/settings-not-saved': 'உதவியாளர் அமைப்புகளைச் சேமிக்க முடியவில்லை.',
  'note/transcript-not-saved': 'உதவியாளருடனான உரையாடலைச் சேமிக்க முடியவில்லை.',
  'error/detail': 'பிழை: {detail}',
  'md/footnotes': 'அடிக்குறிப்புகள்',
  'md/page-break': 'பக்க முறிவு',
  'md/permalink': '"{text}" பகுதிக்கான நிரந்தர இணைப்பு',
  'md/permalink-section': 'இந்தப் பகுதிக்கான நிரந்தர இணைப்பு',
  'md/backref': 'மேற்கோள் {number} இடத்துக்குத் திரும்பவும்',
  'md/backref-occurrence': 'மேற்கோள் {number}, நிகழ்வு {occurrence} இடத்துக்குத் திரும்பவும்',
  'view/status/idle': 'புதிய இயக்கத்துக்குத் தயார்.',
  'view/status/starting': 'இயக்கம் தொடங்குகிறது…',
  'view/status/running': 'செயல்படுகிறது…',
  'view/status/cancelling': 'இயக்கம் ரத்துசெய்யப்படுகிறது…',
  'view/status/succeeded': 'உதவியாளர் இந்த இயக்கத்தை முடித்தது.',
  'view/status/failed': 'உதவியாளரால் இந்த இயக்கத்தை முடிக்க முடியவில்லை.',
  'view/status/cancelled': 'இந்த இயக்கம் ரத்துசெய்யப்பட்டது.',
  'view/progress': (p: { step?: number, stage?: string }) => p.step === undefined ? p.stage ?? ''
    : p.stage ? `படி ${number.format(p.step)} — ${p.stage}` : `படி ${number.format(p.step)}`,
  'view/start-failed': (p: { detail?: string }) => p.detail ? `இயக்கத்தைத் தொடங்க முடியவில்லை: ${p.detail}` : 'இயக்கத்தைத் தொடங்க முடியவில்லை.',
  'view/cancel-failed': (p: { detail?: string }) => p.detail ? `இயக்கத்தை ரத்துசெய்ய முடியவில்லை: ${p.detail}` : 'இயக்கத்தை ரத்துசெய்ய முடியவில்லை.',
  'view/retry': 'மீண்டும் முயலவும்',
} satisfies Required<AssistantCatalogue>;
