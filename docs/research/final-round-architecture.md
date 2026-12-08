# Final-round architecture research

Research done on 8 Dec 2026, after the [mentor prep call](../meetings/Nischay%20hackathon%20final%20round%20prep%20with%20Sumit%20and%20Aditya.md). The question: how should Nischay add a live voice mode, run on our own keys, and report what a session costs, before the final on Dec 13?

The decisions are in [ADR 0011](../adr/0011-hosted-backend-with-our-keys.md), [ADR 0012](../adr/0012-hands-free-pipeline-not-gemini-live.md) and [ADR 0013](../adr/0013-session-cost-tracking.md). The work is in the [implementation plan](../superpowers/plans/2026-12-08-final-round.md).

**Caveat:** every latency and price below comes from vendor docs, third-party blogs or price aggregators, and several of them disagree. Our only first-hand data is [STT_COMPARISON.md](../testing/STT_COMPARISON.md). Task 1 of the plan measures the numbers that matter before we build on them.

## What the mentors asked for

1. A live voice mode, like Gemini Live: no tapping and no reading.
2. Our own API keys for the demo; students don't bring keys.
3. The cost of one session, and of a student practising 10 LeetCode problems.
4. The whole flow finished and tested before polish.
5. A production mindset: it should scale, not be a toy.

Scope agreed on 8 Dec: **LeetCode only** for the final. The other sites' page readers stay in the code but are not tested.

## The three options

| | **A. Hands-free over plain HTTP** | **B. Hands-free, streaming speech-to-text** | **C. Gemini Live** |
|---|---|---|---|
| How it works | The browser detects the end of speech; the clip goes to Sarvam STT; then Gemini, then Sarvam voice, all through ordinary Vercel routes | Same, but audio streams to Sarvam's real-time STT through a Vercel WebSocket route, and Sarvam decides when the turn ends | The browser talks to Gemini Live directly with a short-lived token from our server; restatement, pseudocode and score come back as tool calls |
| Delay from end of speech to first sound (estimate) | ~2–3 s | ~1.5–2 s | ~1 s |
| Live captions | Browser recognition (poor at Hinglish) | Sarvam partial transcripts | Gemini transcription |
| Indian-language quality | Sarvam | Sarvam | Untested on code-mixed speech |
| Coaching flow | The current phase machine, unchanged | Unchanged | Rebuilt as tool calls; the model can drift from the flow |
| Billing during silence | Only speech is sent | Every second the socket is open is billed, unless the client stops sending | Billed per audio token; some sources say each turn re-bills the conversation so far (unverified) |
| Build time | ~1 day | +0.5–1 day on top of A | 3+ days |

**Chosen:** A first, then B if the Task 1 test passes ([ADR 0012](../adr/0012-hands-free-pipeline-not-gemini-live.md)). Per minute, the two cost about the same, so price did not decide it. The pipeline keeps the coaching flow, Sarvam's Indian-language quality and our choice of voice, and it can be built by Dec 10.

## Findings by component

### Gemini Live

- Pricing for the current Live models, from third parties: about $3 per million input audio tokens (≈ $0.005/min) and $12 per million output tokens (≈ $0.018/min). Model names conflict between sources: 3.8 Live, 4 Live.
- **Languages:** the official list includes Hindi, Tamil, Bengali and others. Code-mixed speech is not mentioned anywhere.
- **Sessions:** audio-only sessions are capped at about 15 minutes without context compression. A sliding-window compression setting extends them. Function calling and emotion-aware replies ("affective dialog") are supported.
- **Browser access:** our server mints a short-lived token. By default the token must open a session within 1 minute and the session lasts up to 30 minutes. The feature is in Preview.

### Sarvam

- **Speech-to-text, `saaras:v4`:**
  - The `translit` mode returns Roman script. We already use it in [sarvam.ts](../../web/lib/sarvam.ts).
  - The real-time endpoint `wss://api.sarvam.ai/speech-to-text-realtime/ws` returns partial transcripts, has adjustable silence timing, and can decide when a turn ends.
  - In a browser, the key can only be passed in the WebSocket subprotocol, and there are no short-lived tokens. So the key must stay behind our server.
- **Voice, Bulbul v4 Flash:**
  - Sarvam claims first audio in under 250 ms.
  - Plain HTTP streaming is available at `POST https://api.sarvam.ai/text-to-speech/stream`, returning raw audio. A WebSocket version also exists.
  - 200+ voices, 11 languages.
