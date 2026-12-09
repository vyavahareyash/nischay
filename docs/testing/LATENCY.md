# Latency and voice test

Plan Task 1 ([final-round plan](../superpowers/plans/2026-12-08-final-round.md), issue #20). Run on 9 Dec 2026 with `npm run latency` ([web/scripts/latency.mts](../../web/scripts/latency.mts)) on one recorded Hinglish clip. Each item is the median of 3 runs.

## Results

| Item | Median | Runs (ms) | Notes |
|---|---|---|---|
| (a) Sarvam STT `saaras:v4` | 676 ms | 749, 676, 425 | Heard the line word for word |
| (b) Gemini coach turn, `gemini-3.5-flash-lite` | ~2,115 ms | failed, 2417, 1813 | Median of the 2 good runs; the error of the failed run was not recorded |
| (c) Sarvam TTS full, English, `en-IN` | 1,535 ms | 2935, 1535, 1301 | 31-word line |
| (d) Sarvam TTS full, Hinglish, `hi-IN` | 710 ms | 794, 694, 710 | 12-word line |
| (e) Sarvam TTS stream, first byte, English | 176 ms | 156, 482, 176 | |
| (e) Sarvam TTS stream, first byte, Hinglish | 163 ms | 205, 163, 152 | |
| (f) Sarvam-30B chat | — | — | `400`: the model is deprecated; Sarvam offers `sarvam-105b` and `sarvam-105b-conversations` |

All voices: `bulbul:v4-flash`, speaker `simran_en_customer`.

**End to end**, from the Student stopping to Nischay's first sound, (a) + (b) + the slower (e): **about 2.97 s**. The coach turn is about 70% of it.

## Decisions

- **`SPEAK_ALL = true`.** The Hinglish line in `simran_en_customer` sounds natural, so in Hands-free every Nischay reply is spoken (#25).
- **Speaker and language code.** Keep `simran_en_customer` for every card. `target_language_code` is `en-IN` for cards marked English (Model Explanation, score card) and `LANGUAGES[language].stt` otherwise (`hi-IN` for Hinglish).
- **Sarvam-30B: drop for the final.** It is deprecated. Trying `sarvam-105b` as the coach (an all-Indian stack) is a follow-up after Dec 13.
- **Task 6 (real-time STT, #27): no-go for the final.** End to end is over 2.5 s, but STT is only ~0.7 s of it, so streaming it saves little. **If time remains after Task 5, do Task 7 (#28)**, which goes after the 2.1 s coach turn.
  - **Update, 9 Dec 2026:** #27 was built anyway, for the live captions and Sarvam's end of turn rather than for speed. It is off unless `NISCHAY_REALTIME=1`, so the no-go still holds for the demo until the relay check below passes.
  - **Relay check on Vercel: not done yet.** Needed: partial transcripts arrive while speaking Hinglish, and the turn ends about 1 s after silence. Record the result here; if it fails, leave the flag off and write down why.
  - **Known costs of the fallback:** when the loudness safety net ends a turn, or the socket fails mid-turn, the same audio is billed twice (streamed, then sent to `/api/transcribe`). The logged cost is worked out from the audio bytes relayed, not from Sarvam's `audio_duration_s`.
- **Worth knowing for later:** the streamed voice starts in ~0.2 s against 0.7–1.5 s for the full reply. Playing streamed audio is web-demo only until LeetCode's page rules are checked ([research](../research/final-round-architecture.md)).

## Re-running

Put one Hinglish `.webm` or `.m4a` clip in `tmp/nischay-latency/` (git-ignored), then `cd web && npm run latency -- ../tmp/nischay-latency [--speakers=a,b]`. Every voice reply is saved there as MP3. Row (f) will keep failing until the script's model is changed to `sarvam-105b`.
