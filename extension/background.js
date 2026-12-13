(() => {
  // lib/languages.ts
  var DEFAULT_LANGUAGE = "english";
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

  // lib/session.ts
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
  function greetingCard(ui, problem) {
    const title = problem?.title?.trim();
    return title ? { who: "nischay", title: `Problem: ${title}`, text: ui.greeting } : { who: "nischay", text: ui.greeting };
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
    script,
    ui: uiFor(language, script),
    handsFree,
    active: false,
    report: null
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
    async transcribe(audio, language, seconds, script, problemKey) {
      const body = new FormData();
      body.append("audio", audio);
      body.append("language", language);
      body.append("script", script);
      body.append("seconds", String(seconds));
      const h = problemKey ? { ...headers, "X-Nischay-Problem": problemKey } : headers;
      const r = await fetch(`${base}/api/transcribe`, { method: "POST", headers: h, body });
      return { ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) };
    },
    async speak(text, language, problemKey) {
      const h = problemKey ? { ...headers, "X-Nischay-Problem": problemKey, "Content-Type": "application/json" } : { ...headers, "Content-Type": "application/json" };
      const r = await fetch(`${base}/api/speak`, {
        method: "POST",
        headers: h,
        body: JSON.stringify({ text, language })
      });
      return r.ok ? r.blob() : null;
    },
    async speakStream(text, language, signal, problemKey) {
      const h = problemKey ? { ...headers, "X-Nischay-Problem": problemKey, "Content-Type": "application/json" } : { ...headers, "Content-Type": "application/json" };
      const r = await fetch(`${base}/api/speak`, {
        method: "POST",
        headers: h,
        body: JSON.stringify({ text, language, stream: true }),
        signal
      });
      return r.ok ? r : null;
    },
    async loadSession(problemKey) {
      const r = await fetch(`${base}/api/session?problemKey=${encodeURIComponent(problemKey)}`, { headers });
      if (!r.ok) return { ok: false, status: r.status, session: null };
      const d = await r.json().catch(() => null);
      return { ok: true, status: r.status, session: d?.session ?? null };
    },
    async saveSession(problemKey, session) {
      const r = await fetch(`${base}/api/session`, {
        method: "PUT",
        headers: { ...headers, "Content-Type": "application/json" },
        body: JSON.stringify({ problemKey, ...session }),
        keepalive: true
      });
      return { ok: r.ok, status: r.status };
    },
    async deleteSession(problemKey) {
      const r = await fetch(`${base}/api/session?problemKey=${encodeURIComponent(problemKey)}`, {
        method: "DELETE",
        headers,
        keepalive: true
      });
      return { ok: r.ok, status: r.status };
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
  chrome.tabs.onUpdated.addListener((tabId, info) => {
    if (info.status === "loading") chrome.action.setPopup({ tabId, popup: "popup.html" }).catch(() => {
    });
  });
  chrome.action.onClicked.addListener((tab) => {
    if (tab.id !== void 0) chrome.tabs.sendMessage(tab.id, { type: "toggle" }).catch(() => {
    });
  });
  var toDataUrl = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (const b of bytes) s += String.fromCharCode(b);
    return `data:${blob.type || "audio/mpeg"};base64,${btoa(s)}`;
  };
  chrome.runtime.onMessage.addListener((msg, sender, reply) => {
    if (msg?.type === "ready") {
      if (sender.tab?.id !== void 0) chrome.action.setPopup({ tabId: sender.tab.id, popup: "" }).catch(() => {
      });
      reply({ ok: true });
      return false;
    }
    handle(msg, sender.tab?.id).then(reply, (e) => reply({ ok: false, status: 0, data: { error: String(e) } }));
    return true;
  });
  async function handle(msg, tab) {
    const { accessCode } = await chrome.storage.local.get("accessCode");
    if (msg.type === "code") return { ok: true, status: 200, data: { saved: Boolean(accessCode) } };
    if (msg.type === "setCode") {
      const code = typeof msg.code === "string" ? msg.code.trim() : "";
      if (!code) return { ok: false, status: 400, data: { error: "empty code" } };
      const { status } = await fetch(`${"https://nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com"}/api/transcribe`, {
        method: "POST",
        headers: { "X-Nischay-Install": await installId(), "X-Nischay-Code": code }
      });
      if (status === 401 || status === 429 || status >= 500) return { ok: false, status };
      await chrome.storage.local.set({ accessCode: code });
      return { ok: true, status: 200 };
    }
    const api = fetchApi("https://nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com", { "X-Nischay-Install": await installId(), ...accessCode && { "X-Nischay-Code": accessCode } });
    if (msg.type === "coach")
      return api.coach(msg.body, (text) => tab !== void 0 && chrome.tabs.sendMessage(tab, { type: "coachSpeak", text }).catch(() => {
      }));
    if (msg.type === "transcribe")
      return api.transcribe(await (await fetch(msg.audio)).blob(), msg.language, msg.seconds, msg.script, msg.problemKey);
    if (msg.type === "speak") {
      const blob = await api.speak(msg.text, msg.language, msg.problemKey);
      return blob ? { ok: true, status: 200, audio: await toDataUrl(blob) } : { ok: false, status: 502 };
    }
    if (msg.type === "loadSession") {
      const r = await api.loadSession(msg.problemKey);
      return { ok: r.ok, status: r.status, data: r.session ?? null };
    }
    if (msg.type === "saveSession") return api.saveSession(msg.problemKey, msg.session);
    if (msg.type === "deleteSession") return api.deleteSession(msg.problemKey);
    return { ok: false, status: 400, data: { error: `unknown message ${msg.type}` } };
  }
})();
