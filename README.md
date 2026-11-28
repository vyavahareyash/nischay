<p align="center">
  <img src=".github/banner.svg" width="100%" alt="Nischay. A student explains the Two Sum approach out loud in Hinglish, then Tamil and English, then Bengali and English; each time the same pseudocode appears in the code editor. Think in your language. Interview in English.">
</p>

<p align="center">
  <b><a href="#install">Install the extension</a></b> · <b><a href="#web-demo-and-development">Try the web demo</a></b><br>
  <sub>Free and open source · Chrome or Edge · bring your own Gemini key (the free tier works)</sub>
</p>

**Nischay** is a voice coach for coding interviews, built for students who think in their own language. Open a problem, hold the mic and explain your approach the way you'd explain it to a friend, in Hinglish, Tanglish or any mix. Nischay restates what it heard, writes your logic as pseudocode in the editor, shows you how to say it in interview English, then scores you when you say it back.

**निश्चय · நிச்சயம் · నిశ్చయం · ನಿಶ್ಚಯ · নিশ্চয় · nischay**

The word is the same in nearly every language Nischay speaks. It means determination, and the certainty that comes with it. You bring the determination; Nischay helps you get from *I think* to *I'm sure*.

## How it works

1. **Explain** your approach out loud. Hold the mic button (or Space) and talk, in any language mix.
2. **Confirm.** Nischay restates what it heard ("Maine yeh samjha"). Say or tap **Haan**, or say what to fix. A gap in your logic gets one question back.
3. **See it as pseudocode.** Your approach lands in the code editor as comments, and the interview-English version is read aloud.
4. **Say it back** in English and get a score out of 5, with one strength and one thing to fix.

## Languages

Talk the way you think. Mix English in wherever it comes naturally; nobody explains a hashmap in pure Tamil.

| Language | Sounds like |
|---|---|
| Hinglish | *"Pehle ek hashmap banayenge…"* |
| Marathi + English | *"Aadhi ek hashmap banvuya…"* |
| Tamil + English | *"Mudhalla oru hashmap create pannuvom…"* |
| Telugu + English | *"Mundu oka hashmap create cheddam…"* |
| Kannada + English | *"Modalu ondu hashmap create maadona…"* |
| Bengali + English | *"Prothome ekta hashmap banabo…"* |
| English | *"First, I'll create a hashmap…"* |

Speech recognition and voice use [Sarvam](https://www.sarvam.ai/), built for Indian languages, when you add a Sarvam key. With only a Gemini key, Gemini does both ([why](docs/adr/0009-gemini-voice-without-sarvam.md)).

## Install

Works on LeetCode today. More platforms are coming.

1. Download this repository (**Code › Download ZIP**) and unzip it, or clone it.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the [extension/](extension/) folder.
3. The settings page opens. Paste a [Gemini API key](https://aistudio.google.com/apikey). A Sarvam key is optional and improves Indian-language speech. To reopen settings, click the Nischay icon in the toolbar.
4. Open any problem on [LeetCode](https://leetcode.com/problems/two-sum/). The Nischay panel appears bottom-right.

## Privacy

There's no Nischay server. The extension calls Google and Sarvam directly with your own keys ([why](docs/adr/0008-extension-uses-the-users-own-keys.md)). Keys live in Chrome's extension storage, out of the page's reach. Tick **Remember on this computer** to keep them; otherwise they're forgotten when Chrome closes.

## Web demo and development

```bash
cp .env.example .env   # optional: add Gemini + Sarvam keys
docker compose up --build
```

This starts a standalone demo at http://localhost:3000 (Two Sum, same coaching flow). Use **Chrome or Edge** and allow the microphone. Without keys the app still starts; coaching shows "GEMINI_API_KEY not set".

To work on it without Docker:

```bash
cd web && npm install
npm run dev            # reads the repo-root .env
```

After editing [extension/src/](extension/src/) or the shared code in [web/lib/](web/lib/), run `cd web && npm run build:extension` and reload the extension. The icons, favicon, banner and social preview come from one script: `cd web && npm run brand`.

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Gemini API key (free tier works) |
| `GEMINI_MODEL` | Model name, default `gemini-3.5-flash-lite` |
| `SARVAM_API_KEY` | Sarvam key: speech-to-text and voice built for Indian languages (optional; without it Gemini does both) |

### Test

```bash
cd web && npx playwright install chromium   # once
npm test
```

End-to-end tests in [web/tests/](web/tests/) run in Chromium with a fake microphone and mocked APIs, so they need no keys and no real voice. They cover the web app (no-key screen, full flow, Gap Question, Correction, Sarvam transcript, voice caching) and the extension on a stand-in LeetCode page (real LeetCode blocks automated browsers). Real speech, real LeetCode, and Gemini output need a manual run: [docs/testing/VOICE_TEST.md](docs/testing/VOICE_TEST.md).

### Docs

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the pieces fit, session flow, API contract
- [GLOSSARY.md](GLOSSARY.md): the domain language (Approach, Restatement, Model Explanation…)
- [docs/COSTS.md](docs/COSTS.md): what each session costs in speech-to-text and text-to-speech
- [docs/adr/](docs/adr/): why it's built this way
- [docs/testing/](docs/testing/): voice test script and the Sarvam vs Gemini speech-to-text comparison (`npm run compare:stt`)
- [docs/research/](docs/research/): background research on the problem

## Credits

Speech by [Sarvam](https://www.sarvam.ai/) and [Gemini](https://ai.google.dev/).

## License

[MIT](LICENSE)

<sub>Most students in India solve problems in one language and are interviewed in another. Nischay is for the space between.</sub>
