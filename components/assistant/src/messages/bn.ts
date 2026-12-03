/**
 * The assistant's sentences in Bengali, formal (`আপনি`), key for key with the
 * English catalogue: pass it as `messages` and every key renders Bengali. A
 * Bengali noun keeps one form after a number, so counts take the classifier
 * `টি`, and numbers keep ASCII digits, as the suite's product rule asks. The
 * setting examples and product names stay as written; text another package
 * wrote still arrives verbatim inside `error/detail`.
 */
import type { AssistantCatalogue } from '../messages.ts';

const plural = new Intl.PluralRules('bn-IN');
const number = new Intl.NumberFormat('bn-IN', { numberingSystem: 'latn' });
/** A count in ASCII digits with its classifier and the noun, which Bengali does not inflect after a number. */
const count = (value: number, noun: string) => `${number.format(value)}টি ${noun}`;

export const bn = {
  'launcher/label': ' সহকারী',
  'launcher/title': 'সহকারী খুলুন',
  'panel/title': 'সহকারী',
  'panel/settings-title': 'সেটিংস',
  'panel/settings-label': 'সহকারীর সেটিংস',
  'panel/clear-title': 'কথোপকথন মুছে ফেলুন',
  'panel/clear-label': 'কথোপকথন মুছুন',
  'panel/close-title': 'বন্ধ করুন',
  'panel/close-label': 'সহকারী বন্ধ করুন',
  'settings/hint': 'প্রোভাইডারের কাছে পাঠানো অনুরোধ আপনার সেটিংস ব্যবহার করে। স্থানীয়ভাবে কী সংরক্ষিত থাকবে, তা এই হোস্ট নিয়ন্ত্রণ করে।',
  'settings/provider': 'প্রোভাইডার',
  'settings/api-key': 'API কী',
  'settings/api-key-example': 'sk-…',
  'settings/base-url': 'বেস URL',
  'settings/base-url-example': 'http://localhost:11434 · https://…/v1',
  'settings/model': 'মডেল',
  'settings/model-example': 'anthropic/claude-haiku-5.5 · qwen/qwen3.8-27b · …',
  'settings/save': 'সংরক্ষণ করুন',
  'settings/test': 'সংযোগ পরীক্ষা করুন',
  'settings/testing': 'পরীক্ষা করা হচ্ছে…',
  'settings/probe-connected': (p: { count: number }) => `সংযুক্ত — ${count(p.count, 'মডেল')} উপলব্ধ।`,
  'provider/openrouter': 'OpenRouter',
  'provider/ollama': 'Ollama',
  'provider/lmstudio': 'LM Studio',
  'provider/custom': 'OpenAI-সামঞ্জস্যপূর্ণ',
  'intro/text': 'আপনি কী করাতে চান, তা বর্ণনা করুন। এই হোস্ট যে টুলগুলো দেয়, সহকারী সেগুলো ব্যবহার করতে পারে।',
  'intro/setup': 'উপরে একটি প্রোভাইডার বেছে নিন, একটি মডেল যোগ করুন (এবং OpenRouter ব্যবহার করলে একটি কী), তারপর সংরক্ষণ করুন — চ্যাট এখানেই খুলে যাবে। আপনার বেছে নেওয়া প্রোভাইডারের কাছে পাঠানো অনুরোধ ছাড়া আর কিছুই আপনার ব্রাউজারের বাইরে যায় না।',
  'intro/setup-host': 'এই ইনস্টলেশনে সহকারী এখনও সেট আপ করা হয়নি। যিনি এটি পরিচালনা করেন, তাঁকে প্রোভাইডার ও মডেল বেছে নিতে বলুন।',
  'composer/placeholder': 'সহকারীকে জিজ্ঞাসা করুন…',
  'composer/send': 'পাঠান',
  'composer/cancel': 'বাতিল করুন',
  'activity/running': '{tool} চলছে',
  'activity/thinking': 'ভাবছে…',
  'activity/thinking-count': (p: { count: number }) => `ভাবছে… (যুক্তি সাজাতে ${count(p.count, 'অক্ষর')})`,
  'goal/placeholder': 'এমন একটি লক্ষ্য ঠিক করুন, যা সহকারী সব সেশন জুড়ে ধরে রাখবে…',
  'goal/set': 'ঠিক করুন',
  'goal/objective': 'লক্ষ্য',
  'goal/clear-title': 'লক্ষ্যটি মুছে ফেলুন',
  'goal/clear-label': 'লক্ষ্যটি মুছে ফেলুন',
  'goal/more': (p: { count: number }) => `…এবং আগের আরও ${count(p.count, 'এন্ট্রি')}`,
  'goal/checkpoint': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `অগ্রগতির আগের ${count(p.count, 'এন্ট্রি')} তার প্রমাণসহ রাখা হয়েছে।`
    : `অগ্রগতির আগের ${count(p.count, 'এন্ট্রি')} সেগুলোর প্রমাণসহ রাখা হয়েছে।`,
  'goal/remember': 'এই সেশনটি মনে রাখুন',
  'goal/remembering': 'মনে রাখা হচ্ছে…',
  'ledger/memories': (p: { count: number }) => `মনে রাখা ${count(p.count, 'তথ্য')}`,
  'ledger/storage-failed': 'সংরক্ষণ ব্যর্থ হয়েছে: {detail}',
  'ledger/single-writer': 'মনে রাখা অবস্থা হালনাগাদ করতে একবারে একটিই ট্যাব ব্যবহার করুন।',
  'ledger/evicted': (p: { count: number }) => `আর্কাইভের আগের ${count(p.count, 'ঠিকানা')} স্টোরেজ বাজেটের কারণে সরানো হয়েছে।`,
  'ledger/archived': (p: { count: number }) => plural.select(p.count) === 'one'
    ? `আগের ${count(p.count, 'রাউন্ড')} আর্কাইভ করা হয়েছে — সহকারী recall দিয়ে এটি ফিরিয়ে আনতে পারে।`
    : `আগের ${count(p.count, 'রাউন্ড')} আর্কাইভ করা হয়েছে — সহকারী recall দিয়ে এগুলোর যেকোনোটি ফিরিয়ে আনতে পারে।`,
  'note/send-unconfigured': 'প্রথমে সেটিংসে একটি প্রোভাইডার, একটি মডেল এবং (OpenRouter ব্যবহার করলে) একটি API কী যোগ করুন।',
  'note/reasoning-only': '*মডেলটি কোনো চূড়ান্ত উত্তর না দিয়ে পুরো পালাটি যুক্তি সাজাতেই কাটিয়েছে — চালিয়ে যেতে আরেকটি বার্তা পাঠান।*',
  'note/empty-reply': '*মডেলটি কোনো উত্তর না দিয়েই তার পালা শেষ করেছে — যা লোড করেছিল, তা স্ক্রিনে আছে; চালিয়ে যেতে আরেকটি বার্তা পাঠান।*',
  'note/remember-no-run': 'এখনও মনে রাখার মতো কিছু নেই — প্রথমে একটি বার্তা পাঠান।',
  'note/remember-unconfigured': 'প্রথমে সেটিংসে একটি প্রোভাইডার, একটি মডেল এবং একটি কী যোগ করুন।',
  'note/remember-refused': 'কিছুই সংরক্ষণ করা হয়নি — {detail}',
  'note/remember-nothing': 'এই সেশন থেকে মনে রাখার মতো কিছু সহকারী খুঁজে পায়নি।',
  'note/remembered': (p: { count: number }) => `প্রমাণসহ ${count(p.count, 'আইটেম')} মনে রাখা হয়েছে।`,
  'note/settings-not-saved': 'সহকারীর সেটিংস সংরক্ষণ করা যায়নি।',
  'note/transcript-not-saved': 'সহকারীর সঙ্গে কথোপকথন সংরক্ষণ করা যায়নি।',
  'error/detail': 'ত্রুটি: {detail}',
  'md/footnotes': 'পাদটীকা',
  'md/page-break': 'পৃষ্ঠা বিভাজন',
  'md/permalink': '"{text}"-এর স্থায়ী লিংক',
  'md/permalink-section': 'এই অংশের স্থায়ী লিংক',
  'md/backref': 'রেফারেন্স {number}-এ ফিরে যান',
  'md/backref-occurrence': 'রেফারেন্স {number}, উল্লেখ {occurrence}-এ ফিরে যান',
  'view/status/idle': 'নতুন অনুরোধের জন্য প্রস্তুত।',
  'view/status/starting': 'অনুরোধ শুরু করা হচ্ছে…',
  'view/status/running': 'কাজ চলছে…',
  'view/status/cancelling': 'অনুরোধ বাতিল করা হচ্ছে…',
  'view/status/succeeded': 'সহকারী এই অনুরোধটি শেষ করেছে।',
  'view/status/failed': 'সহকারী এই অনুরোধটি শেষ করতে পারেনি।',
  'view/status/cancelled': 'এই অনুরোধটি বাতিল করা হয়েছে।',
  'view/progress': (p: { step?: number, stage?: string }) => p.step === undefined ? p.stage ?? ''
    : p.stage ? `ধাপ ${number.format(p.step)} — ${p.stage}` : `ধাপ ${number.format(p.step)}`,
  'view/start-failed': (p: { detail?: string }) => p.detail ? `অনুরোধটি শুরু করা যায়নি: ${p.detail}` : 'অনুরোধটি শুরু করা যায়নি।',
  'view/cancel-failed': (p: { detail?: string }) => p.detail ? `অনুরোধটি বাতিল করা যায়নি: ${p.detail}` : 'অনুরোধটি বাতিল করা যায়নি।',
  'view/retry': 'আবার চেষ্টা করুন',
} satisfies Required<AssistantCatalogue>;
