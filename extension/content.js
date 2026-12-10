(() => {
  // lib/languages.ts
  var LANGUAGES = {
    hinglish: {
      label: "Hinglish",
      name: "Hindi and English mix",
      stt: "hi-IN",
      browser: "hi-IN",
      tone: 'Address the student as "\u0924\u0941\u092E". Never use "\u0924\u0942", "\u0938\u094B\u091A" or "\u0938\u094B\u091A\u094B".'
    },
    tamil: { label: "Tamil + English", name: "Tamil and English mix", stt: "ta-IN", browser: "ta-IN" },
    telugu: { label: "Telugu + English", name: "Telugu and English mix", stt: "te-IN", browser: "te-IN" },
    kannada: { label: "Kannada + English", name: "Kannada and English mix", stt: "kn-IN", browser: "kn-IN" },
    marathi: {
      label: "Marathi + English",
      name: "Marathi and English mix",
      stt: "mr-IN",
      browser: "mr-IN",
      tone: 'Use Marathi words, never Hindi ones: "\u0906\u0923\u093F" not "\u0914\u0930", "\u0906\u0927\u0940"/"\u092A\u0939\u093F\u0932\u0947" not "\u092A\u0939\u0932\u0947", "\u0938\u093E\u0920\u0940" not "\u0915\u0947 \u0932\u093F\u090F", "\u091A/\u091A\u0940/\u091A\u0947" not "\u0915\u093E/\u0915\u0940/\u0915\u0947", "\u0906\u0939\u0947" not "\u0939\u0948", "\u0938\u093E\u0902\u0917\u093E" not "\u092C\u0924\u093E\u0913".'
    },
    bengali: { label: "Bengali + English", name: "Bengali and English mix", stt: "bn-IN", browser: "bn-IN" },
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
    whichPart: "Which part is wrong? Just tell me that part.",
    interviewTitle: "Say it like this in an interview",
    nowYou: "Great. Now listen, then say it like this in English.",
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
    holdLonger: "That was very short. Please say a little more.",
    notHeard: "I couldn't hear anything. Please come a little closer and speak a little louder.",
    micDenied: "I need mic permission. Allow it in the browser.",
    sttFallback: "Better transcription isn't working right now, so I'm using the browser's.",
    editorMissing: "Couldn't find LeetCode's editor, so the pseudocode didn't go into it.",
    busy: "Lots of students are practising right now. Please try again in a minute.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation done! Now write the code yourself, one step at a time. Want to try another approach? You can start over any time.",
    roman: "Roman",
    native: "Native",
    script: "Script",
    tryAgain: "Let's try that again.",
    gapFallback: "Almost there. One important step is still missing. Can you walk me through the whole approach again?",
    shareProblem: "What problem are you encountering? Please share the problem statement first so I can help."
  };
  var UI_HINGLISH_ROMAN = {
    greeting: "Problem samajh aaya? Apna approach bolo, jaise dost ko samjhate ho. Hindi, English, mix, sab chalega.",
    restated: "Maine yeh samjha",
    confirmAsk: 'Sahi hai? "Haan" ya "nahi" bolo.',
    confirmYes: "Haan, sahi hai",
    confirmNo: "Nahi, fix karo",
    whichPart: "Kaunsa part galat hai? Bas woh part batao.",
    interviewTitle: "Interview mein aise bolo",
    nowYou: "Badhiya. Ab suno, phir English mein aise bolo.",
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
    holdLonger: "Yeh bahut chhota tha. Thoda aur bolo.",
    notHeard: "Kuch sunai nahi diya. Thoda paas aake, thoda zor se bolo.",
    micDenied: "Mic permission chahiye. Browser mein allow karo.",
    sttFallback: "Behtar transcription abhi nahi chal rahi, browser wali use kar raha hoon.",
    editorMissing: "LeetCode ka editor nahi mila, isliye pseudocode editor mein nahi gaya.",
    busy: "Abhi bahut students practice kar rahe hain. Ek minute mein phir try karo.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation ho gaya! Ab ek-ek step karke khud code likho. Naya approach try karna hai? Kabhi bhi start over kar sakte ho.",
    roman: "Roman",
    native: "Devanagari",
    script: "Script",
    tryAgain: "Theek hai, phir se try karte hain.",
    gapFallback: "Lagbhag ho gaya. Ek zaroori step abhi baaki hai. Poora approach ek baar phir samjhaoge?",
    shareProblem: "Tum kaunsa problem solve kar rahe ho? Pehle problem statement batao, phir main help karunga."
  };
  var UI_HINGLISH = {
    greeting: "Problem \u0938\u092E\u091D \u0906\u092F\u093E? \u0905\u092A\u0928\u093E approach \u092C\u094B\u0932\u094B, \u091C\u0948\u0938\u0947 \u0926\u094B\u0938\u094D\u0924 \u0915\u094B \u0938\u092E\u091D\u093E\u0924\u0947 \u0939\u094B. Hindi, English, mix, \u0938\u092C \u091A\u0932\u0947\u0917\u093E.",
    restated: "\u092E\u0948\u0902\u0928\u0947 \u092F\u0939 \u0938\u092E\u091D\u093E",
    confirmAsk: '\u0938\u0939\u0940 \u0939\u0948? "\u0939\u093E\u0901" \u092F\u093E "\u0928\u0939\u0940\u0902" \u092C\u094B\u0932\u094B.',
    confirmYes: "\u0939\u093E\u0901, \u0938\u0939\u0940 \u0939\u0948",
    confirmNo: "\u0928\u0939\u0940\u0902, fix \u0915\u0930\u094B",
    whichPart: "\u0915\u094C\u0928 \u0938\u093E part \u0917\u0932\u0924 \u0939\u0948? \u092C\u0938 \u0935\u094B part \u092C\u0924\u093E\u0913.",
    interviewTitle: "Interview \u092E\u0947\u0902 \u0910\u0938\u0947 \u092C\u094B\u0932\u094B",
    nowYou: "\u092C\u0922\u093C\u093F\u092F\u093E. \u0905\u092C \u0938\u0941\u0928\u094B, \u092B\u093F\u0930 English \u092E\u0947\u0902 \u0910\u0938\u0947 \u092C\u094B\u0932\u094B.",
    hintTitle: "Hint",
    askHint: "Hint \u0926\u094B",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    handsFree: "Hands-free",
    tap: "Tap to talk",
    tapSpace: "or press Space",
    listening: "\u0938\u0941\u0928 \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    speaking: "\u092C\u094B\u0932 \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    thinking: "\u0938\u094B\u091A \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    listen: "\u{1F50A} \u0938\u0941\u0928\u094B",
    voiceLoading: "\u0906\u0935\u093E\u091C\u093C \u092C\u0928\u093E \u0930\u0939\u093E \u0939\u0942\u0901\u2026",
    startOver: "Start over",
    holdLonger: "\u092F\u0939 \u092C\u0939\u0941\u0924 \u091B\u094B\u091F\u093E \u0925\u093E. \u0925\u094B\u0921\u093C\u093E \u0914\u0930 \u092C\u094B\u0932\u094B.",
    notHeard: "\u0915\u0941\u091B \u0938\u0941\u0928\u093E\u0908 \u0928\u0939\u0940\u0902 \u0926\u093F\u092F\u093E. \u0925\u094B\u0921\u093C\u093E \u092A\u093E\u0938 \u0906\u0915\u0947, \u0925\u094B\u0921\u093C\u093E \u091C\u093C\u094B\u0930 \u0938\u0947 \u092C\u094B\u0932\u094B.",
    micDenied: "Mic permission \u091A\u093E\u0939\u093F\u090F. Browser \u092E\u0947\u0902 allow \u0915\u0930\u094B.",
    sttFallback: "\u092C\u0947\u0939\u0924\u0930 transcription \u0905\u092D\u0940 \u0928\u0939\u0940\u0902 \u091A\u0932 \u0930\u0939\u0940, browser \u0935\u093E\u0932\u0940 use \u0915\u0930 \u0930\u0939\u093E \u0939\u0942\u0901.",
    editorMissing: "LeetCode \u0915\u093E editor \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E, \u0907\u0938\u0932\u093F\u090F pseudocode editor \u092E\u0947\u0902 \u0928\u0939\u0940\u0902 \u0917\u092F\u093E.",
    busy: "\u0905\u092D\u0940 \u092C\u0939\u0941\u0924 students practice \u0915\u0930 \u0930\u0939\u0947 \u0939\u0948\u0902. \u090F\u0915 \u092E\u093F\u0928\u091F \u092E\u0947\u0902 \u092B\u093F\u0930 try \u0915\u0930\u094B.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0939\u094B \u0917\u092F\u093E! \u0905\u092C \u090F\u0915-\u090F\u0915 step \u0915\u0930\u0915\u0947 \u0916\u0941\u0926 code \u0932\u093F\u0916\u094B. \u0928\u092F\u093E approach try \u0915\u0930\u0928\u093E \u0939\u0948? \u0915\u092D\u0940 \u092D\u0940 \u0928\u090F \u0938\u093F\u0930\u0947 \u0938\u0947 \u0936\u0941\u0930\u0942 \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u094B.",
    shareProblem: "\u0924\u0941\u092E \u0915\u094C\u0928 \u0938\u093E problem solve \u0915\u0930 \u0930\u0939\u0947 \u0939\u094B? \u092A\u0939\u0932\u0947 problem statement \u092C\u0924\u093E\u0913, \u092B\u093F\u0930 \u092E\u0948\u0902 help \u0915\u0930\u0942\u0901\u0917\u093E.",
    gapFallback: "\u0932\u0917\u092D\u0917 \u0939\u094B \u0917\u092F\u093E. \u090F\u0915 \u091C\u093C\u0930\u0942\u0930\u0940 step \u0905\u092D\u0940 \u092C\u093E\u0915\u0940 \u0939\u0948. \u092A\u0942\u0930\u093E approach \u090F\u0915 \u092C\u093E\u0930 \u092B\u093F\u0930 \u0938\u092E\u091D\u093E\u0913\u0917\u0947?",
    tryAgain: "\u0920\u0940\u0915 \u0939\u0948, \u092B\u093F\u0930 \u0938\u0947 try \u0915\u0930\u0924\u0947 \u0939\u0948\u0902.",
    script: "Script",
    native: "\u0939\u093F\u0902\u0926\u0940",
    roman: "Roman"
  };
  var UI_MARATHI = {
    greeting: "Problem \u0938\u092E\u091C\u0932\u093E? \u0924\u0941\u092E\u091A\u093E approach \u0938\u093E\u0902\u0917\u093E, \u091C\u0938\u0902 \u092E\u093F\u0924\u094D\u0930\u093E\u0932\u093E \u0938\u093E\u0902\u0917\u0924\u093E. Marathi, English, mix - \u0938\u0917\u0933\u0902 \u091A\u093E\u0932\u0947\u0932.",
    restated: "\u092E\u0932\u093E \u0939\u0947 \u0938\u092E\u091C\u0932\u0902",
    confirmAsk: '\u092C\u0930\u094B\u092C\u0930 \u0906\u0939\u0947 \u0915\u093E? "\u0939\u094B" \u0915\u093F\u0902\u0935\u093E "\u0928\u093E\u0939\u0940" \u0938\u093E\u0902\u0917\u093E.',
    confirmYes: "\u0939\u094B, \u092C\u0930\u094B\u092C\u0930 \u0906\u0939\u0947",
    confirmNo: "\u0928\u093E\u0939\u0940, \u092C\u0926\u0932\u093E\u092F\u091A\u0902 \u0906\u0939\u0947",
    whichPart: "\u0915\u094B\u0923\u0924\u093E \u092D\u093E\u0917 \u091A\u0941\u0915\u0940\u091A\u093E \u0906\u0939\u0947? \u0924\u094B\u091A \u0938\u093E\u0902\u0917\u093E.",
    interviewTitle: "Interview \u092E\u0927\u094D\u092F\u0947 \u0905\u0938\u0902 \u0938\u093E\u0902\u0917\u093E",
    nowYou: "\u091B\u093E\u0928. \u0906\u0924\u093E \u0910\u0915\u093E, \u092E\u0917 English \u092E\u0927\u094D\u092F\u0947 \u0905\u0938\u0902 \u0938\u093E\u0902\u0917\u093E.",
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
    holdLonger: "\u0939\u0947 \u0916\u0942\u092A \u091B\u094B\u091F\u0902 \u0939\u094B\u0924\u0902. \u0925\u094B\u0921\u0902 \u0905\u091C\u0942\u0928 \u092C\u094B\u0932\u093E.",
    notHeard: "\u0915\u093E\u0939\u0940 \u0910\u0915\u0942 \u0906\u0932\u0902 \u0928\u093E\u0939\u0940. \u091C\u0935\u0933 \u092F\u093E \u0906\u0923\u093F \u091C\u094B\u0930\u093E\u0924 \u092C\u094B\u0932\u093E.",
    micDenied: "Mic permission \u0939\u0935\u0902 \u0906\u0939\u0947. Browser \u092E\u0927\u094D\u092F\u0947 allow \u0915\u0930\u093E.",
    sttFallback: "\u091A\u093E\u0902\u0917\u0932\u0940 transcription \u0906\u0924\u094D\u0924\u093E \u0915\u093E\u092E \u0915\u0930\u0924 \u0928\u093E\u0939\u0940, browser \u091A\u0940 \u0935\u093E\u092A\u0930\u0924\u094B\u092F.",
    editorMissing: "LeetCode \u091A\u093E editor \u0938\u093E\u092A\u0921\u0932\u093E \u0928\u093E\u0939\u0940, \u0924\u094D\u092F\u093E\u092E\u0941\u0933\u0947 pseudocode editor \u092E\u0927\u094D\u092F\u0947 \u0917\u0947\u0932\u093E \u0928\u093E\u0939\u0940.",
    busy: "\u0906\u0924\u094D\u0924\u093E \u0916\u0942\u092A students practice \u0915\u0930\u0924 \u0906\u0939\u0947\u0924. \u0915\u0943\u092A\u092F\u093E \u090F\u0915 \u092E\u093F\u0928\u093F\u091F\u093E\u0928\u0947 \u092A\u0930\u0924 try \u0915\u0930\u093E.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u091D\u093E\u0932\u0902! \u0906\u0924\u093E \u090F\u0915-\u090F\u0915 step \u0938\u094D\u0935\u0924\u0903 code \u0932\u093F\u0939\u093E. \u0928\u0935\u0940\u0928 approach try \u0915\u0930\u093E\u092F\u091A\u093E \u0906\u0939\u0947? \u0915\u0947\u0935\u094D\u0939\u093E\u0939\u0940 \u0928\u0935\u094D\u092F\u093E\u0928\u0947 \u0938\u0941\u0930\u0942 \u0915\u0930\u0942 \u0936\u0915\u0924\u093E.",
    roman: "Roman",
    native: "\u092E\u0930\u093E\u0920\u0940",
    script: "Script",
    tryAgain: "\u0920\u0940\u0915 \u0906\u0939\u0947, \u092A\u0941\u0928\u094D\u0939\u093E try \u0915\u0930\u0942\u092F\u093E.",
    gapFallback: "\u091C\u0935\u0933\u092A\u093E\u0938 \u091D\u093E\u0932\u0902. \u090F\u0915 \u092E\u0939\u0924\u094D\u0924\u094D\u0935\u093E\u091A\u093E step \u0905\u091C\u0942\u0928 \u0930\u093E\u0939\u093F\u0932\u093E \u0906\u0939\u0947. \u092A\u0942\u0930\u094D\u0923 approach \u092A\u0941\u0928\u094D\u0939\u093E \u090F\u0915\u0926\u093E \u0938\u093E\u0902\u0917\u093E\u0932 \u0915\u093E?",
    shareProblem: "\u0924\u0941\u092E\u094D\u0939\u0940 \u0915\u094B\u0923\u0924\u093E problem \u0938\u094B\u0921\u0935\u0924 \u0906\u0939\u093E\u0924? \u0906\u0927\u0940 problem statement \u0938\u093E\u0902\u0917\u093E, \u092E\u0917 \u092E\u0940 \u092E\u0926\u0924 \u0915\u0930\u0924\u094B."
  };
  var UI_TAMIL = {
    greeting: "Problem \u0BAA\u0BC1\u0BB0\u0BBF\u0BA8\u0BCD\u0BA4\u0BA4\u0BBE? \u0B89\u0B99\u0BCD\u0B95\u0BB3\u0BCD approach \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0BA8\u0BA3\u0BCD\u0BAA\u0BA9\u0BBF\u0B9F\u0BAE\u0BCD \u0B9A\u0BCA\u0BB2\u0BCD\u0BB5\u0BA4\u0BC1 \u0BAA\u0BCB\u0BB2\u0BCD. Tamil, English, mix - \u0B8E\u0BB2\u0BCD\u0BB2\u0BBE\u0BAE\u0BCD \u0B9A\u0BB0\u0BBF\u0BA4\u0BBE\u0BA9\u0BCD.",
    restated: "\u0BA8\u0BBE\u0BA9\u0BCD \u0B87\u0BA4\u0BC8 \u0BAA\u0BC1\u0BB0\u0BBF\u0BA8\u0BCD\u0BA4\u0BC1\u0B95\u0BCA\u0BA3\u0BCD\u0B9F\u0BC7\u0BA9\u0BCD",
    confirmAsk: '\u0B9A\u0BB0\u0BBF\u0BAF\u0BBE? "\u0B86\u0BAE\u0BBE" \u0B85\u0BB2\u0BCD\u0BB2\u0BA4\u0BC1 "\u0B87\u0BB2\u0BCD\u0BB2" \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.',
    confirmYes: "\u0B86\u0BAE\u0BBE, \u0B9A\u0BB0\u0BBF\u0BA4\u0BBE\u0BA9\u0BCD",
    confirmNo: "\u0B87\u0BB2\u0BCD\u0BB2, \u0B9A\u0BB0\u0BBF\u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    whichPart: "\u0B8E\u0BA8\u0BCD\u0BA4 part \u0BA4\u0BAA\u0BCD\u0BAA\u0BC1? \u0B85\u0BA4\u0BC8 \u0BAE\u0B9F\u0BCD\u0B9F\u0BC1\u0BAE\u0BCD \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    interviewTitle: "Interview-\u0BB2 \u0B87\u0BAA\u0BCD\u0BAA\u0B9F\u0BBF \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD",
    nowYou: "\u0BA8\u0BB2\u0BCD\u0BB2\u0BA4\u0BC1. \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0B95\u0BC7\u0BB3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0BAA\u0BBF\u0BB1\u0B95\u0BC1 English-\u0BB2 \u0B87\u0BAA\u0BCD\u0BAA\u0B9F\u0BBF \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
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
    holdLonger: "\u0B87\u0BA4\u0BC1 \u0BB0\u0BCA\u0BAE\u0BCD\u0BAA \u0B9A\u0BBF\u0BA9\u0BCD\u0BA9\u0BA4\u0BC1. \u0B87\u0BA9\u0BCD\u0BA9\u0BC1\u0BAE\u0BCD \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0BAA\u0BC7\u0B9A\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    notHeard: "\u0B92\u0BA3\u0BCD\u0BA3\u0BC1\u0BAE\u0BCD \u0B95\u0BC7\u0B95\u0BCD\u0B95\u0BB2. \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0BA8\u0BC6\u0BB0\u0BC1\u0B99\u0BCD\u0B95\u0BBF, \u0B95\u0BCA\u0B9E\u0BCD\u0B9A\u0BAE\u0BCD \u0B89\u0BB0\u0B95\u0BCD\u0B95 \u0BAA\u0BC7\u0B9A\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    micDenied: "Mic permission \u0BB5\u0BC7\u0BA3\u0BC1\u0BAE\u0BCD. Browser-\u0BB2 allow \u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD.",
    sttFallback: "Better transcription \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0BB5\u0BC7\u0BB2\u0BC8 \u0B9A\u0BC6\u0BAF\u0BCD\u0BAF\u0BB2, browser-\u0B90 use \u0BAA\u0BA3\u0BCD\u0BB1\u0BC7\u0BA9\u0BCD.",
    editorMissing: "LeetCode editor \u0B95\u0BBF\u0B9F\u0BC8\u0B95\u0BCD\u0B95\u0BB2, pseudocode editor-\u0BB2 \u0BAA\u0BCB\u0B95\u0BB2.",
    busy: "\u0B87\u0BAA\u0BCD\u0BAA\u0BCB \u0BA8\u0BBF\u0BB1\u0BC8\u0BAF students practice \u0BAA\u0BA3\u0BCD\u0BB1\u0BBE\u0B99\u0BCD\u0B95. \u0BA4\u0BAF\u0BB5\u0BC1\u0B9A\u0BC6\u0BAF\u0BCD\u0BA4\u0BC1 \u0B92\u0BB0\u0BC1 \u0BA8\u0BBF\u0BAE\u0BBF\u0BB7\u0BAE\u0BCD \u0B95\u0BB4\u0BBF\u0B9A\u0BCD\u0B9A\u0BC1 \u0BAE\u0BB1\u0BC1\u0BAA\u0B9F\u0BBF try \u0BAA\u0BA3\u0BCD\u0BA3\u0BC1\u0B99\u0BCD\u0B95.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0BAE\u0BC1\u0B9F\u0BBF\u0B9E\u0BCD\u0B9A\u0BA4\u0BC1! \u0B87\u0BAA\u0BCD\u0BAA\u0BCB\u0BA4\u0BC1 \u0B92\u0BB5\u0BCD\u0BB5\u0BCA\u0BB0\u0BC1 step-\u0B86 \u0BA8\u0BC0\u0B99\u0BCD\u0B95\u0BB3\u0BC7 code \u0B8E\u0BB4\u0BC1\u0BA4\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD. \u0BB5\u0BC7\u0BB1 approach try \u0BAA\u0BA3\u0BCD\u0BA3\u0BA3\u0BC1\u0BAE\u0BBE? \u0B8E\u0BAA\u0BCD\u0BAA\u0BCB \u0BB5\u0BC7\u0BA3\u0BC1\u0BAE\u0BCD\u0BA9\u0BBE\u0BB2\u0BC1\u0BAE\u0BCD \u0BAA\u0BC1\u0BA4\u0BC1\u0B9A\u0BBE \u0B86\u0BB0\u0BAE\u0BCD\u0BAA\u0BBF\u0B95\u0BCD\u0B95\u0BB2\u0BBE\u0BAE\u0BCD.",
    roman: "Roman",
    native: "\u0BA4\u0BAE\u0BBF\u0BB4\u0BCD",
    script: "Script",
    tryAgain: "\u0B9A\u0BB0\u0BBF, \u0BAE\u0BB1\u0BC1\u0BAA\u0B9F\u0BBF try \u0BAA\u0BA3\u0BCD\u0BA3\u0BB2\u0BBE\u0BAE\u0BCD.",
    gapFallback: "\u0B95\u0BBF\u0B9F\u0BCD\u0B9F\u0BA4\u0BCD\u0BA4\u0B9F\u0BCD\u0B9F \u0BB5\u0BA8\u0BCD\u0BA4\u0BC1\u0B9F\u0BCD\u0B9F\u0BC0\u0B99\u0BCD\u0B95. \u0B92\u0BB0\u0BC1 \u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF\u0BAE\u0BBE\u0BA9 step \u0B87\u0BA9\u0BCD\u0BA9\u0BC1\u0BAE\u0BCD \u0BB5\u0BBF\u0B9F\u0BC1\u0BAA\u0B9F\u0BCD\u0B9F\u0BBF\u0BB0\u0BC1\u0B95\u0BCD\u0B95\u0BC1. \u0BAE\u0BC1\u0BB4\u0BC1 approach-\u0B90 \u0BAE\u0BB1\u0BC1\u0BAA\u0B9F\u0BBF \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2 \u0BAE\u0BC1\u0B9F\u0BBF\u0BAF\u0BC1\u0BAE\u0BBE?",
    shareProblem: "\u0BA8\u0BC0\u0B99\u0BCD\u0B95\u0BB3\u0BCD \u0B8E\u0BA8\u0BCD\u0BA4 problem solve \u0BAA\u0BA3\u0BCD\u0BB1\u0BC0\u0B99\u0BCD\u0B95? \u0BAE\u0BC1\u0BA4\u0BB2\u0BCD\u0BB2 problem statement \u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0BC1\u0B99\u0BCD\u0B95\u0BB3\u0BCD, \u0B85\u0BAA\u0BCD\u0BAA\u0BC1\u0BB1\u0BAE\u0BCD \u0BA8\u0BBE\u0BA9\u0BCD \u0B89\u0BA4\u0BB5\u0BBF \u0BAA\u0BA3\u0BCD\u0BB1\u0BC7\u0BA9\u0BCD."
  };
  var UI_TELUGU = {
    greeting: "Problem \u0C05\u0C30\u0C4D\u0C25\u0C2E\u0C48\u0C02\u0C26\u0C3E? \u0C2E\u0C40 approach \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F, \u0C38\u0C4D\u0C28\u0C47\u0C39\u0C3F\u0C24\u0C41\u0C21\u0C3F\u0C15\u0C3F \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C3F\u0C28\u0C1F\u0C4D\u0C1F\u0C41. Telugu, English, mix - \u0C05\u0C28\u0C4D\u0C28\u0C40 \u0C13\u0C15\u0C47.",
    restated: "\u0C28\u0C47\u0C28\u0C41 \u0C07\u0C26\u0C3F \u0C05\u0C30\u0C4D\u0C25\u0C02 \u0C1A\u0C47\u0C38\u0C41\u0C15\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41",
    confirmAsk: '\u0C38\u0C30\u0C3F\u0C17\u0C4D\u0C17\u0C3E \u0C09\u0C02\u0C26\u0C3E? "\u0C05\u0C35\u0C41\u0C28\u0C41" \u0C32\u0C47\u0C26\u0C3E "\u0C32\u0C47\u0C26\u0C41" \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.',
    confirmYes: "\u0C05\u0C35\u0C41\u0C28\u0C41, \u0C38\u0C30\u0C3F\u0C17\u0C4D\u0C17\u0C3E \u0C09\u0C02\u0C26\u0C3F",
    confirmNo: "\u0C32\u0C47\u0C26\u0C41, \u0C2E\u0C3E\u0C30\u0C4D\u0C1A\u0C02\u0C21\u0C3F",
    whichPart: "\u0C0F part \u0C24\u0C2A\u0C4D\u0C2A\u0C41? \u0C05\u0C26\u0C3F \u0C2E\u0C3E\u0C24\u0C4D\u0C30\u0C2E\u0C47 \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.",
    interviewTitle: "Interview \u0C32\u0C4B \u0C07\u0C32\u0C3E \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F",
    nowYou: "\u0C2C\u0C3E\u0C17\u0C41\u0C02\u0C26\u0C3F. \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C35\u0C3F\u0C28\u0C02\u0C21\u0C3F, \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 English \u0C32\u0C4B \u0C07\u0C32\u0C3E \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.",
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
    holdLonger: "\u0C07\u0C26\u0C3F \u0C1A\u0C3E\u0C32\u0C3E \u0C1A\u0C3F\u0C28\u0C4D\u0C28\u0C26\u0C3F. \u0C07\u0C02\u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F.",
    notHeard: "\u0C0F\u0C2E\u0C40 \u0C35\u0C3F\u0C28\u0C2C\u0C21\u0C32\u0C47\u0C26\u0C41. \u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C26\u0C17\u0C4D\u0C17\u0C30\u0C17\u0C3E \u0C35\u0C1A\u0C4D\u0C1A\u0C3F, \u0C15\u0C4A\u0C02\u0C1A\u0C46\u0C02 \u0C17\u0C1F\u0C4D\u0C1F\u0C3F\u0C17\u0C3E \u0C2E\u0C3E\u0C1F\u0C4D\u0C32\u0C3E\u0C21\u0C02\u0C21\u0C3F.",
    micDenied: "Mic permission \u0C15\u0C3E\u0C35\u0C3E\u0C32\u0C3F. Browser \u0C32\u0C4B allow \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F.",
    sttFallback: "\u0C2E\u0C02\u0C1A\u0C3F transcription \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C2A\u0C28\u0C3F \u0C1A\u0C47\u0C2F\u0C21\u0C02 \u0C32\u0C47\u0C26\u0C41, browser \u0C26\u0C3F use \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C28\u0C41.",
    editorMissing: "LeetCode editor \u0C15\u0C28\u0C2A\u0C21\u0C32\u0C47\u0C26\u0C41, pseudocode editor \u0C32\u0C4B \u0C35\u0C46\u0C33\u0C4D\u0C33\u0C32\u0C47\u0C26\u0C41.",
    busy: "\u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C1A\u0C3E\u0C32\u0C3E \u0C2E\u0C02\u0C26\u0C3F students practice \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C30\u0C41. \u0C26\u0C2F\u0C1A\u0C47\u0C38\u0C3F \u0C12\u0C15 \u0C28\u0C3F\u0C2E\u0C3F\u0C37\u0C02 \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 \u0C2E\u0C33\u0C4D\u0C33\u0C40 try \u0C1A\u0C47\u0C2F\u0C02\u0C21\u0C3F.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0C05\u0C2F\u0C3F\u0C02\u0C26\u0C3F! \u0C07\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C41 \u0C12\u0C15\u0C4D\u0C15\u0C4B step \u0C1A\u0C47\u0C38\u0C41\u0C15\u0C41\u0C02\u0C1F\u0C42 \u0C2E\u0C40\u0C30\u0C47 code \u0C30\u0C3E\u0C2F\u0C02\u0C21\u0C3F. \u0C15\u0C4A\u0C24\u0C4D\u0C24 approach try \u0C1A\u0C47\u0C2F\u0C3E\u0C32\u0C3E? \u0C0E\u0C2A\u0C4D\u0C2A\u0C41\u0C21\u0C48\u0C28\u0C3E \u0C15\u0C4A\u0C24\u0C4D\u0C24\u0C17\u0C3E \u0C2E\u0C4A\u0C26\u0C32\u0C41\u0C2A\u0C46\u0C1F\u0C4D\u0C1F\u0C35\u0C1A\u0C4D\u0C1A\u0C41.",
    roman: "Roman",
    native: "\u0C24\u0C46\u0C32\u0C41\u0C17\u0C41",
    script: "Script",
    tryAgain: "\u0C38\u0C30\u0C47, \u0C2E\u0C33\u0C4D\u0C33\u0C40 try \u0C1A\u0C47\u0C26\u0C4D\u0C26\u0C3E\u0C02.",
    gapFallback: "\u0C26\u0C3E\u0C26\u0C3E\u0C2A\u0C41 \u0C35\u0C1A\u0C4D\u0C1A\u0C47\u0C38\u0C3F\u0C02\u0C26\u0C3F. \u0C12\u0C15 \u0C2E\u0C41\u0C16\u0C4D\u0C2F\u0C2E\u0C48\u0C28 step \u0C07\u0C02\u0C15\u0C3E \u0C2E\u0C3F\u0C17\u0C3F\u0C32\u0C3F \u0C09\u0C02\u0C26\u0C3F. \u0C2E\u0C4A\u0C24\u0C4D\u0C24\u0C02 approach \u0C2E\u0C33\u0C4D\u0C33\u0C40 \u0C12\u0C15\u0C38\u0C3E\u0C30\u0C3F \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C17\u0C32\u0C30\u0C3E?",
    shareProblem: "\u0C2E\u0C40\u0C30\u0C41 \u0C0F problem solve \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C41\u0C28\u0C4D\u0C28\u0C3E\u0C30\u0C41? \u0C2E\u0C41\u0C02\u0C26\u0C41 problem statement \u0C1A\u0C46\u0C2A\u0C4D\u0C2A\u0C02\u0C21\u0C3F, \u0C24\u0C30\u0C4D\u0C35\u0C3E\u0C24 \u0C28\u0C47\u0C28\u0C41 \u0C38\u0C39\u0C3E\u0C2F\u0C02 \u0C1A\u0C47\u0C38\u0C4D\u0C24\u0C3E\u0C28\u0C41."
  };
  var UI_KANNADA = {
    greeting: "Problem \u0C85\u0CB0\u0CCD\u0CA5\u0CB5\u0CBE\u0CAF\u0CBF\u0CA4\u0CBE? \u0CA8\u0CBF\u0CAE\u0CCD\u0CAE approach \u0CB9\u0CC7\u0CB3\u0CBF, \u0CB8\u0CCD\u0CA8\u0CC7\u0CB9\u0CBF\u0CA4\u0CA8\u0CBF\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CC1\u0CB5\u0C82\u0CA4\u0CC6. Kannada, English, mix - \u0C8E\u0CB2\u0CCD\u0CB2\u0CBE \u0C86\u0C97\u0CC1\u0CA4\u0CCD\u0CA4\u0CC6.",
    restated: "\u0CA8\u0CBE\u0CA8\u0CC1 \u0C87\u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0C85\u0CB0\u0CCD\u0CA5 \u0CAE\u0CBE\u0CA1\u0CBF\u0C95\u0CCA\u0C82\u0CA1\u0CC6",
    confirmAsk: '\u0CB8\u0CB0\u0CBF\u0CAF\u0CBE\u0C97\u0CBF\u0CA6\u0CC6\u0CAF\u0CBE? "\u0CB9\u0CCC\u0CA6\u0CC1" \u0C85\u0CA5\u0CB5\u0CBE "\u0C87\u0CB2\u0CCD\u0CB2" \u0CB9\u0CC7\u0CB3\u0CBF.',
    confirmYes: "\u0CB9\u0CCC\u0CA6\u0CC1, \u0CB8\u0CB0\u0CBF\u0CAF\u0CBE\u0C97\u0CBF\u0CA6\u0CC6",
    confirmNo: "\u0C87\u0CB2\u0CCD\u0CB2, \u0CAC\u0CA6\u0CB2\u0CBE\u0CAF\u0CBF\u0CB8\u0CBF",
    whichPart: "\u0CAF\u0CBE\u0CB5 part \u0CA4\u0CAA\u0CCD\u0CAA\u0CBF\u0CA6\u0CC6? \u0C85\u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0CAE\u0CBE\u0CA4\u0CCD\u0CB0 \u0CB9\u0CC7\u0CB3\u0CBF.",
    interviewTitle: "Interview \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CB9\u0CC0\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CBF",
    nowYou: "\u0C9A\u0CC6\u0CA8\u0CCD\u0CA8\u0CBE\u0C97\u0CBF\u0CA6\u0CC6. \u0C88\u0C97 \u0C95\u0CC7\u0CB3\u0CBF, \u0CA8\u0C82\u0CA4\u0CB0 English \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF \u0CB9\u0CC0\u0C97\u0CC6 \u0CB9\u0CC7\u0CB3\u0CBF.",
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
    holdLonger: "\u0C87\u0CA6\u0CC1 \u0CA4\u0CC1\u0C82\u0CAC\u0CBE \u0C9A\u0CBF\u0C95\u0CCD\u0C95\u0CA6\u0CBE\u0C97\u0CBF\u0CA4\u0CCD\u0CA4\u0CC1. \u0C87\u0CA8\u0CCD\u0CA8\u0CB7\u0CCD\u0C9F\u0CC1 \u0CB9\u0CC7\u0CB3\u0CBF.",
    notHeard: "\u0C8F\u0CA8\u0CC2 \u0C95\u0CC7\u0CB3\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2. \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0CB9\u0CA4\u0CCD\u0CA4\u0CBF\u0CB0 \u0CAC\u0C82\u0CA6\u0CC1, \u0CB8\u0CCD\u0CB5\u0CB2\u0CCD\u0CAA \u0C9C\u0CCB\u0CB0\u0CBE\u0C97\u0CBF \u0CAE\u0CBE\u0CA4\u0CBE\u0CA1\u0CBF.",
    micDenied: "Mic permission \u0CAC\u0CC7\u0C95\u0CC1. Browser \u0CA8\u0CB2\u0CCD\u0CB2\u0CBF allow \u0CAE\u0CBE\u0CA1\u0CBF.",
    sttFallback: "\u0C89\u0CA4\u0CCD\u0CA4\u0CAE transcription \u0C88\u0C97 \u0C95\u0CC6\u0CB2\u0CB8 \u0CAE\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CB2\u0CCD\u0CB2, browser \u0CA6\u0CA8\u0CCD\u0CA8\u0CC1 \u0CAC\u0CB3\u0CB8\u0CC1\u0CA4\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC7\u0CA8\u0CC6.",
    editorMissing: "LeetCode editor \u0CB8\u0CBF\u0C97\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2, pseudocode editor \u0C97\u0CC6 \u0CB9\u0CCB\u0C97\u0CB2\u0CBF\u0CB2\u0CCD\u0CB2.",
    busy: "\u0C88\u0C97 \u0CA4\u0CC1\u0C82\u0CAC\u0CBE students practice \u0CAE\u0CBE\u0CA1\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CBE\u0CB0\u0CC6. \u0CA6\u0CAF\u0CB5\u0CBF\u0C9F\u0CCD\u0C9F\u0CC1 \u0C92\u0C82\u0CA6\u0CC1 \u0CA8\u0CBF\u0CAE\u0CBF\u0CB7 \u0C86\u0CA6\u0CCD\u0CAE\u0CC7\u0CB2\u0CC6 \u0CAE\u0CA4\u0CCD\u0CA4\u0CC6 try \u0CAE\u0CBE\u0CA1\u0CBF.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0CAE\u0CC1\u0C97\u0CBF\u0CAF\u0CBF\u0CA4\u0CC1! \u0C88\u0C97 \u0C92\u0C82\u0CA6\u0CCA\u0C82\u0CA6\u0CC1 step \u0CAE\u0CBE\u0CA1\u0CC1\u0CA4\u0CCD\u0CA4\u0CBE \u0CA8\u0CC0\u0CB5\u0CC7 code \u0CAC\u0CB0\u0CC6\u0CAF\u0CBF\u0CB0\u0CBF. \u0CB9\u0CCA\u0CB8 approach try \u0CAE\u0CBE\u0CA1\u0CAC\u0CC7\u0C95\u0CBE? \u0CAF\u0CBE\u0CB5\u0CBE\u0C97 \u0CAC\u0CC7\u0C95\u0CBE\u0CA6\u0CB0\u0CC2 \u0CB9\u0CCA\u0CB8\u0CA6\u0CBE\u0C97\u0CBF \u0CB6\u0CC1\u0CB0\u0CC1 \u0CAE\u0CBE\u0CA1\u0CAC\u0CB9\u0CC1\u0CA6\u0CC1.",
    roman: "Roman",
    native: "\u0C95\u0CA8\u0CCD\u0CA8\u0CA1",
    script: "Script",
    tryAgain: "\u0CB8\u0CB0\u0CBF, \u0CAE\u0CA4\u0CCD\u0CA4\u0CC6 try \u0CAE\u0CBE\u0CA1\u0CCB\u0CA3.",
    gapFallback: "\u0CAC\u0CB9\u0CC1\u0CA4\u0CC7\u0C95 \u0C86\u0CAF\u0CCD\u0CA4\u0CC1. \u0C92\u0C82\u0CA6\u0CC1 \u0CAE\u0CC1\u0C96\u0CCD\u0CAF step \u0C87\u0CA8\u0CCD\u0CA8\u0CC2 \u0CAC\u0CBE\u0C95\u0CBF \u0C87\u0CA6\u0CC6. \u0CAA\u0CC2\u0CB0\u0CCD\u0CA4\u0CBF approach \u0CAE\u0CA4\u0CCD\u0CA4\u0CCA\u0CAE\u0CCD\u0CAE\u0CC6 \u0CB9\u0CC7\u0CB3\u0CCD\u0CA4\u0CC0\u0CB0\u0CBE?",
    shareProblem: "\u0CA8\u0CC0\u0CB5\u0CC1 \u0CAF\u0CBE\u0CB5 problem solve \u0CAE\u0CBE\u0CA1\u0CCD\u0CA4\u0CBF\u0CA6\u0CCD\u0CA6\u0CC0\u0CB0\u0CBF? \u0CAE\u0CCA\u0CA6\u0CB2\u0CC1 problem statement \u0CB9\u0CC7\u0CB3\u0CBF, \u0C86\u0CAE\u0CC7\u0CB2\u0CC6 \u0CA8\u0CBE\u0CA8\u0CC1 \u0CB8\u0CB9\u0CBE\u0CAF \u0CAE\u0CBE\u0CA1\u0CCD\u0CA4\u0CC0\u0CA8\u0CBF."
  };
  var UI_BENGALI = {
    greeting: "Problem \u09AC\u09C1\u099D\u09B2\u09C7? \u09A4\u09CB\u09AE\u09BE\u09B0 approach \u09AC\u09B2\u09CB, \u09AF\u09C7\u09AE\u09A8 \u09AC\u09A8\u09CD\u09A7\u09C1\u0995\u09C7 \u09AC\u09B2\u09A4\u09C7\u0964 Bengali, English, mix - \u09B8\u09AC \u099A\u09B2\u09AC\u09C7\u0964",
    restated: "\u0986\u09AE\u09BF \u098F\u099F\u09BE \u09AC\u09C1\u099D\u09B2\u09BE\u09AE",
    confirmAsk: '\u09A0\u09BF\u0995 \u0986\u099B\u09C7? "\u09B9\u09CD\u09AF\u09BE\u0981" \u09AC\u09BE "\u09A8\u09BE" \u09AC\u09B2\u09CB\u0964',
    confirmYes: "\u09B9\u09CD\u09AF\u09BE\u0981, \u09A0\u09BF\u0995 \u0986\u099B\u09C7",
    confirmNo: "\u09A8\u09BE, \u09A0\u09BF\u0995 \u0995\u09B0\u09CB",
    whichPart: "\u0995\u09CB\u09A8 part \u09AD\u09C1\u09B2? \u09B6\u09C1\u09A7\u09C1 \u09B8\u09C7\u099F\u09BE \u09AC\u09B2\u09CB\u0964",
    interviewTitle: "Interview-\u098F \u098F\u09AD\u09BE\u09AC\u09C7 \u09AC\u09B2\u09CB",
    nowYou: "\u09A6\u09BE\u09B0\u09C1\u09A3\u0964 \u098F\u0996\u09A8 \u09B6\u09CB\u09A8\u09CB, \u09A4\u09BE\u09B0\u09AA\u09B0 English-\u098F \u098F\u09AD\u09BE\u09AC\u09C7 \u09AC\u09B2\u09CB\u0964",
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
    holdLonger: "\u098F\u099F\u09BE \u0996\u09C1\u09AC \u099B\u09CB\u099F \u099B\u09BF\u09B2\u0964 \u0986\u09B0\u09C7\u0995\u099F\u09C1 \u09AC\u09B2\u09CB\u0964",
    notHeard: "\u0995\u09BF\u099B\u09C1 \u09B6\u09C1\u09A8\u09A4\u09C7 \u09AA\u09BE\u0987\u09A8\u09BF\u0964 \u098F\u0995\u099F\u09C1 \u0995\u09BE\u099B\u09C7 \u098F\u09B8\u09CB \u0986\u09B0 \u098F\u0995\u099F\u09C1 \u099C\u09CB\u09B0\u09C7 \u09AC\u09B2\u09CB\u0964",
    micDenied: "Mic permission \u09A6\u09B0\u0995\u09BE\u09B0\u0964 Browser-\u098F allow \u0995\u09B0\u09CB\u0964",
    sttFallback: "\u09AD\u09BE\u09B2\u09CB transcription \u098F\u0996\u09A8 \u0995\u09BE\u099C \u0995\u09B0\u099B\u09C7 \u09A8\u09BE, browser-\u098F\u09B0\u099F\u09BE \u09AC\u09CD\u09AF\u09AC\u09B9\u09BE\u09B0 \u0995\u09B0\u099B\u09BF\u0964",
    editorMissing: "LeetCode editor \u09AA\u09BE\u0993\u09AF\u09BC\u09BE \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF, pseudocode editor-\u098F \u09AF\u09BE\u09AF\u09BC\u09A8\u09BF\u0964",
    busy: "\u098F\u0996\u09A8 \u0985\u09A8\u09C7\u0995 students practice \u0995\u09B0\u099B\u09C7\u0964 \u09A6\u09AF\u09BC\u09BE \u0995\u09B0\u09C7 \u098F\u0995 \u09AE\u09BF\u09A8\u09BF\u099F \u09AA\u09B0\u09C7 \u0986\u09AC\u09BE\u09B0 try \u0995\u09B0\u09CB\u0964",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u09B6\u09C7\u09B7! \u098F\u0996\u09A8 \u098F\u0995-\u098F\u0995 step \u0995\u09B0\u09C7 \u09A8\u09BF\u099C\u09C7 code \u09B2\u09C7\u0996\u09CB\u0964 \u09A8\u09A4\u09C1\u09A8 approach try \u0995\u09B0\u09A4\u09C7 \u099A\u09BE\u0993? \u09AF\u0996\u09A8 \u0996\u09C1\u09B6\u09BF \u09A8\u09A4\u09C1\u09A8 \u0995\u09B0\u09C7 \u09B6\u09C1\u09B0\u09C1 \u0995\u09B0\u09A4\u09C7 \u09AA\u09BE\u09B0\u09CB\u0964",
    roman: "Roman",
    native: "\u09AC\u09BE\u0982\u09B2\u09BE",
    script: "Script",
    tryAgain: "\u09A0\u09BF\u0995 \u0986\u099B\u09C7, \u0986\u09AC\u09BE\u09B0 try \u0995\u09B0\u09BF\u0964",
    gapFallback: "\u09AA\u09CD\u09B0\u09BE\u09AF\u09BC \u09B9\u09AF\u09BC\u09C7 \u0997\u09C7\u099B\u09C7\u0964 \u098F\u0995\u099F\u09BE \u099C\u09B0\u09C1\u09B0\u09BF step \u098F\u0996\u09A8\u0993 \u09AC\u09BE\u0995\u09BF \u0986\u099B\u09C7\u0964 \u09AA\u09C1\u09B0\u09CB approach \u0986\u09B0\u09C7\u0995\u09AC\u09BE\u09B0 \u09AC\u09B2\u09AC\u09C7?",
    shareProblem: "\u09A4\u09C1\u09AE\u09BF \u0995\u09CB\u09A8 problem solve \u0995\u09B0\u099B? \u0986\u0997\u09C7 problem statement \u09AC\u09B2\u09CB, \u09A4\u09BE\u09B0\u09AA\u09B0 \u0986\u09AE\u09BF \u09B8\u09BE\u09B9\u09BE\u09AF\u09CD\u09AF \u0995\u09B0\u09AC\u0964"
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
      confirmAsk: 'Barobar aahe ka? "Ho" kinva "nahi" sanga.',
      confirmYes: "Ho, barobar aahe",
      confirmNo: "Nahi, badlaycha aahe",
      whichPart: "Konta bhaag chukicha aahe? Toch sanga.",
      interviewTitle: "Interview madhye asa sanga",
      nowYou: "Chhan. Aata aika, mag English madhye asa sanga.",
      hintTitle: "Hint",
      askHint: "Hint dya",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Aiktoy\u2026",
      speaking: "Boltoy\u2026",
      thinking: "Vichar kartoy\u2026",
      listen: "\u{1F50A} Aika",
      voiceLoading: "Aawaj tayar kartoy\u2026",
      startOver: "Start over",
      holdLonger: "He khup chhota hota. Thoda ajun bola.",
      notHeard: "Kahi aikoo aala nahi. Jawal ya ani jorat bola.",
      micDenied: "Mic permission hava aahe. Browser madhye allow kara.",
      sttFallback: "Changli transcription aata kaam karat nahi, browser chi vaaprtoy.",
      editorMissing: "LeetCode cha editor sapadla nahi, tyamule pseudocode editor madhye gela nahi.",
      busy: "Aata khup students practice karat aahet. Krupaya ek minitane parat try kara.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation jhala! Aata ek-ek step swataha code liha. Navin approach try karaycha aahe? Kevhahi navyane suru karu shakta.",
      roman: "Roman",
      native: "Marathi",
      script: "Script",
      tryAgain: "Theek aahe, punha try karuya.",
      gapFallback: "Javalpas jhala. Ek mahattvacha step ajun rahila aahe. Purn approach punha ekda sangal ka?",
      shareProblem: "Tumhi konta problem sodvat aahat? Aadhi problem statement sanga, mag mi madat karto."
    },
    tamil: {
      greeting: "Problem purindhatha? Ungal approach sollungal, nanbanidam solvadhu pola. Tamil, English, mix - ellam sari thaan.",
      restated: "Naan idhai purindhukondaen",
      confirmAsk: '"Sariya?" "Aama" allathu "Illa" sollungal.',
      confirmYes: "Aama, sari thaan",
      confirmNo: "Illa, saripannungal",
      whichPart: "Endha part thappu? Adhai mattum sollungal.",
      interviewTitle: "Interview-la ippadi sollungal",
      nowYou: "Nalladhu. Ippodhu kelungal, piragu English-la ippadi sollungal.",
      hintTitle: "Hint",
      askHint: "Hint kodungal",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Kekkuren\u2026",
      speaking: "Pesuren\u2026",
      thinking: "Yosikkuren\u2026",
      listen: "\u{1F50A} Kelungal",
      voiceLoading: "Voice thayar panren\u2026",
      startOver: "Start over",
      holdLonger: "Idhu romba chinnadhu. Innum konjam pesungal.",
      notHeard: "Onnum kekkala. Konjam nerungi, konjam urakka pesungal.",
      micDenied: "Mic permission venum. Browser-la allow pannungal.",
      sttFallback: "Better transcription ippodhu velai seyyala, browser-ai use panren.",
      editorMissing: "LeetCode editor kidaikkala, pseudocode editor-la pogala.",
      busy: "Ippo niraiya students practice panraanga. Thayavuseidhu oru nimisham kazhichu marubadi try pannunga.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation mudinjadhu! Ippodhu ovvoru step-aa neengale code ezhudhungal. Vera approach try pannanuma? Eppo venumnaalum pudhusa aarambikkalam.",
      roman: "Roman",
      native: "Tamil",
      script: "Script",
      tryAgain: "Sari, marubadi try pannalaam.",
      gapFallback: "Kittathatta vandhuteenga. Oru mukkiyamaana step innum vidupattirukku. Muzhu approach-ai marubadi solla mudiyuma?",
      shareProblem: "Neengal endha problem solve panreenga? Mudhalla problem statement sollungal, apuram naan udhavi panren."
    },
    telugu: {
      greeting: "Problem artham aindaa? Mee approach cheppandi, snehithudiki cheppinattu. Telugu, English, mix - anni okay.",
      restated: "Nenu idi artham chesukunnanu",
      confirmAsk: '"Sarigga undaa?" "Avunu" leda "ledu" cheppandi.',
      confirmYes: "Avunu, sarigga undi",
      confirmNo: "Ledu, maarchandi",
      whichPart: "E part tappu? Adi matrame cheppandi.",
      interviewTitle: "Interview lo ilaa cheppandi",
      nowYou: "Baagundi. Ippudu vinandi, tarvata English lo ilaa cheppandi.",
      hintTitle: "Hint",
      askHint: "Hint ivvandi",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Vintunnaanu\u2026",
      speaking: "Maatladutunnaanu\u2026",
      thinking: "Aalochistunnaanu\u2026",
      listen: "\u{1F50A} Vinandi",
      voiceLoading: "Voice tayaaru chestunnaanu\u2026",
      startOver: "Start over",
      holdLonger: "Idi chaala chinnadi. Inkoncham cheppandi.",
      notHeard: "Emee vinabadaledu. Konchem daggaraga vachchi, konchem gattiga maatladandi.",
      micDenied: "Mic permission kaavali. Browser lo allow cheyandi.",
      sttFallback: "Manchi transcription ippudu pani cheyadam ledu, browser dhi use chestunnaanu.",
      editorMissing: "LeetCode editor kanapadaledu, pseudocode editor lo vellaledu.",
      busy: "Ippudu chaala mandi students practice chestunnaaru. Dayachesi oka nimisham tarvata malli try cheyandi.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation ayindi! Ippudu okkko step chesukuntu meere code raayandi. Kotta approach try cheyaalaa? Eppudaina kottagaa modalupettavachchu.",
      roman: "Roman",
      native: "Telugu",
      script: "Script",
      tryAgain: "Sare, malli try cheddaam.",
      gapFallback: "Daadaapu vachchesindi. Oka mukhyamaina step inka migili undi. Mottam approach malli okasaari cheppagalaraa?",
      shareProblem: "Meeru ye problem solve chestunnaaru? Mundu problem statement cheppandi, tarvata nenu sahaayam chestaanu."
    },
    kannada: {
      greeting: "Problem artha aayitaa? Nimma approach heli, snehitanige helodante. Kannada, English, mix - ellaa aagutte.",
      restated: "Naanu idannu artha maadikonde",
      confirmAsk: '"Sariyaagideyaa?" "Houdu" athava "illa" heli.',
      confirmYes: "Houdu, sariyaagide",
      confirmNo: "Illa, badalaayisi",
      whichPart: "Yaava part tappide? Adannu maatra heli.",
      interviewTitle: "Interview nalli hige heli",
      nowYou: "Chennaagide. Eega keli, nantara English nalli hige heli.",
      hintTitle: "Hint",
      askHint: "Hint kodi",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Keluttiddene\u2026",
      speaking: "Maataaduttiddene\u2026",
      thinking: "Yochisuttiddene\u2026",
      listen: "\u{1F50A} Keli",
      voiceLoading: "Voice tayaarisuttiddene\u2026",
      startOver: "Start over",
      holdLonger: "Idu tumba chikkadaagittu. Innashtu heli.",
      notHeard: "Eno kelalilla. Swalpa hattira bandu, swalpa jooraagi maataadi.",
      micDenied: "Mic permission beku. Browser nalli allow maadi.",
      sttFallback: "Uttama transcription eega kelasa maaduttilla, browser dannu balasuttiddene.",
      editorMissing: "LeetCode editor sigalilla, pseudocode editor ge hogalilla.",
      busy: "Eega tumba students practice maadtiddaare. Dayavittu ondu nimisha aadmele matte try maadi.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation mugiyitu! Eega ondondu step maaduttaa neeve code bareyiri. Hosa approach try maadabekaa? Yaavaaga bekaadaroo hosadaagi shuru maadabahudu.",
      roman: "Roman",
      native: "Kannada",
      script: "Script",
      tryAgain: "Sari, matte try maadona.",
      gapFallback: "Bahuteka aayitu. Ondu mukhya step innu baaki ide. Purti approach mattomme helteeraa?",
      shareProblem: "Neevu yaava problem solve maadtiddeeri? Modalu problem statement heli, aamele naanu sahaaya maadteeni."
    },
    bengali: {
      greeting: "Problem bujhle? Tomar approach bolo, jemon bondhuke bolte. Bengali, English, mix - sob cholbe.",
      restated: "Ami eta bujhlam",
      confirmAsk: '"Thik ache?" "Hyan" ba "na" bolo.',
      confirmYes: "Hyan, thik ache",
      confirmNo: "Na, thik koro",
      whichPart: "Kon part bhul? Shudhu seta bolo.",
      interviewTitle: "Interview-e ebhabe bolo",
      nowYou: "Darun. Ekhon shono, tarpor English-e ebhabe bolo.",
      hintTitle: "Hint",
      askHint: "Hint dao",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Shunchhi\u2026",
      speaking: "Bolchhi\u2026",
      thinking: "Bhabchhi\u2026",
      listen: "\u{1F50A} Shono",
      voiceLoading: "Voice toiri korchhi\u2026",
      startOver: "Start over",
      holdLonger: "Eta khub chhoto chhilo. Arektu bolo.",
      notHeard: "Kichhu shunte pai ni. Ektu kachhe esho ar ektu jore bolo.",
      micDenied: "Mic permission dorkar. Browser-e allow koro.",
      sttFallback: "Bhalo transcription ekhon kaj korchhe na, browser-er ta byabohar korchhi.",
      editorMissing: "LeetCode editor paoa jayni, pseudocode editor-e jayni.",
      busy: "Ekhon onek students practice korchhe. Doya kore ek minute pore abar try koro.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation shesh! Ekhon ek-ek step kore nije code likho. Notun approach try korte chao? Jokhon khushi notun kore shuru korte paro.",
      roman: "Roman",
      native: "Bengali",
      script: "Script",
      tryAgain: "Thik ache, abar try kori.",
      gapFallback: "Prai hoye geche. Ekta joruri step ekhono baki ache. Puro approach arekbar bolbe?",
      shareProblem: "Tumi kon problem solve korchho? Age problem statement bolo, tarpor ami sahajyo korbo."
    }
  };
  var uiFor = (l, s = DEFAULT_SCRIPT) => (s === "roman" ? UI_ROMAN[l] : UI_NATIVE[l]) ?? UI_EN;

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
  var freshState = (language, problem, handsFree2 = true, script = DEFAULT_SCRIPT) => ({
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
    handsFree: handsFree2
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
    let savedScript = null;
    try {
      saved = localStorage.getItem(LANGUAGE_KEY);
      savedHandsFree = localStorage.getItem(HANDS_FREE_KEY);
      savedScript = localStorage.getItem(SCRIPT_KEY);
    } catch {
    }
    let script = isScript(savedScript) ? savedScript : DEFAULT_SCRIPT;
    let problem = host2.problem?.();
    let state = freshState(isLanguage(saved) ? saved : DEFAULT_LANGUAGE, problem, savedHandsFree !== "false", script);
    let turns = [];
    let questionsAsked = 0;
    let hintsGiven = 0;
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
    const native = () => uiFor(state.language, "native");
    const line = (k) => ({ text: state.ui[k], say: native()[k] });
    let early = [];
    const flat = (t) => t.replace(/\s+/g, " ").trim();
    const add = (c) => {
      set({ cards: [...state.cards, c] });
      if (!(state.handsFree && looping && c.who === "nischay")) return;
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
      reset(l);
    }
    function setScript(s) {
      if (!isScript(s)) return;
      try {
        localStorage.setItem(SCRIPT_KEY, s);
      } catch {
      }
      script = s;
      reset(state.language);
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
    let stop2 = new AbortController();
    const inFlight = /* @__PURE__ */ new Map();
    const canStream = !!host2.api.speakStream && typeof MediaSource !== "undefined" && MediaSource.isTypeSupported("audio/mpeg");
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
      stop2.abort();
      stop2 = new AbortController();
      for (const [key, p] of inFlight) if (voices.get(key) === p) voices.delete(key);
      inFlight.clear();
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
      else if (queue.length === 1) voice(queue[0]);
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
      const loaded = () => state.voiceLoading === v.text && set({ voiceLoading: null });
      const start = (src) => {
        loaded();
        player.src = src;
        player.onended = done;
        player.play().catch(() => id === sayId && browserSay(v.text, v.language, done));
        if (queue[0]) voice(queue[0]);
      };
      let streaming = false;
      set({ voiceLoading: v.text });
      const url = await voice(v, (src) => id === sayId && (streaming = true, start(src)));
      loaded();
      if (id !== sayId || streaming) return;
      if (!url) return browserSay(v.text, v.language, done);
      start(url);
    }
    function voice(v, play) {
      const key = `${v.language}:${v.text}`;
      if (voices.has(key)) return voices.get(key);
      const { signal } = stop2;
      const p = (canStream ? host2.api.speakStream(v.text, v.language, signal).then((r) => r && streamed(r, signal, play)) : host2.api.speak(v.text, v.language)).then((b) => b?.size ? URL.createObjectURL(b) : null).catch(() => null).then((url) => {
        if (!url && voices.get(key) === p) voices.delete(key);
        if (inFlight.get(key) === p) inFlight.delete(key);
        return url;
      });
      voices.set(key, p);
      if (canStream) inFlight.set(key, p);
      return p;
    }
    async function coach(body) {
      set({ busy: true });
      early = [];
      try {
        const r = await host2.api.coach({ ...body, problem, language: state.language, script: state.script }, (text) => {
          if (!text || !(state.handsFree && looping)) return;
          early.push(text);
          enqueue(text, state.language);
        });
        if (r.status === 429) {
          add({ who: "nischay", ...line("busy") });
          return null;
        }
        if (!r.ok) throw new Error(r.data?.error || `HTTP ${r.status}`);
        return r.data;
      } catch (e) {
        if (early.length) hush();
        early = [];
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
        questions_asked: questionsAsked,
        hints_given: hintsGiven
      });
      if (!u) return;
      const answer = u.move === "confirmed" || u.move === "rejected";
      if (answer && !(state.phase === "confirm" && understood)) return set({ phase: "explain" });
      if (u.move === "confirmed") return accept();
      if (u.move === "rejected") return reject();
      if (!u.message?.trim()) return set({ phase: "explain" });
      const reply = (title) => ({ who: "nischay", title, text: u.display ?? u.message, say: u.message });
      if (u.move === "share_problem") {
        add(reply());
        return set({ phase: "explain" });
      }
      if (u.move === "question") {
        questionsAsked++;
        turns.push(`Nischay (question): ${u.message}`);
        add(reply());
        return set({ phase: "gap" });
      }
      if (u.move === "hint") {
        hintsGiven++;
        turns.push(`Nischay (hint): ${u.message}`);
        add(reply(state.ui.hintTitle));
        return set({ phase: state.phase === "gap" ? "gap" : "explain" });
      }
      understood = u;
      turns.push(`Nischay (restatement): ${u.message}`);
      add(reply(state.ui.restated));
      set({ phase: "confirm" });
    }
    function accept() {
      if (!understood) return;
      writePseudocode(understood.pseudocode);
      attempts = 0;
      add({ who: "nischay", title: state.ui.interviewTitle, ...line("nowYou"), extra: { text: understood.interview, english: true } });
      set({ phase: "repeat" });
    }
    const reject = () => add({ who: "nischay", ...line("whichPart") });
    async function hear(text, display) {
      add({ who: "you", text: display ?? text });
      if (state.phase === "explain") {
        if (turns.length === 0) {
          problem = host2.problem();
          questionsAsked = 0;
          hintsGiven = 0;
        }
        turns.push(`Student: ${text}`);
        return understand();
      }
      if (state.phase === "gap") {
        turns.push(`Student: ${text}`);
        return understand();
      }
      if (state.phase === "confirm") {
        turns.push(`Student (reply to restatement): ${text}`);
        return understand();
      }
      if (state.phase === "done") return add({ who: "nischay", ...line("done") });
      const s = await coach({ step: "score", transcript: text, reference: understood?.interview });
      if (!s) return;
      if (!s.attempt) return add({ who: "nischay", ...line("nowYou") });
      attempts++;
      const over = s.score >= PASS_SCORE || attempts >= MAX_ATTEMPTS;
      add({ who: "nischay", title: `Score: ${s.score}/5`, text: [s.strength, s.improve, over ? UI_EN.done : UI_EN.tryAgain].join("\n\n"), english: true });
      if (over) set({ phase: "done" });
    }
    let warnedFallback = false;
    const sttCall = (blob, seconds) => host2.api.transcribe(blob, state.language, seconds, state.script);
    async function transcribe(blob, seconds, call) {
      set({ busy: true });
      try {
        const r = await (call ?? sttCall(blob, seconds));
        if (r.status === 502) {
          console.warn("Transcription failed:", r.data?.error);
          if (!warnedFallback) add({ who: "nischay", ...line("sttFallback") });
          warnedFallback = true;
        }
        const text = r.ok ? r.data?.transcript?.trim() : "";
        return text ? { text, display: r.data?.display?.trim() || void 0 } : null;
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
          chime();
          mic2?.stop();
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
        const sarvam = worthSending ? await transcribe(rec.blob, rec.seconds, early2 ?? void 0) : null;
        const text = sarvam?.text ?? heard.trim();
        if (myEpoch !== epoch) return;
        if (text) await hear(text, sarvam?.display);
        else if (denied) return add({ who: "error", text: state.ui.micDenied });
        else if (tap) return add({ who: "nischay", ...line("holdLonger") });
        else add({ who: "nischay", ...line("notHeard") });
        if (myEpoch === epoch) resume();
      });
    }
    function reset(language) {
      stopLoop();
      turns = [];
      questionsAsked = 0;
      hintsGiven = 0;
      attempts = 0;
      understood = null;
      problem = host2.problem?.();
      set(freshState(language, problem, state.handsFree, script));
    }
    function askHint() {
      if (state.phase !== "gap" || state.busy) return;
      dropClip();
      const e = epoch;
      hear(native().askHint, state.ui.askHint).then(() => e === epoch && resume());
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
      say,
      askHint,
      setLanguage,
      setScript,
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
    transcribe: async (audio, language, seconds, script) => send({ type: "transcribe", audio: await toDataUrl(audio), language, seconds, script }),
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
    .actions button, .speak { background: #1f1f1d; border-color: #34332f; }
  }
</style>
<section class="panel" aria-label="Nischay voice coach">
  <header><strong>Nischay</strong><select id="language" aria-label="Language"></select><select id="script"></select>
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
  var scriptSelect = $("#script");
  scriptSelect.append(...["native", "roman"].map((value) => Object.assign(document.createElement("option"), { value })));
  scriptSelect.onchange = () => session.setScript(scriptSelect.value);
  var handsFree = $("#hands-free");
  handsFree.onchange = () => session.setHandsFree(handsFree.checked);
  function cardEl(c, s) {
    const el = document.createElement("div");
    el.className = `card ${c.who}`;
    if (c.title) el.append(Object.assign(document.createElement("h3"), { textContent: c.title }));
    el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
    if (c.speak) el.append(listen(c.say ?? c.text, s, c.english));
    if (c.extra) el.append(Object.assign(document.createElement("p"), { textContent: c.extra.text }), listen(c.extra.text, s, true));
    return el;
  }
  function listen(text, s, english) {
    const loading = s.voiceLoading === text;
    const b = button(loading ? s.ui.voiceLoading : s.ui.listen, () => session.say(text, english));
    b.className = "speak";
    b.disabled = loading;
    return b;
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
      ...s.phase === "gap" && !s.busy ? [button(s.ui.askHint, session.askHint)] : []
    );
    languageSelect.value = s.language;
    scriptSelect.hidden = s.language === "english";
    scriptSelect.setAttribute("aria-label", s.ui.script);
    for (const o of scriptSelect.options) o.textContent = s.ui[o.value];
    scriptSelect.value = s.script;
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
  var session = createSession({
    api,
    problem: readProblem,
    writePseudocode: (steps, title) => window.postMessage({ nischay: "pseudocode", steps, title }, "*"),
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
