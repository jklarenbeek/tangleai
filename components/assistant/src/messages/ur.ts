/**
 * The assistant's sentences in Urdu, formal (`آپ`), right to left, key for
 * key with the English catalogue: pass it as `messages` with `dir: 'rtl'` and
 * `lang: 'ur'`, and every key renders Urdu. Urdu counts in two plural
 * categories (one, other), so a counted noun takes its singular or plural
 * form and its verb agrees; numbers keep Latin digits, as the suite's
 * Arabic pack does. The setting examples and product names stay as written;
 * text another package wrote still arrives verbatim inside `error/detail`.
 */
import type { AssistantCatalogue } from '../messages.ts';

const plural = new Intl.PluralRules('ur-IN');
const number = new Intl.NumberFormat('ur-IN', { numberingSystem: 'latn' });
const num = (value: number) => number.format(value);
const isOne = (value: number) => plural.select(value) === 'one';
/** A count in Latin digits with the noun form it takes. */
const count = (value: number, one: string, other: string) => `${num(value)} ${isOne(value) ? one : other}`;

export const ur = {
  'launcher/label': ' اسسٹنٹ',
  'launcher/title': 'اسسٹنٹ کھولیں',
  'panel/title': 'اسسٹنٹ',
  'panel/settings-title': 'سیٹنگز',
  'panel/settings-label': 'اسسٹنٹ کی سیٹنگز',
  'panel/clear-title': 'گفتگو صاف کریں',
  'panel/clear-label': 'گفتگو صاف کریں',
  'panel/close-title': 'بند کریں',
  'panel/close-label': 'اسسٹنٹ بند کریں',
  'settings/hint': 'فراہم کنندہ کو بھیجی جانے والی درخواستیں آپ کی سیٹنگز استعمال کرتی ہیں۔ مقامی طور پر کیا محفوظ رہے، اس کا فیصلہ یہ ہوسٹ کرتا ہے۔',
  'settings/provider': 'فراہم کنندہ',
  'settings/api-key': 'API کلید',
  'settings/api-key-example': 'sk-…',
  'settings/base-url': 'بنیادی URL',
  'settings/base-url-example': 'http://localhost:11434 · https://…/v1',
  'settings/model': 'ماڈل',
  'settings/model-example': 'anthropic/claude-haiku-5.5 · qwen/qwen3.8-27b · …',
  'settings/save': 'محفوظ کریں',
  'settings/test': 'کنکشن جانچیں',
  'settings/testing': 'جانچ ہو رہی ہے…',
  'settings/probe-connected': (p: { count: number }) => `کنکشن قائم ہو گیا — ${num(p.count)} ماڈل دستیاب ${isOne(p.count) ? 'ہے' : 'ہیں'}۔`,
  'provider/openrouter': 'OpenRouter',
  'provider/ollama': 'Ollama',
  'provider/lmstudio': 'LM Studio',
  'provider/custom': 'OpenAI سے مطابقت رکھنے والا',
  'intro/text': 'بتائیں کہ آپ کیا کام کروانا چاہتے ہیں۔ اسسٹنٹ وہ ٹولز استعمال کر سکتا ہے جو یہ ہوسٹ فراہم کرتا ہے۔',
  'intro/setup': 'اوپر ایک فراہم کنندہ منتخب کریں، ایک ماڈل شامل کریں (اور OpenRouter کے لیے ایک کلید)، پھر محفوظ کریں — گفتگو یہیں کھل جائے گی۔ آپ کے منتخب کردہ فراہم کنندہ کو بھیجی جانے والی درخواستوں کے سوا کچھ بھی آپ کے براؤزر سے باہر نہیں جاتا۔',
  'intro/setup-host': 'اس انسٹالیشن پر اسسٹنٹ ابھی ترتیب نہیں دیا گیا۔ اس کا انتظام کرنے والے شخص سے فراہم کنندہ اور ماڈل منتخب کرنے کی درخواست کریں۔',
  'composer/placeholder': 'اسسٹنٹ سے پوچھیں…',
  'composer/send': 'بھیجیں',
  'composer/cancel': 'منسوخ کریں',
  'activity/running': '{tool} چل رہا ہے',
  'activity/thinking': 'سوچ رہا ہے…',
  'activity/thinking-count': (p: { count: number }) => `سوچ رہا ہے… (استدلال: ${count(p.count, 'حرف', 'حروف')})`,
  'goal/placeholder': 'ایک ہدف مقرر کریں جسے اسسٹنٹ تمام سیشنز میں برقرار رکھے…',
  'goal/set': 'مقرر کریں',
  'goal/objective': 'ہدف',
  'goal/clear-title': 'ہدف صاف کریں',
  'goal/clear-label': 'ہدف صاف کریں',
  'goal/more': (p: { count: number }) => `…اور ${count(p.count, 'پچھلا اندراج', 'پچھلے اندراجات')}`,
  'goal/checkpoint': (p: { count: number }) => `پیش رفت ${isOne(p.count) ? 'کا' : 'کے'} ${count(p.count, 'پچھلا اندراج', 'پچھلے اندراجات')} اپنے ثبوت کے ساتھ محفوظ ${isOne(p.count) ? 'ہے' : 'ہیں'}۔`,
  'goal/remember': 'یہ سیشن یاد رکھیں',
  'goal/remembering': 'یاد رکھا جا رہا ہے…',
  'ledger/memories': (p: { count: number }) => count(p.count, 'محفوظ حقیقت', 'محفوظ حقائق'),
  'ledger/storage-failed': 'اسٹوریج ناکام: {detail}',
  'ledger/single-writer': 'یاد رکھی گئی حالت کو اپ ڈیٹ کرنے کے لیے ایک وقت میں ایک ہی ٹیب استعمال کریں۔',
  'ledger/evicted': (p: { count: number }) => isOne(p.count)
    ? `اسٹوریج کے بجٹ کی وجہ سے ${count(p.count, 'پرانا آرکائیو پتا', 'پرانے آرکائیو پتے')} ہٹا دیا گیا۔`
    : `اسٹوریج کے بجٹ کی وجہ سے ${count(p.count, 'پرانا آرکائیو پتا', 'پرانے آرکائیو پتے')} ہٹا دیے گئے۔`,
  'ledger/archived': (p: { count: number }) => isOne(p.count)
    ? `${count(p.count, 'پچھلا راؤنڈ', 'پچھلے راؤنڈ')} آرکائیو ہو گیا — اسسٹنٹ اسے recall سے واپس لا سکتا ہے۔`
    : `${count(p.count, 'پچھلا راؤنڈ', 'پچھلے راؤنڈ')} آرکائیو ہو گئے — اسسٹنٹ ان میں سے کسی کو بھی recall سے واپس لا سکتا ہے۔`,
  'note/send-unconfigured': 'پہلے سیٹنگز میں ایک فراہم کنندہ، ایک ماڈل اور (OpenRouter کے لیے) API کلید شامل کریں۔',
  'note/reasoning-only': '*ماڈل نے پوری باری حتمی جواب کے بغیر استدلال میں گزار دی — جاری رکھنے کے لیے ایک اور پیغام بھیجیں۔*',
  'note/empty-reply': '*ماڈل نے بغیر جواب کے اپنی باری ختم کر دی — جو کچھ اس نے لوڈ کیا وہ اسکرین پر ہے؛ جاری رکھنے کے لیے ایک اور پیغام بھیجیں۔*',
  'note/remember-no-run': 'ابھی یاد رکھنے کو کچھ نہیں — پہلے ایک پیغام بھیجیں۔',
  'note/remember-unconfigured': 'پہلے سیٹنگز میں ایک فراہم کنندہ، ایک ماڈل اور ایک کلید شامل کریں۔',
  'note/remember-refused': 'کچھ محفوظ نہیں کیا گیا — {detail}',
  'note/remember-nothing': 'اسسٹنٹ کو اس سیشن میں یاد رکھنے کے قابل کچھ نہیں ملا۔',
  'note/remembered': (p: { count: number }) => `ثبوت کے ساتھ ${count(p.count, 'آئٹم', 'آئٹمز')} یاد ${isOne(p.count) ? 'رکھا گیا' : 'رکھے گئے'}۔`,
  'note/settings-not-saved': 'اسسٹنٹ کی سیٹنگز محفوظ نہیں ہو سکیں۔',
  'note/transcript-not-saved': 'اسسٹنٹ کی گفتگو کا ریکارڈ محفوظ نہیں ہو سکا۔',
  'error/detail': 'خرابی: {detail}',
  'md/footnotes': 'حواشی',
  'md/page-break': 'صفحہ کا وقفہ',
  'md/permalink': '"{text}" کا مستقل لنک',
  'md/permalink-section': 'اس حصے کا مستقل لنک',
  'md/backref': 'حوالہ {number} پر واپس جائیں',
  'md/backref-occurrence': 'حوالہ {number}، ذکر {occurrence} پر واپس جائیں',
  'view/status/idle': 'نئے کام کے لیے تیار۔',
  'view/status/starting': 'کام شروع ہو رہا ہے…',
  'view/status/running': 'کام جاری ہے…',
  'view/status/cancelling': 'کام منسوخ ہو رہا ہے…',
  'view/status/succeeded': 'اسسٹنٹ نے یہ کام مکمل کر لیا۔',
  'view/status/failed': 'اسسٹنٹ یہ کام مکمل نہیں کر سکا۔',
  'view/status/cancelled': 'یہ کام منسوخ کر دیا گیا۔',
  'view/progress': (p: { step?: number, stage?: string }) => p.step === undefined ? p.stage ?? ''
    : p.stage ? `مرحلہ ${num(p.step)} — ${p.stage}` : `مرحلہ ${num(p.step)}`,
  'view/start-failed': (p: { detail?: string }) => p.detail ? `کام شروع نہیں ہو سکا: ${p.detail}` : 'کام شروع نہیں ہو سکا۔',
  'view/cancel-failed': (p: { detail?: string }) => p.detail ? `کام منسوخ نہیں ہو سکا: ${p.detail}` : 'کام منسوخ نہیں ہو سکا۔',
  'view/retry': 'دوبارہ کوشش کریں',
} satisfies Required<AssistantCatalogue>;
