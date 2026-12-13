import { expect, test } from "@playwright/test";
import { geminiInr, sttInr, ttsInr } from "../lib/cost";

// Pure price checks (ADR 0013). Expected values are worked by hand from the prices checked on 8 Dec 2026.

test("Gemini input: 1M tokens at $0.30 is ₹25.50", () => {
  expect(geminiInr({ promptTokenCount: 1_000_000, candidatesTokenCount: 0 })).toBeCloseTo(25.5);
});

test("Gemini thinking tokens are billed as output: 1M at $2.50 is ₹212.50", () => {
  expect(geminiInr({ thoughtsTokenCount: 1_000_000 })).toBeCloseTo(212.5);
});

test("Gemini output: 1M reply tokens at $2.50 is ₹212.50", () => {
  expect(geminiInr({ candidatesTokenCount: 1_000_000 })).toBeCloseTo(212.5);
});

test("Sarvam speech-to-text: 60 s at ₹0.49/min is ₹0.49", () => {
  expect(sttInr(60)).toBeCloseTo(0.49);
});

test("Sarvam voice: 1,000 characters at ₹2 per 1,000 is ₹2", () => {
  expect(ttsInr(1000)).toBeCloseTo(2);
});

test("no usage data costs ₹0, never NaN", () => {
  expect(geminiInr(undefined)).toBe(0);
  expect(geminiInr({})).toBe(0);
});

test("reasoning model prices: 1M thinking tokens at $3.75 is ₹318.75, not the coach's rate", () => {
  expect(geminiInr({ thoughtsTokenCount: 1_000_000 }, [0.75, 3.75])).toBeCloseTo(318.75);
  expect(geminiInr({ promptTokenCount: 1_000_000 }, [0.75, 3.75])).toBeCloseTo(63.75);
});
