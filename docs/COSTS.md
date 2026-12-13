# Costs

What one practice session costs in speech-to-text (STT) and text-to-speech (TTS), and how far Sarvam's ₹100 free credit goes. Prices are Sarvam's pay-as-you-go rates as of 28 Nov 2026, **excluding 18% GST**. Terms in **bold** are from [GLOSSARY.md](../GLOSSARY.md).

## Sarvam prices

| Service | Model | Price (pay as you go) | Billing |
|---|---|---|---|
| STT | saaras (all modes) | ₹0.49 / min of audio | per second; no minimum stated |
| TTS | Bulbul v4 Flash | ₹2.00 / 1,000 characters | per character |
| TTS | Bulbul v3 | ₹3.00 / 1,000 characters | per character |

Free credit: **₹100** per verified account, usable across all APIs, never expires. When it runs out Sarvam returns HTTP 402. Rate limits on pay as you go: 60 STT and 60 TTS requests per minute.

## Observed vs list price

The dashboard showed **0.9 min of audio for ₹0.45**, which is exactly the list price (0.9 × ₹0.49 ≈ ₹0.44). That entry most likely covers several calls, including ~45 s of our own API tests, so there's no sign of a per-request minimum. The "observed" column below is kept as a pessimistic bound.

## One session

One Two Sum session, typical case: an **Approach** (~20 s), one **Follow-up** or **Correction** (~10 s), "haan" (~2 s), and two **Attempts** (~25 s each). That's **5 utterances, ~80 s of audio**.

The only text worth speaking aloud is the **Model Explanation** (~350 characters). The fixed lines (greeting, "Ab tum English mein bolo") can be generated once and shipped as static files, and the "Suno" button on the card replays the audio already downloaded, so neither costs anything per session.

| Item | Basis | List price | Observed basis |
|---|---|---|---|
| STT | 80 s × ₹0.49/min | ₹0.65 | 5 × ₹0.45 = ₹2.25 |
| TTS, Bulbul v4 Flash | 350 chars × ₹2/1,000 | ₹0.70 | ₹0.70 |
| TTS, Bulbul v3 | 350 chars × ₹3/1,000 | ₹1.05 | ₹1.05 |
| **Session, STT only** | | **₹0.65** | **₹2.25** |
| **Session, STT + v4 Flash TTS** | | **₹1.35** | **₹2.95** |

If Nischay also spoke every Hinglish card (**Restatement**, **Gap Question**: ~250 more characters), add ₹0.50 per session on v4 Flash.

## How far ₹100 goes

| Setup | Sessions (list price) | Sessions (observed) |
|---|---|---|
| Sarvam STT only | ~150 | ~44 |
| Sarvam STT + Bulbul v4 Flash TTS | ~74 | ~34 |

Hackathon needs, roughly: development and voice testing (~25 sessions), demo video takes (~5), judges trying the live link (unknown, maybe 10–30). On the observed price, **STT alone already uses most of the credit**, and adding Sarvam TTS makes running out during judging likely. When credit runs out, transcription falls back to the browser's weaker recognition (already built), so the app degrades but doesn't break.

## TTS options

| Option | Cost | Voice quality | Notes |
|---|---|---|---|
| Browser voice | free | robotic | Last fallback; quality depends on the OS voices installed |
| Sarvam Bulbul v4 Flash | ₹0.70 / session | natural Indian voices, 200+ personas | Uses the same ₹100 credit as STT |
| Gemini TTS (`gemini-3.8-flash-lite-tts`) | free tier | natural; default voice (a style instruction in the prompt was sometimes read aloud) | Used when there is no Sarvam key or Sarvam fails ([ADR 0009](adr/0009-gemini-voice-without-sarvam.md)). Free tier: **10 requests a day**, 3 a minute; ~4 s per request |
| No TTS | free | none | Student reads the Model Explanation instead of hearing it |

## Decision (28 Nov 2026)

**Sarvam for both STT and TTS**: one Indian provider, one key, and the dashboard confirmed list-price billing (~₹1.35 per session, ~74 sessions on ₹100).

- TTS speaks only the **Model Explanation**, with Bulbul v4 Flash, speaker `simran_en_customer`, MP3. Fixed lines stay silent or on screen.
- The Model Explanation is spoken only when the Student taps "Suno" on its card; replays reuse the audio already fetched, so each Model Explanation is billed once (covered by an e2e test).
- Requests over 800 characters are refused, so a runaway Model Explanation can't burn credit.
- If Sarvam is unavailable or the credit runs out (402), both fall back to Gemini, then to the browser ([ADR 0009](adr/0009-gemini-voice-without-sarvam.md)): weaker transcripts, a default voice, but nothing breaks.

If credit runs low before judging, switch TTS off first: accurate STT matters more than a natural voice. Removing `SARVAM_API_KEY` switches both STT and TTS to Gemini (free, but weaker STT beyond Hinglish and 10 voices a day; see [STT_COMPARISON.md](testing/STT_COMPARISON.md)).

