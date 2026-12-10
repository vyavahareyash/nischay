(() => {
  // lib/languages.ts
  var DEFAULT_LANGUAGE = "english";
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
  var freshState = (language, problem, handsFree = true) => ({
    cards: [greetingCard(uiFor(language), problem)],
    phase: "explain",
    listening: false,
    talking: false,
    speaking: false,
    busy: false,
    voiceLoading: null,
    language,
    ui: uiFor(language),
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