- **Prices** (pay as you go, excluding GST):
  - Speech-to-text: ₹0.49 per minute (₹0.38 on the Business plan). No separate streaming rate is published.
  - Voice: ₹2 per 1,000 characters (₹1.60 on Business).
- **Sarvam-30B:** Sarvam's own language model for Indian languages, with an OpenAI-compatible API. Prices conflict between sources, and speed and Hinglish quality are unknown. Task 1 measures it against Gemini. If it holds up, the stack is all-Indian, which is a pitch point.
- **Turn detection:** Sarvam's LiveKit guide recommends letting Sarvam's speech-to-text decide when a turn ends rather than using generic turn-detection models. Community Hinglish turn-detection models exist, but their accuracy is self-reported.

### Sarvam's "live" option: Voice Agents

Sarvam has **no single speech-to-speech model** like Gemini Live or OpenAI Realtime. Its live product, Voice Agents (formerly Conversations, internally "Samvaad"), is a hosted pipeline of the same three pieces: Saaras speech-to-text → `sarvam-105b-conversations` → Bulbul voice. Sarvam runs the turn-taking for us.

**For Nischay:**
- It does the conversation plumbing for us: turn detection, interrupting, speed tuning.
- It is Indian-language native, and the stack is all-Indian, which is a pitch point.
- There are SDKs for Web (TypeScript), Python, React Native and Flutter, plus a real-time WebSocket that carries audio frames, turn events and tool-call signals.

**Against Nischay:**
- **Cost.** ₹3.50/min pay as you go (₹3.00 on Business, which needs a ₹1,99,999 subscription), billed per connected minute.
  - Students think and pause a lot, so a ~6-minute problem costs about ₹21.
  - That is about **₹210 for 10 problems**, roughly 5× our pipeline's ~₹45.
- **Fixed model.** The language model is `sarvam-105b-conversations` and cannot be changed. Our coaching prompts, the two-question cap and the JSON replies are tuned on Gemini and would have to be redone and retested.
- **Less control.**
  - Writing pseudocode into the LeetCode editor and scoring would have to come back as tool calls.
  - A community report says those tools run as HTTP calls from Sarvam's servers, not in our page; unconfirmed.
  - The phase machine would sit inside Sarvam's agent configuration instead of our code.

**Verdict:** not for the final. It is about 5× the cost, and it means rewriting the coach on an unfamiliar model three days before judging. Worth revisiting after the hackathon if it beats our own pipeline on latency and Hinglish quality. The pitch can mention it as a future option.

