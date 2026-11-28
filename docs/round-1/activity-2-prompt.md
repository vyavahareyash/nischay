# Hackathon Activity 2: App Builder Prompt for Nischay (Wispr Flow Dictation)

> **How to use:** Read the script below into your microphone with Wispr Flow active on the submission text box. It is written as the prompt you would paste into an AI app builder (Lovable, Bolt, v0, etc.). Say "new paragraph" or pause between sections; read the quoted Hinglish lines naturally.
> **Length:** ~790 words (~5 minutes speaking), within the 80–800 word limit.

---

### Voice Dictation Script

Build a working web prototype of Nischay, a voice-first coding copilot for Indian engineering students practising LeetCode-style problems. The student speaks their logic in their own language mix; Nischay turns it into pseudocode in the editor and coaches them to explain it in clear interview English.

**Users.** Students from tier-2 and tier-3 Indian engineering colleges. They think in Hindi, Tamil, Telugu, Marathi, Bengali or Kannada, mixed with English technical words in one sentence, like "array ko sort karo, phir do pointers lagao." Accents vary by region, they practise in noisy hostels with fans and roommates, and use cheap laptop or earphone mics. They know the logic but freeze when explaining it in English.

**The screen.** One page, three columns on desktop, stacked on mobile. Left: problem statement. Middle: Monaco code editor, Python. Right: the Nischay panel, with a scrolling feed of cards, a language chip defaulting to Hinglish (options: Hindi, Hinglish, English, and Tamil, Telugu, Marathi, Bengali or Kannada each plus English), and a large round "Hold to speak" mic button, also triggered by holding Space.

**Speech engine.** Use Wispr Flow's streaming speech-to-text API, sending the problem's variable names and algorithm terms as dictionary context, such as nums, target, hash map, two pointer, sliding window, memoization. If unavailable, fall back to browser speech recognition set to en-IN. Show the live transcript as they speak.

**Voice flow.**

Step one. On load, Nischay shows: "Problem samajh aaya? Apna approach bolo, jaise dost ko samjhate ho. Hindi, English, mix, sab chalega."

Step two. The student holds the mic and explains, for example: "Main ek hash map banaunga, har number ke liye check karunga ki target minus number map mein hai ya nahi, agar hai toh dono indexes return kar do."

Step three. Within two seconds of release, show a card titled "Maine yeh samjha" with a one-line restatement in their language mix and two buttons, "Haan, sahi hai" and "Nahi, fix karo". They can also say haan or nahi. Nothing enters the editor until they confirm.

Step four. Insert numbered English pseudocode as comments at the top of the editor, for example: one, create an empty hash map from value to index. Two, loop through nums. Three, compute complement as target minus the current number. Four, if complement is in the map, return both indexes. Five, otherwise store the current number. Never write actual Python code.

Step five. If the logic has a gap, do not correct it. Ask one Socratic question in their mix, like "Agar same number do baar aaye toh kya hoga?", then return to step three when they answer.

Step six. Show a card titled "Interview mein aise bolo" with a two to three sentence professional English explanation, including time and space complexity in plain words. Read it aloud in an Indian English voice, with a "Play again" button.

Step seven. Prompt: "Ab tum English mein bolo." The student repeats it in English. Score out of five on covering every step, naming complexity, and using connecting words like first, then, because. Show one strength, one phrase to improve, and buttons "Try again" and "Next problem".

**When things go wrong.**

Noise. Show a live mic level bar. If confidence is low or over a third of words are unclear, skip the restatement and show "Thoda shor hai, kuch words miss ho gaye," with unclear parts as grey dots, asking them to repeat only that part. After two noisy attempts, suggest earphones and offer a text box.

Accents. Never ask the student to change their accent. Map common mishearings to the right term before display: "has map" to hash map, "to pointer" to two pointer, "dee pee" to DP, "are ray" to array. Underline corrected terms so the student can tap to undo.

Mixed languages. Accept any mix within a sentence, in Roman or native script, and show transcripts in Roman script. Reply in the chip's language mix; if the student mostly uses another language for two turns, ask once, "Tamil plus English mein baat karein?", and switch on yes. Pseudocode and interview cards are always English.

Misheard input. On "nahi", ask "Kaunsa part galat hai? Bas woh part bolo," merge the fix, and confirm again. Voice commands always work: "undo" removes the last insertion, "phir se" repeats the last message, "ruko" stops playback.

Silence and rambling. After five seconds of silence while holding the mic, show "Koi baat nahi, pehla step hi bolo. Input kya hai?" Ignore fillers like umm and matlab. Stop recording after ninety seconds and summarise what was captured.

**Sample data.** Hard-code Two Sum, Valid Parentheses and Maximum Subarray, each with statement, function signature, dictionary terms and expected pseudocode. No backend, no accounts; keep history in local storage.

**Tone.** A friendly college senior, never a scolding teacher.

---

### Notes for the submitter

- Hinglish lines in quotes are intentional: they show the builder the exact copy to display. Wispr Flow should keep them in Roman script; fix any that come out in Devanagari before submitting.
- Bold section labels won't survive dictation; say them as plain words followed by a full stop ("Users. Engineering students…"), which is how the script is written.
