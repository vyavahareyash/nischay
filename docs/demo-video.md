# Demo video script

Target: **2:50**, under the 3:00 limit. Shows the product working on real LeetCode, then the web demo the judges will start themselves. **Narration** is your voice-over in English (for the judges). **Say into Nischay** is what you speak into the mic during the demo. Cut every wait for Gemini in editing; the times below assume the cuts.

## Before you record

- Load the extension with a Gemini key **and a Sarvam key**. Without Sarvam, Gemini's free tier speaks only 10 times a day, and retakes will use them up.
- Open https://leetcode.com/problems/two-sum/ with an empty Python editor. Click **Start over** in the panel before each take.
- Use earphones with a mic, in a quiet room. Do one full rehearsal take you don't plan to use.
- Record the screen at 1080p, browser zoomed so the panel text can be read.

## Script

### 0:00–0:15 · The problem

| Screen | Narration |
|---|---|
| Your face, or LeetCode's Two Sum page | “Millions of engineering students in India solve problems in Hinglish, Tamil or Marathi in their heads. Then the interviewer says ‘walk me through your approach’, in English, and they freeze. Nischay is a voice coach for exactly that gap.” |

### 0:15–0:25 · Meet Nischay

| Screen | Narration |
|---|---|
| Zoom on the Nischay panel, bottom-right of LeetCode | “It’s a Chrome extension that sits on any LeetCode problem. I hold the mic and explain my approach the way I’d explain it to a friend.” |

### 0:25–0:55 · A gap in the logic gets a question, not the answer

| Screen | Say into Nischay |
|---|---|
| Hold the orange button | “Main pehle saare numbers map mein daal dunga, phir har number ke liye dekhunga ki target minus number map mein hai ya nahi.” |
| Gap Question card appears (same element used twice) | *(Narration)* “My approach has a bug: it can use the same number twice. Nischay doesn’t fix it for me. It asks one question back, in Hinglish.” |
| Hold the button | “Haan, index alag hona chahiye, toh check karunga ki map wala index current index se alag ho.” |

### 0:55–1:20 · Restate, confirm, pseudocode

| Screen | Say into Nischay / Narration |
|---|---|
| “Maine yeh samjha” card | *(Narration)* “Now it restates what it understood, so I can check it heard me right.” |
| Hold the button | “Haan.” |
| Numbered comments land at the top of LeetCode’s editor | *(Narration)* “My own logic lands in the editor as pseudocode. Nischay never writes the code. I still have to.” |

### 1:20–2:00 · Say it in interview English, get scored

| Screen | Say into Nischay / Narration |
|---|---|
| “Interview mein aise bolo” card, tap **Suno** | *(Let the model explanation play for about 5 seconds, then fade it down.)* “Here’s how to say the same approach in interview English, complexity included.” |
| Hold the button | “First, I create a hash map from value to index. Then for each number I check if target minus that number is already in the map. If it is, I return both indexes, otherwise I store the number. This is O of n time and O of n space.” |
| Score card: score out of 5, one strength, one fix | *(Narration)* “Then I say it back myself and get a score, with one thing I did well and one thing to fix. That’s one practice problem turned into a mock interview.” |

### 2:00–2:20 · Other languages

| Screen | Say into Nischay / Narration |
|---|---|
| **Start over**, switch the language chip to Marathi + English (or the mix you speak) | *(Narration)* “It isn’t only Hinglish. Seven language mixes, with speech built for Indian languages.” |
| Hold the button | “Aadhi ek hashmap banvuya, ani pratyek number sathi target minus number map madhe aahe ka te check karuya.” |
| Restatement card in that mix | *(No narration, let the card show for about 2 seconds.)* |

### 2:20–2:40 · Runs with one command, even without keys

| Screen | Narration |
|---|---|
| Terminal: `docker compose up`, then localhost:3000 showing the “GEMINI_API_KEY not set” banner | “The web demo starts with one command. Without a key it still opens and tells you coaching is off. Add a free Gemini key and the same flow runs on Two Sum.” |

### 2:40–2:50 · Close

| Screen | Narration |
|---|---|
| Nischay banner with the GitHub link | “No Nischay server: students use their own free keys, and if a speech service fails it falls back step by step. Nischay: think in your language, interview in English.” |

## Upload

YouTube, **Unlisted**, title “Nischay: voice coach for coding interviews (demo)”. Check the final length is under 3:00 before uploading.
