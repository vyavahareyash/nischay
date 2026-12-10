(() => {
  // lib/languages.ts
  var LANGUAGES = {
    hinglish: {
      label: "Hinglish",
      name: "Hinglish (Hindi + English)",
      stt: "hi-IN",
      browser: "en-IN",
      tone: 'Address the student as "tum". Never use "tu", "Soch" or "Socho".'
    },
    tamil: { label: "Tamil + English", name: "Tanglish (Tamil + English)", stt: "ta-IN", browser: "ta-IN" },
    telugu: { label: "Telugu + English", name: "Telugu + English mix", stt: "te-IN", browser: "te-IN" },
    kannada: { label: "Kannada + English", name: "Kannada + English mix", stt: "kn-IN", browser: "kn-IN" },
    marathi: {
      label: "Marathi + English",
      name: "Marathi + English mix",
      stt: "mr-IN",
      browser: "mr-IN",
      tone: 'Use Marathi words, never Hindi ones: "ani" not "aur", "aadhi"/"pahile" not "pehle", "sathi" not "ke liye", "cha/chi/che" not "ka/ki/ke", "aahe" not "hai", "sanga" not "batao".'
    },
    bengali: { label: "Bengali + English", name: "Bengali + English mix", stt: "bn-IN", browser: "bn-IN" },
    english: { label: "English", name: "simple Indian English", stt: "en-IN", browser: "en-IN" }
  };
  var DEFAULT_LANGUAGE = "english";
  var isLanguage = (x) => typeof x === "string" && Object.hasOwn(LANGUAGES, x);
  var UI_EN = {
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
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "Listening\u2026",
    speaking: "Speaking\u2026",
    thinking: "Thinking\u2026",
    listen: "\u{1F50A} Listen",
    voiceLoading: "Making the voice\u2026",
    startOver: "Start over",
    holdLonger: "Keep holding the mic while you speak, then let go.",
    notHeard: "I couldn't hear anything. Come a little closer and speak a little louder.",
    micDenied: "I need mic permission. Allow it in the browser.",
    sttFallback: "Better transcription isn't working right now, so I'm using the browser's.",
    editorMissing: "Couldn't find LeetCode's editor, so the pseudocode didn't go into it.",
    busy: "Lots of students practising right now. Try again in a minute.",
    stages: ["Approach", "Interview English", "Code"],
    goToCode: "Go to Code",
    getCode: "Show code",
    codeReady: "Here is the code based on your approach. I've also added it to the editor.",
    done: 'Explanation done! The pseudocode steps are at the very top of the code editor, as comment lines. Write the code yourself one step at a time, or click "Show code" / ask me for the code. Want to try another approach? Press Start over.'
  };
  var UI_HINGLISH = {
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
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "Sun raha hoon\u2026",
    speaking: "Bol raha hoon\u2026",
    thinking: "Soch raha hoon\u2026",
    listen: "\u{1F50A} Suno",
    voiceLoading: "Aawaz bana raha hoon\u2026",
    startOver: "Start over",
    holdLonger: "Mic ko dabake rakho jab tak bol rahe ho, phir chhodo.",
    notHeard: "Kuch sunai nahi diya. Thoda paas aake, thoda zor se bolo.",
    micDenied: "Mic permission chahiye. Browser mein allow karo.",
    sttFallback: "Behtar transcription abhi nahi chal rahi, browser wali use kar raha hoon.",
    editorMissing: "LeetCode ka editor nahi mila, isliye pseudocode editor mein nahi gaya.",
    busy: "Abhi bahut students practice kar rahe hain. Ek minute mein phir try karo.",
    stages: ["Approach", "Interview English", "Code"],
    goToCode: "Code pe chalo",
    getCode: "Code dikhao",
    codeReady: "Tumhare approach ke hisaab se code ready hai. Maine editor mein bhi daal diya hai.",
    done: 'Explanation ho gaya! Pseudocode ke steps code editor mein sabse upar, comments ke roop mein hain. Ab ek-ek step karke khud code likho, ya "Code dikhao" dabao / mic se code maango. Naya approach try karna hai? Start over dabao.'
  };
  var UI_MARATHI = {
    greeting: "Problem \u0938\u092E\u091C\u0932\u093E? \u0924\u0941\u092E\u091A\u093E approach \u0938\u093E\u0902\u0917\u093E, \u091C\u0938\u0902 \u092E\u093F\u0924\u094D\u0930\u093E\u0932\u093E \u0938\u093E\u0902\u0917\u0924\u093E. Marathi, English, mix - \u0938\u0917\u0933\u0902 \u091A\u093E\u0932\u0947\u0932.",
    restated: "\u092E\u0932\u093E \u0939\u0947 \u0938\u092E\u091C\u0932\u0902",
    confirmAsk: '\u092C\u0930\u094B\u092C\u0930 \u0906\u0939\u0947 \u0915\u093E? "\u0939\u094B" \u0915\u093F\u0902\u0935\u093E "\u0928\u093E\u0939\u0940" \u0938\u093E\u0902\u0917\u093E.',
    confirmYes: "\u0939\u094B, \u092C\u0930\u094B\u092C\u0930 \u0906\u0939\u0947",
    confirmNo: "\u0928\u093E\u0939\u0940, \u092C\u0926\u0932\u093E\u092F\u091A\u0902 \u0906\u0939\u0947",
    whichPart: "\u0915\u094B\u0923\u0924\u093E \u092D\u093E\u0917 \u091A\u0941\u0915\u0940\u091A\u093E \u0906\u0939\u0947? \u0924\u094B\u091A \u0938\u093E\u0902\u0917\u093E.",
    interviewTitle: "Interview \u092E\u0927\u094D\u092F\u0947 \u0905\u0938\u0902 \u0938\u093E\u0902\u0917\u093E",
    nowYou: "Pseudocode steps \u0906\u0924\u093E code editor \u092E\u0927\u094D\u092F\u0947 \u0938\u0917\u0933\u094D\u092F\u093E\u0924 \u0935\u0930 \u0906\u0939\u0947\u0924. \u0906\u0924\u093E English \u092E\u0927\u094D\u092F\u0947 \u0938\u093E\u0902\u0917\u093E: mic \u0926\u093E\u092C\u093E \u0906\u0923\u093F \u0924\u094B\u091A approach explain \u0915\u0930\u093E.",
    hintTitle: "Hint",
    askHint: "Hint \u0926\u094D\u092F\u093E",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "\u0910\u0915\u0924\u094B\u092F\u2026",
    speaking: "\u092C\u094B\u0932\u0924\u094B\u092F\u2026",
    thinking: "\u0935\u093F\u091A\u093E\u0930 \u0915\u0930\u0924\u094B\u092F\u2026",
    listen: "\u{1F50A} \u0910\u0915\u093E",
    voiceLoading: "\u0906\u0935\u093E\u091C \u0924\u092F\u093E\u0930 \u0915\u0930\u0924\u094B\u092F\u2026",
    startOver: "Start over",
    holdLonger: "\u092C\u094B\u0932\u0924 \u0905\u0938\u0924\u093E\u0928\u093E mic \u0926\u093E\u092C\u0942\u0928 \u0920\u0947\u0935\u093E, \u092E\u0917 \u0938\u094B\u0921\u093E.",
    notHeard: "\u0915\u093E\u0939\u0940 \u0910\u0915\u0942 \u0906\u0932\u0902 \u0928\u093E\u0939\u0940. \u091C\u0935\u0933 \u092F\u093E \u0906\u0923\u093F \u091C\u094B\u0930\u093E\u0924 \u092C\u094B\u0932\u093E.",
    micDenied: "Mic permission \u0939\u0935\u0902 \u0906\u0939\u0947. Browser \u092E\u0927\u094D\u092F\u0947 allow \u0915\u0930\u093E.",
    sttFallback: "\u091A\u093E\u0902\u0917\u0932\u0940 transcription \u0906\u0924\u094D\u0924\u093E \u0915\u093E\u092E \u0915\u0930\u0924 \u0928\u093E\u0939\u0940, browser \u091A\u0940 \u0935\u093E\u092A\u0930\u0924\u094B\u092F.",
    editorMissing: "LeetCode \u091A\u093E editor \u0938\u093E\u092A\u0921\u0932\u093E \u0928\u093E\u0939\u0940, \u0924\u094D\u092F\u093E\u092E\u0941\u0933\u0947 pseudocode editor \u092E\u0927\u094D\u092F\u0947 \u0917\u0947\u0932\u093E \u0928\u093E\u0939\u0940.",
    busy: "\u0906\u0924\u094D\u0924\u093E \u0916\u0942\u092A students practice \u0915\u0930\u0924 \u0906\u0939\u0947\u0924. \u090F\u0915 \u092E\u093F\u0928\u093F\u091F\u093E\u0928\u0947 \u092A\u0930\u0924 try \u0915\u0930\u093E.",
    stages: ["Approach", "Interview English", "Code"],
    goToCode: "Code \u0915\u0921\u0947 \u091A\u0932\u093E",
    getCode: "Code \u0926\u093E\u0916\u0935\u093E",
    codeReady: "\u0924\u0941\u092E\u091A\u094D\u092F\u093E approach \u0928\u0941\u0938\u093E\u0930 code \u0924\u092F\u093E\u0930 \u0906\u0939\u0947. \u092E\u0940 editor \u092E\u0927\u094D\u092F\u0947\u0939\u0940 \u091F\u093E\u0915\u0932\u093E \u0906\u0939\u0947.",
    done: 'Explanation \u091D\u093E\u0932\u0902! Pseudocode steps code editor \u092E\u0927\u094D\u092F\u0947 \u0938\u0917\u0933\u094D\u092F\u093E\u0924 \u0935\u0930, comment lines \u092E\u094D\u0939\u0923\u0942\u0928 \u0906\u0939\u0947\u0924. \u0906\u0924\u093E \u090F\u0915-\u090F\u0915 step \u0938\u094D\u0935\u0924\u0903 code \u0932\u093F\u0939\u093E, \u0915\u093F\u0902\u0935\u093E "Code \u0926\u093E\u0916\u0935\u093E" \u0926\u093E\u092C\u093E. \u0928\u0935\u0940\u0928 approach try \u0915\u0930\u093E\u092F\u091A\u093E \u0906\u0939\u0947? Start over \u0926\u093E\u092C\u093E.'
  };
  var UI_TAMIL = {
    greeting: "Problem \u0BAA\u0BC1\u0BB0\u0BBF\u0BA8\u0BCD\u0BA4\u0BA4\u0BBE? \u0B89\u0B99\u0BCD\u0B95\u0BB3\u0BCD approach \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0BA8\u0BA3\u0BCD\u0BAA\u0BA9\u0BBF\u0B9F\u0BAE\u0BCD \u0B9A\u0BCA\u0BB2\u0BCD\u0BB5\u0BA4\u0BC1 \u0BAA\u0BCB\u0BB2\u0BCD. Tamil, English, mix - \u0B8E\u0BB2\u0BCD\u0BB2\u0BBE\u0BAE\u0BCD \u0B9A\u0BB0\u0BBF\u0BA4\u0BBE\u0BA9\u0BCD.",
    restated: "\u0BA8\u0BBE\u0BA9\u0BCD \u0B87\u0BA4\u0BC8 \u0BAA\u0BC1\u0BB0\u0BBF\u0BA8\u0BCD\u0BA4\u0BC1\u0B95\u0BCA\u0BA3\u0BCD\u0B9F\u0BC7\u0BA9\u0BCD",
    confirmAsk: '"\u0B9A\u0BB0\u0BBF\u0BAF\u0BBE?" "\u0B86\u0BAE\u0BBE" \u0B85\u0BB2\u0BCD\u0BB2\u0BA4\u0BC1 "\u0B87\u0BB2\u0BCD\u0BB2" \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.',
    confirmYes: "\u0B86\u0BAE\u0BBE, \u0B9A\u0BB0\u0BBF\u0BA4\u0BBE\u0BA9\u0BCD",
    confirmNo: "\u0B87\u0BB2\u0BCD\u0BB2, \u0B9A\u0BB0\u0BBF\u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    whichPart: "\u0B8E\u0BA8\u0BCD\u0BA4 part \u0BA4\u0BAA\u0BCD\u0BAA\u0BC1? \u0B85\u0BA4\u0BC8 \u0BAE\u0B9F\u0BCD\u0B9F\u0BC1\u0BAE\u0BCD \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    interviewTitle: "Interview-\u0BB2 \u0B87\u0BAA\u0BCD\u0BAA\u0B9F\u0BBF \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    nowYou: "Pseudocode steps \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 code editor-\u0BB2 \u0BAE\u0BC7\u0BB2\u0BC7 \u0B87\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BC1. \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 English-\u0BB2 \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD: mic \u0BAA\u0BBF\u0B9F\u0BBF\u0BA4\u0BCD\u0BA4\u0BC1 \u0B85\u0BA4\u0BC7 approach explain \u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    hintTitle: "Hint",
    askHint: "Hint \u0B95\u0BCA\u0B9F\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "\u0B95\u0BC7\u0B95\u0BCD\u0B95\u0BC1\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    speaking: "\u0BAA\u0BC7\u0B9A\u0BC1\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    thinking: "\u0BAF\u0BCB\u0B9A\u0BBF\u0B95\u0BCD\u0B95\u0BC1\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    listen: "\u{1F50A} \u0B95\u0BC7\u0BB3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    voiceLoading: "Voice \u0BA4\u0BAF\u0BBE\u0BB0\u0BCD \u0BAA\u0BA3\u0BCD\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    startOver: "Start over",
    holdLonger: "\u0BAA\u0BC7\u0B9A\u0BC1\u0BAE\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 mic \u0BAA\u0BBF\u0B9F\u0BBF\u0BA4\u0BCD\u0BA4\u0BBF\u0BB0\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0BAA\u0BBF\u0BB1\u0B95\u0BC1 \u0BB5\u0BBF\u0B9F\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    notHeard: "\u0B92\u0BA3\u0BCD\u0BA3\u0BC1\u0BAE\u0BCD \u0B95\u0BC7\u0B95\u0BCD\u0B95\u0BB2. \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0BA8\u0BC6\u0BB0\u0BC1\u0B99\u0BCD\u0B95\u0BBF, \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0B89\u0BB0\u0B95\u0BCD\u0B95 \u0BAA\u0BC7\u0B9A\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    micDenied: "Mic permission \u0BB5\u0BC7\u0BA3\u0BC1\u0BAE\u0BCD. Browser-\u0BB2 allow \u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    sttFallback: "Better transcription \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0BB5\u0BC7\u0BB2\u0BC8 \u0B9A\u0BC6\u0BAF\u0BCD\u0BAF\u0BB2, browser-\u0B90 use \u0BAA\u0BA3\u0BCD\u0BB1\u0BC7\u0BA9\u0BCD.",
    editorMissing: "LeetCode editor \u0B95\u0BBF\u0B9F\u0BC8\u0B95\u0BCD\u0B95\u0BB2, pseudocode editor-\u0BB2 \u0BAA\u0BCB\u0B95\u0BB2.",
    busy: "\u0B87\u0BAA\u0BCD\u0BAA\u0BCB \u0BA8\u0BBF\u0BB1\u0BC8\u0BAF students practice \u0BAA\u0BA3\u0BCD\u0BB1\u0BBE\u0B99\u0BCD\u0B95. \u0B92\u0BB0\u0BC1 \u0BA8\u0BBF\u0BAE\u0BBF\u0BB7\u0BAE\u0BCD \u0B95\u0BB4\u0BBF\u0B9A\u0BCD\u0B9A\u0BC1 \u0BAE\u0BB1\u0BC1\u0BAA\u0B9F\u0BBF try \u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95.",
    stages: ["Approach", "Interview English", "Code"],
    goToCode: "Code-\u0B95\u0BCD\u0B95\u0BC1 \u0BAA\u0BCB\u0B99\u0BCD\u0B95",
    getCode: "Code \u0B95\u0BBE\u0B9F\u0BCD\u0B9F\u0BC1\u0B99\u0BCD\u0B95",
    codeReady: "\u0B89\u0B99\u0BCD\u0B95\u0BB3\u0BCD approach-\u0B95\u0BCD\u0B95\u0BC1 \u0B8F\u0BB1\u0BCD\u0BAA code \u0BA4\u0BAF\u0BBE\u0BB0\u0BCD. Editor-\u0BB2\u0BC1\u0BAE\u0BCD \u0B9A\u0BC7\u0BB0\u0BCD\u0BA4\u0BCD\u0BA4\u0BC1\u0BB3\u0BCD\u0BB3\u0BC7\u0BA9\u0BCD.",
    done: 'Explanation \u0BAE\u0BC1\u0B9F\u0BBF\u0B9E\u0BCD\u0B9A\u0BA4\u0BC1! Pseudocode steps code editor-\u0BB2 \u0BAE\u0BC7\u0BB2\u0BC7, comment lines-\u0B86 \u0B87\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BC1. \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0BA8\u0BC0\u0B99\u0BCD\u0B95\u0BB3\u0BC7 code \u0B8E\u0BB4\u0BC1\u0BA4\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0B85\u0BB2\u0BCD\u0BB2\u0BA4\u0BC1 "Code \u0B95\u0BBE\u0B9F\u0BCD\u0B9F\u0BC1\u0B99\u0BCD\u0B95" \u0B85\u0BB4\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD. \u0BB5\u0BC7\u0BB1 approach try \u0BAA\u0BA3\u0BCD\u0BA3\u0BA3\u0BC1\u0BAE\u0BBE? Start over \u0B85\u0BB4\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.'
  };
  var UI_TELUGU = {
    greeting: "Problem \u0C05\u0C30\u0C4D\u0C25\u0C2E\u0C48\u0C02\u0C26\u0C3E? \u0C2E\u0C40 approach \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F, \u0C38\u0C4D\u0C28\u0C47\u0C39\u0C3F\u0C24\u0C41\u0C21\u0C3F\u0C15\u0C3F \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C3F\u0C28\u0C1F\u0C4D\u0C1F\u0C41. Telugu, English, mix - \u0C05\u0C28\u0C4D\u0C28\u0C40 \u0C13\u0C15\u0C47.",
    restated: "\u0C28\u0C47\u0C28\u0C41 \u0C07\u0C26\u0C3F \u0C05\u0C30\u0C4D\u0C25\u0C02 \u0C1A\u0C47\u0C38\u0C41\u0C15\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41",
    confirmAsk: '"\u0C38\u0C30\u0C3F\u0C17\u0C4D\u0C17\u0C3E \u0C09\u0C02\u0C26\u0C3E?" "\u0C05\u0C35\u0C41\u0C28\u0C41" \u0C32\u0C47\u0C26\u0C3E "\u0C32\u0C47\u0C26\u0C41" \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.',
    confirmYes: "\u0C05\u0C35\u0C41\u0C28\u0C41, \u0C38\u0C30\u0C3F\u0C17\u0C4D\u0C17\u0C3E \u0C09\u0C02\u0C26\u0C3F",
    confirmNo: "\u0C32\u0C47\u0C26\u0C41, \u0C2E\u0C3E\u0C30\u0C4D\u0C1A\u0C02\u0C21\u0C3F",
    whichPart: "\u0C0F part \u0C24\u0C2A\u0C4D\u0C2A\u0C41? \u0C05\u0C26\u0C3F \u0C2E\u0C3E\u0C24\u0C4D\u0C30\u0C2E\u0C47 \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.",
    interviewTitle: "Interview \u0C32\u0C4B \u0C07\u0C32\u0C3E \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F",
    nowYou: "Pseudocode steps \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 code editor \u0C32\u0C4B \u0C2A\u0C48\u0C28 \u0C09\u0C28\u0C4D\u0C28\u0C3E\u0C2F\u0C3F. \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 English \u0C32\u0C4B \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F: mic \u0C2A\u0C1F\u0C4D\u0C1F\u0C41\u0C15\u0C41\u0C28\u0C3F \u0C05\u0C26\u0C47 approach explain \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F.",
    hintTitle: "Hint",
    askHint: "Hint \u0C07\u0C35\u0C4D\u0C35\u0C02\u0C21\u0C3F",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "\u0C35\u0C3F\u0C02\u0C1F\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    speaking: "\u0C2E\u0C3E\u0C1F\u0C4D\u0C32\u0C3E\u0C21\u0C41\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    thinking: "\u0C06\u0C32\u0C4B\u0C1A\u0C3F\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    listen: "\u{1F50A} \u0C35\u0C3F\u0C28\u0C02\u0C21\u0C3F",
    voiceLoading: "Voice \u0C24\u0C2F\u0C3E\u0C30\u0C41 \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    startOver: "Start over",
    holdLonger: "\u0C2E\u0C3E\u0C1F\u0C4D\u0C32\u0C3E\u0C21\u0C41\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 mic \u0C2A\u0C1F\u0C4D\u0C1F\u0C41\u0C15\u0C4B\u0C02\u0C21\u0C3F, \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 \u0C35\u0C26\u0C32\u0C02\u0C21\u0C3F.",
    notHeard: "\u0C0F\u0C2E\u0C40 \u0C35\u0C3F\u0C28\u0C2C\u0C21\u0C32\u0C47\u0C26\u0C41. \u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C26\u0C17\u0C4D\u0C17\u0C30\u0C17\u0C3E \u0C35\u0C1A\u0C4D\u0C1A\u0C3F, \u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C17\u0C1F\u0C4D\u0C1F\u0C3F\u0C17\u0C3E \u0C2E\u0C3E\u0C1F\u0C4D\u0C32\u0C3E\u0C21\u0C02\u0C21\u0C3F.",
    micDenied: "Mic permission \u0C15\u0C3E\u0C35\u0C3E\u0C32\u0C3F. Browser \u0C32\u0C4B allow \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F.",
    sttFallback: "\u0C2E\u0C02\u0C1A\u0C3F transcription \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C2A\u0C28\u0C3F \u0C1A\u0C47\u0C2F\u0C21\u0C02 \u0C32\u0C47\u0C26\u0C41, browser \u0C26\u0C3F use \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41.",
    editorMissing: "LeetCode editor \u0C15\u0C28\u0C2A\u0C21\u0C32\u0C47\u0C26\u0C41, pseudocode editor \u0C32\u0C4B \u0C35\u0C46\u0C33\u0C4D\u0C33\u0C32\u0C47\u0C26\u0C41.",
    busy: "\u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C1A\u0C3E\u0C32\u0C3E \u0C2E\u0C02\u0C26\u0C3F students practice \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C30\u0C41. \u0C12\u0C15 \u0C28\u0C3F\u0C2E\u0C3F\u0C37\u0C02 \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 \u0C2E\u0C33\u0C4D\u0C33\u0C40 try \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F.",
    stages: ["Approach", "Interview English", "Code"],
    goToCode: "Code \u0C15\u0C3F \u0C35\u0C46\u0C33\u0C4D\u0C33\u0C02\u0C21\u0C3F",
    getCode: "Code \u0C1A\u0C42\u0C2A\u0C3F\u0C02\u0C1A\u0C02\u0C21\u0C3F",
    codeReady: "\u0C2E\u0C40 approach \u0C2A\u0C4D\u0C30\u0C15\u0C3E\u0C30\u0C02 code \u0C38\u0C3F\u0C26\u0C4D\u0C27\u0C02\u0C17\u0C3E \u0C09\u0C02\u0C26\u0C3F. Editor \u0C32\u0C4B \u0C15\u0C42\u0C21\u0C3E \u0C35\u0C47\u0C36\u0C3E\u0C28\u0C41.",
    done: 'Explanation \u0C05\u0C2F\u0C3F\u0C02\u0C26\u0C3F! Pseudocode steps code editor \u0C32\u0C4B \u0C2A\u0C48\u0C28, comment lines \u0C17\u0C3E \u0C09\u0C28\u0C4D\u0C28\u0C3E\u0C2F\u0C3F. \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C2E\u0C40\u0C30\u0C47 code \u0C30\u0C3E\u0C2F\u0C02\u0C21\u0C3F, \u0C32\u0C47\u0C26\u0C3E "Code \u0C1A\u0C42\u0C2A\u0C3F\u0C02\u0C1A\u0C02\u0C21\u0C3F" \u0C28\u0C4A\u0C15\u0C4D\u0C15\u0C02\u0C21\u0C3F. \u0C15\u0C4A\u0C24\u0C4D\u0C24 approach try \u0C1A\u0C47\u0C2F\u0C3E\u0C32\u0C3E? Start over \u0C28\u0C4A\u0C15\u0C4D\u0C15\u0C02\u0C21\u0C3F.'
  };
  var UI_KANNADA = {
    greeting: "Problem \u0C85\u0CB0\u0CCD\u0CA5\u0CB5\u0CBE\u0CAF\u0CBF\u0CA4\u0CBE? \u0CA8\u0CBF\u0CAE\u0CCD\u0CAE approach \u0CB9\u0CC7\u0CB3\u0CBF, \u0CB8\u0CCD\u0CA8\u0CC7\u0CB9\u0CBF\u0CA4\u0CA8\u0CBF\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CC1\u0CB5\u0C82\u0CA4\u0CC6. Kannada, English, mix - \u0C8E\u0CB2\u0CCD\u0CB2\u0CBE \u0C86\u0C97\u0CC1\u0CA4\u0CCD\u0CA4\u0CC6.",
    restated: "\u0CA8\u0CBE\u0CA8\u0CC1 \u0C87\u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0C85\u0CB0\u0CCD\u0CA5 \u0CAE\u0CBE\u0CA1\u0CBF\u0C95\u0CCA\u0C82\u0CA1\u0CC6",
    confirmAsk: '"\u0CB8\u0CB0\u0CBF\u0CAF\u0CBE\u0C97\u0CBF\u0CA6\u0CC6\u0CAF\u0CBE?" "\u0CB9\u0CCC\u0CA6\u0CC1" \u0C85\u0CA5\u0CB5\u0CBE "\u0C87\u0CB2\u0CCD\u0CB2" \u0CB9\u0CC7\u0CB3\u0CBF.',
    confirmYes: "\u0CB9\u0CCC\u0CA6\u0CC1, \u0CB8\u0CB0\u0CBF\u0CAF\u0CBE\u0C97\u0CBF\u0CA6\u0CC6",
    confirmNo: "\u0C87\u0CB2\u0CCD\u0CB2, \u0CAC\u0CA6\u0CB2\u0CBE\u0CAF\u0CBF\u0CB8\u0CBF",
    whichPart: "\u0CAF\u0CBE\u0CB5 part \u0CA4\u0CAA\u0CCD\u0CAA\u0CBF\u0CA6\u0CC6? \u0C85\u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0 \u0CB9\u0CC7\u0CB3\u0CBF.",
    interviewTitle: "Interview \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CB9\u0CC0\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CBF",
    nowYou: "Pseudocode steps \u0C88\u0C97 code editor \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CAE\u0CC7\u0CB2\u0CC6 \u0C87\u0CA6\u0CC6. \u0C88\u0C97 English \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CB9\u0CC7\u0CB3\u0CBF: mic \u0CB9\u0CBF\u0CA1\u0CBF\u0CA6\u0CC1 \u0C85\u0CA6\u0CC7 approach explain \u0CAE\u0CBE\u0CA1\u0CBF.",
    hintTitle: "Hint",
    askHint: "Hint \u0C95\u0CCA\u0CA1\u0CBF",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "\u0C95\u0CC7\u0CB3\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    speaking: "\u0CAE\u0CBE\u0CA4\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    thinking: "\u0CAF\u0CCB\u0C9A\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    listen: "\u{1F50A} \u0C95\u0CC7\u0CB3\u0CBF",
    voiceLoading: "Voice \u0CA4\u0CAF\u0CBE\u0CB0\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    startOver: "Start over",
    holdLonger: "\u0CAE\u0CBE\u0CA4\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CB0\u0CC1\u0CB5\u0CBE\u0C97 mic \u0CB9\u0CBF\u0CA1\u0CBF\u0CA6\u0CBF\u0CA1\u0CBF, \u0CA8\u0C82\u0CA4\u0CB0 \u0CAC\u0CBF\u0CA1\u0CBF.",
    notHeard: "\u0C8F\u0CA8\u0CC2 \u0C95\u0CC7\u0CB3\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2. \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0CB9\u0CA4\u0CCD\u0CA4\u0CBF\u0CB0 \u0CAC\u0C82\u0CA6\u0CC1, \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0C9C\u0CCB\u0CB0\u0CBE\u0C97\u0CBF \u0CAE\u0CBE\u0CA4\u0CBE\u0CA1\u0CBF.",
    micDenied: "Mic permission \u0CAC\u0CC7\u0C95\u0CC1. Browser \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF allow \u0CAE\u0CBE\u0CA1\u0CBF.",
    sttFallback: "\u0C89\u0CA4\u0CCD\u0CA4\u0CAE transcription \u0C88\u0C97 \u0C95\u0CC6\u0CB2\u0CB8 \u0CAE\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CB2\u0CCD\u0CB2, browser \u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0CAC\u0CB3\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6.",
    editorMissing: "LeetCode editor \u0CB8\u0CBF\u0C97\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2, pseudocode editor \u0C97\u0CC6 \u0CB9\u0CCB\u0C97\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2.",
    busy: "\u0C88\u0C97 \u0CA4\u0CC1\u0C82\u0CAC\u0CBE students practice \u0CAE\u0CBE\u0CA1\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CBE\u0CB0\u0CC6. \u0C92\u0C82\u0CA6\u0CC1 \u0CA8\u0CBF\u0CAE\u0CBF\u0CB7 \u0C86\u0CA6\u0CCD\u0CAE\u0CC7\u0CB2\u0CC6 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC6 try \u0CAE\u0CBE\u0CA1\u0CBF.",
    stages: ["Approach", "Interview English", "Code"],
    goToCode: "Code \u0C97\u0CC6 \u0CB9\u0CCB\u0C97\u0CBF",
    getCode: "Code \u0CA4\u0CCB\u0CB0\u0CBF\u0CB8\u0CBF",
    codeReady: "\u0CA8\u0CBF\u0CAE\u0CCD\u0CAE approach \u0CAA\u0CCD\u0CB0\u0C95\u0CBE\u0CB0 code \u0CB8\u0CBF\u0CA6\u0CCD\u0CA7\u0CB5\u0CBE\u0C97\u0CBF\u0CA6\u0CC6. Editor \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF\u0CAF\u0CC2 \u0CB9\u0CBE\u0C95\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6.",
    done: 'Explanation \u0CAE\u0CC1\u0C97\u0CBF\u0CAF\u0CBF\u0CA4\u0CC1! Pseudocode steps code editor \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CAE\u0CC7\u0CB2\u0CC6, comment lines \u0C86\u0C97\u0CBF \u0C87\u0CA6\u0CC6. \u0C88\u0C97 \u0CA8\u0CC0\u0CB5\u0CC7 code \u0CAC\u0CB0\u0CC6\u0CAF\u0CBF\u0CB0\u0CBF, \u0C85\u0CA5\u0CB5\u0CBE "Code \u0CA4\u0CCB\u0CB0\u0CBF\u0CB8\u0CBF" \u0C92\u0CA4\u0CCD\u0CA4\u0CBF. \u0CB9\u0CCA\u0CB8 approach try \u0CAE\u0CBE\u0CA1\u0CAC\u0CC7\u0C95\u0CBE? Start over \u0C92\u0CA4\u0CCD\u0CA4\u0CBF.'
  };
  var UI_BENGALI = {
    greeting: "Problem \u09AC\u09C1\u099D\u09B2\u09C7? \u09A4\u09CB\u09AE\u09BE\u09B0 approach \u09AC\u09B2\u09CB, \u09AF\u09C7\u09AE\u09A8 \u09AC\u09A8\u09CD\u09A7\u09C1\u0995\u09C7 \u09AC\u09B2\u09A4\u09C7\u0964 Bengali, English, mix - \u09B8\u09AC \u099A\u09B2\u09AC\u09C7\u0964",
    restated: "\u0986\u09AE\u09BF \u098F\u099F\u09BE \u09AC\u09C1\u099D\u09B2\u09BE\u09AE",
    confirmAsk: '"\u09A0\u09BF\u0995 \u0986\u099B\u09C7?" "\u09B9\u09CD\u09AF\u09BE\u0981" \u09AC\u09BE "\u09A8\u09BE" \u09AC\u09B2\u09CB\u0964',
    confirmYes: "\u09B9\u09CD\u09AF\u09BE\u0981, \u09A0\u09BF\u0995 \u0986\u099B\u09C7",
    confirmNo: "\u09A8\u09BE, \u09A0\u09BF\u0995 \u0995\u09B0\u09CB",
    whichPart: "\u0995\u09CB\u09A8 part \u09AD\u09C1\u09B2? \u09B6\u09C1\u09A7\u09C1 \u09B8\u09C7\u099F\u09BE \u09AC\u09B2\u09CB\u0964",
    interviewTitle: "Interview-\u098F \u098F\u09AD\u09BE\u09AC\u09C7 \u09AC\u09B2\u09CB",
    nowYou: "Pseudocode steps \u098F\u0996\u09A8 code editor-\u098F \u09B8\u09AC\u09BE\u09B0 \u0989\u09AA\u09B0\u09C7 \u0986\u099B\u09C7\u0964 \u098F\u0996\u09A8 English-\u098F \u09AC\u09B2\u09CB: mic \u09A7\u09B0\u09CB \u0986\u09B0 same approach explain \u0995\u09B0\u09CB\u0964",
    hintTitle: "Hint",
    askHint: "Hint \u09A6\u09BE\u0993",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "\u09B6\u09C1\u09A8\u099B\u09BF\u2026",
    speaking: "\u09AC\u09B2\u099B\u09BF\u2026",
    thinking: "\u09AD\u09BE\u09AC\u099B\u09BF\u2026",
    listen: "\u{1F50A} \u09B6\u09CB\u09A8\u09CB",
    voiceLoading: "Voice \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u099B\u09BF\u2026",
    startOver: "Start over",
    holdLonger: "\u09AC\u09B2\u09BE\u09B0 \u09B8\u09AE\u09AF\u09BC mic \u09A7\u09B0\u09C7 \u09B0\u09BE\u0996\u09CB, \u09A4\u09BE\u09B0\u09AA\u09B0 \u099B\u09BE\u09A1\u09BC\u09CB\u0964",
    notHeard: "\u0995\u09BF\u099B\u09C1 \u09B6\u09C1\u09A8\u09A4\u09C7 \u09AA\u09BE\u0987\u09A8\u09BF\u0964 \u098F\u0995\u099F\u09C1 \u0995\u09BE\u099B\u09C7 \u098F\u09B8\u09CB \u0986\u09B0 \u098F\u0995\u099F\u09C1 \u099C\u09CB\u09B0\u09C7 \u09AC\u09B2\u09CB\u0964",
    micDenied: "Mic permission \u09A6\u09B0\u0995\u09BE\u09B0\u0964 Browser-\u098F allow \u0995\u09B0\u09CB\u0964",
    sttFallback: "\u09AD\u09BE\u09B2\u09CB transcription \u098F\u0996\u09A8 \u0995\u09BE\u099C \u0995\u09B0\u099B\u09C7 \u09A8\u09BE, browser-\u098F\u09B0\u099F\u09BE \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u099B\u09BF\u0964",
    editorMissing: "LeetCode editor \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF, pseudocode editor-\u098F \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964",
    busy: "\u098F\u0996\u09A8 \u0985\u09A8\u09C7\u0995 students practice \u0995\u09B0\u099B\u09C7\u0964 \u098F\u0995 \u09AE\u09BF\u09A8\u09BF\u099F \u09AA\u09B0\u09C7 \u0986\u09AC\u09BE\u09B0 try \u0995\u09B0\u09CB\u0964",
    stages: ["Approach", "Interview English", "Code"],
    goToCode: "Code-\u098F \u09AF\u09BE\u0993",
    getCode: "Code \u09A6\u09C7\u0996\u09BE\u0993",
    codeReady: "\u09A4\u09CB\u09AE\u09BE\u09B0 approach \u0985\u09A8\u09C1\u09AF\u09BE\u09AF\u09BC\u09C0 code \u09A4\u09C8\u09B0\u09BF\u0964 Editor-\u098F\u0993 \u09A6\u09BF\u09AF\u09BC\u09C7 \u09A6\u09BF\u09AF\u09BC\u09C7\u099B\u09BF\u0964",
    done: 'Explanation \u09B6\u09C7\u09B7! Pseudocode steps code editor-\u098F \u09B8\u09AC\u09BE\u09B0 \u0989\u09AA\u09B0\u09C7, comment lines \u09B9\u09BF\u09B8\u09C7\u09AC\u09C7 \u0986\u099B\u09C7\u0964 \u098F\u0996\u09A8 \u09A8\u09BF\u099C\u09C7 code \u09B2\u09C7\u0996\u09CB, \u0985\u09A5\u09AC\u09BE "Code \u09A6\u09C7\u0996\u09BE\u0993" \u099A\u09BE\u09AA\u09CB\u0964 \u09A8\u09A4\u09C1\u09A8 approach try \u0995\u09B0\u09A4\u09C7 \u099A\u09BE\u0993? Start over \u099A\u09BE\u09AA\u09CB\u0964'
  };
  var UI_BY_LANGUAGE = {
    hinglish: UI_HINGLISH,
    marathi: UI_MARATHI,
    tamil: UI_TAMIL,
    telugu: UI_TELUGU,
    kannada: UI_KANNADA,
    bengali: UI_BENGALI
  };
  var uiFor = (l) => UI_BY_LANGUAGE[l] ?? UI_EN;

  // lib/problem.ts
  var SHARE_PROBLEM = "What problem are you encountering? Please share the problem statement first so I can help.";

  // lib/session.ts
  var stageOf = (p) => p === "repeat" ? 1 : p === "done" ? 2 : 0;
  function cleanStatement(raw) {
    if (!raw) return "";
    const cut = raw.split(/\b(?:Example\s*1|Examples|Constraints)\b/i)[0].trim();
    if (cut) {
      return cut.length > 500 ? cut.slice(0, 500).trim() + "\u2026" : cut;
    }
    return raw.length > 500 ? raw.slice(0, 500).trim() + "\u2026" : raw.trim();
  }
  function greetingCard(ui, problem) {
    if (!problem || !problem.title && !problem.statement) {
      return { who: "nischay", text: ui.greeting };
    }
    const title = problem.title.trim();
    const statement = cleanStatement(problem.statement);
    let text = "";
    if (title && statement) {
      text = `Problem: ${title}

"${statement}"

${ui.greeting}`;
    } else if (title) {
      text = `Problem: ${title}

${ui.greeting}`;
    } else if (statement) {
      text = `Problem Statement:
"${statement}"

${ui.greeting}`;
    } else {
      text = ui.greeting;
    }
    return {
      who: "nischay",
      title: title ? `Problem: ${title}` : void 0,
      text
    };
  }
  var freshState = (language, problem, handsFree2 = true) => ({
    cards: [greetingCard(uiFor(language), problem)],
    phase: "explain",
    listening: false,
    talking: false,
    speaking: false,
    busy: false,
    voiceLoading: null,
    language,
    ui: uiFor(language),
    handsFree: handsFree2
  });
  var initialState = freshState(DEFAULT_LANGUAGE);
  var LANGUAGE_KEY = "nischay.language";
  var HANDS_FREE_KEY = "nischay.handsFree";
  var SILENCE_MS = 1200;
  var SPEECH_MS = 250;
  var GAP_MS = 300;
  var MAX_UTTERANCE_MS = 28e3;
  var MIN_HOLD_MS = 300;
  var SPEECH_LEVEL = 0.015;
  var MAX_GAP_QUESTIONS = 2;
  var PASS_SCORE = 4;
  var MAX_ATTEMPTS = 3;
  function meter(stream, onLevel) {
    const ctx = new AudioContext();
    ctx.resume().catch(() => {
    });
    const analyser = ctx.createAnalyser();
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let peak = 0;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const level = Math.sqrt(sum / buf.length);
      peak = Math.max(peak, level);
      onLevel?.(level);
    }, 50);
    return () => {
      clearInterval(timer);
      const running = ctx.state === "running";
      ctx.close();
      return running ? peak : Infinity;
    };
  }
  function chime() {
    try {
      const ctx = new AudioContext();
      const osc = ctx.createOscillator();
      osc.frequency.value = 660;
      osc.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
      setTimeout(() => ctx.close(), 200);
    } catch {
    }
  }
  function browserSay(text, language, onEnd) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = LANGUAGES[language].browser;
    const v = speechSynthesis.getVoices().find((v2) => v2.lang.replace("_", "-") === u.lang);
    if (v) u.voice = v;
    let ended = false;
    u.onend = u.onerror = () => {
      if (!ended) onEnd();
      ended = true;
    };
    speechSynthesis.speak(u);
  }
  function createSession(host2) {
    let saved = null;
    let savedHandsFree = null;
    try {
      saved = localStorage.getItem(LANGUAGE_KEY);
      savedHandsFree = localStorage.getItem(HANDS_FREE_KEY);
    } catch {
    }
    let problem = host2.problem?.();
    let state = freshState(isLanguage(saved) ? saved : DEFAULT_LANGUAGE, problem, savedHandsFree !== "false");
    let turns = [];
    let questionsAsked = 0;
    let attempts = 0;
    let understood = null;
    let mic2 = null;
    let epoch = 0;
    let looping = false;
    let disposed = false;
    const set = (patch) => {
      state = { ...state, ...patch };
      host2.onChange(state);
    };
    let early = null;
    const add = (c) => {
      set({ cards: [...state.cards, c] });
      if (!(state.handsFree && looping && c.who === "nischay")) return;
      let text = c.text;
      if (early && text.startsWith(early)) {
        text = text.slice(early.length).trim();
        early = null;
      }
      if (text) enqueue(text, c.english ? "english" : state.language);
      else queueMicrotask(resume);
    };
    function setLanguage(l) {
      if (!isLanguage(l)) return;
      try {
        localStorage.setItem(LANGUAGE_KEY, l);
      } catch {
      }
      reset(l);
    }
    function updateProblem(p) {
      if (!p) return;
      const same = problem?.title === p.title && problem?.statement === p.statement;
      problem = p;
      if (same) return;
      if (turns.length === 0 && state.phase === "explain") set({ cards: [greetingCard(state.ui, problem)] });
      else reset(state.language);
    }
    function setHandsFree(on) {
      try {
        localStorage.setItem(HANDS_FREE_KEY, String(on));
      } catch {
      }
      set({ handsFree: on });
      if (on) {
        unlock();
        looping = true;
        resume();
      } else stopLoop();
    }
    function dropClip() {
      epoch++;
      mic2?.stop();
    }
    function stopLoop() {
      looping = false;
      hush();
      dropClip();
    }
    function resume() {
      if (!disposed && looping && state.handsFree && !state.busy && !state.speaking && state.phase !== "done" && state.cards.at(-1)?.who !== "error")
        record(true);
    }
    const voices = /* @__PURE__ */ new Map();
    const queue = [];
    let sayId = 0;
    const player = new Audio();
    let unlocked = false;
    function unlock() {
      if (unlocked || player.src) return;
      unlocked = true;
      player.play().catch(() => {
      });
    }
    function hush() {
      sayId++;
      queue.length = 0;
      if (state.speaking) set({ speaking: false });
      speechSynthesis.cancel();
      player.pause();
    }
    function say(text, english = false) {
      unlock();
      hush();
      enqueue(text, english ? "english" : state.language);
    }
    function enqueue(text, language) {
      queue.push({ text, language });
      if (!state.speaking) next();
    }
    async function next() {
      const v = queue.shift();
      if (!v) {
        set({ speaking: false });
        return resume();
      }
      if (mic2) dropClip();
      set({ speaking: true });
      const id = sayId;
      const done = () => {
        if (id === sayId) next();
      };
      const key = `${v.language}:${v.text}`;
      if (!voices.has(key))
        voices.set(
          key,
          host2.api.speak(v.text, v.language).then((b) => b?.size ? URL.createObjectURL(b) : null).catch(() => null).then((url2) => {
            if (!url2) voices.delete(key);
            return url2;
          })
        );
      set({ voiceLoading: v.text });
      const url = await voices.get(key);
      if (state.voiceLoading === v.text) set({ voiceLoading: null });
      if (id !== sayId) return;
      if (!url) return browserSay(v.text, v.language, done);
      player.src = url;
      player.onended = done;
      player.play().catch(() => id === sayId && browserSay(v.text, v.language, done));
    }
    function wantsCode(text) {
      const t = text.toLowerCase();
      return /\b(give|show|write|generate|send|print|provide|likh|likho|batao|dikhao|de|dedo)\b.*\bcode\b|\bcode\b.*\b(do|de|dedo|dikhao|likho|batao|please|pls|now|chahiye)\b|^\s*(get|show|write|generate)\s+code\s*$/i.test(
        t
      );
    }
    function wantsToGoToCode(text) {
      const t = text.toLowerCase().trim();
      return wantsCode(t) || /^(code|go to code|skip|skip to code|next|next step|move to code|code step|aage|chalo)$/i.test(t);
    }
    async function coach(body) {
      set({ busy: true });
      early = null;
      try {
        const r = await host2.api.coach({ ...body, problem, language: state.language }, (text) => {
          if (!text || !(state.handsFree && looping)) return;
          early = text;
          enqueue(text, state.language);
        });
        if (r.status === 429) {
          add({ who: "nischay", text: state.ui.busy });
          return null;
        }
        if (!r.ok) throw new Error(r.data?.error || `HTTP ${r.status}`);
        return r.data;
      } catch (e) {
        if (early) hush();
        early = null;
        add({ who: "error", text: `Coach unavailable: ${e instanceof Error ? e.message : e}` });
        return null;
      } finally {
        set({ busy: false });
      }
    }
    const writePseudocode = (steps) => host2.writePseudocode(steps.map((s) => s.replace(/\s+/g, " ").trim()), problem?.title);
    async function understand() {
      const u = await coach({
        step: "understand",
        transcript: turns.join("\n"),
        questions_asked: questionsAsked
      });
      if (!u) return;
      if (state.phase === "confirm" && understood) {
        if (u.move === "confirmed") return accept();
        if (u.move === "rejected") return reject();
      }
      const restatement = u.restatement?.trim() ?? "";
      if (u.move === "question" && u.message) {
        const shareProblem = u.message.trim() === SHARE_PROBLEM;
        if (shareProblem || questionsAsked < MAX_GAP_QUESTIONS) {
          if (!shareProblem) questionsAsked++;
          turns.push(`Nischay (question): ${u.message}`);
          add({ who: "nischay", text: u.message });
          return set({ phase: shareProblem ? "explain" : "gap" });
        }
      }
      if ((u.move === "hint" || u.move === "question") && u.message) {
        turns.push(`Nischay (hint): ${u.message}`);
        add({ who: "nischay", title: state.ui.hintTitle, text: u.message });
        if (!restatement && u.pseudocode?.length) writePseudocode(u.pseudocode);
      }
      if (!restatement || u.move === "confirmed" || u.move === "rejected") return set({ phase: "explain" });
      understood = u;
      turns.push(`Nischay (restatement): ${u.restatement}`);
      add({ who: "nischay", title: state.ui.restated, text: `${u.restatement}

${state.ui.confirmAsk}` });
      set({ phase: "confirm" });
    }
    function accept() {
      if (!understood) return;
      writePseudocode(understood.pseudocode);
      attempts = 0;
      add({ who: "nischay", title: state.ui.interviewTitle, text: understood.interview, speak: true, english: true });
      add({ who: "nischay", text: state.ui.nowYou });
      set({ phase: "repeat" });
    }
    function goToCode() {
      if (state.busy || state.phase === "done") return;
      add({ who: "nischay", text: state.ui.done });
      set({ phase: "done" });
    }
    async function requestCode(promptText = "") {
      if (state.busy) return;
      if (state.phase !== "done") {
        set({ phase: "done" });
      }
      problem = host2.problem?.() ?? problem;
      const editorLang = await host2.editorLanguage?.();
      const r = await coach({
        step: "code",
        transcript: promptText || "Write the complete solution code.",
        approach: understood?.restatement || understood?.interview || "",
        pseudocode: understood?.pseudocode ?? [],
        editor_language: editorLang || ""
      });
      if (!r) return;
      if (r.code) {
        host2.writeCode?.(r.code, r.language, problem?.title);
      }
      add({
        who: "nischay",
        title: r.language ? `Code (${r.language})` : "Code",
        text: r.message || state.ui.codeReady,
        code: r.code || void 0,
        english: Boolean(r.message)
      });
    }
    const reject = () => add({ who: "nischay", text: state.ui.whichPart });
    async function hear(text) {
      add({ who: "you", text });
      if (state.phase === "explain") {
        if (turns.length === 0) {
          problem = host2.problem();
          questionsAsked = 0;
        }
        turns.push(`Student: ${text}`);
        return understand();
      }
      if (state.phase === "gap") {
        turns.push(`Student: ${text}`);
        return understand();
      }
      if (state.phase === "confirm") {
        if (understood && wantsCode(text)) {
          accept();
          return requestCode(text);
        }
        turns.push(`Student (reply to restatement): ${text}`);
        return understand();
      }
      if (state.phase === "done") return requestCode(text);
      if (wantsCode(text)) return requestCode(text);
      if (wantsToGoToCode(text)) return goToCode();
      const s = await coach({ step: "score", transcript: text, reference: understood?.interview });
      if (!s) return;
      if (s.wants_code) return requestCode(text);
      if (!s.attempt) return add({ who: "nischay", text: state.ui.nowYou });
      attempts++;
      add({ who: "nischay", title: `Score: ${s.score}/5`, text: `Strength: ${s.strength}
Improve: ${s.improve}`, english: true });
      if (s.score >= PASS_SCORE || attempts >= MAX_ATTEMPTS) {
        add({ who: "nischay", text: state.ui.done });
        set({ phase: "done" });
      }
    }
    let warnedFallback = false;
    async function transcribe(blob, seconds) {
      set({ busy: true });
      try {
        const r = await host2.api.transcribe(blob, state.language, seconds);
        if (r.status === 502) {
          console.warn("Transcription failed:", r.data?.error);
          if (!warnedFallback) add({ who: "nischay", text: state.ui.sttFallback });
          warnedFallback = true;
        }
        return r.ok ? r.data?.transcript?.trim() || null : null;
      } catch {
        return null;
      } finally {
        set({ busy: false });
      }
    }
    function record(auto) {
      if (mic2 || state.busy) return;
      const myEpoch = epoch;
      const w = window;
      const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
      const canRecord = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
      if (!SR && !canRecord) return add({ who: "error", text: "Voice input needs Chrome or Edge." });
      let heard = "";
      let stopped = false;
      let denied = false;
      let recorder;
      const pressedAt = Date.now();
      let opened = false;
      let heardSpeech = false;
      let loudMs = 0;
      let quietSince = 0;
      let timedOut = false;
      const onLevel = (level) => {
        const now = Date.now();
        if (level >= SPEECH_LEVEL) {
          loudMs += 50;
          if (loudMs >= SPEECH_MS && !heardSpeech) {
            heardSpeech = true;
            set({ talking: true });
          }
          quietSince = now;
        } else if (!heardSpeech && now - quietSince >= GAP_MS) {
          loudMs = 0;
        } else if (heardSpeech && !stopped && now - quietSince >= SILENCE_MS) {
          chime();
          mic2?.stop();
        }
      };
      const speech = SR ? new SR() : null;
      const speechDone = new Promise((resolve) => {
        if (!speech) return resolve();
        speech.lang = LANGUAGES[state.language].browser;
        speech.continuous = true;
        speech.interimResults = true;
        speech.onresult = (e) => {
          heard = Array.from(e.results, (x) => x[0].transcript).join(" ");
        };
        speech.onerror = (e) => {
          if (e.error === "not-allowed") denied = true;
        };
        speech.onend = () => resolve();
        speech.start();
      });
      const audio = canRecord ? navigator.mediaDevices.getUserMedia({ audio: true }).then(
        (stream) => new Promise((resolve) => {
          const chunks = [];
          const startedAt = Date.now();
          const loudness = meter(stream, auto ? onLevel : void 0);
          recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (e) => chunks.push(e.data);
          recorder.onstop = () => {
            const peak = loudness();
            stream.getTracks().forEach((t) => t.stop());
            const seconds = (Date.now() - startedAt) / 1e3;
            resolve({ blob: new Blob(chunks, { type: recorder.mimeType }), peak, seconds });
          };
          recorder.start();
          if (stopped) recorder.stop();
          else {
            opened = true;
            set({ listening: true, talking: !auto });
          }
        })
      ).catch(() => {
        denied = true;
        return null;
      }) : Promise.resolve(null);
      const limit = setTimeout(() => {
        timedOut = true;
        mic2?.stop();
      }, MAX_UTTERANCE_MS);
      mic2 = {
        stop() {
          if (stopped) return;
          stopped = true;
          clearTimeout(limit);
          speech?.stop();
          if (recorder?.state === "recording") recorder.stop();
        }
      };
      if (!canRecord) set({ listening: true, talking: !auto });
      Promise.all([speechDone, audio]).then(async ([, rec]) => {
        mic2 = null;
        set({ listening: false, talking: false });
        if (myEpoch !== epoch) return;
        if (auto && !heardSpeech && !denied && !heard.trim() && rec?.peak !== Infinity) return timedOut ? resume() : void 0;
        const tap = !auto && (Date.now() - pressedAt < MIN_HOLD_MS || canRecord && !opened && !denied);
        const worthSending = !!rec?.blob.size && !tap && rec.peak >= SPEECH_LEVEL;
        const text = (worthSending ? await transcribe(rec.blob, rec.seconds) : null) ?? heard.trim();
        if (myEpoch !== epoch) return;
        if (text) await hear(text);
        else if (denied) return add({ who: "error", text: state.ui.micDenied });
        else if (tap) return add({ who: "nischay", text: state.ui.holdLonger });
        else add({ who: "nischay", text: state.ui.notHeard });
        if (myEpoch === epoch) resume();
      });
    }
    function reset(language) {
      stopLoop();
      turns = [];
      questionsAsked = 0;
      attempts = 0;
      understood = null;
      problem = host2.problem?.();
      set(freshState(language, problem, state.handsFree));
    }
    function askHint() {
      if (state.phase !== "gap" || state.busy) return;
      dropClip();
      const e = epoch;
      hear(state.ui.askHint).then(() => e === epoch && resume());
    }
    return {
      get state() {
        return state;
      },
      // Hold-to-talk: press and release. Hands-free: a press starts listening (the loop never starts on its
      // own, so a page load doesn't open the mic), or ends the turn now. Only a press stops Nischay's voice.
      micDown: () => {
        unlock();
        if (state.handsFree && mic2) return mic2.stop();
        if (mic2 || state.busy) return;
        hush();
        looping = state.handsFree;
        record(state.handsFree);
      },
      pause: stopLoop,
      // the panel was minimised: Hands-free waits for the next press
      micUp: () => {
        if (!state.handsFree) mic2?.stop();
      },
      accept,
      reject,
      goToCode,
      requestCode,
      say,
      askHint,
      setLanguage,
      setHandsFree,
      updateProblem,
      restart: () => reset(state.language),
      note: add,
      dispose: () => {
        disposed = true;
        stopLoop();
      }
    };
  }
  function bindSpaceKey(session2, target = window) {
    const typing = (e) => e.composedPath().some((n) => n instanceof HTMLElement && n.matches("input, textarea, select, [contenteditable], .monaco-editor"));
    const down = (e) => {
      if (e.code !== "Space" || typing(e)) return;
      e.preventDefault();
      if (!e.repeat) session2.micDown();
    };
    const up = (e) => {
      if (e.code !== "Space" || typing(e)) return;
      e.preventDefault();
      session2.micUp();
    };
    target.addEventListener("keydown", down);
    target.addEventListener("keyup", up);
    return () => {
      target.removeEventListener("keydown", down);
      target.removeEventListener("keyup", up);
    };
  }

  // ../extension/src/content.ts
  var send = (msg) => chrome.runtime.sendMessage(msg);
  var toDataUrl = (blob) => new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(blob);
  });
  var api = {
    // The worker forwards the reply's early spoken text as its own message while the call is in flight (#28)
    coach: (body, onSpeak) => {
      const early = (m) => m?.type === "coachSpeak" && onSpeak?.(m.text);
      chrome.runtime.onMessage.addListener(early);
      return send({ type: "coach", body }).finally(() => chrome.runtime.onMessage.removeListener(early));
    },
    transcribe: async (audio, language, seconds) => send({ type: "transcribe", audio: await toDataUrl(audio), language, seconds }),
    speak: async (text, language) => {
      const r = await send({ type: "speak", text, language });
      return r.ok && r.audio ? (await fetch(r.audio)).blob() : null;
    }
  };
  var site = (() => {
    const hostname = window.location.hostname;
    if (hostname.includes("leetcode.com"))
      return {
        title: () => document.querySelector('[data-e2e-locator="question-title"]')?.textContent?.trim() || document.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim(),
        statement: () => (document.querySelector('[data-track-load="description_content"]')?.textContent || document.querySelector("[data-qd-rendered-description]")?.textContent || "").trim()
      };
    if (hostname.includes("hackerrank.com"))
      return {
        title: () => document.querySelector(".challenge-page-label, h1.ui-icon-label")?.textContent?.trim() || document.title.replace(/\s*\|\s*HackerRank\s*$/i, "").trim(),
        statement: () => document.querySelector(".challenge-body-html, .challenge_problem_statement")?.textContent?.trim() || ""
      };
    return {
      title: () => document.querySelector("h1[class*='problem-title'], h1")?.textContent?.trim() || document.title.replace(/\s*\|\s*CodeChef\s*$/i, "").trim(),
      statement: () => document.querySelector("#problem-statement, div[class*='problem-statement']")?.textContent?.trim() || ""
    };
  })();
  var readProblem = () => ({ title: site.title(), statement: site.statement() });
  var host = document.createElement("div");
  host.id = "nischay-root";
  document.documentElement.append(host);
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML = `
<style>
  :host { all: initial; }
  .panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 360px; max-height: 72vh;
    display: flex; flex-direction: column; background: #fff; color: #1d1d1b; border: 1px solid #e3e1da;
    border-radius: 12px; box-shadow: 0 8px 28px rgba(0,0,0,.18); font: 14px/1.5 system-ui, -apple-system, sans-serif; }
  header { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-bottom: 1px solid #e3e1da; }
  header strong { color: #d9480f; }
  header button { margin-left: auto; background: none; border: 0; color: #6b6a65; cursor: pointer; font: inherit; text-decoration: underline; }
  header button + button { margin-left: 4px; text-decoration: none; font-size: 18px; line-height: 1; }
  header label { font: 12px system-ui, sans-serif; color: #6b6a65; display: flex; align-items: center; gap: 3px; }
  select { font: 12px system-ui, sans-serif; border: 1px solid #e3e1da; border-radius: 99px; padding: 2px 8px; background: transparent; color: #6b6a65; }
  .stages { display: flex; list-style: none; margin: 0; padding: 8px 4px 6px; font-size: 11px; }
  .stages li { flex: 1; position: relative; display: flex; flex-direction: column; align-items: center; gap: 3px; color: #6b6a65; }
  .stages li::before { content: ""; position: relative; z-index: 1; width: 12px; height: 12px; box-sizing: border-box; border-radius: 50%;
    border: 2px solid #e3e1da; background: #fff; }
  .stages li + li::after { content: ""; position: absolute; top: 5px; right: 50%; width: 100%; height: 2px; background: #e3e1da; }
  .stages .past::before, .stages .now::before { background: #d9480f; border-color: #d9480f; }
  .stages .past::before { background: #d9480f center / 7px no-repeat
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Cpath d='M2 5.2l2 2L8 3' fill='none' stroke='white' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E"); }
  .stages .past + li::after { background: #d9480f; }
  .stages .now { color: inherit; font-weight: 600; }
  .stages .now::before { box-shadow: 0 0 0 3px rgba(217,72,15,.25); }
  .min .stages { display: none; }
  .feed { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; min-height: 120px; }
  .card { padding: 8px 12px; border-radius: 10px; max-width: 92%; white-space: pre-wrap; }
  .card h3 { margin: 0 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: .04em; color: #d9480f; }
  .card p { margin: 0; }
  .nischay { background: #f6f5f1; align-self: flex-start; }
  .you { background: #eef4ff; align-self: flex-end; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .dots { display: inline-flex; gap: 4px; padding: 4px 0; }
  .dots i { width: 7px; height: 7px; border-radius: 50%; background: currentColor; opacity: .3; animation: dot 1.2s infinite ease-in-out; }
  .dots i:nth-child(2) { animation-delay: .2s; }
  .dots i:nth-child(3) { animation-delay: .4s; }
  @keyframes dot { 30% { opacity: .9; transform: translateY(-3px); } }
  @media (prefers-reduced-motion: reduce) { .dots i { animation: none; opacity: .6; } }
  .error { background: #fdecea; align-self: stretch; max-width: 100%; }
  .speak { margin-top: 6px; padding: 4px 10px; border-radius: 6px; border: 1px solid #e3e1da; background: #fff; color: inherit; cursor: pointer; font: inherit; }
  .speak:disabled { opacity: .6; cursor: wait; }
  .code-block { margin: 8px 0 0; padding: 8px 10px; border-radius: 6px; border: 1px solid #e3e1da; background: #fff; overflow-x: auto; font: 12px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; white-space: pre; }
  .actions { display: flex; gap: 8px; padding: 0 12px; }
  .actions button { flex: 1; padding: 8px; border-radius: 8px; border: 1px solid #e3e1da; background: #fff; color: inherit; cursor: pointer; font: inherit; }
  .mic { margin: 10px auto 12px; width: 96px; height: 96px; border-radius: 50%; border: 0; background: #d9480f; color: #fff;
    font: 600 13px system-ui, sans-serif; cursor: pointer; user-select: none; touch-action: none; display: flex;
    flex-direction: column; align-items: center; justify-content: center; gap: 2px; }
  .mic small { font-weight: 400; font-size: 11px; opacity: .85; }
  .mic.on { box-shadow: 0 0 0 8px rgba(217,72,15,.3); }
  .mic.speaking { box-shadow: 0 0 0 5px rgba(217,72,15,.15); }
  .mic:disabled { opacity: .5; cursor: wait; }
  button:focus-visible { outline: 2px solid #d9480f; outline-offset: 2px; }
  .min .feed, .min .actions, .min .mic { display: none; }
  @media (prefers-color-scheme: dark) {
    .panel { background: #1f1f1d; color: #ecebe6; border-color: #34332f; }
    header { border-color: #34332f; }
    .stages li::before { border-color: #34332f; background: #1f1f1d; } .stages li + li::after { background: #34332f; }
    .stages .past + li::after { background: #d9480f; }
    .nischay { background: #161614; } .you { background: #1f2a3d; } .error { background: #3d1f1f; }
    .actions button, .speak, .code-block { background: #1f1f1d; border-color: #34332f; }
  }
</style>
<section class="panel" aria-label="Nischay voice coach">
  <header><strong>Nischay</strong><select id="language" aria-label="Language"></select>
    <label><input type="checkbox" id="hands-free"><span></span></label>
    <button id="restart"></button><button id="min" aria-label="Minimise">\u2013</button></header>
  <ol class="stages"></ol>
  <div class="feed" aria-live="polite"></div>
  <p class="sr-only" role="status"></p>
  <div class="actions"></div>
  <button class="mic" aria-pressed="false"></button>
</section>`;
  var $ = (sel) => root.querySelector(sel);
  var panel = $(".panel");
  var feed = $(".feed");
  var status = $("[role=status]");
  var actions = $(".actions");
  var mic = $(".mic");
  var languageSelect = $("#language");
  languageSelect.append(
    ...Object.entries(LANGUAGES).map(([k, l]) => Object.assign(document.createElement("option"), { value: k, textContent: l.label }))
  );
  languageSelect.onchange = () => session.setLanguage(languageSelect.value);
  var handsFree = $("#hands-free");
  handsFree.onchange = () => session.setHandsFree(handsFree.checked);
  function cardEl(c, s) {
    const el = document.createElement("div");
    el.className = `card ${c.who}`;
    if (c.title) el.append(Object.assign(document.createElement("h3"), { textContent: c.title }));
    el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
    if (c.code) {
      const pre = document.createElement("pre");
      pre.className = "code-block";
      pre.append(Object.assign(document.createElement("code"), { textContent: c.code }));
      el.append(pre);
    }
    if (c.speak) {
      const loading = s.voiceLoading === c.text;
      const b = button(loading ? s.ui.voiceLoading : s.ui.listen, () => session.say(c.text, c.english));
      b.className = "speak";
      b.disabled = loading;
      el.append(b);
    }
    return el;
  }
  function typingEl(who) {
    const el = Object.assign(document.createElement("div"), { className: `card ${who} typing` });
    el.setAttribute("aria-hidden", "true");
    const dots = Object.assign(document.createElement("span"), { className: "dots" });
    dots.append(...[0, 1, 2].map(() => document.createElement("i")));
    el.append(dots);
    return el;
  }
  function button(label, onClick) {
    return Object.assign(document.createElement("button"), { textContent: label, onclick: onClick });
  }
  function render(s) {
    const at = stageOf(s.phase);
    $(".stages").replaceChildren(
      ...s.ui.stages.map((label, i) => {
        const li = Object.assign(document.createElement("li"), {
          className: i < at ? "past" : i === at ? "now" : "",
          textContent: label
        });
        if (i === at) li.setAttribute("aria-current", "step");
        return li;
      })
    );
    feed.replaceChildren(
      ...s.cards.map((c) => cardEl(c, s)),
      ...s.talking ? [typingEl("you")] : [],
      ...s.busy ? [typingEl("nischay")] : []
    );
    status.textContent = s.listening ? s.ui.listening : s.busy ? s.ui.thinking : "";
    feed.scrollTop = feed.scrollHeight;
    actions.replaceChildren(
      ...s.phase === "confirm" && !s.busy ? [button(s.ui.confirmYes, session.accept), button(s.ui.confirmNo, session.reject)] : [],
      ...s.phase === "gap" && !s.busy ? [button(s.ui.askHint, session.askHint)] : [],
      ...s.phase === "repeat" && !s.busy ? [button(s.ui.goToCode, session.goToCode), button(s.ui.getCode, () => session.requestCode())] : [],
      ...s.phase === "done" && !s.busy ? [button(s.ui.getCode, () => session.requestCode())] : []
    );
    languageSelect.value = s.language;
    handsFree.checked = s.handsFree;
    $("#hands-free + span").textContent = s.ui.handsFree;
    $("#restart").textContent = s.ui.startOver;
    mic.classList.toggle("on", s.listening);
    mic.classList.toggle("speaking", s.speaking && !s.listening);
    mic.setAttribute("aria-pressed", String(s.listening));
    mic.disabled = s.busy;
    mic.replaceChildren(
      s.listening ? s.ui.listening : s.speaking ? s.ui.speaking : s.busy ? "\u2026" : s.handsFree ? s.ui.tap : s.ui.hold,
      Object.assign(document.createElement("small"), { textContent: s.handsFree ? s.ui.tapSpace : s.ui.holdSpace })
    );
  }
  function getEditorLanguage() {
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        window.removeEventListener("message", onMsg);
        resolve(void 0);
      }, 150);
      const onMsg = (e) => {
        if (e.source === window && e.data?.nischay === "editor-language") {
          clearTimeout(timer);
          window.removeEventListener("message", onMsg);
          resolve(e.data.language || void 0);
        }
      };
      window.addEventListener("message", onMsg);
      window.postMessage({ nischay: "get-editor-language" }, "*");
    });
  }
  var session = createSession({
    api,
    problem: readProblem,
    editorLanguage: getEditorLanguage,
    writePseudocode: (steps, title) => window.postMessage({ nischay: "pseudocode", steps, title }, "*"),
    writeCode: (code, language, title) => window.postMessage({ nischay: "code", code, language, title }, "*"),
    onChange: render
  });
  window.addEventListener("message", (e) => {
    if (e.source === window && e.data?.nischay === "pseudocode-failed")
      session.note({ who: "error", text: session.state.ui.editorMissing });
  });
  var lastTitle = "";
  var checkProblem = () => {
    const title = site.title();
    if (title && title !== lastTitle) {
      lastTitle = title;
      session.updateProblem(readProblem());
    }
  };
  checkProblem();
  var observer = new MutationObserver(checkProblem);
  observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
  var stop = () => session.micUp();
  mic.addEventListener("pointerdown", () => session.micDown());
  mic.addEventListener("pointerup", stop);
  mic.addEventListener("pointerleave", stop);
  mic.addEventListener("pointercancel", stop);
  mic.addEventListener("contextmenu", (e) => e.preventDefault());
  $("#restart").onclick = session.restart;
  $("#min").onclick = () => {
    if (panel.classList.toggle("min")) session.pause();
  };
  bindSpaceKey(session);
  render(session.state);
})();
