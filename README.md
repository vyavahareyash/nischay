<p align="center">
  <img src=".github/banner.svg" width="100%" alt="Nischay. A student explains the Two Sum approach out loud in Hinglish, then Tamil and English, then Bengali and English; each time the same pseudocode appears in the code editor. Think in your language. Interview in English.">
</p>

<p>
  <a href="#install"><img src=".github/button-install.svg" height="44" alt="Add to Chrome"></a>&nbsp;
  <a href="#web-demo-and-development"><img src=".github/button-demo.svg" height="44" alt="Try the web demo"></a>
</p>

Free and open source · Chrome or Edge · no API keys needed

**Nischay** is a voice coach for coding interviews, built for students who think in their own language. Open a problem, hold the mic and explain your approach the way you'd explain it to a friend, in Hinglish, Tanglish or any mix. Nischay restates what it heard, writes your logic as pseudocode in the editor, shows you how to say it in interview English, then scores you when you say it back.

**निश्चय · நிச்சயம் · నిశ్చయం · ನಿಶ್ಚಯ · নিশ্চয় · nischay**

The word is the same in nearly every language Nischay speaks. It means determination, and the certainty that comes with it. You bring the determination; Nischay helps you get from *I think* to *I'm sure*.

<img src=".github/divider-hi.svg" width="100%" alt="">

## How it works

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/steps-dark.svg">
  <img src=".github/steps-light.svg" width="100%" alt="1. Just talk. Explain your approach out loud, in any language mix. 2. It restates what it heard. Say Haan, or say what to fix. A gap in your logic gets one question back. 3. Your approach lands in the code editor as pseudocode comments. 4. Hear the interview-English version, say it back, and get a score with one strength and one fix.">
</picture>

<img src=".github/divider-ta.svg" width="100%" alt="">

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

Speech recognition and voice use [Sarvam](https://www.sarvam.ai/), built for Indian languages. If Sarvam is unavailable, Gemini does both.

<img src=".github/divider-te.svg" width="100%" alt="">

## Install

Works on LeetCode today. CodeChef and HackerRank problem pages load the panel too, but their page readers are not yet checked by hand.

1. Download this repository (**Code › Download ZIP**) and unzip it.
2. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked** and pick the [extension/](extension/) folder.
3. Open any problem on [LeetCode](https://leetcode.com/problems/two-sum/). The Nischay panel appears bottom-right.

> **⚠️ Using an ad blocker or privacy extension?**
> Extensions like uBlock Origin, AdGuard, or Brave Shields can block the calls Nischay makes to its server, causing coaching to silently fail.
> If Nischay stops responding, disable your ad blocker on the LeetCode tab (or allowlist `nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com`) and reload the page.

<img src=".github/divider-kn.svg" width="100%" alt="">

## Privacy

You don't need an account or any API keys, only the Access Code you were given: the panel asks for it once, keeps it in Chrome on your computer, and sends it with every request. The extension sends your recorded speech, the problem title and statement, and your coaching conversation to the Nischay server (`nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com`), which passes them to Google Gemini and Sarvam with our keys. The server does not save your speech or conversation. To share the rate limit fairly, the extension sends a random install ID it creates once; it is not linked to you.

<img src=".github/divider-bn.svg" width="100%" alt="">

## Web demo and development

```bash
cp .env.example .env    # add your Gemini key
docker compose up --build
```

A standalone demo runs at `localhost:3000`: the landing page links to coding practice on Two Sum (`/coding`, the same coaching flow) and the project interview (`/interview`). Setup without Docker, environment variables, tests and the architecture docs are in [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

<img src=".github/divider-en.svg" width="100%" alt="">

## Credits

Speech by [Sarvam](https://www.sarvam.ai/) and [Gemini](https://ai.google.dev/). Released under the [MIT license](LICENSE).

<sub>Most students in India solve problems in one language and are interviewed in another. Nischay is for the space between.</sub>