For production (the deck's cost story): at list price a session costs ~₹1.35, so 1,000 students × 20 sessions a month ≈ ₹27,000/month (₹13,000 STT + ₹14,000 TTS), before GST and before Pro/Growth plan discounts.

Sources: [Sarvam pricing](https://docs.sarvam.ai/api/pricing.md), [Bulbul model docs](https://docs.sarvam.ai/api/getting-started/models/bulbul.md).

## Final round: our keys, every reply spoken (8 Dec 2026)

Since [ADR 0011](adr/0011-hosted-backend-with-our-keys.md) we pay for every call, and since [ADR 0012](adr/0012-hands-free-pipeline-not-gemini-live.md) hands-free mode speaks every Nischay reply, not just the Model Explanation. Gemini is no longer free: `gemini-3.5-flash-lite` is about $0.30 per million input tokens and $2.50 per million output tokens (aggregators; check [the official page](https://ai.google.dev/gemini-api/docs/pricing)). The coding helper uses a reasoning model, `gemini-3.8-flash` by default (`GEMINI_REASONING_MODEL`), at about $0.75 in and $3.75 out per million tokens, thinking billed as output; that is an introductory rate that doubles on 1 Jan 2027. Its calls are priced at that rate (`GEMINI_REASONING_IN_USD_PER_M` / `GEMINI_REASONING_OUT_USD_PER_M` override it) and logged under their own route, `helper`, so they total separately from `coach`. They are also limited to 10 a minute per student.

**Estimate per Problem**, assuming about 2 minutes of student speech, about 1,500 spoken characters and about 10 Gemini calls:

| Item | Basis | Cost |
|---|---|---|
| STT | 2 min × ₹0.49 | ₹1.00 |
| TTS, Bulbul v4 Flash | 1,500 chars × ₹2/1,000 | ₹3.00 |
| Gemini | ~10 calls × ~3k tokens in, ~300 out | ₹0.10–0.20 |
| **One Problem** | | **≈ ₹4–4.5** |
| **10 Problems** | | **≈ ₹40–45 (≈ $0.50)** |

Voice is about two-thirds of the cost. Ways to cut it, for the pitch:
- speak only the key lines;
- serve fixed lines as static audio;
- use Sarvam's Business plan (₹1.60 per 1,000 characters, ₹0.38/min);
- later, our own voice model.

For comparison, Gemini Live costs about the same per minute, but it is harder to predict ([research](research/final-round-architecture.md)).

**Measured (coding, 12 Dec 2026, Lightsail logs):** the first logged runs were short test runs on the web app, not full Problems: ₹1.57 (20 calls, Sarvam voice), ₹0.47 (11 calls, Gemini voice), ₹2.31 (31 calls, Gemini then Sarvam) and ₹0.41 (4 calls). All sit under the ₹4–4.5 estimate; a full measured Problem, start to score, is still to do.

## Project interview: measured (13 Dec 2026)

One full Project interview round on the deployed web app (`/interview`): Story, Language, then 4 Depth questions, hands-free, Sarvam voice. Read from the Lightsail container logs (one install ID, 07:25–07:32 UTC, 65 calls, no gaps), priced by [web/lib/cost.ts](../web/lib/cost.ts):

| Item | Calls | Units | Cost | Share |
|---|---|---|---|---|
| TTS, Sarvam Bulbul v4 Flash (`speak`) | 21 | 2,638 chars | ₹5.28 | 59% |
| STT, Sarvam (`transcribe`) | 19 | 255 s | ₹2.08 | 23% |
| LLM coaching (`coach`: understand, score, ask, answer) | 17 | 15,692 tokens | ₹1.41 | 16% |
| LLM transliteration (Script display) | 8 | 919 tokens | ₹0.12 | 1% |
| **One interview round (~7 min)** | **65** | | **₹8.89 (≈ $0.10)** | |

These are our list-price estimates of each call, not the providers' invoices; total spend is in the AI Studio and Sarvam dashboards.

**Why about 2× a coding Problem:** a round has 4 Depth questions on top of the Pitch, and in hands-free mode every Interviewer question, follow-up, English answer and score card is spoken. The Student also speaks longer (about 13 s per answer). Voice is still about 80% of the cost.

**Optimized:** with the same levers as above, Sarvam Business rates (STT ₹0.38/min ≈ ₹1.60, TTS ₹1.60 per 1,000 characters) and speaking only the key lines (the Interviewer's questions, the Pitch and the English answers, about half the characters ≈ ₹2.10), a round costs about **₹5** (≈ ₹1.60 STT + ₹2.10 TTS + ₹1.50 LLM).

## Per student per month (blended)

Assumption, not yet measured: an active Pro student does **30 coding Problems and 4 Project interview rounds** a month.

| | Coding (30) | Interview (4) | **Month** |
|---|---|---|---|
| List price today | 30 × ₹4.10–4.50 = ₹123–135 | 4 × ₹8.89 = ₹36 | **≈ ₹159–171** |
| Optimized | ₹45–60 | 4 × ₹5 = ₹20 | **≈ ₹65–80** |

Against the ₹133/month effective Placement Pass price, the optimized month leaves a **40–51% gross margin** (55–66% for coding alone). Interviews are the costlier minutes, so the free tier should cap them separately (for example, one free round a week).
