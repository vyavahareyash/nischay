# The Language Mix is one parameter; fixed UI stays English, yes/no is decided by the coach

Round 1 promised Hindi, Tamil, Telugu, Marathi, Bengali and Kannada, each mixed with English. The first build was Hinglish-only, with Hinglish in three places: the coach prompt, fixed UI lines, and `haan`/`nahi` regexes for Confirmation. Hand-writing those per language needs a native speaker for every language before it can ship.

So the Student picks a Language Mix from [web/lib/languages.ts](../../web/lib/languages.ts), and everything else follows from that one key:

- **Coach:** the key is sent with every `/api/coach` call; the server validates it and puts the language's name (and optional tone rules) into the persona. Pseudocode and the Model Explanation stay English.
- **Speech:** the key becomes Sarvam's `language_code` hint (it still auto-detects) and the browser fallback recognizer's locale.
- **UI strings:** Hinglish has a hand-written set; every other language gets the English UI (`uiFor`). The promise is that Students *speak* in their language and the coach replies in it; the fixed labels are short, and these Students read English daily on LeetCode. We considered generating each language's strings with Gemini and caching them, and rejected it: an extra API step, cache and validation for unreviewed labels. A language gets its own set only once a native speaker has written or checked it, added as data in `UI_BY_LANGUAGE`.
- **Confirmation:** the Student's reply to a Restatement always goes to the coach, which returns `confirmed`, `rejected`, or treats it as a Correction. No per-language yes/no lists. The buttons still skip the model.

Adding a language is one entry in `LANGUAGES`.

## Consequences

- A spoken yes now costs one cheap Gemini call and about a second, where the regex was free and instant.
- In non-Hinglish languages Nischay's fixed lines (greeting, "Which part is wrong?") are English while its coaching replies are in the Student's language.
- The language choice lives in the browser only (consistent with [ADR 0003](0003-no-persistence.md)). In the extension this is LeetCode's `localStorage`, which LeetCode's own scripts can read; it holds nothing private.
- Replies never assume the Student's gender, in any language: no "bro", "bhai", "bhau", "thambi" and the like, and no gendered verb forms about the Student (Hindi "karoge/karogi", Marathi "shakto/shakte"); the coach uses instructions or talks about the approach instead. This is one persona rule for every language, not a per-language list. Nischay himself is male, so his own verb forms stay masculine ("Sun raha hoon").
- Only Hinglish has extra hand-tuned tone rules ("tum", never "tu"). Other languages get a generic "warm, respectful senior" instruction.
