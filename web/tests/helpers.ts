import type { Page } from "@playwright/test";

// Every test chooses its Language Mix, so changing the default never breaks them. Only if unset, so a choice survives reload.
// Hold-to-talk too, unless a test turns Hands-free on (openHandsFree).
// Every spoken line gets a short fake voice unless a test mocks /api/speak itself (its route wins): the server has no
// key in tests, and the browser-voice fallback's timing in headless Chrome made Hands-free tests flaky.
export async function setupPage(page: Page) {
  await page.addInitScript(() => {
    localStorage.getItem("nischay.language") ?? localStorage.setItem("nischay.language", "hinglish");
    localStorage.getItem("nischay.handsFree") ?? localStorage.setItem("nischay.handsFree", "false");
    localStorage.getItem("nischay.script") ?? localStorage.setItem("nischay.script", "roman");
  });
  await page.route("**/api/speak", (route) => route.fulfill({ body: VOICE_WAV, contentType: "audio/wav" }));
}

// Replaces browser speech recognition: each Space hold "hears" the next queued utterance.
// Audio recording is off unless `record` is set, so most tests exercise the browser-transcript fallback.
// "tone" is a loud stream (counts as speech), "silence" a silent one; both feed the real MediaRecorder.
// "burst" (600 ms tone) or a list of ms (tone, silence, tone, …, then silence) plays on the first mic open
// only, so Hands-free listening again afterwards hears silence; "noise" plays the burst on every open. It starts when
// the page starts listening (connects its loudness meter), not when it asks for the mic: on a slow CI machine that
// gap ate most of the burst.
export async function fakeMic(page: Page, record: false | "tone" | "silence" | "burst" | "noise" | number[] = false) {
  await page.addInitScript((record) => {
    const w = window as unknown as Record<string, unknown> & { __said: string[]; __played?: boolean };
    w.__said = [];
    const pattern = record === "burst" || record === "noise" ? [600] : Array.isArray(record) ? record : null;
    const plays = new WeakMap<MediaStream, () => void>();
    const connect = AudioContext.prototype.createMediaStreamSource;
    AudioContext.prototype.createMediaStreamSource = function (stream) {
      plays.get(stream)?.();
      plays.delete(stream);
      return connect.call(this, stream);
    };
    navigator.mediaDevices.getUserMedia = record
      ? async () => {
          const ctx = new AudioContext();
          await ctx.resume();
          const dest = ctx.createMediaStreamDestination();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain).connect(dest);
          gain.gain.value = record === "tone" ? 1 : 0; // "noise": silent until its burst
          if (pattern && (record === "noise" || !w.__played)) {
            w.__played = true;
            plays.set(dest.stream, () => {
              let t = ctx.currentTime;
              pattern.forEach((ms, i) => {
                gain.gain.setValueAtTime(i % 2 ? 0 : 1, t);
                t += ms / 1000;
              });
              gain.gain.setValueAtTime(0, t);
            });
          }
          osc.start();
          return dest.stream;
        }
      : () => Promise.reject(new DOMException("denied", "NotAllowedError"));
    class FakeRecognition {
      onresult?: (e: unknown) => void;
      onend?: () => void;
      stopped = false;
      start() {
        // a rough interim guess while listening, as Chrome gives; the panel must never show it
        const t = w.__said[0];
        if (t) setTimeout(() => this.stopped || this.onresult?.({ results: [[{ transcript: `${t}…` }]] }), 0);
      }
      stop() {
        this.stopped = true;
        const t = w.__said.shift();
        if (t) this.onresult?.({ results: [[{ transcript: t }]] });
        setTimeout(() => this.onend?.(), 0);
      }
    }
    w.SpeechRecognition = FakeRecognition;
    w.webkitSpeechRecognition = FakeRecognition;
  }, record);
}

export async function speak(page: Page, text: string) {
  await page.evaluate((t) => (window as unknown as { __said: string[] }).__said.push(t), text);
  await page.keyboard.down("Space");
  await page.keyboard.up("Space");
}

// A 440 Hz tone of `samples` at 16 kHz.
export const wav = (samples: number) => {
  const pcm = Buffer.alloc(samples * 2);
  for (let i = 0; i < samples; i++) pcm.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * i) / 16000) * 3000), i * 2);
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.length, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(16000, 24);
  h.writeUInt32LE(32000, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([h, pcm]);
};
export const VOICE_WAV = wav(3200);
