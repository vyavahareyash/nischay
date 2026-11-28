# Voice test script

Read each line aloud at normal speed, the way you'd talk to a friend. Don't slow down or put on an accent. After each line, copy what the app heard into the **Heard** column.

Use Chrome, with your usual mic (laptop or earphones). Note which one: ______

---

## Part A: Chrome extension on real LeetCode

Setup: extension loaded with your keys (see README; no server needed), https://leetcode.com/problems/two-sum/ open with the editor loaded. The **Nischay** panel sits bottom-right. **Hold** its orange button (or Space, when the editor isn't focused) while speaking. Allow the mic when Chrome asks.

| # | Say / do this | Expect | What happened |
|---|---|---|---|
| A1 | "Hello, testing one two three." | Your words appear in the panel (mic works on leetcode.com) | |
| A2 | "Main ek hash map banaunga, har number ke liye check karunga ki target minus number map mein hai ya nahi." | "Maine yeh samjha" card about Two Sum (Problem read from the page) | |
| A3 | Say "Haan" | Numbered `#`/`//` comments appear at the **top of LeetCode's editor**, your code below untouched; Cmd/Ctrl+Z removes them | |
| A4 | Say the approach back in English | Score card | |
| A5 | Open another problem (e.g. Valid Parentheses), click **Start over**, explain it | Restatement is about the new problem | |

If A1 shows a mic permission error, or A3 shows "LeetCode ka editor nahi mila", stop and tell me, because those are the two things automated tests can't check on real LeetCode.

---

## Part B: Full flow in the web app (Two Sum)

Setup: Nischay running with your Gemini key (`docker compose up` or `npm run dev`), http://localhost:3000 open in Chrome. Hold the mic button **or Space** while speaking. Click **Start over** between runs.

### Run 1: Happy path

| # | Say this | Expect | Heard / what happened |
|---|---|---|---|
| B1 | "Main ek hash map banaunga. Har number ke liye check karunga ki target minus number map mein hai ya nahi. Agar hai toh dono indexes return kar do, warna current number ko map mein daal do." | "Maine yeh samjha" card, restatement in Hinglish | |
| B2 | "Haan." | Pseudocode in editor + "Interview mein aise bolo" card read aloud | |
| B3 | "First, I create a hash map from value to index. Then for each number I check if target minus that number is already in the map. If it is, I return both indexes, otherwise I store the number. This is O of n time and O of n space." | Score 4–5/5 | |
| B4 | "I use a map and return the answer." | Low score, improve tip mentions missing steps / complexity | |

### Run 2: Gap Question (approach that breaks)

| # | Say this | Expect | Heard / what happened |
|---|---|---|---|
| B5 | "Main pehle saare numbers map mein daal dunga, phir har number ke liye dekhunga ki target minus number map mein hai ya nahi." | A Gap Question (same element used twice, e.g. target 6 with a 3) instead of a restatement | |
| B6 | "Haan, index alag hona chahiye, toh check karunga ki map wala index current index se alag ho." | Now a "Maine yeh samjha" card | |

### Run 3: Correction

| # | Say this | Expect | Heard / what happened |
|---|---|---|---|
| B7 | "Do loops lagaunga, har pair ka sum check karunga." | Restatement of brute force | |
| B8 | "Nahi." | "Kaunsa part galat hai?" | |
| B9 | "Do loops nahi, ek hi loop aur hash map use karunga." | New restatement mentioning hash map | |

### Run 4: Edge cases

| # | Say this | Expect | Heard / what happened |
|---|---|---|---|
| B10 | Tap Space without speaking | "Kuch sunai nahi diya…" | |
| B11 | Say B1 with a fan or music on | Still understood? | |
| B12 | Say B1 in your other language + English (Marathi, Tamil, …), if you speak one | Restatement still sensible? | |

---

## What to send back

1. The Part A panel log (paste it).
2. This file with the **Heard** column filled in, or just the rows that went wrong.
3. Anything that felt slow, confusing or wrong, in your own words.

The rows that matter most: **A1** (decides whether voice works on LeetCode at all), **A2** and **B1** (Hinglish accuracy, the biggest risk) and **B5** (whether Gemini asks Gap Questions only when it should).
