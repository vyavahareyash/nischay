(() => {
  // lib/languages.ts
  var LANGUAGES = {
    hinglish: {
      mark: "\u0939\u093F",
      label: "Hinglish",
      name: "Hindi and English mix",
      stt: "hi-IN",
      browser: "hi-IN",
      you: ["\u0924\u0941\u092E", "\u0924\u0942"],
      tone: 'Never use "\u0938\u094B\u091A" or "\u0938\u094B\u091A\u094B".'
    },
    tamil: { mark: "\u0BA4", label: "Tamil + English", name: "Tamil and English mix", stt: "ta-IN", browser: "ta-IN", you: ["\u0BA8\u0BC0\u0B99\u0BCD\u0B95", "\u0BA8\u0BC0"] },
    telugu: { mark: "\u0C24\u0C46", label: "Telugu + English", name: "Telugu and English mix", stt: "te-IN", browser: "te-IN", you: ["\u0C2E\u0C40\u0C30\u0C41", "\u0C28\u0C41\u0C35\u0C4D\u0C35\u0C41"] },
    kannada: { mark: "\u0C95", label: "Kannada + English", name: "Kannada and English mix", stt: "kn-IN", browser: "kn-IN", you: ["\u0CA8\u0CC0\u0CB5\u0CC1", "\u0CA8\u0CC0\u0CA8\u0CC1"] },
    marathi: {
      mark: "\u092E",
      label: "Marathi + English",
      name: "Marathi and English mix",
      stt: "mr-IN",
      browser: "mr-IN",
      you: ["\u0924\u0941\u092E\u094D\u0939\u0940", "\u0924\u0942"],
      tone: 'Use Marathi words, never Hindi ones: "\u0906\u0923\u093F" not "\u0914\u0930", "\u0906\u0927\u0940"/"\u092A\u0939\u093F\u0932\u0947" not "\u092A\u0939\u0932\u0947", "\u0938\u093E\u0920\u0940" not "\u0915\u0947 \u0932\u093F\u090F", "\u091A/\u091A\u0940/\u091A\u0947" not "\u0915\u093E/\u0915\u0940/\u0915\u0947", "\u0906\u0939\u0947" not "\u0939\u0948", "\u0938\u093E\u0902\u0917\u093E" not "\u092C\u0924\u093E\u0913".'
    },
    bengali: { mark: "\u09AC\u09BE", label: "Bengali + English", name: "Bengali and English mix", stt: "bn-IN", browser: "bn-IN", you: ["\u09A4\u09C1\u09AE\u09BF", "\u09A4\u09C1\u0987"] },
    english: { mark: "En", label: "English", name: "simple Indian English", stt: "en-IN", browser: "en-IN" }
  };
  var DEFAULT_LANGUAGE = "english";
  var isLanguage = (x) => typeof x === "string" && Object.hasOwn(LANGUAGES, x);
  var UI_EN = {
    greeting: "Understood the problem? Explain your approach, like you would to a friend. Any language mix works.",
    restated: "Here's what I understood",
    confirmYes: "Yes, that's right",
    confirmNo: "No, fix it",
    whichPart: "Which part is wrong? Just tell me that part.",
    interviewTitle: "Say it like this in an interview",
    nowYou: "Great. Now listen, then say it like this in English.",
    hintTitle: "Hint",
    askHint: "Give me a hint",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "Listening\u2026",
    speaking: "Speaking\u2026",
    thinking: "Thinking\u2026",
    listen: "Listen",
    voiceLoading: "Making the voice\u2026",
    startOver: "Start over",
    holdLonger: "That was very short. Please say a little more.",
    notHeard: "I couldn't hear anything. Please come a little closer and speak a little louder.",
    micDenied: "I need mic permission. Allow it in the browser.",
    sttFallback: "Better transcription isn't working right now, so I'm using the browser's.",
    editorMissing: "Couldn't find a code editor on this page, so the pseudocode didn't go into it.",
    busy: "Lots of students are practising right now. Please try again in a minute.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation done. Now write the code yourself, one step at a time. Want to try another approach? You can start over any time.",
    roman: "Roman",
    native: "Native",
    script: "Script",
    tryAgain: "Let's try that again.",
    gapFallback: "Almost there. One important step is still missing. Can you walk me through the whole approach again?",
    shareProblem: "What problem are you encountering? Please share the problem statement first so I can help.",
    skipToCode: "Skip to coding",
    otherApproaches: "Other approaches",
    alternativesTitle: "Other approaches",
    codeHintFailed: "Couldn't add the hint to the code editor, so it's only shown here."
  };
  var UI_HINGLISH_ROMAN = {
    greeting: "Problem samajh aaya? Apna approach bolo, jaise dost ko samjhate ho. Hindi, English, mix, sab chalega.",
    restated: "Maine yeh samjha",
    confirmYes: "Haan, sahi hai",
    confirmNo: "Nahi, fix karo",
    whichPart: "Kaunsa part galat hai? Bas woh part batao.",
    interviewTitle: "Interview mein aise bolo",
    nowYou: "Badhiya. Ab suno, phir English mein aise bolo.",
    hintTitle: "Hint",
    askHint: "Hint do",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "Sun raha hoon\u2026",
    speaking: "Bol raha hoon\u2026",
    thinking: "Soch raha hoon\u2026",
    listen: "Suno",
    voiceLoading: "Aawaz bana raha hoon\u2026",
    startOver: "Start over",
    holdLonger: "Yeh bahut chhota tha. Thoda aur bolo.",
    notHeard: "Kuch sunai nahi diya. Thoda paas aake, thoda zor se bolo.",
    micDenied: "Mic permission chahiye. Browser mein allow karo.",
    sttFallback: "Behtar transcription abhi nahi chal rahi, browser wali use kar raha hoon.",
    editorMissing: "Code editor nahi mila, isliye pseudocode editor mein nahi gaya.",
    busy: "Abhi bahut students practice kar rahe hain. Ek minute mein phir try karo.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation ho gaya. Ab ek-ek step karke khud code likho. Naya approach try karna hai? Kabhi bhi start over kar sakte ho.",
    roman: "Roman",
    native: "Devanagari",
    script: "Script",
    tryAgain: "Theek hai, phir se try karte hain.",
    gapFallback: "Lagbhag ho gaya. Ek zaroori step abhi baaki hai. Poora approach ek baar phir samjhaoge?",
    shareProblem: "Tum kaunsa problem solve kar rahe ho? Pehle problem statement batao, phir main help karunga.",
    skipToCode: "Coding shuru karo",
    otherApproaches: "Doosre approaches",
    alternativesTitle: "Doosre approaches",
    codeHintFailed: "Code editor mein hint nahi jud paaya, isliye yahin dikha raha hoon."
  };
  var UI_HINGLISH = {
    greeting: "Problem \u0938\u092E\u091D \u0906\u092F\u093E? \u0905\u092A\u0928\u093E approach \u092C\u094B\u0932\u094B, \u091C\u0948\u0938\u0947 \u0926\u094B\u0938\u094D\u0924 \u0915\u094B \u0938\u092E\u091D\u093E\u0924\u0947 \u0939\u094B. Hindi, English, mix, \u0938\u092C \u091A\u0932\u0947\u0917\u093E.",
    restated: "\u092E\u0948\u0902\u0928\u0947 \u092F\u0939 \u0938\u092E\u091D\u093E",
    confirmYes: "\u0939\u093E\u0901, \u0938\u0939\u0940 \u0939\u0948",
    confirmNo: "\u0928\u0939\u0940\u0902, fix \u0915\u0930\u094B",
    whichPart: "\u0915\u094C\u0928 \u0938\u093E part \u0917\u0932\u0924 \u0939\u0948? \u092C\u0938 \u0935\u094B part \u092C\u0924\u093E\u0913.",
    interviewTitle: "Interview \u092E\u0947\u0902 \u0910\u0938\u0947 \u092C\u094B\u0932\u094B",
    nowYou: "\u092C\u0922\u093C\u093F\u092F\u093E. \u0905\u092C \u0938\u0941\u0928\u094B, \u092B\u093F\u0930 English \u092E\u0947\u0902 \u0910\u0938\u0947 \u092C\u094B\u0932\u094B.",
    hintTitle: "Hint",
    askHint: "Hint \u0926\u094B",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "\u0938\u0941\u0928 \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    speaking: "\u092C\u094B\u0932 \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    thinking: "\u0938\u094B\u091A \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    listen: "\u0938\u0941\u0928\u094B",
    voiceLoading: "\u0906\u0935\u093E\u091C\u093C \u092C\u0928\u093E \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    startOver: "Start over",
    holdLonger: "\u092F\u0939 \u092C\u0939\u0941\u0924 \u091B\u094B\u091F\u093E \u0925\u093E. \u0925\u094B\u0921\u093C\u093E \u0914\u0930 \u092C\u094B\u0932\u094B.",
    notHeard: "\u0915\u0941\u091B \u0938\u0941\u0928\u093E\u0908 \u0928\u0939\u0940\u0902 \u0926\u093F\u092F\u093E. \u0925\u094B\u0921\u093C\u093E \u092A\u093E\u0938 \u0906\u0915\u0947, \u0925\u094B\u0921\u093C\u093E \u091C\u093C\u094B\u0930 \u0938\u0947 \u092C\u094B\u0932\u094B.",
    micDenied: "Mic permission \u091A\u093E\u0939\u093F\u090F. Browser \u092E\u0947\u0902 allow \u0915\u0930\u094B.",
    sttFallback: "\u092C\u0947\u0939\u0924\u0930 transcription \u0905\u092D\u0940 \u0928\u0939\u0940\u0902 \u091A\u0932 \u0930\u0939\u0940, browser \u0935\u093E\u0932\u0940 use \u0915\u0930 \u0930\u0939\u093E \u0939\u0942\u0901.",
    editorMissing: "Code editor \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E, \u0907\u0938\u0932\u093F\u090F pseudocode editor \u092E\u0947\u0902 \u0928\u0939\u0940\u0902 \u0917\u092F\u093E.",
    busy: "\u0905\u092D\u0940 \u092C\u0939\u0941\u0924 students practice \u0915\u0930 \u0930\u0939\u0947 \u0939\u0948\u0902. \u090F\u0915 \u092E\u093F\u0928\u091F \u092E\u0947\u0902 \u092B\u093F\u0930 try \u0915\u0930\u094B.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0939\u094B \u0917\u092F\u093E. \u0905\u092C \u090F\u0915-\u090F\u0915 step \u0915\u0930\u0915\u0947 \u0916\u0941\u0926 code \u0932\u093F\u0916\u094B. \u0928\u092F\u093E approach try \u0915\u0930\u0928\u093E \u0939\u0948? \u0915\u092D\u0940 \u092D\u0940 \u0928\u090F \u0938\u093F\u0930\u0947 \u0938\u0947 \u0936\u0941\u0930\u0942 \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u094B.",
    shareProblem: "\u0924\u0941\u092E \u0915\u094C\u0928 \u0938\u093E problem solve \u0915\u0930 \u0930\u0939\u0947 \u0939\u094B? \u092A\u0939\u0932\u0947 problem statement \u092C\u0924\u093E\u0913, \u092B\u093F\u0930 \u092E\u0948\u0902 help \u0915\u0930\u0942\u0901\u0917\u093E.",
    gapFallback: "\u0932\u0917\u092D\u0917 \u0939\u094B \u0917\u092F\u093E. \u090F\u0915 \u091C\u093C\u0930\u0942\u0930\u0940 step \u0905\u092D\u0940 \u092C\u093E\u0915\u0940 \u0939\u0948. \u092A\u0942\u0930\u093E approach \u090F\u0915 \u092C\u093E\u0930 \u092B\u093F\u0930 \u0938\u092E\u091D\u093E\u0913\u0917\u0947?",
    tryAgain: "\u0920\u0940\u0915 \u0939\u0948, \u092B\u093F\u0930 \u0938\u0947 try \u0915\u0930\u0924\u0947 \u0939\u0948\u0902.",
    script: "Script",
    native: "\u0939\u093F\u0902\u0926\u0940",
    roman: "Roman",
    skipToCode: "Coding \u0936\u0941\u0930\u0942 \u0915\u0930\u094B",
    otherApproaches: "\u0926\u0942\u0938\u0930\u0947 approaches",
    alternativesTitle: "\u0926\u0942\u0938\u0930\u0947 approaches",
    codeHintFailed: "Code editor \u092E\u0947\u0902 hint \u0928\u0939\u0940\u0902 \u091C\u0941\u0921\u093C \u092A\u093E\u092F\u093E, \u0907\u0938\u0932\u093F\u090F \u092F\u0939\u0940\u0902 \u0926\u093F\u0916\u093E \u0930\u0939\u093E \u0939\u0942\u0901."
  };
  var UI_MARATHI = {
    greeting: "Problem \u0938\u092E\u091C\u0932\u093E? \u0924\u0941\u092E\u091A\u093E approach \u0938\u093E\u0902\u0917\u093E, \u091C\u0938\u0902 \u092E\u093F\u0924\u094D\u0930\u093E\u0932\u093E \u0938\u093E\u0902\u0917\u0924\u093E. Marathi, English, mix - \u0938\u0917\u0933\u0902 \u091A\u093E\u0932\u0947\u0932.",
    restated: "\u092E\u0932\u093E \u0939\u0947 \u0938\u092E\u091C\u0932\u0902",
    confirmYes: "\u0939\u094B, \u092C\u0930\u094B\u092C\u0930 \u0906\u0939\u0947",
    confirmNo: "\u0928\u093E\u0939\u0940, \u092C\u0926\u0932\u093E\u092F\u091A\u0902 \u0906\u0939\u0947",
    whichPart: "\u0915\u094B\u0923\u0924\u093E \u092D\u093E\u0917 \u091A\u0941\u0915\u0940\u091A\u093E \u0906\u0939\u0947? \u0924\u094B\u091A \u0938\u093E\u0902\u0917\u093E.",
    interviewTitle: "Interview \u092E\u0927\u094D\u092F\u0947 \u0905\u0938\u0902 \u0938\u093E\u0902\u0917\u093E",
    nowYou: "\u091B\u093E\u0928. \u0906\u0924\u093E \u0910\u0915\u093E, \u092E\u0917 English \u092E\u0927\u094D\u092F\u0947 \u0905\u0938\u0902 \u0938\u093E\u0902\u0917\u093E.",
    hintTitle: "Hint",
    askHint: "Hint \u0926\u094D\u092F\u093E",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "\u0910\u0915\u0924\u094B\u092F\u2026",
    speaking: "\u092C\u094B\u0932\u0924\u094B\u092F\u2026",
    thinking: "\u0935\u093F\u091A\u093E\u0930 \u0915\u0930\u0924\u094B\u092F\u2026",
    listen: "\u0910\u0915\u093E",
    voiceLoading: "\u0906\u0935\u093E\u091C \u0924\u092F\u093E\u0930 \u0915\u0930\u0924\u094B\u092F\u2026",
    startOver: "Start over",
    holdLonger: "\u0939\u0947 \u0916\u0942\u092A \u091B\u094B\u091F\u0902 \u0939\u094B\u0924\u0902. \u0925\u094B\u0921\u0902 \u0905\u091C\u0942\u0928 \u092C\u094B\u0932\u093E.",
    notHeard: "\u0915\u093E\u0939\u0940 \u0910\u0915\u0942 \u0906\u0932\u0902 \u0928\u093E\u0939\u0940. \u091C\u0935\u0933 \u092F\u093E \u0906\u0923\u093F \u091C\u094B\u0930\u093E\u0924 \u092C\u094B\u0932\u093E.",
    micDenied: "Mic permission \u0939\u0935\u0902 \u0906\u0939\u0947. Browser \u092E\u0927\u094D\u092F\u0947 allow \u0915\u0930\u093E.",
    sttFallback: "\u091A\u093E\u0902\u0917\u0932\u0940 transcription \u0906\u0924\u094D\u0924\u093E \u0915\u093E\u092E \u0915\u0930\u0924 \u0928\u093E\u0939\u0940, browser \u091A\u0940 \u0935\u093E\u092A\u0930\u0924\u094B\u092F.",
    editorMissing: "Code editor \u0938\u093E\u092A\u0921\u0932\u093E \u0928\u093E\u0939\u0940, \u0924\u094D\u092F\u093E\u092E\u0941\u0933\u0947 pseudocode editor \u092E\u0927\u094D\u092F\u0947 \u0917\u0947\u0932\u093E \u0928\u093E\u0939\u0940.",
    busy: "\u0906\u0924\u094D\u0924\u093E \u0916\u0942\u092A students practice \u0915\u0930\u0924 \u0906\u0939\u0947\u0924. \u0915\u0943\u092A\u092F\u093E \u090F\u0915 \u092E\u093F\u0928\u093F\u091F\u093E\u0928\u0947 \u092A\u0930\u0924 try \u0915\u0930\u093E.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u091D\u093E\u0932\u0902. \u0906\u0924\u093E \u090F\u0915-\u090F\u0915 step \u0938\u094D\u0935\u0924\u0903 code \u0932\u093F\u0939\u093E. \u0928\u0935\u0940\u0928 approach try \u0915\u0930\u093E\u092F\u091A\u093E \u0906\u0939\u0947? \u0915\u0947\u0935\u094D\u0939\u093E\u0939\u0940 \u0928\u0935\u094D\u092F\u093E\u0928\u0947 \u0938\u0941\u0930\u0942 \u0915\u0930\u0942 \u0936\u0915\u0924\u093E.",
    roman: "Roman",
    native: "\u092E\u0930\u093E\u0920\u0940",
    script: "Script",
    tryAgain: "\u0920\u0940\u0915 \u0906\u0939\u0947, \u092A\u0941\u0928\u094D\u0939\u093E try \u0915\u0930\u0942\u092F\u093E.",
    gapFallback: "\u091C\u0935\u0933\u092A\u093E\u0938 \u091D\u093E\u0932\u0902. \u090F\u0915 \u092E\u0939\u0924\u094D\u0924\u094D\u0935\u093E\u091A\u093E step \u0905\u091C\u0942\u0928 \u0930\u093E\u0939\u093F\u0932\u093E \u0906\u0939\u0947. \u092A\u0942\u0930\u094D\u0923 approach \u092A\u0941\u0928\u094D\u0939\u093E \u090F\u0915\u0926\u093E \u0938\u093E\u0902\u0917\u093E\u0932 \u0915\u093E?",
    shareProblem: "\u0924\u0941\u092E\u094D\u0939\u0940 \u0915\u094B\u0923\u0924\u093E problem \u0938\u094B\u0921\u0935\u0924 \u0906\u0939\u093E\u0924? \u0906\u0927\u0940 problem statement \u0938\u093E\u0902\u0917\u093E, \u092E\u0917 \u092E\u0940 \u092E\u0926\u0924 \u0915\u0930\u0924\u094B.",
    skipToCode: "Coding \u0938\u0941\u0930\u0942 \u0915\u0930\u093E",
    otherApproaches: "\u0907\u0924\u0930 approaches",
    alternativesTitle: "\u0907\u0924\u0930 approaches",
    codeHintFailed: "Code editor \u092E\u0927\u094D\u092F\u0947 hint \u091C\u094B\u0921\u0924\u093E \u0906\u0932\u093E \u0928\u093E\u0939\u0940, \u092E\u094D\u0939\u0923\u0942\u0928 \u0907\u0925\u0947\u091A \u0926\u093E\u0916\u0935\u0924 \u0906\u0939\u0947."
  };
  var UI_TAMIL = {
    greeting: "Problem \u0BAA\u0BC1\u0BB0\u0BBF\u0BA8\u0BCD\u0BA4\u0BA4\u0BBE? \u0B89\u0B99\u0BCD\u0B95\u0BB3\u0BCD approach \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0BA8\u0BA3\u0BCD\u0BAA\u0BA9\u0BBF\u0B9F\u0BAE\u0BCD \u0B9A\u0BCA\u0BB2\u0BCD\u0BB5\u0BA4\u0BC1 \u0BAA\u0BCB\u0BB2\u0BCD. Tamil, English, mix - \u0B8E\u0BB2\u0BCD\u0BB2\u0BBE\u0BAE\u0BCD \u0B9A\u0BB0\u0BBF\u0BA4\u0BBE\u0BA9\u0BCD.",
    restated: "\u0BA8\u0BBE\u0BA9\u0BCD \u0B87\u0BA4\u0BC8 \u0BAA\u0BC1\u0BB0\u0BBF\u0BA8\u0BCD\u0BA4\u0BC1\u0B95\u0BCA\u0BA3\u0BCD\u0B9F\u0BC7\u0BA9\u0BCD",
    confirmYes: "\u0B86\u0BAE\u0BBE, \u0B9A\u0BB0\u0BBF\u0BA4\u0BBE\u0BA9\u0BCD",
    confirmNo: "\u0B87\u0BB2\u0BCD\u0BB2, \u0B9A\u0BB0\u0BBF\u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    whichPart: "\u0B8E\u0BA8\u0BCD\u0BA4 part \u0BA4\u0BAA\u0BCD\u0BAA\u0BC1? \u0B85\u0BA4\u0BC8 \u0BAE\u0B9F\u0BCD\u0B9F\u0BC1\u0BAE\u0BCD \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    interviewTitle: "Interview-\u0BB2 \u0B87\u0BAA\u0BCD\u0BAA\u0B9F\u0BBF \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    nowYou: "\u0BA8\u0BB2\u0BCD\u0BB2\u0BA4\u0BC1. \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0B95\u0BC7\u0BB3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0BAA\u0BBF\u0BB1\u0B95\u0BC1 English-\u0BB2 \u0B87\u0BAA\u0BCD\u0BAA\u0B9F\u0BBF \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    hintTitle: "Hint",
    askHint: "Hint \u0B95\u0BCA\u0B9F\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "\u0B95\u0BC7\u0B95\u0BCD\u0B95\u0BC1\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    speaking: "\u0BAA\u0BC7\u0B9A\u0BC1\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    thinking: "\u0BAF\u0BCB\u0B9A\u0BBF\u0B95\u0BCD\u0B95\u0BC1\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    listen: "\u0B95\u0BC7\u0BB3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    voiceLoading: "Voice \u0BA4\u0BAF\u0BBE\u0BB0\u0BCD \u0BAA\u0BA3\u0BCD\u0BB1\u0BC7\u0BA9\u0BCD\u2026",
    startOver: "Start over",
    holdLonger: "\u0B87\u0BA4\u0BC1 \u0BB0\u0BCA\u0BAE\u0BCD\u0BAA \u0B9A\u0BBF\u0BA9\u0BCD\u0BA9\u0BA4\u0BC1. \u0B87\u0BA9\u0BCD\u0BA9\u0BC1\u0BAE\u0BCD \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0BAA\u0BC7\u0B9A\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    notHeard: "\u0B92\u0BA3\u0BCD\u0BA3\u0BC1\u0BAE\u0BCD \u0B95\u0BC7\u0B95\u0BCD\u0B95\u0BB2. \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0BA8\u0BC6\u0BB0\u0BC1\u0B99\u0BCD\u0B95\u0BBF, \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0B89\u0BB0\u0B95\u0BCD\u0B95 \u0BAA\u0BC7\u0B9A\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    micDenied: "Mic permission \u0BB5\u0BC7\u0BA3\u0BC1\u0BAE\u0BCD. Browser-\u0BB2 allow \u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    sttFallback: "Better transcription \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0BB5\u0BC7\u0BB2\u0BC8 \u0B9A\u0BC6\u0BAF\u0BCD\u0BAF\u0BB2, browser-\u0B90 use \u0BAA\u0BA3\u0BCD\u0BB1\u0BC7\u0BA9\u0BCD.",
    editorMissing: "Code editor \u0B95\u0BBF\u0B9F\u0BC8\u0B95\u0BCD\u0B95\u0BB2, pseudocode editor-\u0BB2 \u0BAA\u0BCB\u0B95\u0BB2.",
    busy: "\u0B87\u0BAA\u0BCD\u0BAA\u0BCB \u0BA8\u0BBF\u0BB1\u0BC8\u0BAF students practice \u0BAA\u0BA3\u0BCD\u0BB1\u0BBE\u0B99\u0BCD\u0B95. \u0BA4\u0BAF\u0BB5\u0BC1\u0B9A\u0BC6\u0BAF\u0BCD\u0BA4\u0BC1 \u0B92\u0BB0\u0BC1 \u0BA8\u0BBF\u0BAE\u0BBF\u0BB7\u0BAE\u0BCD \u0B95\u0BB4\u0BBF\u0B9A\u0BCD\u0B9A\u0BC1 \u0BAE\u0BB1\u0BC1\u0BAA\u0B9F\u0BBF try \u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0BAE\u0BC1\u0B9F\u0BBF\u0B9E\u0BCD\u0B9A\u0BA4\u0BC1. \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0B92\u0BB5\u0BCD\u0BB5\u0BCA\u0BB0\u0BC1 step-\u0B86 \u0BA8\u0BC0\u0B99\u0BCD\u0B95\u0BB3\u0BC7 code \u0B8E\u0BB4\u0BC1\u0BA4\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD. \u0BB5\u0BC7\u0BB1 approach try \u0BAA\u0BA3\u0BCD\u0BA3\u0BA3\u0BC1\u0BAE\u0BBE? \u0B8E\u0BAA\u0BCD\u0BAA\u0BCB \u0BB5\u0BC7\u0BA3\u0BC1\u0BAE\u0BCD\u0BA9\u0BBE\u0BB2\u0BC1\u0BAE\u0BCD \u0BAA\u0BC1\u0BA4\u0BC1\u0B9A\u0BBE \u0B86\u0BB0\u0BAE\u0BCD\u0BAA\u0BBF\u0B95\u0BCD\u0B95\u0BB2\u0BBE\u0BAE\u0BCD.",
    roman: "Roman",
    native: "\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD",
    script: "Script",
    tryAgain: "\u0B9A\u0BB0\u0BBF, \u0BAE\u0BB1\u0BC1\u0BAA\u0B9F\u0BBF try \u0BAA\u0BA3\u0BCD\u0BA3\u0BB2\u0BBE\u0BAE\u0BCD.",
    gapFallback: "\u0B95\u0BBF\u0B9F\u0BCD\u0B9F\u0BA4\u0BCD\u0BA4\u0B9F\u0BCD\u0B9F \u0BB5\u0BA8\u0BCD\u0BA4\u0BC1\u0B9F\u0BCD\u0B9F\u0BC0\u0B99\u0BCD\u0B95. \u0B92\u0BB0\u0BC1 \u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF\u0BAE\u0BBE\u0BA9 step \u0B87\u0BA9\u0BCD\u0BA9\u0BC1\u0BAE\u0BCD \u0BB5\u0BBF\u0B9F\u0BC1\u0BAA\u0B9F\u0BCD\u0B9F\u0BBF\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BC1. \u0BAE\u0BC1\u0BB4\u0BC1 approach-\u0B90 \u0BAE\u0BB1\u0BC1\u0BAA\u0B9F\u0BBF \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2 \u0BAE\u0BC1\u0B9F\u0BBF\u0BAF\u0BC1\u0BAE\u0BBE?",
    shareProblem: "\u0BA8\u0BC0\u0B99\u0BCD\u0B95\u0BB3\u0BCD \u0B8E\u0BA8\u0BCD\u0BA4 problem solve \u0BAA\u0BA3\u0BCD\u0BB1\u0BC0\u0B99\u0BCD\u0B95? \u0BAE\u0BC1\u0BA4\u0BB2\u0BCD\u0BB2 problem statement \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0B85\u0BAA\u0BCD\u0BAA\u0BC1\u0BB1\u0BAE\u0BCD \u0BA8\u0BBE\u0BA9\u0BCD \u0B89\u0BA4\u0BB5\u0BBF \u0BAA\u0BA3\u0BCD\u0BB1\u0BC7\u0BA9\u0BCD.",
    skipToCode: "Coding \u0BA4\u0BCA\u0B9F\u0B99\u0BCD\u0B95\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    otherApproaches: "\u0BAE\u0BB1\u0BCD\u0BB1 approaches",
    alternativesTitle: "\u0BAE\u0BB1\u0BCD\u0BB1 approaches",
    codeHintFailed: "Code editor-\u0BB2 hint \u0B9A\u0BC7\u0BB0\u0BCD\u0B95\u0BCD\u0B95 \u0BAE\u0BC1\u0B9F\u0BBF\u0BAF\u0BB2, \u0B85\u0BA4\u0BA9\u0BBE\u0BB2 \u0B87\u0B99\u0BCD\u0B95 \u0BAE\u0B9F\u0BCD\u0B9F\u0BC1\u0BAE\u0BCD \u0B95\u0BBE\u0B9F\u0BCD\u0B9F\u0BC1\u0BB1\u0BC7\u0BA9\u0BCD."
  };
  var UI_TELUGU = {
    greeting: "Problem \u0C05\u0C30\u0C4D\u0C25\u0C2E\u0C48\u0C02\u0C26\u0C3E? \u0C2E\u0C40 approach \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F, \u0C38\u0C4D\u0C28\u0C47\u0C39\u0C3F\u0C24\u0C41\u0C21\u0C3F\u0C15\u0C3F \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C3F\u0C28\u0C1F\u0C4D\u0C1F\u0C41. Telugu, English, mix - \u0C05\u0C28\u0C4D\u0C28\u0C40 \u0C13\u0C15\u0C47.",
    restated: "\u0C28\u0C47\u0C28\u0C41 \u0C07\u0C26\u0C3F \u0C05\u0C30\u0C4D\u0C25\u0C02 \u0C1A\u0C47\u0C38\u0C41\u0C15\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41",
    confirmYes: "\u0C05\u0C35\u0C41\u0C28\u0C41, \u0C38\u0C30\u0C3F\u0C17\u0C4D\u0C17\u0C3E \u0C09\u0C02\u0C26\u0C3F",
    confirmNo: "\u0C32\u0C47\u0C26\u0C41, \u0C2E\u0C3E\u0C30\u0C4D\u0C1A\u0C02\u0C21\u0C3F",
    whichPart: "\u0C0F part \u0C24\u0C2A\u0C4D\u0C2A\u0C41? \u0C05\u0C26\u0C3F \u0C2E\u0C3E\u0C24\u0C4D\u0C30\u0C2E\u0C47 \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.",
    interviewTitle: "Interview \u0C32\u0C4B \u0C07\u0C32\u0C3E \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F",
    nowYou: "\u0C2C\u0C3E\u0C17\u0C41\u0C02\u0C26\u0C3F. \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C35\u0C3F\u0C28\u0C02\u0C21\u0C3F, \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 English \u0C32\u0C4B \u0C07\u0C32\u0C3E \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.",
    hintTitle: "Hint",
    askHint: "Hint \u0C07\u0C35\u0C4D\u0C35\u0C02\u0C21\u0C3F",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "\u0C35\u0C3F\u0C02\u0C1F\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    speaking: "\u0C2E\u0C3E\u0C1F\u0C4D\u0C32\u0C3E\u0C21\u0C41\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    thinking: "\u0C06\u0C32\u0C4B\u0C1A\u0C3F\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    listen: "\u0C35\u0C3F\u0C28\u0C02\u0C21\u0C3F",
    voiceLoading: "Voice \u0C24\u0C2F\u0C3E\u0C30\u0C41 \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41\u2026",
    startOver: "Start over",
    holdLonger: "\u0C07\u0C26\u0C3F \u0C1A\u0C3E\u0C32\u0C3E \u0C1A\u0C3F\u0C28\u0C4D\u0C28\u0C26\u0C3F. \u0C07\u0C02\u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.",
    notHeard: "\u0C0F\u0C2E\u0C40 \u0C35\u0C3F\u0C28\u0C2C\u0C21\u0C32\u0C47\u0C26\u0C41. \u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C26\u0C17\u0C4D\u0C17\u0C30\u0C17\u0C3E \u0C35\u0C1A\u0C4D\u0C1A\u0C3F, \u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C17\u0C1F\u0C4D\u0C1F\u0C3F\u0C17\u0C3E \u0C2E\u0C3E\u0C1F\u0C4D\u0C32\u0C3E\u0C21\u0C02\u0C21\u0C3F.",
    micDenied: "Mic permission \u0C15\u0C3E\u0C35\u0C3E\u0C32\u0C3F. Browser \u0C32\u0C4B allow \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F.",
    sttFallback: "\u0C2E\u0C02\u0C1A\u0C3F transcription \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C2A\u0C28\u0C3F \u0C1A\u0C47\u0C2F\u0C21\u0C02 \u0C32\u0C47\u0C26\u0C41, browser \u0C26\u0C3F use \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41.",
    editorMissing: "Code editor \u0C15\u0C28\u0C2A\u0C21\u0C32\u0C47\u0C26\u0C41, pseudocode editor \u0C32\u0C4B \u0C35\u0C46\u0C33\u0C4D\u0C33\u0C32\u0C47\u0C26\u0C41.",
    busy: "\u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C1A\u0C3E\u0C32\u0C3E \u0C2E\u0C02\u0C26\u0C3F students practice \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C30\u0C41. \u0C26\u0C2F\u0C1A\u0C47\u0C38\u0C3F \u0C12\u0C15 \u0C28\u0C3F\u0C2E\u0C3F\u0C37\u0C02 \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 \u0C2E\u0C33\u0C4D\u0C33\u0C40 try \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0C05\u0C2F\u0C3F\u0C02\u0C26\u0C3F. \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C12\u0C15\u0C4D\u0C15\u0C4B step \u0C1A\u0C47\u0C38\u0C41\u0C15\u0C41\u0C02\u0C1F\u0C42 \u0C2E\u0C40\u0C30\u0C47 code \u0C30\u0C3E\u0C2F\u0C02\u0C21\u0C3F. \u0C15\u0C4A\u0C24\u0C4D\u0C24 approach try \u0C1A\u0C47\u0C2F\u0C3E\u0C32\u0C3E? \u0C0E\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C48\u0C28\u0C3E \u0C15\u0C4A\u0C24\u0C4D\u0C24\u0C17\u0C3E \u0C2E\u0C4A\u0C26\u0C32\u0C41\u0C2A\u0C46\u0C1F\u0C4D\u0C1F\u0C35\u0C1A\u0C4D\u0C1A\u0C41.",
    roman: "Roman",
    native: "\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41",
    script: "Script",
    tryAgain: "\u0C38\u0C30\u0C47, \u0C2E\u0C33\u0C4D\u0C33\u0C40 try \u0C1A\u0C47\u0C26\u0C4D\u0C26\u0C3E\u0C02.",
    gapFallback: "\u0C26\u0C3E\u0C26\u0C3E\u0C2A\u0C41 \u0C35\u0C1A\u0C4D\u0C1A\u0C47\u0C38\u0C3F\u0C02\u0C26\u0C3F. \u0C12\u0C15 \u0C2E\u0C41\u0C16\u0C4D\u0C2F\u0C2E\u0C48\u0C28 step \u0C07\u0C02\u0C15\u0C3E \u0C2E\u0C3F\u0C17\u0C3F\u0C32\u0C3F \u0C09\u0C02\u0C26\u0C3F. \u0C2E\u0C4A\u0C24\u0C4D\u0C24\u0C02 approach \u0C2E\u0C33\u0C4D\u0C33\u0C40 \u0C12\u0C15\u0C38\u0C3E\u0C30\u0C3F \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C17\u0C32\u0C30\u0C3E?",
    shareProblem: "\u0C2E\u0C40\u0C30\u0C41 \u0C0F problem solve \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C30\u0C41? \u0C2E\u0C41\u0C02\u0C26\u0C41 problem statement \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F, \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 \u0C28\u0C47\u0C28\u0C41 \u0C38\u0C39\u0C3E\u0C2F\u0C02 \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C3E\u0C28\u0C41.",
    skipToCode: "Coding \u0C2E\u0C4A\u0C26\u0C32\u0C41\u0C2A\u0C46\u0C1F\u0C4D\u0C1F\u0C02\u0C21\u0C3F",
    otherApproaches: "\u0C07\u0C24\u0C30 approaches",
    alternativesTitle: "\u0C07\u0C24\u0C30 approaches",
    codeHintFailed: "Code editor \u0C32\u0C4B hint \u0C1C\u0C4B\u0C21\u0C3F\u0C02\u0C1A\u0C32\u0C47\u0C15\u0C2A\u0C4B\u0C2F\u0C3E\u0C28\u0C41, \u0C05\u0C02\u0C26\u0C41\u0C15\u0C47 \u0C07\u0C15\u0C4D\u0C15\u0C21 \u0C2E\u0C3E\u0C24\u0C4D\u0C30\u0C2E\u0C47 \u0C1A\u0C42\u0C2A\u0C3F\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41."
  };
  var UI_KANNADA = {
    greeting: "Problem \u0C85\u0CB0\u0CCD\u0CA5\u0CB5\u0CBE\u0CAF\u0CBF\u0CA4\u0CBE? \u0CA8\u0CBF\u0CAE\u0CCD\u0CAE approach \u0CB9\u0CC7\u0CB3\u0CBF, \u0CB8\u0CCD\u0CA8\u0CC7\u0CB9\u0CBF\u0CA4\u0CA8\u0CBF\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CC1\u0CB5\u0C82\u0CA4\u0CC6. Kannada, English, mix - \u0C8E\u0CB2\u0CCD\u0CB2\u0CBE \u0C86\u0C97\u0CC1\u0CA4\u0CCD\u0CA4\u0CC6.",
    restated: "\u0CA8\u0CBE\u0CA8\u0CC1 \u0C87\u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0C85\u0CB0\u0CCD\u0CA5 \u0CAE\u0CBE\u0CA1\u0CBF\u0C95\u0CCA\u0C82\u0CA1\u0CC6",
    confirmYes: "\u0CB9\u0CCC\u0CA6\u0CC1, \u0CB8\u0CB0\u0CBF\u0CAF\u0CBE\u0C97\u0CBF\u0CA6\u0CC6",
    confirmNo: "\u0C87\u0CB2\u0CCD\u0CB2, \u0CAC\u0CA6\u0CB2\u0CBE\u0CAF\u0CBF\u0CB8\u0CBF",
    whichPart: "\u0CAF\u0CBE\u0CB5 part \u0CA4\u0CAA\u0CCD\u0CAA\u0CBF\u0CA6\u0CC6? \u0C85\u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0 \u0CB9\u0CC7\u0CB3\u0CBF.",
    interviewTitle: "Interview \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CB9\u0CC0\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CBF",
    nowYou: "\u0C9A\u0CC6\u0CA8\u0CCD\u0CA8\u0CBE\u0C97\u0CBF\u0CA6\u0CC6. \u0C88\u0C97 \u0C95\u0CC7\u0CB3\u0CBF, \u0CA8\u0C82\u0CA4\u0CB0 English \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CB9\u0CC0\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CBF.",
    hintTitle: "Hint",
    askHint: "Hint \u0C95\u0CCA\u0CA1\u0CBF",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "\u0C95\u0CC7\u0CB3\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    speaking: "\u0CAE\u0CBE\u0CA4\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    thinking: "\u0CAF\u0CCB\u0C9A\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    listen: "\u0C95\u0CC7\u0CB3\u0CBF",
    voiceLoading: "Voice \u0CA4\u0CAF\u0CBE\u0CB0\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6\u2026",
    startOver: "Start over",
    holdLonger: "\u0C87\u0CA6\u0CC1 \u0CA4\u0CC1\u0C82\u0CAC\u0CBE \u0C9A\u0CBF\u0C95\u0CCD\u0C95\u0CA6\u0CBE\u0C97\u0CBF\u0CA4\u0CCD\u0CA4\u0CC1. \u0C87\u0CA8\u0CCD\u0CA8\u0CB7\u0CCD\u0C9F\u0CC1 \u0CB9\u0CC7\u0CB3\u0CBF.",
    notHeard: "\u0C8F\u0CA8\u0CC2 \u0C95\u0CC7\u0CB3\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2. \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0CB9\u0CA4\u0CCD\u0CA4\u0CBF\u0CB0 \u0CAC\u0C82\u0CA6\u0CC1, \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0C9C\u0CCB\u0CB0\u0CBE\u0C97\u0CBF \u0CAE\u0CBE\u0CA4\u0CBE\u0CA1\u0CBF.",
    micDenied: "Mic permission \u0CAC\u0CC7\u0C95\u0CC1. Browser \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF allow \u0CAE\u0CBE\u0CA1\u0CBF.",
    sttFallback: "\u0C89\u0CA4\u0CCD\u0CA4\u0CAE transcription \u0C88\u0C97 \u0C95\u0CC6\u0CB2\u0CB8 \u0CAE\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CB2\u0CCD\u0CB2, browser \u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0CAC\u0CB3\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6.",
    editorMissing: "Code editor \u0CB8\u0CBF\u0C97\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2, pseudocode editor \u0C97\u0CC6 \u0CB9\u0CCB\u0C97\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2.",
    busy: "\u0C88\u0C97 \u0CA4\u0CC1\u0C82\u0CAC\u0CBE students practice \u0CAE\u0CBE\u0CA1\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CBE\u0CB0\u0CC6. \u0CA6\u0CAF\u0CB5\u0CBF\u0C9F\u0CCD\u0C9F\u0CC1 \u0C92\u0C82\u0CA6\u0CC1 \u0CA8\u0CBF\u0CAE\u0CBF\u0CB7 \u0C86\u0CA6\u0CCD\u0CAE\u0CC7\u0CB2\u0CC6 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC6 try \u0CAE\u0CBE\u0CA1\u0CBF.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0CAE\u0CC1\u0C97\u0CBF\u0CAF\u0CBF\u0CA4\u0CC1. \u0C88\u0C97 \u0C92\u0C82\u0CA6\u0CCA\u0C82\u0CA6\u0CC1 step \u0CAE\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBE \u0CA8\u0CC0\u0CB5\u0CC7 code \u0CAC\u0CB0\u0CC6\u0CAF\u0CBF\u0CB0\u0CBF. \u0CB9\u0CCA\u0CB8 approach try \u0CAE\u0CBE\u0CA1\u0CAC\u0CC7\u0C95\u0CBE? \u0CAF\u0CBE\u0CB5\u0CBE\u0C97 \u0CAC\u0CC7\u0C95\u0CBE\u0CA6\u0CB0\u0CC2 \u0CB9\u0CCA\u0CB8\u0CA6\u0CBE\u0C97\u0CBF \u0CB6\u0CC1\u0CB0\u0CC1 \u0CAE\u0CBE\u0CA1\u0CAC\u0CB9\u0CC1\u0CA6\u0CC1.",
    roman: "Roman",
    native: "\u0C95\u0CA8\u0CCD\u0CA8\u0CA1",
    script: "Script",
    tryAgain: "\u0CB8\u0CB0\u0CBF, \u0CAE\u0CA4\u0CCD\u0CA4\u0CC6 try \u0CAE\u0CBE\u0CA1\u0CCB\u0CA3.",
    gapFallback: "\u0CAC\u0CB9\u0CC1\u0CA4\u0CC7\u0C95 \u0C86\u0CAF\u0CCD\u0CA4\u0CC1. \u0C92\u0C82\u0CA6\u0CC1 \u0CAE\u0CC1\u0C96\u0CCD\u0CAF step \u0C87\u0CA8\u0CCD\u0CA8\u0CC2 \u0CAC\u0CBE\u0C95\u0CBF \u0C87\u0CA6\u0CC6. \u0CAA\u0CC2\u0CB0\u0CCD\u0CA4\u0CBF approach \u0CAE\u0CA4\u0CCD\u0CA4\u0CCA\u0CAE\u0CCD\u0CAE\u0CC6 \u0CB9\u0CC7\u0CB3\u0CCD\u0CA4\u0CC0\u0CB0\u0CBE?",
    shareProblem: "\u0CA8\u0CC0\u0CB5\u0CC1 \u0CAF\u0CBE\u0CB5 problem solve \u0CAE\u0CBE\u0CA1\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC0\u0CB0\u0CBF? \u0CAE\u0CCA\u0CA6\u0CB2\u0CC1 problem statement \u0CB9\u0CC7\u0CB3\u0CBF, \u0C86\u0CAE\u0CC7\u0CB2\u0CC6 \u0CA8\u0CBE\u0CA8\u0CC1 \u0CB8\u0CB9\u0CBE\u0CAF \u0CAE\u0CBE\u0CA1\u0CCD\u0CA4\u0CC0\u0CA8\u0CBF.",
    skipToCode: "Coding \u0CB6\u0CC1\u0CB0\u0CC1 \u0CAE\u0CBE\u0CA1\u0CBF",
    otherApproaches: "\u0CAC\u0CC7\u0CB0\u0CC6 approaches",
    alternativesTitle: "\u0CAC\u0CC7\u0CB0\u0CC6 approaches",
    codeHintFailed: "Code editor \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF hint \u0CB8\u0CC7\u0CB0\u0CBF\u0CB8\u0CB2\u0CC1 \u0C86\u0C97\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2, \u0C85\u0CA6\u0C95\u0CCD\u0C95\u0CC6 \u0C87\u0CB2\u0CCD\u0CB2\u0CBF \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0 \u0CA4\u0CCB\u0CB0\u0CBF\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6."
  };
  var UI_BENGALI = {
    greeting: "Problem \u09AC\u09C1\u099D\u09B2\u09C7? \u09A4\u09CB\u09AE\u09BE\u09B0 approach \u09AC\u09B2\u09CB, \u09AF\u09C7\u09AE\u09A8 \u09AC\u09A8\u09CD\u09A7\u09C1\u0995\u09C7 \u09AC\u09B2\u09A4\u09C7\u0964 Bengali, English, mix - \u09B8\u09AC \u099A\u09B2\u09AC\u09C7\u0964",
    restated: "\u0986\u09AE\u09BF \u098F\u099F\u09BE \u09AC\u09C1\u099D\u09B2\u09BE\u09AE",
    confirmYes: "\u09B9\u09CD\u09AF\u09BE\u0981, \u09A0\u09BF\u0995 \u0986\u099B\u09C7",
    confirmNo: "\u09A8\u09BE, \u09A0\u09BF\u0995 \u0995\u09B0\u09CB",
    whichPart: "\u0995\u09CB\u09A8 part \u09AD\u09C1\u09B2? \u09B6\u09C1\u09A7\u09C1 \u09B8\u09C7\u099F\u09BE \u09AC\u09B2\u09CB\u0964",
    interviewTitle: "Interview-\u098F \u098F\u09AD\u09BE\u09AC\u09C7 \u09AC\u09B2\u09CB",
    nowYou: "\u09A6\u09BE\u09B0\u09C1\u09A3\u0964 \u098F\u0996\u09A8 \u09B6\u09CB\u09A8\u09CB, \u09A4\u09BE\u09B0\u09AA\u09B0 English-\u098F \u098F\u09AD\u09BE\u09AC\u09C7 \u09AC\u09B2\u09CB\u0964",
    hintTitle: "Hint",
    askHint: "Hint \u09A6\u09BE\u0993",
    hold: "Hold to speak",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    pause: "Pause",
    interrupt: "Tap to interrupt",
    listening: "\u09B6\u09C1\u09A8\u099B\u09BF\u2026",
    speaking: "\u09AC\u09B2\u099B\u09BF\u2026",
    thinking: "\u09AD\u09BE\u09AC\u099B\u09BF\u2026",
    listen: "\u09B6\u09CB\u09A8\u09CB",
    voiceLoading: "Voice \u09A4\u09C8\u09B0\u09BF \u0995\u09B0\u099B\u09BF\u2026",
    startOver: "Start over",
    holdLonger: "\u098F\u099F\u09BE \u0996\u09C1\u09AC \u099B\u09CB\u099F \u099B\u09BF\u09B2\u0964 \u0986\u09B0\u09C7\u0995\u099F\u09C1 \u09AC\u09B2\u09CB\u0964",
    notHeard: "\u0995\u09BF\u099B\u09C1 \u09B6\u09C1\u09A8\u09A4\u09C7 \u09AA\u09BE\u0987\u09A8\u09BF\u0964 \u098F\u0995\u099F\u09C1 \u0995\u09BE\u099B\u09C7 \u098F\u09B8\u09CB \u0986\u09B0 \u098F\u0995\u099F\u09C1 \u099C\u09CB\u09B0\u09C7 \u09AC\u09B2\u09CB\u0964",
    micDenied: "Mic permission \u09A6\u09B0\u0995\u09BE\u09B0\u0964 Browser-\u098F allow \u0995\u09B0\u09CB\u0964",
    sttFallback: "\u09AD\u09BE\u09B2\u09CB transcription \u098F\u0996\u09A8 \u0995\u09BE\u099C \u0995\u09B0\u099B\u09C7 \u09A8\u09BE, browser-\u098F\u09B0\u099F\u09BE \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u099B\u09BF\u0964",
    editorMissing: "Code editor \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF, pseudocode editor-\u098F \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964",
    busy: "\u098F\u0996\u09A8 \u0985\u09A8\u09C7\u0995 students practice \u0995\u09B0\u099B\u09C7\u0964 \u09A6\u09AF\u09BC\u09BE \u0995\u09B0\u09C7 \u098F\u0995 \u09AE\u09BF\u09A8\u09BF\u099F \u09AA\u09B0\u09C7 \u0986\u09AC\u09BE\u09B0 try \u0995\u09B0\u09CB\u0964",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u09B6\u09C7\u09B7. \u098F\u0996\u09A8 \u098F\u0995-\u098F\u0995 step \u0995\u09B0\u09C7 \u09A8\u09BF\u099C\u09C7 code \u09B2\u09C7\u0996\u09CB\u0964 \u09A8\u09A4\u09C1\u09A8 approach try \u0995\u09B0\u09A4\u09C7 \u099A\u09BE\u0993? \u09AF\u0996\u09A8 \u0996\u09C1\u09B6\u09BF \u09A8\u09A4\u09C1\u09A8 \u0995\u09B0\u09C7 \u09B6\u09C1\u09B0\u09C1 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09CB\u0964",
    roman: "Roman",
    native: "\u09AC\u09BE\u0982\u09B2\u09BE",
    script: "Script",
    tryAgain: "\u09A0\u09BF\u0995 \u0986\u099B\u09C7, \u0986\u09AC\u09BE\u09B0 try \u0995\u09B0\u09BF\u0964",
    gapFallback: "\u09AA\u09CD\u09B0\u09BE\u09AF\u09BC \u09B9\u09AF\u09BC\u09C7 \u0997\u09C7\u099B\u09C7\u0964 \u098F\u0995\u099F\u09BE \u099C\u09B0\u09C1\u09B0\u09BF step \u098F\u0996\u09A8\u0993 \u09AC\u09BE\u0995\u09BF \u0986\u099B\u09C7\u0964 \u09AA\u09C1\u09B0\u09CB approach \u0986\u09B0\u09C7\u0995\u09AC\u09BE\u09B0 \u09AC\u09B2\u09AC\u09C7?",
    shareProblem: "\u09A4\u09C1\u09AE\u09BF \u0995\u09CB\u09A8 problem solve \u0995\u09B0\u099B? \u0986\u0997\u09C7 problem statement \u09AC\u09B2\u09CB, \u09A4\u09BE\u09B0\u09AA\u09B0 \u0986\u09AE\u09BF \u09B8\u09BE\u09B9\u09BE\u09AF\u09CD\u09AF \u0995\u09B0\u09AC\u0964",
    skipToCode: "Coding \u09B6\u09C1\u09B0\u09C1 \u0995\u09B0\u09CB",
    otherApproaches: "\u0985\u09A8\u09CD\u09AF approaches",
    alternativesTitle: "\u0985\u09A8\u09CD\u09AF approaches",
    codeHintFailed: "Code editor-\u098F hint \u09AF\u09CB\u0997 \u0995\u09B0\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF, \u09A4\u09BE\u0987 \u09B6\u09C1\u09A7\u09C1 \u098F\u0996\u09BE\u09A8\u09C7\u0987 \u09A6\u09C7\u0996\u09BE\u099A\u09CD\u099B\u09BF\u0964"
  };
  var DEFAULT_SCRIPT = "native";
  var isScript = (x) => x === "native" || x === "roman";
  var UI_NATIVE = {
    hinglish: UI_HINGLISH,
    marathi: UI_MARATHI,
    tamil: UI_TAMIL,
    telugu: UI_TELUGU,
    kannada: UI_KANNADA,
    bengali: UI_BENGALI
  };
  var UI_ROMAN = {
    hinglish: UI_HINGLISH_ROMAN,
    marathi: {
      greeting: "Problem samajla? Tumcha approach sanga, jasa mitrala sangta. Marathi, English, mix - sagla chalel.",
      restated: "Mala he samajla",
      confirmYes: "Ho, barobar aahe",
      confirmNo: "Nahi, badlaycha aahe",
      whichPart: "Konta bhaag chukicha aahe? Toch sanga.",
      interviewTitle: "Interview madhye asa sanga",
      nowYou: "Chhan. Aata aika, mag English madhye asa sanga.",
      hintTitle: "Hint",
      askHint: "Hint dya",
      hold: "Hold to speak",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      pause: "Pause",
      interrupt: "Tap to interrupt",
      listening: "Aiktoy\u2026",
      speaking: "Boltoy\u2026",
      thinking: "Vichar kartoy\u2026",
      listen: "Aika",
      voiceLoading: "Aawaj tayar kartoy\u2026",
      startOver: "Start over",
      holdLonger: "He khup chhota hota. Thoda ajun bola.",
      notHeard: "Kahi aikoo aala nahi. Jawal ya ani jorat bola.",
      micDenied: "Mic permission hava aahe. Browser madhye allow kara.",
      sttFallback: "Changli transcription aata kaam karat nahi, browser chi vaaprtoy.",
      editorMissing: "Code editor sapadla nahi, tyamule pseudocode editor madhye gela nahi.",
      busy: "Aata khup students practice karat aahet. Krupaya ek minitane parat try kara.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation jhala. Aata ek-ek step swataha code liha. Navin approach try karaycha aahe? Kevhahi navyane suru karu shakta.",
      roman: "Roman",
      native: "Marathi",
      script: "Script",
      tryAgain: "Theek aahe, punha try karuya.",
      gapFallback: "Javalpas jhala. Ek mahattvacha step ajun rahila aahe. Purn approach punha ekda sangal ka?",
      shareProblem: "Tumhi konta problem sodvat aahat? Aadhi problem statement sanga, mag mi madat karto.",
      skipToCode: "Coding suru kara",
      otherApproaches: "Itar approaches",
      alternativesTitle: "Itar approaches",
      codeHintFailed: "Code editor madhye hint jodta aala nahi, mhanun ithech dakhvat aahe."
    },
    tamil: {
      greeting: "Problem purindhatha? Ungal approach sollungal, nanbanidam solvadhu pola. Tamil, English, mix - ellam sari thaan.",
      restated: "Naan idhai purindhukondaen",
      confirmYes: "Aama, sari thaan",
      confirmNo: "Illa, saripannungal",
      whichPart: "Endha part thappu? Adhai mattum sollungal.",
      interviewTitle: "Interview-la ippadi sollungal",
      nowYou: "Nalladhu. Ippodhu kelungal, piragu English-la ippadi sollungal.",
      hintTitle: "Hint",
      askHint: "Hint kodungal",
      hold: "Hold to speak",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      pause: "Pause",
      interrupt: "Tap to interrupt",
      listening: "Kekkuren\u2026",
      speaking: "Pesuren\u2026",
      thinking: "Yosikkuren\u2026",
      listen: "Kelungal",
      voiceLoading: "Voice thayar panren\u2026",
      startOver: "Start over",
      holdLonger: "Idhu romba chinnadhu. Innum konjam pesungal.",
      notHeard: "Onnum kekkala. Konjam nerungi, konjam urakka pesungal.",
      micDenied: "Mic permission venum. Browser-la allow pannungal.",
      sttFallback: "Better transcription ippodhu velai seyyala, browser-ai use panren.",
      editorMissing: "Code editor kidaikkala, pseudocode editor-la pogala.",
      busy: "Ippo niraiya students practice panraanga. Thayavuseidhu oru nimisham kazhichu marubadi try pannunga.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation mudinjadhu. Ippodhu ovvoru step-aa neengale code ezhudhungal. Vera approach try pannanuma? Eppo venumnaalum pudhusa aarambikkalam.",
      roman: "Roman",
      native: "Tamil",
      script: "Script",
      tryAgain: "Sari, marubadi try pannalaam.",
      gapFallback: "Kittathatta vandhuteenga. Oru mukkiyamaana step innum vidupattirukku. Muzhu approach-ai marubadi solla mudiyuma?",
      shareProblem: "Neengal endha problem solve panreenga? Mudhalla problem statement sollungal, apuram naan udhavi panren.",
      skipToCode: "Coding thodangungal",
      otherApproaches: "Matra approaches",
      alternativesTitle: "Matra approaches",
      codeHintFailed: "Code editor-la hint serkka mudiyala, adhanaala inga mattum kaatturen."
    },
    telugu: {
      greeting: "Problem artham aindaa? Mee approach cheppandi, snehithudiki cheppinattu. Telugu, English, mix - anni okay.",
      restated: "Nenu idi artham chesukunnanu",
      confirmYes: "Avunu, sarigga undi",
      confirmNo: "Ledu, maarchandi",
      whichPart: "E part tappu? Adi matrame cheppandi.",
      interviewTitle: "Interview lo ilaa cheppandi",
      nowYou: "Baagundi. Ippudu vinandi, tarvata English lo ilaa cheppandi.",
      hintTitle: "Hint",
      askHint: "Hint ivvandi",
      hold: "Hold to speak",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      pause: "Pause",
      interrupt: "Tap to interrupt",
      listening: "Vintunnaanu\u2026",
      speaking: "Maatladutunnaanu\u2026",
      thinking: "Aalochistunnaanu\u2026",
      listen: "Vinandi",
      voiceLoading: "Voice tayaaru chestunnaanu\u2026",
      startOver: "Start over",
      holdLonger: "Idi chaala chinnadi. Inkoncham cheppandi.",
      notHeard: "Emee vinabadaledu. Konchem daggaraga vachchi, konchem gattiga maatladandi.",
      micDenied: "Mic permission kaavali. Browser lo allow cheyandi.",
      sttFallback: "Manchi transcription ippudu pani cheyadam ledu, browser dhi use chestunnaanu.",
      editorMissing: "Code editor kanapadaledu, pseudocode editor lo vellaledu.",
      busy: "Ippudu chaala mandi students practice chestunnaaru. Dayachesi oka nimisham tarvata malli try cheyandi.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation ayindi. Ippudu okkko step chesukuntu meere code raayandi. Kotta approach try cheyaalaa? Eppudaina kottagaa modalupettavachchu.",
      roman: "Roman",
      native: "Telugu",
      script: "Script",
      tryAgain: "Sare, malli try cheddaam.",
      gapFallback: "Daadaapu vachchesindi. Oka mukhyamaina step inka migili undi. Mottam approach malli okasaari cheppagalaraa?",
      shareProblem: "Meeru ye problem solve chestunnaaru? Mundu problem statement cheppandi, tarvata nenu sahaayam chestaanu.",
      skipToCode: "Coding modalupettandi",
      otherApproaches: "Itara approaches",
      alternativesTitle: "Itara approaches",
      codeHintFailed: "Code editor lo hint jodincha lekapoyanu, anduke ikkada matrame chupistunnanu."
    },
    kannada: {
      greeting: "Problem artha aayitaa? Nimma approach heli, snehitanige helodante. Kannada, English, mix - ellaa aagutte.",
      restated: "Naanu idannu artha maadikonde",
      confirmYes: "Houdu, sariyaagide",
      confirmNo: "Illa, badalaayisi",
      whichPart: "Yaava part tappide? Adannu maatra heli.",
      interviewTitle: "Interview nalli hige heli",
      nowYou: "Chennaagide. Eega keli, nantara English nalli hige heli.",
      hintTitle: "Hint",
      askHint: "Hint kodi",
      hold: "Hold to speak",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      pause: "Pause",
      interrupt: "Tap to interrupt",
      listening: "Keluttiddene\u2026",
      speaking: "Maataaduttiddene\u2026",
      thinking: "Yochisuttiddene\u2026",
      listen: "Keli",
      voiceLoading: "Voice tayaarisuttiddene\u2026",
      startOver: "Start over",
      holdLonger: "Idu tumba chikkadaagittu. Innashtu heli.",
      notHeard: "Eno kelalilla. Swalpa hattira bandu, swalpa jooraagi maataadi.",
      micDenied: "Mic permission beku. Browser nalli allow maadi.",
      sttFallback: "Uttama transcription eega kelasa maaduttilla, browser dannu balasuttiddene.",
      editorMissing: "Code editor sigalilla, pseudocode editor ge hogalilla.",
      busy: "Eega tumba students practice maadtiddaare. Dayavittu ondu nimisha aadmele matte try maadi.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation mugiyitu. Eega ondondu step maaduttaa neeve code bareyiri. Hosa approach try maadabekaa? Yaavaaga bekaadaroo hosadaagi shuru maadabahudu.",
      roman: "Roman",
      native: "Kannada",
      script: "Script",
      tryAgain: "Sari, matte try maadona.",
      gapFallback: "Bahuteka aayitu. Ondu mukhya step innu baaki ide. Purti approach mattomme helteeraa?",
      shareProblem: "Neevu yaava problem solve maadtiddeeri? Modalu problem statement heli, aamele naanu sahaaya maadteeni.",
      skipToCode: "Coding shuru maadi",
      otherApproaches: "Bere approaches",
      alternativesTitle: "Bere approaches",
      codeHintFailed: "Code editor nalli hint serisalu aagalilla, adakke illi maatra torisuttiddene."
    },
    bengali: {
      greeting: "Problem bujhle? Tomar approach bolo, jemon bondhuke bolte. Bengali, English, mix - sob cholbe.",
      restated: "Ami eta bujhlam",
      confirmYes: "Hyan, thik ache",
      confirmNo: "Na, thik koro",
      whichPart: "Kon part bhul? Shudhu seta bolo.",
      interviewTitle: "Interview-e ebhabe bolo",
      nowYou: "Darun. Ekhon shono, tarpor English-e ebhabe bolo.",
      hintTitle: "Hint",
      askHint: "Hint dao",
      hold: "Hold to speak",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      pause: "Pause",
      interrupt: "Tap to interrupt",
      listening: "Shunchhi\u2026",
      speaking: "Bolchhi\u2026",
      thinking: "Bhabchhi\u2026",
      listen: "Shono",
      voiceLoading: "Voice toiri korchhi\u2026",
      startOver: "Start over",
      holdLonger: "Eta khub chhoto chhilo. Arektu bolo.",
      notHeard: "Kichhu shunte pai ni. Ektu kachhe esho ar ektu jore bolo.",
      micDenied: "Mic permission dorkar. Browser-e allow koro.",
      sttFallback: "Bhalo transcription ekhon kaj korchhe na, browser-er ta byabohar korchhi.",
      editorMissing: "Code editor paoa jayni, pseudocode editor-e jayni.",
      busy: "Ekhon onek students practice korchhe. Doya kore ek minute pore abar try koro.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation shesh. Ekhon ek-ek step kore nije code likho. Notun approach try korte chao? Jokhon khushi notun kore shuru korte paro.",
      roman: "Roman",
      native: "Bengali",
      script: "Script",
      tryAgain: "Thik ache, abar try kori.",
      gapFallback: "Prai hoye geche. Ekta joruri step ekhono baki ache. Puro approach arekbar bolbe?",
      shareProblem: "Tumi kon problem solve korchho? Age problem statement bolo, tarpor ami sahajyo korbo.",
      skipToCode: "Coding shuru koro",
      otherApproaches: "Onno approaches",
      alternativesTitle: "Onno approaches",
      codeHintFailed: "Code editor-e hint jog kora jayni, tai shudhu ekhanei dekhaachhi."
    }
  };
  var uiFor = (l, s = DEFAULT_SCRIPT) => (s === "roman" ? UI_ROMAN[l] : UI_NATIVE[l]) ?? UI_EN;

  // lib/interview.ts
  var INTERVIEWERS = { friendly: "Friendly HR", lead: "Technical lead", tough: "Tough" };
  var MAX_DRILL_QUESTIONS = 4;
  var storyScore = (gaps, hints) => Math.max(1, 5 - gaps - hints);
  var mean = (n) => n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0;
  var round1 = (n) => Math.round(n * 10) / 10;
  function buildReport(i) {
    const story = round1(i.storyScore);
    const language = round1(mean([i.pitchScore, ...i.questions.map((q) => q.sayBack)]));
    const depth = round1(mean(i.questions.map((q) => q.content)));
    const areas = [["Story", story], ["Language", language], ["Depth", depth]];
    const workOn = areas.reduce((lo, a) => a[1] < lo[1] ? a : lo)[0];
    return { date: i.date ?? (/* @__PURE__ */ new Date()).toISOString().slice(0, 10), role: i.role, interviewer: i.interviewer, pitch: i.pitch, pitchScore: i.pitchScore, questions: i.questions, story, language, depth, overall: round1(mean([story, language, depth])), workOn };
  }

  // lib/problem.ts
  var normalizeProblemKey = (raw) => raw?.trim().normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "").slice(0, 200).replace(/-+$/g, "") || "default";
  var problemKeyOf = (problem) => normalizeProblemKey(problem?.title);

  // lib/session.ts
  var stageOf = (p) => p === "repeat" ? 1 : p === "code" || p === "drill" || p === "done" ? 2 : 0;
  var MAX_SPEAK_CHUNK_CHARS = 700;
  function splitSpeakChunks(text, max = MAX_SPEAK_CHUNK_CHARS) {
    const clean = text.replace(/\s+/g, " ").trim();
    if (!clean) return [];
    if (clean.length <= max) return [clean];
    const out = [];
    let cur = "";
    const flush = () => cur && (out.push(cur), cur = "");
    for (const s of clean.split(/(?<=[.?!।॥])\s+/)) {
      if (cur && cur.length + 1 + s.length > max) flush();
      if (s.length <= max) {
        cur = cur ? `${cur} ${s}` : s;
        continue;
      }
      flush();
      for (const w of s.split(/\s+/)) {
        if (cur && cur.length + 1 + w.length > max) flush();
        for (let i = 0; i < w.length; i += max) {
          const p = w.slice(i, i + max);
          cur = cur ? `${cur} ${p}` : p;
          if (p.length === max) flush();
        }
      }
    }
    flush();
    return out;
  }
  var speakComplexity = (c) => c.replace(
    /\bO\s*\(([^()]*(?:\([^()]*\)[^()]*)*)\)/gi,
    (_, inner) => `O of ${inner.replace(/\^2|²/g, " squared").replace(/\^3|³/g, " cubed").replace(/\^([a-z0-9]+)/gi, " to the $1").replace(/\*/g, " times ")}`
  ).replace(/\s+/g, " ").trim();
  function formatApproachesSpeech(approaches) {
    if (!approaches.length) return "";
    const lines = approaches.map((a, i) => {
      const parts = [`Approach ${i + 1}: ${a.name.replace(/[.!?।॥]+$/, "")}.`];
      if (a.intuition) parts.push(`${a.intuition.replace(/[.!?।॥]+$/, "")}.`);
      if (a.timeComplexity || a.spaceComplexity) {
        const t = a.timeComplexity ? `time ${speakComplexity(a.timeComplexity)}` : "";
        const s = a.spaceComplexity ? `space ${speakComplexity(a.spaceComplexity)}` : "";
        parts.push(`Complexity: ${[t, s].filter(Boolean).join(", ")}.`);
      }
      return parts.join(" ");
    });
    return `${lines.join(" ")} Say an approach number or name if you want me to explain it.`;
  }
  var APPROACH_STOPWORDS = /* @__PURE__ */ new Set([
    "approach",
    "approaches",
    "method",
    "methods",
    "way",
    "ways",
    "option",
    "options",
    "explain",
    "tell",
    "me",
    "about",
    "the",
    "a",
    "an",
    "please",
    "can",
    "you",
    "how",
    "does",
    "work",
    "works",
    "with",
    "using",
    "and",
    "or",
    "for",
    "to",
    "in",
    "of",
    "is",
    "this",
    "that",
    "one",
    "give",
    "batao",
    "samjhao",
    "wala",
    "ke",
    "ka",
    "ki",
    "bare",
    "mein"
  ]);
  var normTokens = (s) => s.replace(/[\u200c\u200d]/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean).map((w) => w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w);
  var STRICT_ORDINALS = {
    "1st": 1,
    first: 1,
    pehla: 1,
    pehle: 1,
    "\u092A\u0939\u0932\u093E": 1,
    "\u092A\u0939\u0932\u0947": 1,
    "2nd": 2,
    second: 2,
    "3rd": 3,
    third: 3,
    teesra: 3,
    tisra: 3,
    "\u0924\u0940\u0938\u0930\u093E": 3
  };
  var CARDINAL_NUMBERS = { one: 1, ek: 1, two: 2, three: 3 };
  var APPROACH_NOUN_CUES = /* @__PURE__ */ new Set(["approach", "approaches", "option", "options", "method", "methods", "wala", "\u0935\u093E\u0932\u093E"]);
  var SELECTION_CUES = /* @__PURE__ */ new Set([
    ...APPROACH_NOUN_CUES,
    "number",
    "one",
    "explain",
    "describe",
    "tell",
    "pick",
    "choose",
    "select",
    "try",
    "samjhao",
    "batao",
    "\u0938\u092E\u091D\u093E\u0913",
    "\u092C\u0924\u093E\u0913"
  ]);
  var OTHER_APPROACH_RE = /(?:\b(?:other|another|different|alternative|any\s+other|dusra|dusre|doosra|doosre|naya|aur\s+koi|koi\s+aur|itar|itara|matra|vera|bere|onno)\b|(?:^|[\s\p{P}])(?:दूसर[ाे]|नया|कोई\s+और|और\s+कोई|इतर|மற்ற|இன்னொரு|వేరే|ఇతర|ಬೇರೆ|ಇನ್ನೊಂದು|অন্য|আরেকটা))\s+(?:approach|approaches|way|ways|method|methods|तरीका|तरीके)(?=$|[\s\p{P}])|\balternatives?\b/iu;
  var DEBUG_QUESTION_RE = /(?<![\p{L}\p{M}\p{N}])(?:error|bug|fail|failing|failed|crash|exception|traceback|line|my\s+code|out\s+of\s+bounds|wrong\s+answer|tle|syntax|compile|runtime|return|returns|returning|why|missing|गलत|फेल|लाइन)(?![\p{L}\p{M}\p{N}])/iu;
  function matchApproach(text, approaches) {
    if (!approaches.length) return null;
    const trimmed = text.replace(/[\u200c\u200d]/g, "").normalize("NFC").trim();
    if (!trimmed) return null;
    const hasDigit = /(?<![\p{L}\p{M}\p{N}])[1-9](?:st|nd|rd|th)?(?![\p{L}\p{M}\p{N}])/iu.test(trimmed);
    if (!hasDigit && (OTHER_APPROACH_RE.test(trimmed) || /(?<![\p{L}\p{M}\p{N}])(?:other|another|more|different|alternatives?|aur\s+koi|koi\s+aur|naya|दूसर[ाे]|नया|कोई\s+और|और\s+कोई|इतर|மற்ற|இன்னொரு|వేరే|ఇతర|ಬೇರೆ|ಇನ್ನೊಂದು|অন্য|আরেকটা)(?![\p{L}\p{M}\p{N}])/iu.test(
      trimmed
    ))) {
      return null;
    }
    const isDebugQuestion = DEBUG_QUESTION_RE.test(trimmed);
    const explicitApproachNum = /(?:^|[\s\p{P}])(?:approach|option|method)\s*([1-9])(?:st|nd|rd|th)?(?=$|[\s\p{P}])/iu.exec(trimmed);
    const genericNum = !isDebugQuestion && !/(?<![\p{L}\p{M}\p{N}])(?:test|case|line|input)\s+(?:number|no\.?|#)\s*[1-9]/iu.test(trimmed) ? /(?:^|[\s\p{P}])(?:number|no\.?|#)\s*([1-9])(?:st|nd|rd|th)?(?=$|[\s\p{P}])/iu.exec(trimmed) : null;
    const bareNum = !isDebugQuestion ? /^\s*(?:(?:explain|tell\s+me(?:\s+about)?|pick|choose|try|go\s+with|select|describe|samjhao|batao|समझाओ|बताओ|वाला)\s+)?(?:the\s+)?([1-9])(?:st|nd|rd|th)?(?:\s+(?:one|approach|option|method|please|wala|batao|samjhao|समझाओ|बताओ|वाला))?\s*[.?!।]*\s*$/iu.exec(
      trimmed
    ) : null;
    const numStr = explicitApproachNum?.[1] ?? genericNum?.[1] ?? bareNum?.[1];
    if (numStr) {
      const idx = Number.parseInt(numStr, 10) - 1;
      return idx >= 0 && idx < approaches.length ? approaches[idx] : null;
    }
    const lowerTokens = trimmed.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").split(/\s+/).filter(Boolean);
    if (!isDebugQuestion) {
      for (let i = 0; i < lowerTokens.length; i++) {
        const tok = lowerTokens[i];
        if (Object.hasOwn(STRICT_ORDINALS, tok)) {
          const ord = STRICT_ORDINALS[tok];
          if (ord >= 1 && ord <= approaches.length && lowerTokens.some((other, j) => j !== i && SELECTION_CUES.has(other))) {
            return approaches[ord - 1];
          }
        } else if (Object.hasOwn(CARDINAL_NUMBERS, tok)) {
          const ord = CARDINAL_NUMBERS[tok];
          if (ord >= 1 && ord <= approaches.length && lowerTokens.some((other, j) => j !== i && APPROACH_NOUN_CUES.has(other))) {
            return approaches[ord - 1];
          }
        }
      }
    }
    if (isDebugQuestion) return null;
    const normText = trimmed.toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
    const textSet = new Set(normTokens(trimmed).filter((t) => !APPROACH_STOPWORDS.has(t)));
    let best = null;
    let tied = false;
    for (const a of approaches) {
      const normName = a.name.replace(/[\u200c\u200d]/g, "").normalize("NFC").toLowerCase().replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim();
      if (normName) {
        const escaped = normName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const boundaryRe = new RegExp(`(?<![\\p{L}\\p{M}\\p{N}])${escaped}(?![\\p{L}\\p{M}\\p{N}])`, "u");
        if (boundaryRe.test(normText)) {
          const score2 = 1e3 + normName.length;
          if (!best || score2 > best.score) {
            best = { approach: a, score: score2 };
            tied = false;
          } else if (score2 === best.score) {
            tied = true;
          }
          continue;
        }
      }
      const nameTokens = normTokens(a.name).filter((t) => t.length >= 2 && !APPROACH_STOPWORDS.has(t));
      if (!nameTokens.length) continue;
      const matched = nameTokens.filter((t) => textSet.has(t)).length;
      const threshold = nameTokens.length === 1 ? 1 : Math.min(2, nameTokens.length);
      if (matched < threshold) continue;
      const score = matched * 10 + matched / nameTokens.length;
      if (!best || score > best.score) {
        best = { approach: a, score };
        tied = false;
      } else if (score === best.score) {
        tied = true;
      }
    }
    return best && !tied ? best.approach : null;
  }
  function greetingCard(ui, problem) {
    const title = problem?.title?.trim();
    return title ? { who: "nischay", title: `Problem: ${title}`, text: ui.greeting } : { who: "nischay", text: ui.greeting };
  }
  var actionsOf = (s) => s.busy ? [] : s.phase === "confirm" ? [
    { label: s.ui.confirmYes, run: "accept" },
    { label: s.ui.confirmNo, run: "reject" }
  ] : s.phase === "gap" ? [{ label: s.ui.askHint, run: "askHint" }] : s.phase === "repeat" && !s.interview ? [{ label: s.ui.skipToCode, run: "skipToCode" }] : s.phase === "code" ? [
    { label: s.ui.askHint, run: "askCodeHint" },
    { label: s.ui.otherApproaches, run: "askAlternatives" }
  ] : [];
  var micLabel = (s) => s.listening ? s.ui.listening : s.speaking ? s.handsFree ? s.ui.interrupt : s.ui.speaking : s.busy ? s.ui.thinking : s.handsFree && s.phase !== "code" ? s.ui.tap : s.ui.hold;
  var freshState = (language, problem, handsFree = true, script = DEFAULT_SCRIPT) => ({
    cards: [greetingCard(uiFor(language, script), problem)],
    phase: "explain",
    listening: false,
    talking: false,
    speaking: false,
    busy: false,
    voiceLoading: null,
    language,
    script,
    ui: uiFor(language, script),
    handsFree,
    active: false,
    report: null
  });
  var initialState = freshState(DEFAULT_LANGUAGE);
  var LANGUAGE_KEY = "nischay.language";
  var HANDS_FREE_KEY = "nischay.handsFree";
  var SCRIPT_KEY = "nischay.script";
  var SILENCE_MS = 1200;
  var SPECULATE_MS = 600;
  var SPEECH_MS = 250;
  var GAP_MS = 300;
  var MAX_UTTERANCE_MS = 28e3;
  var MIN_HOLD_MS = 300;
  var SPEECH_LEVEL = 0.015;
  var PASS_SCORE = 4;
  var MAX_ATTEMPTS = 3;
  var MAX_EMPTY_ROUNDS = 3;
  var once = (target, event, signal) => new Promise((ok, fail) => {
    signal.throwIfAborted();
    target.addEventListener(event, ok, { once: true });
    signal.addEventListener("abort", () => fail(signal.reason), { once: true });
  });
  async function streamed(r, signal, play) {
    if (!play || !r.body || !r.headers.get("Content-Type")?.startsWith("audio/mpeg")) return r.blob();
    const ms = new MediaSource();
    const src = URL.createObjectURL(ms);
    play(src);
    await once(ms, "sourceopen", signal);
    URL.revokeObjectURL(src);
    const buffer = ms.addSourceBuffer("audio/mpeg");
    const chunks = [];
    const reader = r.body.getReader();
    try {
      for (let c; !(c = await reader.read()).done; ) {
        chunks.push(c.value);
        if (ms.readyState !== "open") continue;
        buffer.appendBuffer(c.value);
        await once(buffer, "updateend", signal);
      }
    } finally {
      if (ms.readyState === "open") ms.endOfStream();
    }
    return new Blob(chunks, { type: "audio/mpeg" });
  }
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
  function createSession(host) {
    let saved = null;
    let savedHandsFree = null;
    let savedScript = null;
    try {
      saved = localStorage.getItem(LANGUAGE_KEY);
      savedHandsFree = localStorage.getItem(HANDS_FREE_KEY);
      savedScript = localStorage.getItem(SCRIPT_KEY);
    } catch {
    }
    let script = isScript(savedScript) ? savedScript : DEFAULT_SCRIPT;
    let problem = host.problem?.();
    let state = freshState(isLanguage(saved) ? saved : DEFAULT_LANGUAGE, problem, savedHandsFree !== "false", script);
    let turns = [];
    let questionsAsked = 0;
    let hintsGiven = 0;
    let attempts = 0;
    let understood = null;
    let codeTurns = [];
    let acceptedPrompted = false;
    let lastApproaches = [];
    let storyVal = 0;
    let pitchScore = 0;
    let results = [];
    let question = "";
    let answers = [];
    let followUps = 0;
    let sayBack = null;
    const seed = (s) => {
      const sv = host.interview?.saved;
      if (!sv) {
        if (!host.interview) return s;
        s = { ...s, interview: true };
        return { ...s, cards: [{ who: "nischay", text: "Tell me about a project you built: the problem, what you built, your part, and the result. Any language mix works.", english: true }] };
      }
      understood = { steps: [], move: "restate", message: "", pseudocode: [], interview: sv.pitch };
      storyVal = sv.storyScore;
      const card = { who: "nischay", title: s.ui.interviewTitle, text: s.ui.nowYou, say: uiFor(s.language, "native").nowYou, extra: { text: sv.pitch, english: true } };
      return { ...s, interview: true, phase: "repeat", cards: [card] };
    };
    state = seed(state);
    let mic = null;
    let epoch = 0;
    let looping = false;
    let silenced = false;
    const loop = (on2) => {
      looping = on2;
      silenced = false;
      if (state.active !== on2) set({ active: on2 });
    };
    let emptyRounds = 0;
    let disposed = false;
    let canHydrate = host.autoHydrate !== false;
    const saveSeq = /* @__PURE__ */ new Map();
    const pendingDeletes = /* @__PURE__ */ new Set();
    const pendingSaves = /* @__PURE__ */ new Set();
    let persistQueue = Promise.resolve();
    const set = (patch) => {
      state = { ...state, ...patch };
      host.onChange(state);
    };
    const native = () => uiFor(state.language, "native");
    const line = (k) => ({ text: state.ui[k], say: native()[k] });
    let early = [];
    const flat = (t) => t.replace(/\s+/g, " ").trim();
    const add = (c) => {
      set({ cards: [...state.cards, c] });
      if (!(state.handsFree && (looping || c.speakable) && c.who === "nischay")) return;
      if (silenced) {
        silenced = false;
        early = [];
        return queueMicrotask(resume);
      }
      let say2 = c.say ?? c.text;
      if (early.length) {
        const queued = flat(early.join(" "));
        if (flat(say2).startsWith(queued)) say2 = flat(say2).slice(queued.length).trim();
        early = [];
      }
      if (say2) enqueue(say2, c.english ? "english" : state.language);
      if (c.extra) enqueue(c.extra.text, "english");
      if (!say2 && !c.extra) queueMicrotask(resume);
    };
    function setLanguage(l) {
      if (!isLanguage(l)) return;
      try {
        localStorage.setItem(LANGUAGE_KEY, l);
      } catch {
      }
      reset(l, true);
    }
    function setScript(s) {
      if (!isScript(s)) return;
      try {
        localStorage.setItem(SCRIPT_KEY, s);
      } catch {
      }
      script = s;
      reset(state.language, true);
    }
    function updateProblem(p) {
      if (!p) return;
      const same = problem?.title === p.title && problem?.statement === p.statement;
      if (same) return;
      const prevKey = problemKeyOf(problem);
      const nextKey = problemKeyOf(p);
      problem = p;
      if (prevKey === nextKey) {
        if (turns.length === 0 && state.phase === "explain" && state.cards.length === 1) {
          set({ cards: [greetingCard(state.ui, problem)] });
        }
        return;
      }
      if (turns.length === 0 && state.phase === "explain") {
        epoch++;
        codeTurns = [];
        acceptedPrompted = false;
        lastApproaches = [];
        set({ cards: [greetingCard(state.ui, problem)] });
      } else {
        reset(state.language, false, p);
      }
      if (canHydrate) hydrate(p);
    }
    function setHandsFree(on2) {
      try {
        localStorage.setItem(HANDS_FREE_KEY, String(on2));
      } catch {
      }
      set({ handsFree: on2 });
      if (on2) {
        unlock();
        if (state.phase === "code") return;
        emptyRounds = 0;
        loop(true);
        resume();
      } else stopLoop();
    }
    function dropClip() {
      epoch++;
      mic?.stop();
    }
    function stopLoop() {
      loop(false);
      hush();
      dropClip();
    }
    function pauseLoop() {
      loop(false);
      hush();
      if (mic) dropClip();
    }
    function resume() {
      if (disposed || !looping || !state.handsFree || state.busy || state.speaking) return;
      if (state.phase === "code" || state.cards.at(-1)?.who === "error") return loop(false);
      record(true);
    }
    const voices = /* @__PURE__ */ new Map();
    const queue = [];
    let sayId = 0;
    let stop = new AbortController();
    const inFlight = /* @__PURE__ */ new Map();
    const canStream = !!host.api.speakStream && typeof MediaSource !== "undefined" && MediaSource.isTypeSupported("audio/mpeg");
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
      stop.abort();
      stop = new AbortController();
      for (const [key, p] of inFlight) if (voices.get(key) === p) voices.delete(key);
      inFlight.clear();
      queue.length = 0;
      if (state.speaking || state.voiceLoading !== null) set({ speaking: false, voiceLoading: null });
      speechSynthesis.cancel();
      player.pause();
    }
    function say(text, english = false) {
      unlock();
      hush();
      enqueue(text, english ? "english" : state.language);
    }
    function enqueue(text, language) {
      const wasEmpty = queue.length === 0;
      for (const chunk of splitSpeakChunks(text)) queue.push({ text: chunk, language, loadingKey: text });
      if (!state.speaking) next();
      else if (wasEmpty && queue.length > 0) voice(queue[0]);
    }
    async function next() {
      const v = queue.shift();
      if (!v) {
        set({ speaking: false });
        return resume();
      }
      if (mic) dropClip();
      set({ speaking: true });
      const id = sayId;
      const done = () => {
        if (id === sayId) next();
      };
      const loaded = () => state.voiceLoading === v.loadingKey && set({ voiceLoading: null });
      const start = (src) => {
        loaded();
        player.src = src;
        player.onended = done;
        player.onerror = done;
        player.play().catch(() => id === sayId && browserSay(v.text, v.language, done));
        if (queue[0]) voice(queue[0]);
      };
      let streaming = false;
      set({ voiceLoading: v.loadingKey });
      const url = await voice(v, (src) => id === sayId && (streaming = true, start(src)));
      loaded();
      if (id !== sayId || streaming) return;
      if (!url) return browserSay(v.text, v.language, done);
      start(url);
    }
    function voice(v, play) {
      const key = `${v.language}:${v.text}`;
      if (voices.has(key)) return voices.get(key);
      const { signal } = stop;
      const p = (canStream ? host.api.speakStream(v.text, v.language, signal, problemKeyOf(problem)).then((r) => r && streamed(r, signal, play)) : host.api.speak(v.text, v.language, problemKeyOf(problem))).then((b) => b?.size ? URL.createObjectURL(b) : null).catch(() => null).then((url) => {
        if (!url && voices.get(key) === p) voices.delete(key);
        if (inFlight.get(key) === p) inFlight.delete(key);
        return url;
      });
      voices.set(key, p);
      if (canStream) inFlight.set(key, p);
      return p;
    }
    async function coach(body, speakable = false, keepBusy = false) {
      const myEpoch = epoch;
      set({ busy: true });
      early = [];
      silenced = false;
      const mode = host.interview && { mode: "interview", role: host.interview.role, interviewer: host.interview.interviewer };
      try {
        const r = await host.api.coach({ ...body, ...mode, problem, language: state.language, script: state.script }, (text) => {
          if (!text || silenced || disposed || myEpoch !== epoch || !(state.handsFree && (looping || speakable))) return;
          early.push(text);
          enqueue(text, state.language);
        });
        if (disposed || myEpoch !== epoch) return null;
        if (r.status === 429) {
          add({ who: "nischay", ...line("busy") });
          return null;
        }
        if (!r.ok) throw new Error(r.data?.error || `HTTP ${r.status}`);
        const shown = r.data?.heard_display;
        if (typeof shown === "string" && shown.trim()) {
          const i = state.cards.findLastIndex((c) => c.who === "you");
          if (i >= 0) set({ cards: state.cards.map((c, j) => j === i ? { ...c, text: shown.trim() } : c) });
        }
        return r.data;
      } catch (e) {
        if (early.length) hush();
        early = [];
        if (!disposed && myEpoch === epoch) add({ who: "error", text: `Coach unavailable: ${e instanceof Error ? e.message : e}` });
        return null;
      } finally {
        if (!keepBusy && !disposed && myEpoch === epoch) set({ busy: false });
      }
    }
    const persist = () => {
      if (!host.api.saveSession || host.interview) return;
      const key = problemKeyOf(problem);
      const seq = saveSeq.get(key) ?? 0;
      const snapshot = {
        problem,
        cards: state.cards,
        phase: state.phase,
        language: state.language,
        script: state.script,
        turns: [...turns],
        questionsAsked,
        hintsGiven,
        attempts,
        understood,
        codeTurns: [...codeTurns],
        acceptedPrompted
      };
      pendingSaves.add(key);
      persistQueue = persistQueue.catch(() => {
      }).then(async () => {
        if (seq !== (saveSeq.get(key) ?? 0)) return;
        const r = await host.api.saveSession(key, snapshot);
        if (r?.ok) {
          pendingDeletes.delete(key);
          if (seq === (saveSeq.get(key) ?? 0)) pendingSaves.delete(key);
        }
      }).catch(() => {
      });
    };
    function hydrate(p = problem) {
      canHydrate = true;
      const key = problemKeyOf(p);
      if (pendingDeletes.has(key)) {
        if (host.api.deleteSession) {
          persistQueue = persistQueue.catch(() => {
          }).then(async () => {
            const r = await host.api.deleteSession(key);
            if (r?.ok) pendingDeletes.delete(key);
          }).catch(() => {
          });
        }
        return;
      }
      if (pendingSaves.has(key) && (turns.length > 0 || state.cards.length > 1)) {
        persist();
        return;
      }
      if (!host.api.loadSession) return;
      const myEpoch = epoch;
      host.api.loadSession(key).then((res) => {
        if (disposed || myEpoch !== epoch || state.listening || state.busy || mic || !res?.ok || !res.session) return;
        if (pendingDeletes.has(key)) return;
        const saved2 = res.session;
        if (!Array.isArray(saved2.cards) || saved2.cards.length === 0) return;
        if (turns.length > 0 || state.cards.length > 1 || problemKeyOf(problem) !== key) return;
        if (!problem?.statement && saved2.problem?.statement && problemKeyOf(saved2.problem) === key) {
          problem = saved2.problem;
        }
        turns = Array.isArray(saved2.turns) ? saved2.turns : [];
        codeTurns = Array.isArray(saved2.codeTurns) ? saved2.codeTurns : [];
        acceptedPrompted = Boolean(saved2.acceptedPrompted);
        const lastAlt = [...saved2.cards].reverse().find((c) => c.approaches?.length);
        lastApproaches = lastAlt?.approaches ? [...lastAlt.approaches] : [];
        questionsAsked = saved2.questionsAsked ?? 0;
        hintsGiven = saved2.hintsGiven ?? 0;
        attempts = saved2.attempts ?? 0;
        understood = saved2.understood ?? null;
        const phase = saved2.phase === "done" ? "code" : saved2.phase;
        const language = isLanguage(saved2.language) ? saved2.language : state.language;
        script = isScript(saved2.script) ? saved2.script : script;
        try {
          localStorage.setItem(LANGUAGE_KEY, language);
          localStorage.setItem(SCRIPT_KEY, script);
        } catch {
        }
        const ui = uiFor(language, script);
        set({ cards: saved2.cards, phase, language, script, ui });
        if ((phase === "repeat" || phase === "code") && understood?.pseudocode?.length) {
          writePseudocode(understood.pseudocode, true);
        }
      }).catch(() => {
      });
    }
    const writePseudocode = (steps, fromHydrate = false) => host.writePseudocode(steps.map((s) => s.replace(/\s+/g, " ").trim()), problem?.title, fromHydrate);
    async function understand(heard) {
      const u = await coach({
        step: "understand",
        transcript: turns.join("\n"),
        heard,
        questions_asked: questionsAsked,
        hints_given: hintsGiven
      });
      if (!u) return;
      const answer = u.move === "confirmed" || u.move === "rejected";
      if (answer && turns.at(-2)?.startsWith("Nischay (clarify):")) return reject();
      if (answer && !(state.phase === "confirm" && understood)) {
        set({ phase: "explain" });
        return persist();
      }
      if (u.move === "confirmed") return accept();
      if (u.move === "rejected") return reject();
      if (!u.message?.trim()) {
        set({ phase: "explain" });
        return persist();
      }
      const reply = (title) => ({ who: "nischay", title, text: u.display ?? u.message, say: u.message });
      if (u.move === "share_problem") {
        add(reply());
        set({ phase: "explain" });
        return persist();
      }
      if (u.move === "question") {
        questionsAsked++;
        turns.push(`Nischay (question): ${u.message}`);
        add(reply());
        set({ phase: "gap" });
        return persist();
      }
      if (u.move === "hint") {
        hintsGiven++;
        turns.push(`Nischay (hint): ${u.message}`);
        add(reply(state.ui.hintTitle));
        set({ phase: state.phase === "gap" ? "gap" : "explain" });
        return persist();
      }
      understood = u;
      turns.push(`Nischay (restatement): ${u.message}`);
      add({ ...reply(state.ui.restated), steps: u.pseudocode });
      set({ phase: "confirm" });
      persist();
    }
    function accept() {
      if (!understood) return;
      if (host.interview) {
        storyVal = storyScore(questionsAsked, hintsGiven);
        const description = turns.filter((t) => t.startsWith("Student")).map((t) => t.replace(/^Student[^:]*: /, "")).join("\n");
        host.onPitch?.({ title: understood.title || "My project", description, pitch: understood.interview, storyScore: storyVal });
      } else writePseudocode(understood.pseudocode);
      attempts = 0;
      add({ who: "nischay", title: state.ui.interviewTitle, ...line("nowYou"), extra: { text: understood.interview, english: true } });
      set({ phase: "repeat" });
      persist();
    }
    function reject() {
      turns.push(`Nischay (clarify): ${native().whichPart}`);
      add({ who: "nischay", ...line("whichPart") });
      set({ phase: "explain" });
      persist();
    }
    const syncProblemStatement = () => {
      if (problem?.statement) return;
      const fresh = host.problem?.();
      if (fresh?.statement && problemKeyOf(fresh) === problemKeyOf(problem)) problem = fresh;
    };
    async function hear(text, display) {
      add({ who: "you", text: display ?? text });
      if (state.phase === "explain") {
        if (turns.length === 0) {
          problem = host.problem();
          questionsAsked = 0;
          hintsGiven = 0;
        }
        turns.push(`Student: ${text}`);
        return understand(text);
      }
      if (state.phase === "gap") {
        syncProblemStatement();
        turns.push(`Student: ${text}`);
        return understand(text);
      }
      if (state.phase === "confirm") {
        syncProblemStatement();
        turns.push(`Student (reply to restatement): ${text}`);
        return understand(text);
      }
      if (state.phase === "done") {
        if (host.interview) return add({ who: "nischay", text: "Interview finished. See your report below.", english: true });
        add({ who: "nischay", ...line("done") });
        return persist();
      }
      if (state.phase === "code") {
        const selected = matchApproach(text, lastApproaches);
        if (selected) return runExplainApproach(selected, text);
        if (OTHER_APPROACH_RE.test(text)) {
          return runAlternatives(text);
        }
        return runCodeHint(text);
      }
      if (state.phase === "drill") return drill(text);
      const e = epoch;
      const s = await coach({ step: "score", transcript: text, heard: text, reference: understood?.interview });
      if (!s) return;
      if (host.interview && e !== epoch) return;
      if (!s.attempt) {
        add({ who: "nischay", ...line("nowYou") });
        return persist();
      }
      attempts++;
      const over = s.score >= PASS_SCORE || attempts >= MAX_ATTEMPTS;
      const parts = [s.strength, s.improve, over ? UI_EN.done : UI_EN.tryAgain];
      if (host.interview) parts.splice(0, 2, ...parts.slice(0, 2).filter(Boolean));
      if (host.interview && over) parts.pop();
      add({ who: "nischay", title: `Score: ${s.score}/5`, text: parts.join("\n\n"), english: true });
      if (host.interview) {
        if (!over) return;
        pitchScore = s.score;
        set({ phase: "drill" });
        question = "";
        return ask();
      }
      if (over) {
        set({ phase: "code" });
        loop(false);
      }
      persist();
    }
    async function runCodeHint(question2) {
      const myEpoch = epoch;
      set({ busy: true });
      try {
        const ctx = await host.readCodeContext?.().catch(() => null) ?? { code: "", error: "" };
        if (disposed || myEpoch !== epoch) return;
        const data = await coach(
          {
            step: "code_hint",
            transcript: turns.join("\n"),
            heard: question2,
            code: ctx.code,
            error: ctx.error,
            pseudocode: understood?.pseudocode ?? [],
            history: codeTurns.join("\n"),
            question: question2
          },
          true,
          true
        );
        if (!data || disposed || myEpoch !== epoch) return;
        const message = typeof data.message === "string" ? data.message.trim() : "";
        const display = typeof data.display === "string" && data.display.trim() ? data.display.trim() : void 0;
        if (message) {
          codeTurns.push(`Student: ${question2}`, `Nischay (hint): ${message}`);
          if (codeTurns.length > 100) codeTurns = codeTurns.slice(-100);
          add({
            who: "nischay",
            title: state.ui.hintTitle,
            text: display ?? message,
            say: message,
            speakable: true
          });
        }
        if (typeof data.editorHint === "string" && data.editorHint.trim()) {
          host.insertCodeHint?.(data.editorHint.trim(), data.targetLine ?? null);
        }
        persist();
      } finally {
        if (!disposed && myEpoch === epoch && state.busy) set({ busy: false });
      }
    }
    async function runAlternatives(heard) {
      const myEpoch = epoch;
      set({ busy: true });
      try {
        const ctx = await host.readCodeContext?.().catch(() => null) ?? { code: "", error: "" };
        if (disposed || myEpoch !== epoch) return false;
        const approach = understood?.pseudocode?.length ? understood.pseudocode.join("\n") : turns.join("\n");
        const data = await coach(
          {
            step: "alternatives",
            code: ctx.code,
            approach,
            ...heard && { heard }
          },
          true,
          true
        );
        if (!data || disposed || myEpoch !== epoch) return false;
        const message = typeof data.message === "string" ? data.message.trim() : "";
        const display = typeof data.display === "string" && data.display.trim() ? data.display.trim() : void 0;
        const approaches = Array.isArray(data.approaches) ? data.approaches : [];
        if (!message && approaches.length === 0) return false;
        if (approaches.length > 0) lastApproaches = [...approaches];
        const approachesSpeech = formatApproachesSpeech(approaches);
        const rawFullSay = [message, approachesSpeech].filter(Boolean).join(" ");
        const fullSay = rawFullSay.length > 3900 ? `${rawFullSay.slice(0, 3897).trimEnd()}...` : rawFullSay;
        if (heard) codeTurns.push(`Student: ${heard}`);
        if (message) codeTurns.push(`Nischay (alternatives): ${message}`);
        if (codeTurns.length > 100) codeTurns = codeTurns.slice(-100);
        add({
          who: "nischay",
          title: state.ui.alternativesTitle,
          text: display ?? message,
          say: fullSay,
          approaches,
          speakable: true
        });
        persist();
        return true;
      } finally {
        if (!disposed && myEpoch === epoch && state.busy) set({ busy: false });
      }
    }
    async function runExplainApproach(selectedApproach, question2) {
      const myEpoch = epoch;
      set({ busy: true });
      try {
        const ctx = await host.readCodeContext?.().catch(() => null) ?? { code: "", error: "" };
        if (disposed || myEpoch !== epoch) return;
        const data = await coach(
          {
            step: "explain_approach",
            selectedApproach,
            code: ctx.code,
            pseudocode: understood?.pseudocode ?? [],
            history: codeTurns.join("\n"),
            question: question2,
            heard: question2
          },
          true,
          true
        );
        if (!data || disposed || myEpoch !== epoch) return;
        const message = typeof data.message === "string" ? data.message.trim() : "";
        const display = typeof data.display === "string" && data.display.trim() ? data.display.trim() : void 0;
        const steps = Array.isArray(data.steps) ? data.steps.filter((x) => typeof x === "string" && x.trim().length > 0) : [];
        if (!message && steps.length === 0) return;
        codeTurns.push(`Student: ${question2}`, `Nischay (explain ${selectedApproach.name}): ${message || steps.join("; ")}`);
        if (codeTurns.length > 100) codeTurns = codeTurns.slice(-100);
        add({
          who: "nischay",
          title: selectedApproach.name,
          text: display ?? message,
          say: message,
          ...steps.length > 0 && { steps },
          speakable: true
        });
        persist();
      } finally {
        if (!disposed && myEpoch === epoch && state.busy) set({ busy: false });
      }
    }
    async function ask() {
      const e = epoch;
      const pitch = understood?.interview ?? "";
      const r = await coach({ step: "ask", pitch, drill: results.map(({ question: question2, content }) => ({ question: question2, content })), transcript: pitch });
      if (!r || e !== epoch) return;
      if (typeof r.question !== "string" || !r.question.trim()) return add({ who: "error", text: "Coach unavailable: empty question" });
      question = r.question;
      answers = [];
      followUps = 0;
      sayBack = null;
      add({ who: "nischay", title: INTERVIEWERS[host.interview.interviewer], text: question, english: true });
      set({ phase: "drill" });
    }
    async function drill(text) {
      const e = epoch;
      if (!question) return ask();
      if (!sayBack) {
        const a = await coach({ step: "answer", question, transcript: [...answers, `Student: ${text}`].join("\n"), follow_ups: followUps, heard: text });
        if (!a || e !== epoch) return;
        answers.push(`Student: ${text}`);
        if (a.move === "follow_up") {
          followUps++;
          answers.push(`Nischay (follow-up): ${a.message}`);
          return add({ who: "nischay", text: a.display ?? a.message, say: a.message });
        }
        sayBack = { content: a.content, english: a.interview };
        return add({ who: "nischay", title: "Say it like this", ...line("nowYou"), extra: { text: a.interview, english: true } });
      }
      const s = await coach({ step: "score", transcript: text, heard: text, reference: sayBack.english });
      if (!s || e !== epoch) return;
      if (!s.attempt) return add({ who: "nischay", ...line("nowYou") });
      const { content } = sayBack;
      results.push({ question, content: content.score, strength: content.strength, improve: content.improve, sayBack: s.score });
      sayBack = null;
      question = "";
      add({ who: "nischay", title: `Score: ${s.score}/5`, text: [s.strength, s.improve].filter(Boolean).join("\n\n"), english: true });
      if (results.length < MAX_DRILL_QUESTIONS) return ask();
      const report = buildReport({ role: host.interview.role, interviewer: host.interview.interviewer, pitch: understood?.interview ?? "", pitchScore, questions: results, storyScore: storyVal });
      set({ phase: "done", report });
      host.onReport?.(report);
    }
    let warnedFallback = false;
    const sttCall = (blob, seconds) => host.api.transcribe(blob, state.language, seconds, state.script, problemKeyOf(problem));
    async function transcribe(blob, seconds, call) {
      set({ busy: true });
      try {
        const r = await (call ?? sttCall(blob, seconds));
        if (r.status === 401) return "refused";
        if (r.status === 502) {
          console.warn("Transcription failed:", r.data?.error);
          if (!warnedFallback) add({ who: "nischay", ...line("sttFallback") });
          warnedFallback = true;
        }
        const text = r.ok ? r.data?.transcript?.trim() : "";
        return text ? { text } : null;
      } catch {
        return null;
      } finally {
        set({ busy: false });
      }
    }
    function record(auto, fromInterrupt = false) {
      if (mic || state.busy) return;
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
      let wantEarly = false;
      let early2 = null;
      const onLevel = (level) => {
        const now = Date.now();
        if (level >= SPEECH_LEVEL) {
          loudMs += 50;
          if (loudMs >= SPEECH_MS && !heardSpeech) {
            heardSpeech = true;
            set({ talking: true });
          }
          quietSince = now;
          wantEarly = false;
          early2 = null;
        } else if (!heardSpeech && now - quietSince >= GAP_MS) {
          loudMs = 0;
        } else if (heardSpeech && !stopped && now - quietSince >= SILENCE_MS) {
          mic?.stop();
        } else if (heardSpeech && !stopped && !wantEarly && !early2 && now - quietSince >= SPECULATE_MS && recorder?.state === "recording") {
          wantEarly = true;
          recorder.requestData();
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
          recorder.ondataavailable = (e) => {
            chunks.push(e.data);
            if (!wantEarly || stopped) return;
            wantEarly = false;
            early2 = sttCall(new Blob(chunks, { type: recorder.mimeType }), (Date.now() - startedAt) / 1e3);
            early2.catch(() => {
            });
          };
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
        mic?.stop();
      }, MAX_UTTERANCE_MS);
      mic = {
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
        mic = null;
        set({ listening: false, talking: false });
        if (myEpoch !== epoch) return;
        if (auto && !heardSpeech && !denied && !heard.trim() && rec?.peak !== Infinity) return timedOut ? resume() : void 0;
        const tap = !auto && (Date.now() - pressedAt < MIN_HOLD_MS || canRecord && !opened && !denied);
        const worthSending = !!rec?.blob.size && !tap && rec.peak >= SPEECH_LEVEL;
        const sarvam = worthSending ? await transcribe(rec.blob, rec.seconds, early2 ?? void 0) : null;
        if (myEpoch !== epoch) return;
        if (sarvam === "refused") return stopLoop();
        const text = sarvam?.text ?? heard.trim();
        if (text) {
          emptyRounds = 0;
          await hear(text);
        } else if (denied) return add({ who: "error", text: state.ui.micDenied });
        else if (tap) return fromInterrupt ? void 0 : add({ who: "nischay", ...line("holdLonger") });
        else if (!auto) add({ who: "nischay", ...line("notHeard") });
        else if (++emptyRounds >= MAX_EMPTY_ROUNDS) {
          emptyRounds = 0;
          loop(false);
          add({ who: "nischay", ...line("notHeard") });
        }
        if (myEpoch === epoch) resume();
      });
    }
    function reset(language, clearSaved = false, nextProblem) {
      stopLoop();
      const prevKey = problemKeyOf(problem);
      if (clearSaved && !host.interview) {
        saveSeq.set(prevKey, (saveSeq.get(prevKey) ?? 0) + 1);
        pendingSaves.delete(prevKey);
        if (host.api.deleteSession) {
          pendingDeletes.add(prevKey);
          persistQueue = persistQueue.catch(() => {
          }).then(async () => {
            const r = await host.api.deleteSession(prevKey);
            if (r?.ok) pendingDeletes.delete(prevKey);
          }).catch(() => {
          });
        }
      }
      turns = [];
      questionsAsked = 0;
      hintsGiven = 0;
      attempts = 0;
      understood = null;
      codeTurns = [];
      acceptedPrompted = false;
      lastApproaches = [];
      storyVal = pitchScore = followUps = 0;
      results = [];
      answers = [];
      question = "";
      sayBack = null;
      problem = nextProblem !== void 0 ? nextProblem : host.problem?.();
      set(seed(freshState(language, problem, state.handsFree, script)));
    }
    function askHint() {
      if (state.phase !== "gap" || state.busy) return;
      dropClip();
      const e = epoch;
      hear(native().askHint, state.ui.askHint).then(() => e === epoch && resume());
    }
    function skipToCode() {
      if (state.phase !== "repeat" || state.busy || host.interview) return;
      stopLoop();
      set({ phase: "code" });
      persist();
    }
    async function askCodeHint(question2) {
      if (state.phase !== "code" || state.busy) return;
      unlock();
      dropClip();
      const q = question2?.trim();
      if (q) {
        add({ who: "you", text: q });
        await runCodeHint(q);
      } else {
        add({ who: "you", text: state.ui.askHint });
        await runCodeHint(native().askHint);
      }
    }
    async function askAlternatives() {
      if (state.phase !== "code" || state.busy) return;
      unlock();
      dropClip();
      add({ who: "you", text: state.ui.otherApproaches });
      await runAlternatives(native().otherApproaches);
    }
    async function notifyCodeOutcome(outcome) {
      if (!outcome?.accepted || state.phase !== "code" || acceptedPrompted || state.busy || disposed) return;
      const myEpoch = epoch;
      acceptedPrompted = true;
      const ok = await runAlternatives();
      if (!ok && !disposed && myEpoch === epoch) persist();
    }
    if (host.autoHydrate !== false && !host.interview) hydrate(problem);
    return {
      get state() {
        return state;
      },
      // Hold-to-talk: press and release. Hands-free: "my turn". A press starts the loop (it never starts on its own,
      // so a page load doesn't open the mic), and a press while Nischay speaks stops the voice and listens now.
      // While listening or thinking a press does nothing: silence ends the turn, and pauseHandsFree stops the loop.
      micDown: () => {
        unlock();
        if (state.phase === "code") {
          const fromInterrupt = state.speaking;
          if (fromInterrupt) {
            silenced = state.busy && early.length > 0;
            hush();
            if (state.busy) return;
          }
          if (mic || state.busy) return;
          hush();
          return record(false, fromInterrupt);
        }
        if (state.handsFree) {
          if (!looping) {
            emptyRounds = 0;
            loop(true);
          }
          if (state.speaking) silenced = state.busy && early.length > 0;
          hush();
          return record(true);
        }
        if (mic || state.busy) return;
        hush();
        record(false);
      },
      pause: stopLoop,
      // the panel was minimised: Hands-free waits for the next press
      pauseHandsFree: pauseLoop,
      // the Pause button: a turn already sent is kept, its reply shown unspoken
      micUp: () => {
        if (!state.handsFree || state.phase === "code") mic?.stop();
      },
      // a button press shows as the Student's own message first; a spoken yes/no already did, via hear()
      accept: () => (add({ who: "you", text: state.ui.confirmYes }), accept()),
      // a plain "Student:" line, not a reply to the Restatement, so the coach's yes/no check can't fire on what follows (#101)
      reject: () => (add({ who: "you", text: state.ui.confirmNo }), turns.push(`Student: ${native().confirmNo}`), reject()),
      say,
      askHint,
      skipToCode,
      askCodeHint,
      askAlternatives,
      notifyCodeOutcome,
      setLanguage,
      setScript,
      setHandsFree,
      updateProblem,
      hydrate: () => hydrate(problem),
      restart: () => reset(state.language, true),
      note: add,
      dispose: () => {
        disposed = true;
        stopLoop();
      }
    };
  }
  function bindSpaceKey(session, target = window) {
    const typing = (e) => e.composedPath().some((n) => n instanceof HTMLElement && n.matches("input, textarea, select, [contenteditable], .monaco-editor"));
    const down = (e) => {
      if (e.code !== "Space" || typing(e)) return;
      e.preventDefault();
      if (!e.repeat) session.micDown();
    };
    const up = (e) => {
      if (e.code !== "Space" || typing(e)) return;
      e.preventDefault();
      session.micUp();
    };
    target.addEventListener("keydown", down);
    target.addEventListener("keyup", up);
    return () => {
      target.removeEventListener("keydown", down);
      target.removeEventListener("keyup", up);
    };
  }

  // ../extension/src/site.ts
  var PROBE_STATEMENT_SELECTORS = [
    '[data-track-load="description_content"]',
    "[data-qd-rendered-description]",
    "#problem-statement",
    ".problem-statement",
    '[class*="problem-statement" i]',
    '[class*="problem_statement" i]',
    '[class*="problem-description" i]',
    '[class*="question-description" i]',
    '[class*="problems_problem_content" i]',
    '[class*="problem-content" i]',
    '[class*="challenge-body" i]'
  ];
  var GENERIC_STATEMENT_SELECTORS = [...PROBE_STATEMENT_SELECTORS, '[class*="statement" i]'];
  var cleanText = (raw) => (raw ?? "").replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
  var on = (hostname, domain) => hostname === domain || hostname.endsWith(`.${domain}`);
  var MAX_ERROR_CHARS = 3e3;
  var STATUS_EXCLUDE = [
    "#nischay-root",
    ".monaco-editor",
    ".ace_editor",
    ".CodeMirror",
    ".cm-editor",
    ...GENERIC_STATEMENT_SELECTORS
  ].join(", ");
  var ERROR_SIGNAL = /\b(?:compile\s*error|compilation\s*error|runtime\s*error|wrong\s*answer|time\s*limit\s*exceeded|memory\s*limit\s*exceeded|output\s*limit\s*exceeded|presentation\s*error|internal\s*error|syntax\s*error|type\s*error|reference\s*error|name\s*error|index\s*error|key\s*error|value\s*error|segmentation\s*fault|stack\s*overflow|traceback|exception)\b/i;
  var isAcceptedText = (text) => /\bAccepted\b/i.test(text) && !/\bnot\s+accepted\b/i.test(text) && !ERROR_SIGNAL.test(text);
  var isErrorText = (text) => ERROR_SIGNAL.test(text) || /\b(?:error|failed)\b/i.test(text);
  var isHiddenEl = (el, doc) => {
    if (el.closest("[hidden]")) return true;
    const view = doc.defaultView;
    for (let cur = el; cur; cur = cur.parentElement) {
      if (cur instanceof HTMLElement && (cur.style.display === "none" || cur.style.visibility === "hidden" || cur.style.visibility === "collapse")) {
        return true;
      }
      if (view?.getComputedStyle) {
        const cs = view.getComputedStyle(cur);
        if (cs.display === "none" || cs.visibility === "hidden" || cs.visibility === "collapse") return true;
      }
    }
    return false;
  };
  function collectAlertErrors(doc, into) {
    const pushUnique = (text) => {
      if (!text) return;
      if (into.some((existing) => existing === text || existing.includes(text))) return;
      into.push(text);
    };
    for (const el of doc.querySelectorAll('[role="alert"], pre, [class*="compile-error" i], [class*="runtime-error" i]')) {
      if (isHiddenEl(el, doc) || el.closest(STATUS_EXCLUDE)) continue;
      const text = cleanText(el.textContent);
      if (!text) continue;
      if (el.matches("pre") ? ERROR_SIGNAL.test(text) : isErrorText(text)) pushUnique(text);
    }
  }
  var visibleLocatorText = (doc, selector) => cleanText(
    [...doc.querySelectorAll(selector)].filter((el) => !isHiddenEl(el, doc)).map((el) => cleanText(el.textContent)).filter(Boolean).join("\n")
  );
  function leetcodeStatus(doc) {
    const subText = visibleLocatorText(doc, '[data-e2e-locator="submission-result"]');
    const conText = visibleLocatorText(doc, '[data-e2e-locator="console-result"]');
    const errorParts = [];
    if (subText && !isAcceptedText(subText) && isErrorText(subText)) errorParts.push(subText);
    if (conText && !isAcceptedText(conText) && isErrorText(conText) && !errorParts.some((e) => e.includes(conText))) {
      errorParts.push(conText);
    }
    collectAlertErrors(doc, errorParts);
    const error = cleanText(errorParts.join("\n")).slice(0, MAX_ERROR_CHARS);
    const accepted = Boolean(subText && isAcceptedText(subText) && !error);
    return { error, accepted };
  }
  function genericStatus(doc) {
    const errorParts = [];
    collectAlertErrors(doc, errorParts);
    return { error: cleanText(errorParts.join("\n")).slice(0, MAX_ERROR_CHARS), accepted: false };
  }
  function readerFor(hostname, doc = document) {
    if (on(hostname, "leetcode.com"))
      return {
        title: () => doc.querySelector('[data-e2e-locator="question-title"]')?.textContent?.trim() || doc.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim(),
        statement: () => cleanText(
          doc.querySelector('[data-track-load="description_content"]')?.textContent || doc.querySelector("[data-qd-rendered-description]")?.textContent
        ),
        status: () => leetcodeStatus(doc)
      };
    if (on(hostname, "hackerrank.com"))
      return {
        title: () => doc.querySelector(".challenge-page-label, h1.ui-icon-label, h1")?.textContent?.trim() || doc.title.replace(/\s*\|\s*HackerRank\s*$/i, "").trim(),
        statement: () => cleanText(doc.querySelector(".challenge-body-html, .challenge_problem_statement, .problem-statement")?.textContent),
        status: () => genericStatus(doc)
      };
    if (on(hostname, "codechef.com"))
      return {
        title: () => doc.querySelector("h1[class*='problem-title'], h1")?.textContent?.trim() || doc.title.replace(/\s*\|\s*CodeChef\s*$/i, "").trim(),
        statement: () => cleanText(doc.querySelector("#problem-statement, div[class*='problem-statement']")?.textContent),
        status: () => genericStatus(doc)
      };
    return {
      title: () => doc.querySelector('h1[class*="problem" i], h1[class*="title" i], [class*="problem-title" i], [class*="question-title" i], main h1, article h1, h1')?.textContent?.trim() || doc.title.replace(/\s*[-|–]\s*[^-|–]+$/, "").trim() || doc.title.trim(),
      statement: () => {
        for (const sel of GENERIC_STATEMENT_SELECTORS) {
          const t = cleanText(doc.querySelector(sel)?.textContent);
          if (t) return t;
        }
        const container = doc.querySelector("main, article, [role='main']") || doc.body;
        if (!container) return "";
        const clone = container.cloneNode(true);
        clone.querySelectorAll("nav, header, footer, aside, script, style, noscript, textarea, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor, #nischay-root").forEach((n) => n.remove());
        return cleanText(clone.textContent);
      },
      status: () => genericStatus(doc)
    };
  }

  // ../extension/src/content.ts
  var askForCode = () => {
  };
  var send = (msg) => chrome.runtime.sendMessage(msg).then((r) => (r?.status === 401 && msg.type !== "setCode" && askForCode(), r));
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
    transcribe: async (audio, language, seconds, script, problemKey) => send({ type: "transcribe", audio: await toDataUrl(audio), language, seconds, script, problemKey }),
    speak: async (text, language, problemKey) => {
      const r = await send({ type: "speak", text, language, problemKey });
      return r.ok && r.audio ? (await fetch(r.audio)).blob() : null;
    },
    loadSession: async (problemKey) => {
      const r = await send({ type: "loadSession", problemKey });
      return { ok: Boolean(r?.ok), status: r?.status ?? 0, session: r?.data ?? null };
    },
    saveSession: async (problemKey, session) => {
      const r = await send({ type: "saveSession", problemKey, session });
      return { ok: Boolean(r?.ok), status: r?.status ?? 0 };
    },
    deleteSession: async (problemKey) => {
      const r = await send({ type: "deleteSession", problemKey });
      return { ok: Boolean(r?.ok), status: r?.status ?? 0 };
    }
  };
  var site = readerFor(window.location.hostname);
  var readProblem = () => ({ title: site.title(), statement: site.statement() });
  if (!document.getElementById("nischay-root")) {
    let cardEl = function(c, s) {
      const el = document.createElement("div");
      el.className = `card ${c.who}`;
      if (c.who === "you") el.dataset.mark = LANGUAGES[s.language].mark;
      if (c.title) el.append(Object.assign(document.createElement("h3"), { textContent: c.title }));
      if (c.text) el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
      if (c.steps?.length) {
        const ol = Object.assign(document.createElement("ol"), { className: "steps" });
        ol.append(...c.steps.map((step) => Object.assign(document.createElement("li"), { textContent: step })));
        el.append(ol);
      }
      if (c.approaches?.length) {
        const ul = Object.assign(document.createElement("ul"), { className: "approaches" });
        c.approaches.forEach((a, i) => {
          const li = Object.assign(document.createElement("li"), { className: "approach" });
          const head = Object.assign(document.createElement("div"), { className: "approach-head" });
          head.append(Object.assign(document.createElement("strong"), { className: "approach-name", textContent: `${i + 1}. ${a.name}` }));
          const badges = Object.assign(document.createElement("span"), { className: "approach-badges" });
          badges.append(
            Object.assign(document.createElement("span"), { className: "badge", textContent: `Time: ${a.timeComplexity}` }),
            Object.assign(document.createElement("span"), { className: "badge", textContent: `Space: ${a.spaceComplexity}` })
          );
          head.append(badges);
          li.append(
            head,
            Object.assign(document.createElement("p"), { className: "approach-intuition", textContent: a.intuition }),
            Object.assign(document.createElement("p"), { className: "approach-tradeoff", textContent: a.tradeoff })
          );
          ul.append(li);
        });
        el.append(ul);
      }
      if (c.speakable && (c.say ?? c.text).trim()) el.append(listen(c.say ?? c.text, s, c.english));
      if (c.extra) el.append(Object.assign(document.createElement("p"), { textContent: c.extra.text }), listen(c.extra.text, s, true));
      return el;
    }, listen = function(text, s, english) {
      const loading = s.voiceLoading === text;
      const b = button(loading ? s.ui.voiceLoading : s.ui.listen, () => session.say(text, english));
      b.className = "speak";
      b.prepend(svg(VOLUME_ICON));
      b.disabled = loading;
      return b;
    }, typingEl = function(who, s) {
      const el = Object.assign(document.createElement("div"), { className: `card ${who} typing` });
      el.setAttribute("aria-hidden", "true");
      if (who === "you") el.dataset.mark = LANGUAGES[s.language].mark;
      const dots = Object.assign(document.createElement("span"), { className: "dots" });
      dots.append(...[0, 1, 2].map(() => document.createElement("i")));
      el.append(dots);
      return el;
    }, button = function(label, onClick) {
      return Object.assign(document.createElement("button"), { textContent: label, onclick: onClick });
    }, render = function(s) {
      const at = stageOf(s.phase);
      $(".stages").replaceChildren(
        ...s.ui.stages.map((label, i) => {
          const li = Object.assign(document.createElement("li"), { className: i < at ? "past" : i === at ? "now" : "" });
          li.append(Object.assign(document.createElement("span"), { textContent: label }));
          if (i === at) li.setAttribute("aria-current", "step");
          return li;
        })
      );
      feed.replaceChildren(
        ...s.cards.map((c) => cardEl(c, s)),
        ...s.talking ? [typingEl("you", s)] : [],
        ...s.busy ? [typingEl("nischay", s)] : []
      );
      status.textContent = s.listening ? s.ui.listening : s.busy ? s.ui.thinking : "";
      actions.replaceChildren(...actionsOf(s).map((a) => button(a.label, () => session[a.run]())));
      feed.scrollTop = feed.scrollHeight;
      languageSelect.value = s.language;
      for (const m of root.querySelectorAll(".mark")) m.textContent = LANGUAGES[s.language].mark;
      $("#script-field").hidden = s.language === "english";
      $("#script-field > span").textContent = s.ui.script;
      scriptSelect.setAttribute("aria-label", s.ui.script);
      for (const o of scriptSelect.options) o.textContent = s.ui[o.value];
      scriptSelect.value = s.script;
      handsFree.checked = s.handsFree;
      $("#hands-free-label").textContent = s.ui.handsFree;
      $("#restart").setAttribute("aria-label", s.ui.startOver);
      $("#restart").title = s.ui.startOver;
      mic.classList.toggle("on", s.listening);
      mic.classList.toggle("speaking", s.speaking && !s.listening);
      mic.setAttribute("aria-pressed", String(s.listening));
      mic.disabled = s.busy && !(s.handsFree && s.speaking);
      pauseBtn.hidden = !(s.handsFree && s.active);
      pauseBtn.setAttribute("aria-label", s.ui.pause);
      pauseBtn.title = s.ui.pause;
      const wave = Object.assign(document.createElement("span"), { className: "wave" });
      wave.setAttribute("aria-hidden", "true");
      wave.append(...[0, 1, 2, 3, 4].map(() => document.createElement("i")));
      mic.replaceChildren(
        s.listening || s.speaking ? wave : svg(MIC_ICON),
        Object.assign(document.createElement("span"), { textContent: micLabel(s) }),
        Object.assign(document.createElement("kbd"), { textContent: "Space" })
      );
    }, scheduleReclamp = function() {
      if (reclampTimer) return;
      reclampTimer = setTimeout(() => {
        reclampTimer = void 0;
        if (layout.mode === "dock" && !layout.closed) clampPartition(layout.w);
      }, 200);
    }, applyLayout = function() {
      const dock = layout.mode === "dock" && !layout.closed;
      panel.hidden = layout.mode === "min" || !!layout.closed;
      pill.hidden = layout.mode !== "min" || !!layout.closed;
      panel.classList.toggle("dock", dock);
      layout.w = clamp(layout.w, 320, 720);
      grip.setAttribute("aria-valuenow", String(layout.w));
      panel.style.width = dock ? `${layout.w}px` : "";
      const avail = dock ? clampPartition(layout.w) : (restorePartition(), window.innerWidth);
      const partitionKey = dock ? `dock:${avail}` : "free";
      if (partitionKey !== lastPartitionKey && (dock || lastPartitionKey)) window.dispatchEvent(new Event("resize"));
      lastPartitionKey = partitionKey;
      panel.style.inset = "";
      if (layout.mode === "float" && !layout.closed && layout.x != null && layout.y != null) {
        const r = panel.getBoundingClientRect();
        layout.x = clamp(layout.x, 0, document.documentElement.clientWidth - r.width);
        layout.y = clamp(layout.y, 0, window.innerHeight - r.height);
        panel.style.inset = `${layout.y}px auto auto ${layout.x}px`;
      }
    }, drag = function(el, canStart, move) {
      el.addEventListener("pointerdown", (e) => {
        if (e.button !== 0 || !canStart(e)) return;
        e.preventDefault();
        el.setPointerCapture(e.pointerId);
        el.onpointermove = (m) => {
          move(m);
          applyLayout();
        };
        el.onpointerup = el.onpointercancel = () => {
          el.onpointermove = null;
          save();
        };
      });
    };
    const host = document.createElement("div");
    host.id = "nischay-root";
    document.documentElement.append(host);
    const root = host.attachShadow({ mode: "open" });
    const DARK = "--bg:#19191b;--raised:#232325;--line:rgba(237,237,237,.08);--line2:rgba(237,237,237,.16);--t1:#ededed;--t2:#a1a1a6;--t3:#85858b;--acc-text:#ee7a46;--prim:#ededed;--on-prim:#141415;--err:#3a1d1d;--shadow:0 16px 40px rgba(0,0,0,.5)";
    root.innerHTML = `
<style>
  :host { all: initial; --bg:#fff; --raised:#f4f4f5; --line:rgba(23,23,23,.08); --line2:rgba(23,23,23,.16); --t1:#171717; --t2:#525252;
    --t3:#737373; --acc:#c2410c; --acc-text:#c2410c; --prim:#171717; --on-prim:#fff; --err:#fdecec;
    --shadow:0 12px 32px rgba(0,0,0,.12), 0 1px 2px rgba(0,0,0,.06); --ease:cubic-bezier(.22,1,.36,1); }
  @media (prefers-color-scheme: dark) { :host { ${DARK} } }
  :host-context(html.dark) { ${DARK} }
  .panel { position: fixed; right: 16px; bottom: 16px; z-index: 2147483647; width: 360px; max-height: 72vh; box-sizing: border-box;
    display: flex; flex-direction: column; background: var(--bg); color: var(--t1); border: 1px solid var(--line); border-radius: 16px;
    box-shadow: var(--shadow); font: 14px/20px system-ui, -apple-system, "Segoe UI", sans-serif; overflow: hidden; }
  button, select { font: inherit; color: inherit; }
  button { cursor: pointer; }
  button:focus-visible, select:focus-visible, input:focus-visible { outline: 2px solid var(--acc); outline-offset: 2px; }
  svg { width: 16px; height: 16px; flex-shrink: 0; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; }
  header { height: 48px; flex-shrink: 0; box-sizing: border-box; display: flex; align-items: center; gap: 8px; padding: 0 8px 0 16px;
    border-bottom: 1px solid var(--line); }
  header strong { font-size: 15px; font-weight: 500; }
  .chip { height: 28px; display: inline-flex; align-items: center; gap: 4px; padding-left: 8px; border: 1px solid var(--line);
    border-radius: 6px; background: var(--raised); color: var(--t2); font-size: 13px; }
  .mark { color: var(--acc-text); font-weight: 500; }
  .chip select { height: 100%; border: 0; background: transparent; padding: 0 4px; font-size: 13px; color: var(--t2); cursor: pointer; }
  .tools { margin-left: auto; display: flex; gap: 2px; color: var(--t3); }
  .icon { width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: 8px; background: transparent; padding: 0;
    transition: background-color .15s var(--ease), color .15s var(--ease); }
  .icon:hover, .icon[aria-expanded="true"] { background: var(--raised); color: var(--t1); }
  .settings { display: flex; align-items: center; gap: 16px; padding: 8px 16px; border-bottom: 1px solid var(--line); font-size: 13px; color: var(--t2); }
  [hidden] { display: none !important; }
  .settings select { height: 28px; border: 1px solid var(--line); border-radius: 6px; background: var(--raised); padding: 0 6px; font-size: 13px; }
  .stages { flex-shrink: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; list-style: none; margin: 0;
    padding: 12px 16px 8px; font-size: 12px; line-height: 16px; color: var(--t3); }
  .stages li { display: flex; flex-direction: column; gap: 6px; }
  .stages li::before { content: ""; height: 2px; border-radius: 1px; background: var(--line2); }
  .stages .past, .stages .now { color: var(--t2); }
  .stages .now { color: var(--t1); }
  .stages .past::before, .stages .now::before { background: var(--acc); }
  .stages span { display: flex; align-items: center; gap: 4px; }
  .stages .past span::before { content: ""; width: 12px; height: 12px; background: currentColor;
    mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2.5' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M20 6 9 17l-5-5'/%3E%3C/svg%3E") center / 12px no-repeat; }
  .feed { flex: 1; overflow-y: auto; padding: 8px 16px 16px; display: flex; flex-direction: column; gap: 16px; min-height: 120px; }
  .card { max-width: 92%; white-space: pre-wrap; display: flex; flex-direction: column; gap: 8px; }
  .card h3 { margin: 0; font-size: 13px; line-height: 20px; font-weight: 400; color: var(--t2); }
  .card p { margin: 0; }
  .nischay { align-self: flex-start; }
  .nischay:has(h3) { align-self: stretch; max-width: none; padding: 12px; border: 1px solid var(--line); border-radius: 12px; }
  .you { align-self: flex-end; max-width: 85%; flex-direction: row; align-items: flex-start; }
  .you > p, .you > .dots { padding: 8px 12px; border-radius: 12px 12px 4px 12px; background: var(--raised); }
  .you::after { content: attr(data-mark); flex-shrink: 0; width: 24px; height: 24px; box-sizing: border-box; display: grid; place-items: center;
    border: 1px solid var(--line); border-radius: 6px; font-size: 12px; font-weight: 500; color: var(--acc-text); }
  .error { align-self: stretch; max-width: none; padding: 8px 12px; border-radius: 8px; background: var(--err); }
  .steps { margin: 0; padding: 8px 12px; list-style: none; counter-reset: step; border-radius: 6px; background: var(--raised);
    font: 12px/20px ui-monospace, SFMono-Regular, Menlo, monospace; white-space: normal; }
  .steps li { display: flex; gap: 12px; counter-increment: step; }
  .steps li::before { content: counter(step); color: var(--t3); font-variant-numeric: tabular-nums; }
  .approaches { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 8px; white-space: normal; }
  .approach { display: flex; flex-direction: column; gap: 4px; padding: 10px 12px; border-radius: 8px; background: var(--raised); border: 1px solid var(--line); }
  .approach-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px; }
  .approach-name { font-size: 13px; font-weight: 600; color: var(--t1); }
  .approach-badges { display: inline-flex; flex-wrap: wrap; gap: 4px; }
  .badge { padding: 2px 6px; border-radius: 4px; border: 1px solid var(--line); background: var(--bg); color: var(--t2);
    font: 11px/16px ui-monospace, SFMono-Regular, Menlo, monospace; }
  .approach-intuition, .approach-tradeoff { margin: 0; font-size: 13px; line-height: 18px; color: var(--t2); }
  .approach-tradeoff { color: var(--t3); font-size: 12px; }
  .sr-only { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .dots { display: inline-flex; gap: 4px; align-items: center; height: 20px; }
  .dots i { width: 6px; height: 6px; border-radius: 3px; background: var(--t3); opacity: .4; animation: dot 1.2s infinite var(--ease); }
  .dots i:nth-child(2) { animation-delay: .2s; }
  .dots i:nth-child(3) { animation-delay: .4s; }
  @keyframes dot { 30% { opacity: 1; } }
  .speak { align-self: flex-start; height: 28px; display: inline-flex; align-items: center; gap: 6px; padding: 0 8px; border-radius: 6px;
    border: 1px solid var(--line); background: transparent; color: var(--t2); font-size: 13px; white-space: nowrap; }
  .speak svg { width: 14px; height: 14px; }
  .speak:disabled { opacity: .6; cursor: wait; }
  .actions { display: flex; gap: 8px; padding: 0 16px 12px; }
  .actions:empty { display: none; }
  .actions button { flex: 1; height: 36px; border-radius: 8px; border: 1px solid var(--line2); background: transparent; color: var(--t1); }
  .actions button:first-child { border-color: var(--prim); background: var(--prim); color: var(--on-prim); font-weight: 500; }
  .bar { flex-shrink: 0; display: flex; align-items: center; gap: 12px; padding: 12px 16px 16px; border-top: 1px solid var(--line); }
  .switch { flex-shrink: 0; display: flex; align-items: center; gap: 6px; font-size: 13px; color: var(--t2); cursor: pointer; }
  .switch input { appearance: none; position: relative; flex-shrink: 0; width: 28px; height: 16px; margin: 0; border-radius: 8px; background: var(--t3);
    cursor: pointer; transition: background-color .15s var(--ease); }
  .switch input::before { content: ""; position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 6px; background: #fff;
    transition: transform .15s var(--ease); }
  .switch input:checked { background: var(--acc); }
  .switch input:checked::before { transform: translateX(12px); }
  .mic { flex: 1; min-width: 0; height: 48px; display: flex; align-items: center; gap: 12px; padding: 0 16px; border: 0; border-radius: 10px;
    background: var(--acc); color: #fff; font-size: 15px; font-weight: 500; user-select: none; touch-action: none;
    transition: background-color .15s var(--ease), transform .12s var(--ease); }
  .mic:active { transform: scale(.98); }
  .mic.on { background: #a8380a; }
  .mic.speaking { background: var(--raised); color: var(--t1); }
  .mic:disabled { opacity: .6; cursor: wait; }
  .pause { flex-shrink: 0; width: 48px; height: 48px; display: grid; place-items: center; border: 1px solid var(--line2); border-radius: 10px;
    background: transparent; color: var(--t1); }
  .mic kbd { margin-left: auto; height: 22px; display: inline-flex; align-items: center; padding: 0 6px; border-radius: 4px;
    border: 1px solid currentColor; border-bottom-width: 2px; opacity: .7; font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; }
  .wave { display: flex; align-items: center; gap: 3px; height: 18px; }
  .wave i { width: 3px; height: 100%; border-radius: 2px; background: currentColor; animation: wave .9s infinite var(--ease); }
  .wave i:nth-child(2) { animation-delay: .15s; } .wave i:nth-child(3) { animation-delay: .3s; }
  .wave i:nth-child(4) { animation-delay: .45s; } .wave i:nth-child(5) { animation-delay: .6s; }
  @keyframes wave { 0%, 100% { transform: scaleY(.3); } 50% { transform: scaleY(1); } }
  @media (prefers-reduced-motion: reduce) { .dots i, .wave i { animation: none; opacity: .7; } }
  header { cursor: grab; user-select: none; touch-action: none; }
  .panel.dock { inset: 0 0 0 auto; max-height: none; border-width: 0 0 0 1px; border-radius: 0; box-shadow: none; }
  .dock header { cursor: default; }
  .dock #dock, .dock #min, .panel:not(.dock) #float, .panel:not(.dock) .grip { display: none; }
  .grip { position: absolute; left: 0; top: 0; bottom: 0; width: 8px; z-index: 1; cursor: col-resize; touch-action: none;
    display: flex; align-items: center; justify-content: center; }
  .grip::before { content: ""; width: 4px; height: 32px; border-radius: 2px; background: var(--line2); }
  .grip:focus-visible { outline: 2px solid var(--acc); outline-offset: -2px; }
  .pill { position: fixed; right: 24px; bottom: 24px; z-index: 2147483647; height: 44px; display: flex; align-items: center; gap: 10px;
    padding: 0 16px 0 8px; border: 1px solid var(--line); border-radius: 22px; background: var(--bg); color: var(--t1);
    box-shadow: var(--shadow); font: 500 14px/20px system-ui, -apple-system, "Segoe UI", sans-serif; }
  .pill > span:first-child { width: 28px; height: 28px; border-radius: 14px; display: grid; place-items: center; background: var(--acc); color: #fff; }
  .pill .mark { font-weight: 400; color: var(--t3); }
  .locked :is(.stages, .feed, .actions, .bar) { display: none; }
  .gate { display: flex; flex-direction: column; gap: 8px; padding: 16px; }
  .gate label { font-weight: 500; }
  .gate p { margin: 0; color: var(--t2); }
  .gate span { display: flex; gap: 8px; }
  .gate input { flex: 1; min-width: 0; height: 36px; box-sizing: border-box; padding: 0 10px; border: 1px solid var(--line2); border-radius: 8px;
    background: var(--raised); color: var(--t1); font: 13px ui-monospace, SFMono-Regular, Menlo, monospace; }
  .gate button { height: 36px; padding: 0 16px; border: 0; border-radius: 8px; background: var(--prim); color: var(--on-prim); font-weight: 500; }
  .gate button:disabled { opacity: .6; cursor: wait; }
  .gate .cancel { border: 1px solid var(--line2); background: transparent; color: var(--t1); font-weight: 400; }
  .gate .gate-error { padding: 8px 12px; border-radius: 8px; background: var(--err); color: var(--t1); }
  .link { margin-left: auto; border: 0; background: none; padding: 0; color: var(--t2); font-size: 13px; text-decoration: underline; }
  .link + .link { margin-left: 0; }
</style>
<section class="panel" aria-label="Nischay voice coach">
  <div class="grip" role="separator" aria-orientation="vertical" aria-label="Resize panel" aria-valuemin="320" aria-valuemax="720" tabindex="0"></div>
  <header><strong>Nischay</strong>
    <label class="chip"><span class="mark" aria-hidden="true"></span><select id="language" aria-label="Language"></select></label>
    <span class="tools">
      <button class="icon" id="settings" aria-label="Settings" aria-expanded="false" aria-controls="settings-row"><svg viewBox="0 0 24 24"><path d="M20 7h-9M14 17H5"/><circle cx="17" cy="17" r="3"/><circle cx="7" cy="7" r="3"/></svg></button>
      <button class="icon" id="restart"><svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></svg></button>
      <button class="icon" id="dock" aria-label="Dock as side panel"><svg viewBox="0 0 24 24"><rect width="18" height="18" x="3" y="3" rx="2"/><path d="M15 3v18"/></svg></button>
      <button class="icon" id="min" aria-label="Minimise"><svg viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button>
      <button class="icon" id="float" aria-label="Float as card"><svg viewBox="0 0 24 24"><path d="M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4"/><rect width="10" height="7" x="12" y="13" rx="2"/></svg></button>
      <button class="icon" id="close" aria-label="Close" title="Close (the Nischay toolbar button brings it back)"><svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg></button>
    </span></header>
  <div class="settings" id="settings-row" hidden><label class="switch" id="script-field"><span></span><select id="script"></select></label><label class="switch"><span id="hands-free-label"></span><input type="checkbox" role="switch" id="hands-free"></label><a class="link" href="${"https://nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com"}/interview" target="_blank" rel="noreferrer">Project interview</a><button type="button" class="link" id="change-code">Change Access Code</button></div>
  <form class="gate" hidden><label for="code">Access Code</label><p>Enter the Access Code you were given to start practising.</p>
    <span><input id="code" autocomplete="off" spellcheck="false"><button>Save</button><button type="button" class="cancel" hidden>Cancel</button></span>
    <p class="gate-error" role="alert" hidden></p></form>
  <ol class="stages"></ol>
  <div class="feed" aria-live="polite"></div>
  <p class="sr-only" role="status"></p>
  <div class="actions"></div>
  <div class="bar"><button class="mic" aria-pressed="false"></button><button class="pause" hidden><svg viewBox="0 0 24 24"><path d="M9 5v14M15 5v14"/></svg></button></div>
</section>
<button class="pill" aria-label="Open Nischay" hidden><span><svg viewBox="0 0 24 24"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/></svg></span>Nischay<span class="mark" aria-hidden="true"></span></button>`;
    const $ = (sel) => root.querySelector(sel);
    const panel = $(".panel");
    const feed = $(".feed");
    const status = $("[role=status]");
    const actions = $(".actions");
    const mic = $(".mic");
    const pauseBtn = $(".pause");
    const svg = (paths) => {
      const t = document.createElement("template");
      t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
      return t.content.firstChild;
    };
    const MIC_ICON = '<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><path d="M12 19v3"/>';
    const VOLUME_ICON = '<path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/>';
    const languageSelect = $("#language");
    languageSelect.append(
      ...Object.entries(LANGUAGES).map(([k, l]) => Object.assign(document.createElement("option"), { value: k, textContent: l.label }))
    );
    languageSelect.onchange = () => session.setLanguage(languageSelect.value);
    const scriptSelect = $("#script");
    scriptSelect.append(...["native", "roman"].map((value) => Object.assign(document.createElement("option"), { value })));
    scriptSelect.onchange = () => session.setScript(scriptSelect.value);
    const handsFree = $("#hands-free");
    handsFree.onchange = () => session.setHandsFree(handsFree.checked);
    const settingsButton = $("#settings");
    settingsButton.onclick = () => {
      const row = $("#settings-row");
      row.hidden = !row.hidden;
      settingsButton.setAttribute("aria-expanded", String(!row.hidden));
    };
    let readSeq = 0;
    const readCodeFromPage = () => new Promise((resolve) => {
      const id = `rc_${++readSeq}`;
      const done = (val) => {
        clearTimeout(timer);
        window.removeEventListener("message", onMsg);
        resolve(val);
      };
      const timer = setTimeout(() => done({ code: "", lang: "" }), 500);
      const onMsg = (e) => {
        if (e.source === window && e.data?.nischay === "code-read" && e.data?.id === id) {
          done({
            code: typeof e.data.code === "string" ? e.data.code : "",
            lang: typeof e.data.lang === "string" ? e.data.lang : ""
          });
        }
      };
      window.addEventListener("message", onMsg);
      window.postMessage({ nischay: "read-code", id }, "*");
    });
    const readCodeContext = async () => {
      const [{ code }, st] = await Promise.all([readCodeFromPage(), Promise.resolve(site.status())]);
      return { code, error: st.error, accepted: st.accepted };
    };
    const session = createSession({
      api,
      problem: readProblem,
      writePseudocode: (steps, title, fromHydrate) => window.postMessage({ nischay: "pseudocode", steps, title, fromHydrate }, "*"),
      readCodeContext,
      insertCodeHint: (hint, targetLine) => window.postMessage({ nischay: "code-hint", hint, targetLine }, "*"),
      onChange: render,
      autoHydrate: false
    });
    window.addEventListener("message", (e) => {
      if (e.source !== window || !e.data?.nischay) return;
      if (e.data.nischay === "pseudocode-failed" && !e.data?.fromHydrate)
        session.note({ who: "error", text: session.state.ui.editorMissing });
      if (e.data.nischay === "code-hint-failed")
        session.note({ who: "error", text: session.state.ui.codeHintFailed });
    });
    let lastTitle = "";
    const checkProblem = () => {
      const title = site.title();
      if (title && title !== lastTitle) {
        lastTitle = title;
        session.updateProblem(readProblem());
      }
    };
    checkProblem();
    let outcomeTimer;
    const scheduleOutcomeCheck = () => {
      if (outcomeTimer) clearTimeout(outcomeTimer);
      outcomeTimer = setTimeout(() => {
        outcomeTimer = void 0;
        if (session.state.phase !== "code") return;
        if (session.state.busy) return scheduleOutcomeCheck();
        if (site.status().accepted) void session.notifyCodeOutcome({ accepted: true });
      }, 200);
    };
    const MUTATION_IGNORE = "#nischay-root, .view-lines, .CodeMirror-code, .ace_content, .cm-content";
    const observer = new MutationObserver((mutations) => {
      checkProblem();
      const external = mutations.some((m) => {
        const el = m.target instanceof Element ? m.target : m.target.parentElement;
        return !el?.closest(MUTATION_IGNORE);
      });
      if (session.state.phase === "code" && external) scheduleOutcomeCheck();
      if (layout.mode === "dock" && !layout.closed && external) scheduleReclamp();
    });
    observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    const stop = () => session.micUp();
    mic.addEventListener("pointerdown", () => session.micDown());
    mic.addEventListener("pointerup", stop);
    mic.addEventListener("pointerleave", stop);
    mic.addEventListener("pointercancel", stop);
    mic.addEventListener("contextmenu", (e) => e.preventDefault());
    pauseBtn.onclick = session.pauseHandsFree;
    $("#restart").onclick = session.restart;
    const LAYOUT = "nischay.layout";
    const layout = { mode: "dock", w: 400 };
    try {
      const saved = JSON.parse(localStorage.getItem(LAYOUT) || "{}");
      if (["float", "dock", "min"].includes(saved.mode)) layout.mode = saved.mode;
      layout.closed = saved.closed === true;
      for (const k of ["x", "y", "w"]) if (Number.isFinite(saved[k])) layout[k] = saved[k];
    } catch {
    }
    const save = () => {
      try {
        localStorage.setItem(LAYOUT, JSON.stringify(layout));
      } catch {
      }
    };
    const docEl = document.documentElement;
    const origHtml = {
      width: docEl.style.width,
      maxWidth: docEl.style.maxWidth,
      minWidth: docEl.style.minWidth,
      overflowX: docEl.style.overflowX
    };
    const origBody = document.body ? { width: document.body.style.width, maxWidth: document.body.style.maxWidth, minWidth: document.body.style.minWidth } : null;
    const clamped = /* @__PURE__ */ new Map();
    const SKIP_CLAMP = "#nischay-root, pre, code, table, svg, .view-lines, .lines-content, .ace_content, .CodeMirror-code, .cm-content";
    const restoreClamped = () => {
      for (const [el, { was, set }] of clamped) {
        if (el.style.maxWidth === set.maxWidth) el.style.maxWidth = was.maxWidth;
        if (el.style.right === set.right) el.style.right = was.right;
        if (el.style.minWidth === set.minWidth) el.style.minWidth = was.minWidth;
      }
      clamped.clear();
    };
    const clampPartition = (dockW) => {
      restoreClamped();
      const avail = Math.max(0, window.innerWidth - dockW);
      docEl.style.setProperty("width", `calc(100% - ${dockW}px)`, "important");
      docEl.style.setProperty("max-width", `calc(100% - ${dockW}px)`, "important");
      docEl.style.setProperty("min-width", "0", "important");
      docEl.style.setProperty("overflow-x", "clip", "important");
      if (document.body) {
        document.body.style.setProperty("width", "100%", "important");
        document.body.style.setProperty("max-width", "100%", "important");
        document.body.style.setProperty("min-width", "0", "important");
      }
      if (!document.body) return avail;
      const todo = [];
      for (const node of document.body.querySelectorAll("*")) {
        const el = node;
        if (!el.style || el.closest(SKIP_CLAMP)) continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0 || r.right <= avail + 1 || r.left >= avail) continue;
        const cs = getComputedStyle(el);
        const fixed = cs.position === "fixed";
        if (!fixed && (cs.overflowX === "auto" || cs.overflowX === "scroll")) continue;
        todo.push({ el, fixed, left: r.left, width: r.width, right: cs.right === "auto" ? NaN : parseFloat(cs.right) || 0 });
      }
      for (const { el, fixed, left, width, right } of todo) {
        const was = { maxWidth: el.style.maxWidth, right: el.style.right, minWidth: el.style.minWidth };
        if (fixed && left <= 2 && !isNaN(right)) {
          el.style.setProperty("right", `${dockW}px`, "important");
          el.style.setProperty("max-width", `${avail}px`, "important");
          el.style.setProperty("min-width", "0", "important");
        } else if (fixed && !isNaN(right) && width < avail) {
          el.style.setProperty("right", `${right + dockW}px`, "important");
        } else {
          el.style.setProperty("max-width", `${Math.max(0, avail - Math.max(0, left))}px`, "important");
          el.style.setProperty("min-width", "0", "important");
        }
        clamped.set(el, { was, set: { maxWidth: el.style.maxWidth, right: el.style.right, minWidth: el.style.minWidth } });
      }
      return avail;
    };
    const restorePartition = () => {
      restoreClamped();
      docEl.style.width = origHtml.width;
      docEl.style.maxWidth = origHtml.maxWidth;
      docEl.style.minWidth = origHtml.minWidth;
      docEl.style.overflowX = origHtml.overflowX;
      if (document.body && origBody) {
        document.body.style.width = origBody.width;
        document.body.style.maxWidth = origBody.maxWidth;
        document.body.style.minWidth = origBody.minWidth;
      }
    };
    let reclampTimer;
    let lastPartitionKey = "";
    const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
    const pill = $(".pill");
    const grip = $(".grip");
    const setMode = (mode) => {
      layout.mode = mode;
      if (mode === "min") session.pause();
      applyLayout();
      save();
      (mode === "min" ? pill : $(mode === "dock" ? "#float" : "#dock")).focus();
    };
    $("#dock").onclick = () => setMode("dock");
    $("#float").onclick = () => setMode("float");
    $("#min").onclick = () => setMode("min");
    pill.onclick = () => setMode("float");
    const setClosed = (closed) => {
      layout.closed = closed;
      if (closed) session.pause();
      applyLayout();
      save();
      if (!closed) (layout.mode === "min" ? pill : mic).focus();
    };
    $("#close").onclick = () => setClosed(true);
    chrome.runtime.onMessage.addListener((m) => {
      if (m?.type === "toggle") setClosed(!layout.closed);
      if (m?.type === "open") setClosed(false);
    });
    let grab = { x: 0, y: 0 };
    drag(
      $("header"),
      (e) => {
        if (layout.mode !== "float" || e.target.closest("button, select, label")) return false;
        const r = panel.getBoundingClientRect();
        grab = { x: e.clientX - r.left, y: e.clientY - r.top };
        return true;
      },
      (m) => (layout.x = m.clientX - grab.x, layout.y = m.clientY - grab.y)
    );
    drag(grip, () => true, (m) => layout.w = document.documentElement.clientWidth - m.clientX);
    grip.onkeydown = (e) => {
      const step = { ArrowLeft: 16, ArrowRight: -16 }[e.key];
      if (!step) return;
      e.preventDefault();
      layout.w += step;
      applyLayout();
      save();
    };
    window.addEventListener("resize", (e) => {
      if (e.isTrusted) applyLayout();
    });
    applyLayout();
    bindSpaceKey(session);
    render(session.state);
    const gate = $(".gate");
    const codeField = $("#code");
    const saveButton = $(".gate button");
    const cancelButton = $(".gate .cancel");
    const codeError = $(".gate-error");
    const CODE_ERRORS = {
      401: "That code didn't work. Check it and try again.",
      429: "Too many tries. Please wait a minute, then try again."
    };
    const lock = (locked, cancellable = false) => {
      panel.classList.toggle("locked", locked);
      gate.hidden = !locked;
      cancelButton.hidden = !cancellable;
      codeError.hidden = true;
      codeField.value = "";
      if (!locked) codeField.blur();
    };
    askForCode = () => lock(true);
    $("#change-code").onclick = () => (lock(true, true), codeField.focus());
    cancelButton.onclick = () => lock(false);
    gate.onsubmit = async (e) => {
      e.preventDefault();
      if (!codeField.value.trim()) return codeField.focus();
      saveButton.disabled = true;
      const r = await send({ type: "setCode", code: codeField.value }).catch(() => ({ ok: false, status: 0 }));
      saveButton.disabled = false;
      if (r.ok) {
        lock(false);
        session.hydrate();
        return;
      }
      codeError.textContent = CODE_ERRORS[r.status] ?? "Couldn't check the code right now. Please try again.";
      codeError.hidden = false;
    };
    send({ type: "code" }).then((r) => {
      const unlocked = Boolean(r?.data?.saved);
      lock(!unlocked);
      if (unlocked) session.hydrate();
    }, () => {
    });
    send({ type: "ready" }).catch(() => {
    });
  }
})();