Sources: [Voice Agents overview](https://docs.sarvam.ai/voice-agents/overview) · [Voice Agents pricing](https://docs.sarvam.ai/voice-agents/pricing) · [Deploy with code](https://docs.sarvam.ai/conversations/deploy/deploy-with-code) · [build vs buy](https://docs.sarvam.ai/voice-agents/why-voice-agents) · [real-time STT changelog](https://docs.sarvam.ai/changelog/2026/8/18) · [sarvam-conv-ai-sdk](https://pypi.org/project/sarvam-conv-ai-sdk/) · [community note: no speech-to-speech API](https://github.com/insodimension/dimension-community/issues/205) · [sarvam-s2s (community pipeline)](https://pypi.org/project/sarvam-s2s/)

### Gemini (text coaching)

- `gemini-3.5-flash-lite` costs about $0.30 per million input tokens and $2.50 per million output tokens (aggregators; check [the official page](https://ai.google.dev/gemini-api/docs/pricing)). One coaching call costs a fraction of a rupee.
- Implicit caching does not help us: our prompts are far below the minimum length that gets cached.
- Streaming the JSON reply with the spoken `message` field first would save a few hundred milliseconds. We left it as a stretch goal (plan, Task 7).

### Vercel

- **WebSockets:** Vercel Functions now hold WebSocket connections: public beta from June 2026; one community post says generally available since October, which we didn't confirm.
  - A connection is pinned to one instance and closes at the function's maximum duration, about 5 minutes by default.
  - Next.js needs `experimental_upgradeWebSocket()` from `@vercel/functions`.
  - This is what makes option B possible without a second host.
- **Rate limiting:** the firewall's `checkRateLimit(ruleId, { request, rateLimitKey })` from `@vercel/firewall`, with a matching rule in the dashboard. The free Hobby plan allows one rule. Counters are kept per region.
- **AI Gateway:** reports the cost of each request, but only for language models, and adopting it means switching SDKs. Not worth it: Gemini already returns token counts, and Sarvam bills by seconds and characters.

### Chrome extension

- Recording the mic from the content script on LeetCode works today. The side panel and the hidden offscreen page both have reported mic-permission problems, so the panel stays in the page.
- We could not read LeetCode's content-security policy from outside, because Cloudflare blocks automated requests. Audio therefore keeps today's path: the background worker fetches it and the panel plays it as a data URL. Streamed audio playback is web-demo only until it is checked on the real page.

### Fast inference providers (Groq, Cerebras)

Faster to the first word than Gemini, but with weaker Indian-language models and no structured output we have tested. Not pursued.

## Product insights

1. **Students pause mid-explanation** ("umm… matlab… phir…"). If Nischay replies after a short silence, it cuts them off. Use a silence window of about 1.2–1.5 s, and keep hold-to-talk as a toggle.
2. **Hide the wait.** A short sound the moment the student stops tells them they were heard.
3. **Voice is most of the cost.** Speaking every reply costs about three times the speech-to-text. Ways to cut it: cache fixed lines, use a cheaper Sarvam plan, later our own voice model.
4. **Voicing Hinglish is untested.** Today only the English Model Explanation is spoken (`target_language_code: "en-IN"`). Speaking Roman-script Hinglish replies needs a test (plan, Task 1).

## Sources

- Gemini: [pricing](https://ai.google.dev/gemini-api/docs/pricing) · [Live pricing per minute](https://www.cekura.ai/blogs/gemini-live-api-pricing) · [3.8 Live pricing](https://zentor.ai/blog/gemini-3-8-live-pricing) · [Live capabilities](https://ai.google.dev/gemini-api/docs/live-api/capabilities) · [Live language config](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/live-api/configure-language-voice) · [ephemeral tokens](https://ai.google.dev/gemini-api/docs/live-api/ephemeral-tokens) · [Live sessions](https://ai.google.dev/gemini-api/docs/live-session.md) · [Live limits](https://firebase.google.com/docs/ai-logic/live-api/limits-and-specs) · [Dec 2026 price table](https://benchlm.ai/google/api-pricing) · [implicit-cache thread](https://discuss.ai.google.dev/t/gemini-3-1-flash-lite-implicit-cache-stopped-applying-cost-savings-june-30-2026/173779)
- Sarvam: [real-time STT](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/realtime-api) · [real-time STT WebSocket](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe/realtime/ws) · [Saaras modes](https://docs.sarvam.ai/api/api-guides-tutorials/models/saaras) · [TTS HTTP stream](https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/streaming-api/http-stream) · [Bulbul v4 Flash](https://www.sarvam.ai/blogs/bulbul-v4-flash/) · [pricing](https://www.sarvam.ai/api-pricing) · [Sarvam-30B](https://docs.sarvam.ai/api/getting-started/models/sarvam-30b.md) · [LiveKit best practices](https://docs.sarvam.ai/api/integration/livekit-production-best-practices)
- Vercel: [WebSockets](https://vercel.com/docs/functions/websockets) · [WebSocket beta](https://vercel.com/changelog/websocket-support-is-now-in-public-beta) · [WebSocket test write-up](https://dev.classmethod.jp/en/articles/vercel-functions-websocket-public-beta-verification/) · [WAF rate limiting](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting) · [rate-limit SDK](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting-sdk) · [AI Gateway spend](https://vercel.com/docs/ai-gateway/observability-and-spend)
- Chrome: [offscreen API](https://developer.chrome.com/docs/extensions/reference/api/offscreen) · [MV3 mic permission thread](https://groups.google.com/a/chromium.org/g/chromium-extensions/c/0E-rWDb98J4)
- Turn detection and voice-activity detection: [vad-web](https://npmjs.com/package/@ricky0123/vad-web) · [Hinglish turn detector](https://huggingface.co/deveshu/hinglish-turn-detector) · [Smart Turn Hinglish](https://huggingface.co/abhishek-040010/smart-turn-hinglish)
- Inference speed: [Groq vs Cerebras vs Gemini](https://dev.to/build996/groq-vs-cerebras-vs-gemini-which-free-ai-api-is-actually-fastest-in-2026-25h1) · [Cerebras on Gemini 3.5 Flash](https://www.cerebras.ai/blog/which-is-faster-gemini-3-5-flash-or-kimi-k2-6-on-cerebras)
