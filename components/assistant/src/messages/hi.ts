/**
 * The assistant's sentences in Hindi, formal (`आप`), key for key with the
 * English catalogue: pass it as `messages` and every key renders Hindi. The
 * setting examples and product names stay as written; text another package
 * wrote still arrives verbatim inside `error/detail`.
 */
import type { AssistantCatalogue } from '../messages.ts';

const plural = new Intl.PluralRules('hi-IN');
const number = new Intl.NumberFormat('hi-IN', { numberingSystem: 'latn' });
/** A count in Latin digits with Indian grouping and the noun form it takes. */
const count = (value: number, one: string, other: string) => `${number.format(value)} ${plural.select(value) === 'one' ? one : other}`;

export const hi = {
  'launcher/label': ' सहायक',
  'launcher/title': 'सहायक खोलें',
  'panel/title': 'सहायक',
  'panel/settings-title': 'सेटिंग्स',
  'panel/settings-label': 'सहायक की सेटिंग्स',
  'panel/clear-title': 'बातचीत मिटाएँ',
  'panel/clear-label': 'बातचीत मिटाएँ',
  'panel/close-title': 'बंद करें',
  'panel/close-label': 'सहायक बंद करें',
  'settings/hint': 'प्रदाता को भेजे जाने वाले अनुरोध आपकी सेटिंग्स का उपयोग करते हैं। स्थानीय रूप से क्या सहेजा जाता है, यह यह होस्ट तय करता है।',
  'settings/provider': 'प्रदाता',
  'settings/api-key': 'API कुंजी',
  'settings/api-key-example': 'sk-…',
  'settings/base-url': 'बेस URL',
  'settings/base-url-example': 'http://localhost:11434 · https://…/v1',
  'settings/model': 'मॉडल',
  'settings/model-example': 'anthropic/claude-haiku-5.5 · qwen/qwen3.8-27b · …',
  'settings/save': 'सहेजें',
  'settings/test': 'कनेक्शन जाँचें',
  'settings/testing': 'जाँच हो रही है…',
  'settings/probe-connected': (p: { count: number }) => `कनेक्ट हो गया — ${count(p.count, 'मॉडल', 'मॉडल')} उपलब्ध।`,
  'provider/openrouter': 'OpenRouter',
  'provider/ollama': 'Ollama',
  'provider/lmstudio': 'LM Studio',
  'provider/custom': 'OpenAI-संगत',
  'intro/text': 'बताएँ कि आप क्या करवाना चाहते हैं। सहायक उन टूल का उपयोग कर सकता है जो यह होस्ट उपलब्ध कराता है।',
  'intro/setup': 'ऊपर कोई प्रदाता चुनें, एक मॉडल जोड़ें (और OpenRouter के लिए एक कुंजी), फिर सहेजें — चैट यहीं खुल जाएगी। आपके चुने हुए प्रदाता को भेजे जाने वाले अनुरोधों के अलावा कुछ भी आपके ब्राउज़र से बाहर नहीं जाता।',
  'intro/setup-host': 'इस इंस्टॉलेशन पर सहायक अभी सेट नहीं किया गया है। इसका प्रबंधन करने वाले व्यक्ति से इसका प्रदाता और मॉडल चुनने के लिए कहें।',
  'composer/placeholder': 'सहायक से पूछें…',
  'composer/send': 'भेजें',
  'composer/cancel': 'रद्द करें',
  'activity/running': '{tool} चल रहा है',
  'activity/thinking': 'सोच रहा है…',
  'activity/thinking-count': (p: { count: number }) => `सोच रहा है… (तर्क के ${count(p.count, 'अक्षर', 'अक्षर')})`,
  'goal/placeholder': 'ऐसा उद्देश्य तय करें जिसे सहायक सभी सत्रों में बनाए रखे…',
  'goal/set': 'तय करें',
  'goal/objective': 'उद्देश्य',
  'goal/clear-title': 'उद्देश्य मिटाएँ',
  'goal/clear-label': 'उद्देश्य मिटाएँ',
  'goal/more': (p: { count: number }) => `…और ${count(p.count, 'पिछली प्रविष्टि', 'पिछली प्रविष्टियाँ')}`,
  'goal/checkpoint': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `प्रगति की ${count(p.count, 'पिछली प्रविष्टि', 'पिछली प्रविष्टियाँ')} अपने प्रमाण के साथ सुरक्षित रखी गई।`
    : `प्रगति की ${count(p.count, 'पिछली प्रविष्टि', 'पिछली प्रविष्टियाँ')} अपने प्रमाणों के साथ सुरक्षित रखी गईं।`,
  'goal/remember': 'यह सत्र याद रखें',
  'goal/remembering': 'याद रखा जा रहा है…',
  'ledger/memories': (p: { count: number }) => `${count(p.count, 'याद रखा गया तथ्य', 'याद रखे गए तथ्य')}`,
  'ledger/storage-failed': 'स्टोरेज विफल: {detail}',
  'ledger/single-writer': 'याद रखी गई स्थिति अपडेट करने के लिए एक समय में एक ही टैब का उपयोग करें।',
  'ledger/evicted': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `स्टोरेज बजट के कारण ${count(p.count, 'पिछला आर्काइव पता', 'पिछले आर्काइव पते')} हटाया गया।`
    : `स्टोरेज बजट के कारण ${count(p.count, 'पिछला आर्काइव पता', 'पिछले आर्काइव पते')} हटाए गए।`,
  'ledger/archived': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `${count(p.count, 'पिछला दौर', 'पिछले दौर')} आर्काइव किया गया — सहायक recall से इसे वापस ला सकता है।`
    : `${count(p.count, 'पिछला दौर', 'पिछले दौर')} आर्काइव किए गए — सहायक recall से इनमें से किसी को भी वापस ला सकता है।`,
  'note/send-unconfigured': 'पहले सेटिंग्स में एक प्रदाता, एक मॉडल और (OpenRouter के लिए) एक API कुंजी जोड़ें।',
  'note/reasoning-only': '*मॉडल ने पूरी बारी तर्क करने में बिता दी और कोई अंतिम उत्तर नहीं दिया — जारी रखने के लिए एक और संदेश भेजें।*',
  'note/empty-reply': '*मॉडल ने बिना उत्तर दिए अपनी बारी समाप्त कर दी — उसने जो कुछ लोड किया, वह स्क्रीन पर है; जारी रखने के लिए एक और संदेश भेजें।*',
  'note/remember-no-run': 'अभी याद रखने के लिए कुछ नहीं है — पहले एक संदेश भेजें।',
  'note/remember-unconfigured': 'पहले सेटिंग्स में एक प्रदाता, एक मॉडल और एक कुंजी जोड़ें।',
  'note/remember-refused': 'कुछ भी सहेजा नहीं गया — {detail}',
  'note/remember-nothing': 'सहायक को इस सत्र में याद रखने लायक कुछ नहीं मिला।',
  'note/remembered': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `प्रमाण सहित ${count(p.count, 'आइटम', 'आइटम')} याद रखा गया।`
    : `प्रमाण सहित ${count(p.count, 'आइटम', 'आइटम')} याद रखे गए।`,
  'note/settings-not-saved': 'सहायक की सेटिंग्स सहेजी नहीं जा सकीं।',
  'note/transcript-not-saved': 'सहायक के साथ बातचीत सहेजी नहीं जा सकी।',
  'error/detail': 'त्रुटि: {detail}',
  'md/footnotes': 'फ़ुटनोट',
  'md/page-break': 'पृष्ठ विराम',
  'md/permalink': '"{text}" का स्थायी लिंक',
  'md/permalink-section': 'इस अनुभाग का स्थायी लिंक',
  'md/backref': 'संदर्भ {number} पर वापस जाएँ',
  'md/backref-occurrence': 'संदर्भ {number}, उल्लेख {occurrence} पर वापस जाएँ',
  'view/status/idle': 'नए अनुरोध के लिए तैयार।',
  'view/status/starting': 'अनुरोध शुरू हो रहा है…',
  'view/status/running': 'काम हो रहा है…',
  'view/status/cancelling': 'अनुरोध रद्द हो रहा है…',
  'view/status/succeeded': 'सहायक ने यह अनुरोध पूरा कर लिया।',
  'view/status/failed': 'सहायक यह अनुरोध पूरा नहीं कर सका।',
  'view/status/cancelled': 'यह अनुरोध रद्द कर दिया गया।',
  'view/progress': (p: { step?: number, stage?: string }) => p.step === undefined ? p.stage ?? ''
    : p.stage ? `चरण ${number.format(p.step)} — ${p.stage}` : `चरण ${number.format(p.step)}`,
  'view/start-failed': (p: { detail?: string }) => p.detail ? `अनुरोध शुरू नहीं हो सका: ${p.detail}` : 'अनुरोध शुरू नहीं हो सका।',
  'view/cancel-failed': (p: { detail?: string }) => p.detail ? `अनुरोध रद्द नहीं हो सका: ${p.detail}` : 'अनुरोध रद्द नहीं हो सका।',
  'view/retry': 'फिर से कोशिश करें',
} satisfies Required<AssistantCatalogue>;
