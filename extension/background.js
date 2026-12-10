(() => {
  // lib/languages.ts
  var DEFAULT_LANGUAGE = "english";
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
    tamil: {
      greeting: "Problem purinthathaa? Tamara approach sollundaru, nikatanidam solvadhu pol. Tamil, English, mix - ellaam sarithaan.",
      restated: "Naan idhee samajhhithaen",
      confirmAsk: 'Sariya? "Ama" athava "illa" solliri.',
      confirmYes: "Aamaa, sarithaan",
      confirmNo: "Illa, saripannundi",
      whichPart: "Entha part thappu? Athaan mattum sollunga.",
      interviewTitle: "Interview-la intha paadi koorladhu",
      nowYou: "Good. Ibunu kelungan, pachhapadi English-la ippadi koorundu.",
      hintTitle: "Hint",
      askHint: "Hint donga",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Kekkuren\u2026",
      speaking: "Pesu\u2026",
      thinking: "Yoshikuno\u2026",
      listen: "\u{1F50A} Kelunggang",
      voiceLoading: "Voice taiyar panchu\u2026",
      startOver: "Start over",
      holdLonger: "Eha khub chhota. Inum koncham baaluungal.",
      notHeard: "Onnu kekela. Kanchchcham nerungi, kanchchcham urakka pesungal.",
      micDenied: "Mic permission venum. Browser-la allow pannungal.",
      sttFallback: '"Better transcription" ippoal kaammai seyyala, browser-i use panren.',
      editorMissing: "LeetCode editor sampaadhila, pseudocode editor-la pogala.",
      busy: "Ippo nirachcha students practice panraanga. Dayavu seithu oru nimisham kalichu punarpadi try pannunga.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation mugnthedu! Ibunu prathi step-aa neenale code likhhun. Vera approach try pannumma? Eppo vennumaLum pudhusaa aarambhikkalaam.",
      roman: "Roman",
      native: "Tamil",
      script: "Script",
      tryAgain: "Sari, punarapadi try pannalaam.",
      gapFallback: "Kitabat aagi\u1E6D\u1E6D\u012Bnga. Oru mukkiyamaana step inkondu vidupattirukku. Muul approach-i manjaribadi kahiyaa paaralaam?",
      shareProblem: "Tumi konte problem solve pannreenga? Mudhalla problem statement sollundaru, appuram naan sahaayi panren."
    },
    telugu: {
      greeting: "Problem arthaamai-daa? Mee approach kaahindi, snehabandhu-ku cheppinattu. Telugu, English, mix - aanni okay.",
      restated: '"Naanu idi arthamgaondaanu."',
      confirmAsk: 'Sarigaa undaa? "Avunu" athava "nahi" kahandi.',
      confirmYes: '"Avunu, sariyaagi undi"',
      confirmNo: "Nahi, badlavo",
      whichPart: "Ae part thoda? Adi matra kahi.",
      interviewTitle: "Interview-la intha kaahndi",
      nowYou: "Bagaangi. Eppudu vinandi, tharvatha English-lo ilaa cheppandi.",
      hintTitle: "Hint",
      askHint: "Hint deu\u1E47i",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Vintunnaanu\u2026",
      speaking: "Mangalistunnaanu\u2026",
      thinking: "Alochchhichu\u2026",
      listen: "\u{1F50A} Vinndi",
      voiceLoading: "Voice taiyaar karutthi\u2026",
      startOver: "Start over",
      holdLonger: "Eha bahuta chhota. Inkoncha kaahindi.",
      notHeard: "Aeme vinaahi. Koncha naghbhajan aaithi, koncha ghosha kahi.",
      micDenied: "Mic permission kaavali. Browser-la allow karo.",
      sttFallback: "Munch transcription ekhon paani kariba nahi, browser di use karuchi.",
      editorMissing: "LeetCode editor kaanapadale, pseudocode editor-la jaaynilla.",
      busy: "Ibba\u1E0Da bahuta mandi students practice karuchanti. Dayachesee oka nimishaanantar phiram try kara.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation hoai! Ibba okko step chesukuntoo meere code raayandi. Kotha approach try karayala? Eppo-kk-e-naa khubsura modalu-petta-k-ala-du.",
      roman: "Roman",
      native: "Telugu",
      script: "Script",
      tryAgain: "Sare, malli try cheddaam.",
      gapFallback: "Daadaapu vacheesindi. Okka mukhya step inkaa lefti undi. Mottham approach punarumbam oru baaru kettaalu kelugalara?",
      shareProblem: "Tumi ae problem solve karuchhte? Mundhu problem statement kelandi, tarvatha nenu sahaayam chesthaanu."
    },
    kannada: {
      greeting: "Problem arthavaayita? Nimma approach heli, mitranige heliyante. Kannada, English, mix - ella aagutte.",
      restated: '"Naanu idheen artha maadikon\u1E0De',
      confirmAsk: 'Saregaideya? "Howdu" athava "illa" kahi.',
      confirmYes: "Howdu, sariyagide",
      confirmNo: "Illa, badalisi",
      whichPart: "Yaav part thappe? Adhuni matra kahi.",
      interviewTitle: "Interview-e eige heli",
      nowYou: "Chennaga. Eega keli, nantara English-la eehene heli.",
      hintTitle: "Hint",
      askHint: "Hint kodi",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Keluttidene\u2026",
      speaking: "Maataduttene\u2026",
      thinking: "Yochhautheen\u2026",
      listen: "\u{1F50A} Kini",
      voiceLoading: "Voice tayaru kuntunne\u2026",
      startOver: "Start over",
      holdLonger: "Idu bahuta chotchaagittu. Innashtu kahi.",
      notHeard: "Enu kelilla. Swalpa najik aavelun, thoda joraa hari.",
      micDenied: "Mic permission beku. Browser-e allow kari.",
      sttFallback: "Uttama transcription eeg kaammaa maaduttilla, browser dannu upayogisuttene.",
      editorMissing: "LeetCode editor sigililla, pseudocode editor-ge hogililla.",
      busy: "Eega bahuta students practice maadtiddaare. Dayavittu ondu nimisha aadmelee thee try maadi.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation mugiyitu! Eega ondekondu step maadutta neeve code likhhiri. Hosa approach try maadbeka? Yaavaaga bekaadaru hosadagi shuru karibahudu.",
      roman: "Roman",
      native: "Kannada",
      script: "Script",
      tryAgain: "Sari, thele try karana.",
      gapFallback: "Bahuteka aayu. Ek main paathya step ajun baaki chhe. Poorti approach punaadine kahteera?",
      shareProblem: "Tum aa problem solve maadtiddeeri? Modalu problem statement heli, aamele naanu sahaaya maadtini."
    },
    marathi: {
      greeting: "Problem samajla? Tumacha approach sanga, jasa mitrala sangata. Marathi, English, mix - sagla chalel.",
      restated: "Mala he samajla",
      confirmAsk: 'Thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda thoda th "Ho" athva "nahi" sanga.',
      confirmYes: "Ho, thik chhe",
      confirmNo: "Nahi, badlayacha ahe",
      whichPart: "Konata bhaga gairahuka chhe? Toch sanga.",
      interviewTitle: "Interview-madhye asa sanga",
      nowYou: "Chhan. Aata aika, mag English-madhye ase sanga.",
      hintTitle: "Hint",
      askHint: "Hint dya",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Aikatoy\u2026",
      speaking: "Boltoy\u2026",
      thinking: "Vichar kartoy\u2026",
      listen: "\u{1F50A} Eka",
      voiceLoading: "Aavaaj taiyar kartoy\u2026",
      startOver: "Start over",
      holdLonger: "He khub chhota hota. Thoda ajun bola.",
      notHeard: "Kahi aiku aala nahi. Jawal ya ani jordaar bola.",
      micDenied: "Mic permission hav ahe. Browser-madhye allow kara.",
      sttFallback: "Changli transcription atta kaam karat nahi, browser chi vapartoy.",
      editorMissing: "LeetCode cha editor sapadla nahi, tyamule pseudocode editor madhye gela nahi.",
      busy: "Atta khub students practice karat ahet. Kripya ek minitane paryant try kara.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation zala! Aata ek-ek step swatah code likhe. Naya approach try karaycha ahe? Kevahi navneeti shuru karu shakta.",
      roman: "Roman",
      native: "Marathi",
      script: "Script",
      tryAgain: "Theek ahe, punha try karuya.",
      gapFallback: "Jawalapas zala. Ek mahatwacha step ajun rahila ahe. Purn approach punha ekda sangal ka?",
      shareProblem: "Tumhi konata problem sodavat ahat? Adhi problem statement sanga, mag mi madad karto."
    },
    bengali: {
      greeting: "Problem janle? Tumara approach bolo, jemon bondhukhe bolte. Bengali, English, mix - sab cholbe.",
      restated: "Maine eh samajhla",
      confirmAsk: 'Thik chhe? "Haan" ba "na" bolo.',
      confirmYes: "Haan, thik chhe",
      confirmNo: "Na, thik karo",
      whichPart: "Kon part vul? Shudhu satta bolo.",
      interviewTitle: "Interview-e evabe bolo",
      nowYou: "Darun. Ekhon shono, tarpor English-eee vabe bolo.",
      hintTitle: "Hint",
      askHint: "Hint dao",
      hold: "Hold to speak",
      holdSpace: "or hold Space",
      handsFree: "Hands-free",
      tap: "Tap to talk",
      tapSpace: "or press Space",
      listening: "Shunchi\u2026",
      speaking: "Balkhi\u2026",
      thinking: "Bhabchhi\u2026",
      listen: "\u{1F50A} Shono",
      voiceLoading: "Voice taiyar kar rahi hoon\u2026",
      startOver: "Start over",
      holdLonger: "Eta khub chhota tha. Arekto bolo.",
      notHeard: "Kichhu suniba paaini. Ekto paashe eso aar ekta jore bolo.",
      micDenied: "Mic permission darakar. Browser-e allow karo.",
      sttFallback: "Bhala transcription ekhon kaaj korchhe na, browser-er-ta byabohar korchhi.",
      editorMissing: "LeetCode editor pahela mili nahi, pseudocode editor-e jaaina.",
      busy: "Ekhon onek students practice korchhe. Daya kari ek minute pare punar try karo.",
      stages: ["Approach", "Interview English", "Code"],
      done: "Explanation ses! Ekhon ek-ek step kore nije code likho. Nua approach try karne chaaho? Jibon khushi naya karke shuru karo.",
      roman: "Roman",
      native: "Bangla",
      script: "Script",
      tryAgain: "Thik chhe, punar try karu.",
      gapFallback: "Pray hoye gechhe. Ekta jaruri step haju baki chhe. Puro approach ekbarer bolbe?",
      shareProblem: "Tumi kon problem solve korchho? Age problem statement bolo, tarpor maine sahajyo korbo."
    }
  };
  var uiFor = (l, s = DEFAULT_SCRIPT) => (s === "roman" ? UI_ROMAN[l] : UI_NATIVE[l]) ?? UI_EN;

  // lib/session.ts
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
  var freshState = (language, problem, handsFree = true, script = DEFAULT_SCRIPT) => ({
    cards: [greetingCard(uiFor(language, script), problem)],
    phase: "explain",
    listening: false,
    talking: false,
    speaking: false,
    busy: false,
    voiceLoading: null,
    language,
    ui: uiFor(language, script),
    handsFree
  });
  var initialState = freshState(DEFAULT_LANGUAGE);
  var fetchApi = (base = "", headers = {}) => ({
    async coach(body, onSpeak) {
      const r = await fetch(`${base}/api/coach`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json", Accept: "application/x-ndjson" },
        body: JSON.stringify(body)
      });
      let data = {};
      const take = (line) => {
        try {
          const o = JSON.parse(line);
          if (typeof o?.speak === "string" && Object.keys(o).length === 1) onSpeak?.(o.speak);
          else data = o;
        } catch {
        }
      };
      const reader = r.body?.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (let done = !reader; !done; ) {
        const chunk = await reader.read();
        done = chunk.done;
        const lines = (buf += dec.decode(chunk.value, { stream: !done })).split("\n");
        buf = lines.pop();
        lines.forEach(take);
      }
      take(buf);
      if (r.ok && !Object.keys(data).length) data = { error: "reply cut off" };
      return { ok: r.ok && !data?.error, status: r.status, data };
    },
    async transcribe(audio, language, seconds) {
      const body = new FormData();
      body.append("audio", audio);
      body.append("language", language);
      body.append("seconds", String(seconds));
      const r = await fetch(`${base}/api/transcribe`, { method: "POST", headers, body });
      return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
    },
    async speak(text, language) {
      const r = await fetch(`${base}/api/speak`, {
        method: "POST",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ text, language })
      });
      return r.ok ? r.blob() : null;
    }
  });

  // ../extension/src/background.ts
  var idPromise;
  var installId = () => idPromise ??= (async () => {
    const { installId: installId2 } = await chrome.storage.local.get("installId");
    if (installId2) return installId2;
    const id = crypto.randomUUID();
    await chrome.storage.local.set({ installId: id });
    return id;
  })();
  chrome.runtime.onInstalled.addListener((d) => {
    if (d.reason === "update") {
      chrome.storage.local.remove(["gemini", "sarvam"]);
      chrome.storage.session.clear();
    }
  });
  var toDataUrl = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return `data:${blob.type || "audio/mpeg"};base64,${btoa(s)}`;
  };
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    handle(msg, sender.tab?.id).then(reply, (e) => reply({ ok: false, status: 0, data: { error: String(e) } }));
    return true;
  });
  async function handle(msg, tab) {
    const api = fetchApi("https://nischay-sage.vercel.app", { "X-Nischay-Install": await installId() });
    if (msg.type === "coach")
      return api.coach(msg.body, (text) => tab !== void 0 && chrome.tabs.sendMessage(tab, { type: "coachSpeak", text }).catch(() => {
      }));
    if (msg.type === "transcribe") return api.transcribe(await (await fetch(msg.audio)).blob(), msg.language, msg.seconds);
    if (msg.type === "speak") {
      const blob = await api.speak(msg.text, msg.language);
      return blob ? { ok: true, status: 200, audio: await toDataUrl(blob) } : { ok: false, status: 502 };
    }
    return { ok: false, status: 400, data: { error: `unknown message ${msg.type}` } };
  }
})();
