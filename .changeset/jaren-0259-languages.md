---
"@tangleai/os": minor
"@tangleai/assistant": minor
---

Build on Jaren 0.259.0 and speak its six new languages: Estonian, Hungarian, Hindi, Bengali, Tamil and Urdu, in the formal register (teie, Ön, आप, আপনি, நீங்கள், آپ), so every surface now speaks English and the seventeen languages `@jarenjs/locales` ships. `@tangleai/os/messages/<lang>` and `@tangleai/assistant/messages/<lang>` export `et`, `hu`, `hi`, `bn`, `ta` and `ur`; the Pages desktop, its applications and the compiled desktop app speak them too, with the picker in Jaren's order. Urdu is written right to left, as Arabic is: a host passes `dir: 'rtl'` with it. Numbers in sentences use ASCII digits; Hindi, Bengali, Tamil and Urdu group them the Indian way (12,34,567). The six languages are machine translations not yet read by a native speaker. No text key of `@tangleai/os` or `@tangleai/assistant` is added, changed or removed. The Pages desktop's to-do window no longer glues words around a count, which no language but English could agree with a number: it says "Open: 3 · Total: 5" and mails "Open tasks: 2", in all eighteen languages.

A test now reads the language list from `@jarenjs/locales` itself, so a Jaren release that adds a language fails Tangle's gate until every surface, test and browser spec carries it.
