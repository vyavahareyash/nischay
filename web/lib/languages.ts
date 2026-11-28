// The Student's Language Mix is one parameter. Adding a language is one entry in LANGUAGES: the coach
// replies in it. Fixed UI strings are English unless the language has a reviewed set in UI_BY_LANGUAGE.

// name: what the coach is told to reply in. stt: Sarvam's language hint. browser: the fallback recognizer's
// locale (en-IN for Hinglish keeps its output in Roman script). tone: extra persona rules, if any.
export const LANGUAGES = {
  hinglish: {
    label: "Hinglish",
    name: "Hinglish (Hindi + English)",
    stt: "hi-IN",
    browser: "en-IN",
    tone: 'Address the student as "tum". Never use "tu", "Soch" or "Socho".',
  },
  tamil: { label: "Tamil + English", name: "Tanglish (Tamil + English)", stt: "ta-IN", browser: "ta-IN" },
  telugu: { label: "Telugu + English", name: "Telugu + English mix", stt: "te-IN", browser: "te-IN" },
  kannada: { label: "Kannada + English", name: "Kannada + English mix", stt: "kn-IN", browser: "kn-IN" },
  marathi: {
    label: "Marathi + English",
    name: "Marathi + English mix",
    stt: "mr-IN",
    browser: "mr-IN",
    tone: 'Use Marathi words, never Hindi ones: "ani" not "aur", "aadhi"/"pahile" not "pehle", "sathi" not "ke liye", "cha/chi/che" not "ka/ki/ke", "aahe" not "hai", "sanga" not "batao".',
  },
  bengali: { label: "Bengali + English", name: "Bengali + English mix", stt: "bn-IN", browser: "bn-IN" },
  english: { label: "English", name: "simple Indian English", stt: "en-IN", browser: "en-IN" },
} as const;

export type Language = keyof typeof LANGUAGES;
export const DEFAULT_LANGUAGE: Language = "hinglish";
export const isLanguage = (x: unknown): x is Language => typeof x === "string" && Object.hasOwn(LANGUAGES, x);

// Every fixed line the Student sees.
export const UI_EN = {
  greeting: "Understood the problem? Explain your approach, like you would to a friend. Any language mix works.",
  restated: "Here's what I understood",
  confirmAsk: 'Is that right? Say "yes" or "no".',
  confirmYes: "Yes, that's right",
  confirmNo: "No, fix it",
  whichPart: "Which part is wrong? Just say that part.",
  interviewTitle: "Say it like this in an interview",
  nowYou: "The pseudocode steps are now at the top of the code editor. Next, say it in English: hold the mic and explain the same approach.",
  hintTitle: "Hint",
  askHint: "Give me a hint",
  hold: "Hold to speak",
  holdSpace: "or hold Space",
  listening: "Listening…",
  thinking: "Thinking…",
  listen: "🔊 Listen",
  voiceLoading: "Making the voice…",
  startOver: "Start over",
  holdLonger: "Keep holding the mic while you speak, then let go.",
  notHeard: "I couldn't hear anything. Come a little closer and speak a little louder.",
  micDenied: "I need mic permission. Allow it in the browser.",
  sttFallback: "Better transcription isn't working right now, so I'm using the browser's.",
  editorMissing: "Couldn't find LeetCode's editor, so the pseudocode didn't go into it.",
  stages: ["Approach", "Interview English", "Code"],
  done: "Explanation done! The pseudocode steps are at the very top of the code editor, as comment lines. Now write the code yourself, one step at a time. Want to try another approach? Press Start over.",
};
export type Ui = typeof UI_EN;

const UI_HINGLISH: Ui = {
  greeting: "Problem samajh aaya? Apna approach bolo, jaise dost ko samjhate ho. Hindi, English, mix, sab chalega.",
  restated: "Maine yeh samjha",
  confirmAsk: 'Sahi hai? "Haan" ya "nahi" bolo.',
  confirmYes: "Haan, sahi hai",
  confirmNo: "Nahi, fix karo",
  whichPart: "Kaunsa part galat hai? Bas woh part bolo.",
  interviewTitle: "Interview mein aise bolo",
  nowYou: "Pseudocode ke steps ab code editor mein sabse upar hain. Ab English mein bolo: mic dabao aur same approach explain karo.",
  hintTitle: "Hint",
  askHint: "Hint do",
  hold: "Hold to speak",
  holdSpace: "or hold Space",
  listening: "Sun raha hoon…",
  thinking: "Soch raha hoon…",
  listen: "🔊 Suno",
  voiceLoading: "Aawaz bana raha hoon…",
  startOver: "Start over",
  holdLonger: "Mic ko dabake rakho jab tak bol rahe ho, phir chhodo.",
  notHeard: "Kuch sunai nahi diya. Thoda paas aake, thoda zor se bolo.",
  micDenied: "Mic permission chahiye. Browser mein allow karo.",
  sttFallback: "Behtar transcription abhi nahi chal rahi, browser wali use kar raha hoon.",
  editorMissing: "LeetCode ka editor nahi mila, isliye pseudocode editor mein nahi gaya.",
  stages: ["Approach", "Interview English", "Code"],
  done: "Explanation ho gaya! Pseudocode ke steps code editor mein sabse upar, comments ke roop mein hain. Ab ek-ek step karke khud code likho. Naya approach try karna hai? Start over dabao.",
};

// Reviewed UI sets; add one here once a native speaker has written or checked it.
const UI_BY_LANGUAGE: Partial<Record<Language, Ui>> = { hinglish: UI_HINGLISH };
export const uiFor = (l: Language): Ui => UI_BY_LANGUAGE[l] ?? UI_EN;
