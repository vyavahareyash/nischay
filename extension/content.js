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
    listening: "Listening\u2026",
    thinking: "Thinking\u2026",
    listen: "\u{1F50A} Listen",
    voiceLoading: "Making the voice\u2026",
    startOver: "Start over",
    holdLonger: "Keep holding the mic while you speak, then let go.",
    notHeard: "I couldn't hear anything. Come a little closer and speak a little louder.",
    micDenied: "I need mic permission. Allow it in the browser.",
    sttFallback: "Better transcription isn't working right now, so I'm using the browser's.",
    editorMissing: "Couldn't find LeetCode's editor, so the pseudocode didn't go into it.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation done! The pseudocode steps are at the very top of the code editor, as comment lines. Now write the code yourself, one step at a time. Want to try another approach? Press Start over."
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
    listening: "Sun raha hoon\u2026",
    thinking: "Soch raha hoon\u2026",
    listen: "\u{1F50A} Suno",
    voiceLoading: "Aawaz bana raha hoon\u2026",
    startOver: "Start over",
    holdLonger: "Mic ko dabake rakho jab tak bol rahe ho, phir chhodo.",
    notHeard: "Kuch sunai nahi diya. Thoda paas aake, thoda zor se bolo.",
    micDenied: "Mic permission chahiye. Browser mein allow karo.",
    sttFallback: "Behtar transcription abhi nahi chal rahi, browser wali use kar raha hoon.",
    editorMissing: "LeetCode ka editor nahi mila, isliye pseudocode editor mein nahi gaya.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation ho gaya! Pseudocode ke steps code editor mein sabse upar, comments ke roop mein hain. Ab ek-ek step karke khud code likho. Naya approach try karna hai? Start over dabao."
  };
  var UI_MARATHI = {
    greeting: "Problem \u0938\u092e\u091c\u0932\u093e? \u0924\u0941\u092e\u091a\u093e approach \u0938\u093e\u0902\u0917\u093e, \u091c\u0938\u0902 \u092e\u093f\u0924\u094d\u0930\u093e\u0932\u093e \u0938\u093e\u0902\u0917\u0924\u093e. Marathi, English, mix - \u0938\u0917\u0933\u0902 \u091a\u093e\u0932\u0947\u0932.",
    restated: "\u092e\u0932\u093e \u0939\u0947 \u0938\u092e\u091c\u0932\u0902",
    confirmAsk: "\u092c\u0930\u094b\u092c\u0930 \u0906\u0939\u0947 \u0915\u093e? \"\u0939\u094b\" \u0915\u093f\u0902\u0935\u093e \"\u0928\u093e\u0939\u0940\" \u0938\u093e\u0902\u0917\u093e.",
    confirmYes: "\u0939\u094b, \u092c\u0930\u094b\u092c\u0930 \u0906\u0939\u0947",
    confirmNo: "\u0928\u093e\u0939\u0940, \u092c\u0926\u0932\u093e\u092f\u091a\u0902 \u0906\u0939\u0947",
    whichPart: "\u0915\u094b\u0923\u0924\u093e \u092d\u093e\u0917 \u091a\u0941\u0915\u0940\u091a\u093e \u0906\u0939\u0947? \u0924\u094b\u091a \u0938\u093e\u0902\u0917\u093e.",
    interviewTitle: "Interview \u092e\u0927\u094d\u092f\u0947 \u0905\u0938\u0902 \u0938\u093e\u0902\u0917\u093e",
    nowYou: "Pseudocode steps \u0906\u0924\u093e code editor \u092e\u0927\u094d\u092f\u0947 \u0938\u0917\u0933\u094d\u092f\u093e\u0924 \u0935\u0930 \u0906\u0939\u0947\u0924. \u0906\u0924\u093e English \u092e\u0927\u094d\u092f\u0947 \u0938\u093e\u0902\u0917\u093e: mic \u0926\u093e\u092c\u093e \u0906\u0923\u093f \u0924\u094b\u091a approach explain \u0915\u0930\u093e.",
    hintTitle: "Hint",
    askHint: "Hint \u0926\u094d\u092f\u093e",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    listening: "\u0910\u0915\u0924\u094b\u092f\u2026",
    thinking: "\u0935\u093f\u091a\u093e\u0930 \u0915\u0930\u0924\u094b\u092f\u2026",
    listen: "\u{1F50A} \u0910\u0915\u093e",
    voiceLoading: "\u0906\u0935\u093e\u091c \u0924\u092f\u093e\u0930 \u0915\u0930\u0924\u094b\u092f\u2026",
    startOver: "Start over",
    holdLonger: "\u092c\u094b\u0932\u0924 \u0905\u0938\u0924\u093e\u0928\u093e mic \u0926\u093e\u092c\u0942\u0928 \u0920\u0947\u0935\u093e, \u092e\u0917 \u0938\u094b\u0921\u093e.",
    notHeard: "\u0915\u093e\u0939\u0940 \u0910\u0915\u0942 \u0906\u0932\u0902 \u0928\u093e\u0939\u0940. \u091c\u0935\u0933 \u092f\u093e \u0906\u0923\u093f \u091c\u094b\u0930\u093e\u0924 \u092c\u094b\u0932\u093e.",
    micDenied: "Mic permission \u0939\u0935\u0902 \u0906\u0939\u0947. Browser \u092e\u0927\u094d\u092f\u0947 allow \u0915\u0930\u093e.",
    sttFallback: "\u091a\u093e\u0902\u0917\u0932\u0940 transcription \u0906\u0924\u094d\u0924\u093e \u0915\u093e\u092e \u0915\u0930\u0924 \u0928\u093e\u0939\u0940, browser \u091a\u0940 \u0935\u093e\u092a\u0930\u0924\u094b\u092f.",
    editorMissing: "LeetCode \u091a\u093e editor \u0938\u093e\u092a\u0921\u0932\u093e \u0928\u093e\u0939\u0940, pseudocode editor \u092e\u0927\u094d\u092f\u0947 \u0917\u0947\u0932\u093e \u0928\u093e\u0939\u0940.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u091d\u093e\u0932\u0902! Pseudocode steps code editor \u092e\u0927\u094d\u092f\u0947 \u0938\u0917\u0933\u094d\u092f\u093e\u0924 \u0935\u0930, comment lines \u092e\u094d\u0939\u0923\u0942\u0928 \u0906\u0939\u0947\u0924. \u0906\u0924\u093e \u090f\u0915-\u090f\u0915 step \u0938\u094d\u0935\u0924\u0903 code \u0932\u093f\u0939\u093e. \u0928\u0935\u0940\u0928 approach try \u0915\u0930\u093e\u092f\u091a\u093e \u0906\u0939\u0947? Start over \u0926\u093e\u092c\u093e."
  };
  var UI_TAMIL = {
    greeting: "Problem \u0baa\u0bc1\u0bb0\u0bbf\u0ba8\u0bcd\u0ba4\u0ba4\u0bbe? \u0b89\u0b99\u0bcd\u0b95\u0bb3\u0bcd approach \u0b9a\u0bca\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd, \u0ba8\u0ba3\u0bcd\u0baa\u0ba9\u0bbf\u0b9f\u0bae\u0bcd \u0b9a\u0bca\u0bb2\u0bcd\u0bb5\u0ba4\u0bc1 \u0baa\u0bcb\u0bb2\u0bc1. Tamil, English, mix - \u0b8e\u0bb2\u0bcd\u0bb2\u0bbe\u0bae\u0bcd \u0b9a\u0bb0\u0bbf\u0ba4\u0bbe\u0ba9\u0bcd.",
    restated: "\u0ba8\u0bbe\u0ba9\u0bcd \u0b87\u0ba4\u0bc8 \u0baa\u0bc1\u0bb0\u0bbf\u0ba8\u0bcd\u0ba4\u0bc1\u0b95\u0bca\u0ba3\u0bcd\u0b9f\u0bc7\u0ba9\u0bcd",
    confirmAsk: '"\u0b9a\u0bb0\u0bbf\u0baf\u0bbe?" "\u0b86\u0bae\u0bbe" \u0b85\u0bb2\u0bcd\u0bb2\u0ba4\u0bc1 "\u0b87\u0bb2\u0bcd\u0bb2" \u0b9a\u0bca\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.',
    confirmYes: "\u0b86\u0bae\u0bbe, \u0b9a\u0bb0\u0bbf\u0ba4\u0bbe\u0ba9\u0bcd",
    confirmNo: "\u0b87\u0bb2\u0bcd\u0bb2, \u0b9a\u0bb0\u0bbf\u0baa\u0ba3\u0bcd\u0ba3\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd",
    whichPart: "\u0b8e\u0ba8\u0bcd\u0ba4 part \u0ba4\u0baa\u0bcd\u0baa\u0bc1? \u0b85\u0ba4\u0bc8 \u0bae\u0b9f\u0bcd\u0b9f\u0bc1\u0bae\u0bcd \u0b9a\u0bca\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
    interviewTitle: "Interview-\u0bb2 \u0b87\u0baa\u0bcd\u0baa\u0b9f\u0bbf \u0b9a\u0bca\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd",
    nowYou: "Pseudocode steps \u0b87\u0baa\u0bcd\u0baa\u0bcb\u0ba4\u0bc1 code editor-\u0bb2 \u0bae\u0bc7\u0bb2\u0bc7 \u0b87\u0bb0\u0bc1\u0b95\u0bcd\u0b95\u0bc1. \u0b87\u0baa\u0bcd\u0baa\u0bcb\u0ba4\u0bc1 English-\u0bb2 \u0b9a\u0bca\u0bb2\u0bcd\u0bb2\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd: mic \u0baa\u0bbf\u0b9f\u0bbf\u0ba4\u0bcd\u0ba4\u0bc1 \u0b85\u0ba4\u0bc7 approach explain \u0baa\u0ba3\u0bcd\u0ba3\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
    hintTitle: "Hint",
    askHint: "Hint \u0b95\u0bca\u0b9f\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    listening: "\u0b95\u0bc7\u0b95\u0bcd\u0b95\u0bc1\u0bb1\u0bc7\u0ba9\u0bcd\u2026",
    thinking: "\u0baf\u0bcb\u0b9a\u0bbf\u0b95\u0bcd\u0b95\u0bc1\u0bb1\u0bc7\u0ba9\u0bcd\u2026",
    listen: "\u{1F50A} \u0b95\u0bc7\u0bb3\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd",
    voiceLoading: "Voice \u0ba4\u0baf\u0bbe\u0bb0\u0bcd \u0baa\u0ba3\u0bcd\u0bb1\u0bc7\u0ba9\u0bcd\u2026",
    startOver: "Start over",
    holdLonger: "\u0baa\u0bc7\u0b9a\u0bc1\u0bae\u0bcd\u0baa\u0bcb\u0ba4\u0bc1 mic \u0baa\u0bbf\u0b9f\u0bbf\u0ba4\u0bcd\u0ba4\u0bbf\u0bb0\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd, \u0baa\u0bbf\u0bb1\u0b95\u0bc1 \u0bb5\u0bbf\u0b9f\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
    notHeard: "\u0b92\u0ba3\u0bcd\u0ba3\u0bc1\u0bae\u0bcd \u0b95\u0bc7\u0b95\u0bcd\u0b95\u0bb2. \u0b95\u0bca\u0b9e\u0bcd\u0b9a\u0bae\u0bcd \u0ba8\u0bc6\u0bb0\u0bc1\u0b99\u0bcd\u0b95\u0bbf, \u0b95\u0bca\u0b9e\u0bcd\u0b9a\u0bae\u0bcd \u0b89\u0bb0\u0b95\u0bcd\u0b95 \u0baa\u0bc7\u0b9a\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
    micDenied: "Mic permission \u0bb5\u0bc7\u0ba3\u0bc1\u0bae\u0bcd. Browser-\u0bb2 allow \u0baa\u0ba3\u0bcd\u0ba3\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd.",
    sttFallback: "Better transcription \u0b87\u0baa\u0bcd\u0baa\u0bcb\u0ba4\u0bc1 \u0bb5\u0bc7\u0bb2\u0bc8 \u0b9a\u0bc6\u0baf\u0bcd\u0baf\u0bb2, browser-\u0b90 use \u0baa\u0ba3\u0bcd\u0bb1\u0bc7\u0ba9\u0bcd.",
    editorMissing: "LeetCode editor \u0b95\u0bbf\u0b9f\u0bc8\u0b95\u0bcd\u0b95\u0bb2, pseudocode editor-\u0bb2 \u0baa\u0bcb\u0b95\u0bb2.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0bae\u0bc1\u0b9f\u0bbf\u0b9e\u0bcd\u0b9a\u0bc1\u0ba4\u0bc1! Pseudocode steps code editor-\u0bb2 \u0bae\u0bc7\u0bb2\u0bc7, comment lines-\u0b86 \u0b87\u0bb0\u0bc1\u0b95\u0bcd\u0b95\u0bc1. \u0b87\u0baa\u0bcd\u0baa\u0bcb\u0ba4\u0bc1 \u0b92\u0bb5\u0bcd\u0bb5\u0bca\u0bb0\u0bc1 step-\u0b86 \u0ba8\u0bc0\u0b99\u0bcd\u0b95\u0bb3\u0bc7 code \u0b8e\u0bb4\u0bc1\u0ba4\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd. \u0bb5\u0bc7\u0bb1\u0bc1 approach try \u0baa\u0ba3\u0bcd\u0ba3\u0ba3\u0bc1\u0bae\u0bbe? Start over \u0b85\u0bb4\u0bc1\u0ba4\u0bcd\u0ba4\u0bc1\u0b99\u0bcd\u0b95\u0bb3\u0bcd."
  };
  var UI_TELUGU = {
    greeting: "Problem \u0c05\u0c30\u0c4d\u0c25\u0c2e\u0c48\u0c02\u0c26\u0c3e? \u0c2e\u0c40 approach \u0c1a\u0c46\u0c2a\u0c4d\u0c2a\u0c02\u0c21\u0c3f, \u0c38\u0c4d\u0c28\u0c47\u0c39\u0c3f\u0c24\u0c41\u0c21\u0c3f\u0c15\u0c3f \u0c1a\u0c46\u0c2a\u0c4d\u0c2a\u0c3f\u0c28\u0c1f\u0c4d\u0c1f\u0c41. Telugu, English, mix - \u0c05\u0c28\u0c4d\u0c28\u0c40 \u0c13\u0c15\u0c47.",
    restated: "\u0c28\u0c47\u0c28\u0c41 \u0c07\u0c26\u0c3f \u0c05\u0c30\u0c4d\u0c25\u0c02 \u0c1a\u0c47\u0c38\u0c41\u0c15\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41",
    confirmAsk: '"\u0c38\u0c30\u0c3f\u0c17\u0c4d\u0c17\u0c3e \u0c09\u0c02\u0c26\u0c3e?" "\u0c05\u0c35\u0c41\u0c28\u0c41" \u0c32\u0c47\u0c26\u0c3e "\u0c32\u0c47\u0c26\u0c41" \u0c1a\u0c46\u0c2a\u0c4d\u0c2a\u0c02\u0c21\u0c3f.',
    confirmYes: "\u0c05\u0c35\u0c41\u0c28\u0c41, \u0c38\u0c30\u0c3f\u0c17\u0c4d\u0c17\u0c3e \u0c09\u0c02\u0c26\u0c3f",
    confirmNo: "\u0c32\u0c47\u0c26\u0c41, \u0c2e\u0c3e\u0c30\u0c4d\u0c1a\u0c02\u0c21\u0c3f",
    whichPart: "\u0c0f part \u0c24\u0c2a\u0c4d\u0c2a\u0c41? \u0c05\u0c26\u0c3f \u0c2e\u0c3e\u0c24\u0c4d\u0c30\u0c2e\u0c47 \u0c1a\u0c46\u0c2a\u0c4d\u0c2a\u0c02\u0c21\u0c3f.",
    interviewTitle: "Interview \u0c32\u0c4b \u0c07\u0c32\u0c3e \u0c1a\u0c46\u0c2a\u0c4d\u0c2a\u0c02\u0c21\u0c3f",
    nowYou: "Pseudocode steps \u0c07\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c41 code editor \u0c32\u0c4b \u0c2a\u0c48\u0c28 \u0c09\u0c28\u0c4d\u0c28\u0c3e\u0c2f\u0c3f. \u0c07\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c41 English \u0c32\u0c4b \u0c1a\u0c46\u0c2a\u0c4d\u0c2a\u0c02\u0c21\u0c3f: mic \u0c2a\u0c1f\u0c4d\u0c1f\u0c41\u0c15\u0c41\u0c28\u0c3f \u0c05\u0c26\u0c47 approach explain \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f.",
    hintTitle: "Hint",
    askHint: "Hint \u0c07\u0c35\u0c4d\u0c35\u0c02\u0c21\u0c3f",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    listening: "\u0c35\u0c3f\u0c02\u0c1f\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41\u2026",
    thinking: "\u0c06\u0c32\u0c4b\u0c1a\u0c3f\u0c38\u0c4d\u0c24\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41\u2026",
    listen: "\u{1F50A} \u0c35\u0c3f\u0c28\u0c02\u0c21\u0c3f",
    voiceLoading: "Voice \u0c24\u0c2f\u0c3e\u0c30\u0c41 \u0c1a\u0c47\u0c38\u0c4d\u0c24\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41\u2026",
    startOver: "Start over",
    holdLonger: "\u0c2e\u0c3e\u0c1f\u0c4d\u0c32\u0c3e\u0c21\u0c41\u0c24\u0c41\u0c28\u0c4d\u0c28\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c41 mic \u0c2a\u0c1f\u0c4d\u0c1f\u0c41\u0c15\u0c4b\u0c02\u0c21\u0c3f, \u0c24\u0c30\u0c4d\u0c35\u0c3e\u0c24 \u0c35\u0c26\u0c32\u0c02\u0c21\u0c3f.",
    notHeard: "\u0c0f\u0c2e\u0c40 \u0c35\u0c3f\u0c28\u0c2c\u0c21\u0c32\u0c47\u0c26\u0c41. \u0c15\u0c4a\u0c02\u0c1a\u0c46\u0c02 \u0c26\u0c17\u0c4d\u0c17\u0c30\u0c17\u0c3e \u0c35\u0c1a\u0c4d\u0c1a\u0c3f, \u0c15\u0c4a\u0c02\u0c1a\u0c46\u0c02 \u0c17\u0c1f\u0c4d\u0c1f\u0c3f\u0c17\u0c3e \u0c2e\u0c3e\u0c1f\u0c4d\u0c32\u0c3e\u0c21\u0c02\u0c21\u0c3f.",
    micDenied: "Mic permission \u0c15\u0c3e\u0c35\u0c3e\u0c32\u0c3f. Browser \u0c32\u0c4b allow \u0c1a\u0c47\u0c2f\u0c02\u0c21\u0c3f.",
    sttFallback: "\u0c2e\u0c02\u0c1a\u0c3f transcription \u0c07\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c41 \u0c2a\u0c28\u0c3f \u0c1a\u0c47\u0c2f\u0c21\u0c02 \u0c32\u0c47\u0c26\u0c41, browser \u0c26\u0c3f use \u0c1a\u0c47\u0c38\u0c4d\u0c24\u0c41\u0c28\u0c4d\u0c28\u0c3e\u0c28\u0c41.",
    editorMissing: "LeetCode editor \u0c15\u0c28\u0c2a\u0c21\u0c32\u0c47\u0c26\u0c41, pseudocode editor \u0c32\u0c4b \u0c35\u0c46\u0c33\u0c4d\u0c33\u0c32\u0c47\u0c26\u0c41.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0c05\u0c2f\u0c3f\u0c02\u0c26\u0c3f! Pseudocode steps code editor \u0c32\u0c4b \u0c2a\u0c48\u0c28, comment lines \u0c17\u0c3e \u0c09\u0c28\u0c4d\u0c28\u0c3e\u0c2f\u0c3f. \u0c07\u0c2a\u0c4d\u0c2a\u0c41\u0c21\u0c41 \u0c12\u0c15\u0c4d\u0c15\u0c4b step \u0c1a\u0c47\u0c38\u0c41\u0c15\u0c41\u0c02\u0c1f\u0c42 \u0c2e\u0c40\u0c30\u0c47 code \u0c30\u0c3e\u0c2f\u0c02\u0c21\u0c3f. \u0c15\u0c4a\u0c24\u0c4d\u0c24 approach try \u0c1a\u0c47\u0c2f\u0c3e\u0c32\u0c3e? Start over \u0c28\u0c4a\u0c15\u0c4d\u0c15\u0c02\u0c21\u0c3f."
  };
  var UI_KANNADA = {
    greeting: "Problem \u0c85\u0cb0\u0ccd\u0c97\u0cb5\u0cbe\u0caf\u0cbf\u0ca4\u0cbe? \u0ca8\u0cbf\u0cae\u0ccd\u0cae approach \u0cb9\u0cc7\u0cb3\u0cbf, \u0cb8\u0ccd\u0ca8\u0cc7\u0cb9\u0cbf\u0ca4\u0ca8\u0cbf\u0c97\u0cc6 \u0cb9\u0cc7\u0cb3\u0cc1\u0cb5\u0c82\u0ca4\u0cc6. Kannada, English, mix - \u0c8e\u0cb2\u0ccd\u0cb2\u0cbe \u0c86\u0c97\u0cc1\u0ca4\u0ccd\u0ca4\u0cc6.",
    restated: "\u0ca8\u0cbe\u0ca8\u0cc1 \u0c87\u0ca6\u0ca8\u0ccd\u0ca8\u0cc1 \u0c85\u0cb0\u0ccd\u0c97 \u0cae\u0cbe\u0ca1\u0cbf\u0c95\u0cca\u0c82\u0ca1\u0cc6",
    confirmAsk: '"\u0cb8\u0cb0\u0cbf\u0caf\u0cbe\u0c97\u0cbf\u0ca6\u0cc6\u0caf\u0cbe?" "\u0cb9\u0ccc\u0ca6\u0cc1" \u0c85\u0ca5\u0cb5\u0cbe "\u0c87\u0cb2\u0ccd\u0cb2" \u0cb9\u0cc7\u0cb3\u0cbf.',
    confirmYes: "\u0cb9\u0ccc\u0ca6\u0cc1, \u0cb8\u0cb0\u0cbf\u0caf\u0cbe\u0c97\u0cbf\u0ca6\u0cc6",
    confirmNo: "\u0c87\u0cb2\u0ccd\u0cb2, \u0cac\u0ca6\u0cb2\u0cbe\u0caf\u0cbf\u0cb8\u0cbf",
    whichPart: "\u0caf\u0cbe\u0cb5 part \u0ca4\u0caa\u0ccd\u0caa\u0cbf\u0ca6\u0cc6? \u0c85\u0ca6\u0ca8\u0ccd\u0ca8\u0cc1 \u0cae\u0cbe\u0ca4\u0ccd\u0cb0 \u0cb9\u0cc7\u0cb3\u0cbf.",
    interviewTitle: "Interview \u0ca8\u0cb2\u0ccd\u0cb2\u0cbf \u0cb9\u0cc0\u0c97\u0cc6 \u0cb9\u0cc7\u0cb3\u0cbf",
    nowYou: "Pseudocode steps \u0c88\u0c97 code editor \u0ca8\u0cb2\u0ccd\u0cb2\u0cbf \u0cae\u0cc7\u0cb2\u0cc6 \u0c87\u0ca6\u0cc6. \u0c88\u0c97 English \u0ca8\u0cb2\u0ccd\u0cb2\u0cbf \u0cb9\u0cc7\u0cb3\u0cbf: mic \u0cb9\u0cbf\u0ca1\u0cbf\u0ca6\u0cc1 \u0c85\u0ca6\u0cc7 approach explain \u0cae\u0cbe\u0ca1\u0cbf.",
    hintTitle: "Hint",
    askHint: "Hint \u0c95\u0cca\u0ca1\u0cbf",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    listening: "\u0c95\u0cc7\u0cb3\u0cc1\u0ca4\u0ccd\u0ca4\u0cbf\u0ca6\u0ccd\u0ca6\u0cc7\u0ca8\u0cc6\u2026",
    thinking: "\u0caf\u0ccb\u0c9a\u0cbf\u0cb8\u0cc1\u0ca4\u0ccd\u0ca4\u0cbf\u0ca6\u0ccd\u0ca6\u0cc7\u0ca8\u0cc6\u2026",
    listen: "\u{1F50A} \u0c95\u0cc7\u0cb3\u0cbf",
    voiceLoading: "Voice \u0ca4\u0caf\u0cbe\u0cb0\u0cbf\u0cb8\u0cc1\u0ca4\u0ccd\u0ca4\u0cbf\u0ca6\u0ccd\u0ca6\u0cc7\u0ca8\u0cc6\u2026",
    startOver: "Start over",
    holdLonger: "\u0cae\u0cbe\u0ca4\u0cbe\u0ca1\u0cc1\u0ca4\u0ccd\u0ca4\u0cbf\u0cb0\u0cc1\u0cb5\u0cbe\u0c97 mic \u0cb9\u0cbf\u0ca1\u0cbf\u0ca6\u0cbf\u0ca1\u0cbf, \u0ca8\u0c82\u0ca4\u0cb0 \u0cac\u0cbf\u0ca1\u0cbf.",
    notHeard: "\u0c8f\u0ca8\u0cc2 \u0c95\u0cc7\u0cb3\u0cb2\u0cbf\u0cb2\u0ccd\u0cb2. \u0cb8\u0ccd\u0cb5\u0cb2\u0ccd\u0caa \u0cb9\u0ca4\u0ccd\u0ca4\u0cbf\u0cb0 \u0cac\u0c82\u0ca6\u0cc1, \u0cb8\u0ccd\u0cb5\u0cb2\u0ccd\u0caa \u0c9c\u0ccb\u0cb0\u0cbe\u0c97\u0cbf \u0cae\u0cbe\u0ca4\u0cbe\u0ca1\u0cbf.",
    micDenied: "Mic permission \u0cac\u0cc7\u0c95\u0cc1. Browser \u0ca8\u0cb2\u0ccd\u0cb2\u0cbf allow \u0cae\u0cbe\u0ca1\u0cbf.",
    sttFallback: "\u0c89\u0ca4\u0ccd\u0ca4\u0cae transcription \u0c88\u0c97 \u0c95\u0cc6\u0cb2\u0cb8 \u0cae\u0cbe\u0ca1\u0cc1\u0ca4\u0ccd\u0ca4\u0cbf\u0cb2\u0ccd\u0cb2, browser \u0ca6\u0ca8\u0ccd\u0ca8\u0cc1 \u0cac\u0cb3\u0cb8\u0cc1\u0ca4\u0ccd\u0ca4\u0cbf\u0ca6\u0ccd\u0ca6\u0cc7\u0ca8\u0cc6.",
    editorMissing: "LeetCode editor \u0cb8\u0cbf\u0c97\u0cb2\u0cbf\u0cb2\u0ccd\u0cb2, pseudocode editor \u0c97\u0cc6 \u0cb9\u0ccb\u0c97\u0cb2\u0cbf\u0cb2\u0ccd\u0cb2.",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u0cae\u0cc1\u0c97\u0cbf\u0caf\u0cbf\u0ca4\u0cc1! Pseudocode steps code editor \u0ca8\u0cb2\u0ccd\u0cb2\u0cbf \u0cae\u0cc7\u0cb2\u0cc6, comment lines \u0c86\u0c97\u0cbf \u0c87\u0ca6\u0cc6. \u0c88\u0c97 \u0c92\u0c82\u0ca6\u0cca\u0c82\u0ca6\u0cc1 step \u0cae\u0cbe\u0ca1\u0cc1\u0ca4\u0cbe \u0ca8\u0cc0\u0cb5\u0cc7 code \u0cac\u0cb0\u0cc6\u0caf\u0cbf\u0cb0\u0cbf. \u0cb9\u0cca\u0cb8 approach try \u0cae\u0cbe\u0ca1\u0cac\u0cc7\u0c95\u0cbe? Start over \u0c92\u0ca4\u0ccd\u0ca4\u0cbf."
  };
  var UI_BENGALI = {
    greeting: "Problem \u09ac\u09c1\u099d\u09b2\u09c7? \u09a4\u09cb\u09ae\u09be\u09b0 approach \u09ac\u09b2\u09cb, \u09af\u09c7\u09ae\u09a8 \u09ac\u09a8\u09cd\u09a7\u09c1\u0995\u09c7 \u09ac\u09b2\u09a4\u09c7\u0964 Bengali, English, mix - \u09b8\u09ac \u099a\u09b2\u09ac\u09c7\u0964",
    restated: "\u0986\u09ae\u09bf \u098f\u099f\u09be \u09ac\u09c1\u099d\u09b2\u09be\u09ae",
    confirmAsk: '"\u09a0\u09bf\u0995 \u0986\u099b\u09c7?" "\u09b9\u09cd\u09af\u09be\u0981" \u09ac\u09be "\u09a8\u09be" \u09ac\u09b2\u09cb\u0964',
    confirmYes: "\u09b9\u09cd\u09af\u09be\u0981, \u09a0\u09bf\u0995 \u0986\u099b\u09c7",
    confirmNo: "\u09a8\u09be, \u09a0\u09bf\u0995 \u0995\u09b0\u09cb",
    whichPart: "\u0995\u09cb\u09a8 part \u09ad\u09c1\u09b2? \u09b6\u09c1\u09a7\u09c1 \u09b8\u09c7\u099f\u09be \u09ac\u09b2\u09cb\u0964",
    interviewTitle: "Interview-\u098f \u098f\u09ad\u09be\u09ac\u09c7 \u09ac\u09b2\u09cb",
    nowYou: "Pseudocode steps \u098f\u0996\u09a8 code editor-\u098f \u09b8\u09ac\u09be\u09b0 \u0989\u09aa\u09b0\u09c7 \u0986\u099b\u09c7\u0964 \u098f\u0996\u09a8 English-\u098f \u09ac\u09b2\u09cb: mic \u09a7\u09b0\u09cb \u0986\u09b0 same approach explain \u0995\u09b0\u09cb\u0964",
    hintTitle: "Hint",
    askHint: "Hint \u09a6\u09be\u0993",
    hold: "Hold to speak",
    holdSpace: "or hold Space",
    listening: "\u09b6\u09c1\u09a8\u099b\u09bf\u2026",
    thinking: "\u09ad\u09be\u09ac\u099b\u09bf\u2026",
    listen: "\u{1F50A} \u09b6\u09cb\u09a8\u09cb",
    voiceLoading: "Voice \u09a4\u09c8\u09b0\u09bf \u0995\u09b0\u099b\u09bf\u2026",
    startOver: "Start over",
    holdLonger: "\u09ac\u09b2\u09be\u09b0 \u09b8\u09ae\u09af\u09bc mic \u09a7\u09b0\u09c7 \u09b0\u09be\u0996\u09cb, \u09a4\u09be\u09b0\u09aa\u09b0 \u099b\u09be\u09a1\u09bc\u09cb\u0964",
    notHeard: "\u0995\u09bf\u099b\u09c1 \u09b6\u09c1\u09a8\u09a4\u09c7 \u09aa\u09be\u0987\u09a8\u09bf\u0964 \u098f\u0995\u099f\u09c1 \u0995\u09be\u099b\u09c7 \u098f\u09b8\u09cb \u0986\u09b0 \u098f\u0995\u099f\u09c1 \u099c\u09cb\u09b0\u09c7 \u09ac\u09b2\u09cb\u0964",
    micDenied: "Mic permission \u09a6\u09b0\u0995\u09be\u09b0\u0964 Browser-\u098f allow \u0995\u09b0\u09cb\u0964",
    sttFallback: "\u09ad\u09be\u09b2\u09cb transcription \u098f\u0996\u09a8 \u0995\u09be\u099c \u0995\u09b0\u099b\u09c7 \u09a8\u09be, browser-\u098f\u09b0\u099f\u09be \u09ac\u09cd\u09af\u09ac\u09b9\u09be\u09b0 \u0995\u09b0\u099b\u09bf\u0964",
    editorMissing: "LeetCode editor \u09aa\u09be\u0993\u09af\u09bc\u09be \u09af\u09be\u09af\u09bc\u09a8\u09bf, pseudocode editor-\u098f \u09af\u09be\u09af\u09bc\u09a8\u09bf\u0964",
    stages: ["Approach", "Interview English", "Code"],
    done: "Explanation \u09b6\u09c7\u09b7! Pseudocode steps code editor-\u098f \u09b8\u09ac\u09be\u09b0 \u0989\u09aa\u09b0\u09c7, comment lines \u09b9\u09bf\u09b8\u09c7\u09ac\u09c7 \u0986\u099b\u09c7\u0964 \u098f\u0996\u09a8 \u098f\u0995-\u098f\u0995 step \u0995\u09b0\u09c7 \u09a8\u09bf\u099c\u09c7 code \u09b2\u09c7\u0996\u09cb\u0964 \u09a8\u09a4\u09c1\u09a8 approach try \u0995\u09b0\u09a4\u09c7 \u099a\u09be\u0993? Start over \u099a\u09be\u09aa\u09cb\u0964"
  };
  var UI_BY_LANGUAGE = { hinglish: UI_HINGLISH, marathi: UI_MARATHI, tamil: UI_TAMIL, telugu: UI_TELUGU, kannada: UI_KANNADA, bengali: UI_BENGALI };
  var uiFor = (l) => UI_BY_LANGUAGE[l] ?? UI_EN;

  // lib/session.ts
  var stageOf = (p) => p === "repeat" ? 1 : p === "done" ? 2 : 0;
  function cleanStatement(raw) {
    if (!raw) return "";
    const cut = raw.split(/\b(?:Example\s*1|Examples|Constraints)\b/i)[0].trim();
    if (cut) {
      return cut.length > 500 ? cut.slice(0, 500).trim() + "…" : cut;
    }
    return raw.length > 500 ? raw.slice(0, 500).trim() + "…" : raw.trim();
  }
  function greetingCard(ui, problem) {
    if (!problem || (!problem.title && !problem.statement)) {
      return { who: "nischay", text: ui.greeting };
    }
    const title = (problem.title || "").trim();
    const statement = cleanStatement(problem.statement || "");
    let text = "";
    if (title && statement) {
      text = `Problem: ${title}\n\n"${statement}"\n\n${ui.greeting}`;
    } else if (title) {
      text = `Problem: ${title}\n\n${ui.greeting}`;
    } else if (statement) {
      text = `Problem Statement:\n"${statement}"\n\n${ui.greeting}`;
    } else {
      text = ui.greeting;
    }
    return {
      who: "nischay",
      title: title ? `Problem: ${title}` : void 0,
      text
    };
  }
  var freshState = (language, problem) => ({
    cards: [greetingCard(uiFor(language), problem)],
    phase: "explain",
    live: "",
    listening: false,
    busy: false,
    voiceLoading: null,
    language,
    ui: uiFor(language)
  });
  var initialState = freshState(DEFAULT_LANGUAGE);
  var LANGUAGE_KEY = "nischay.language";
  var MAX_UTTERANCE_MS = 28e3;
  var MIN_HOLD_MS = 300;
  var SPEECH_LEVEL = 0.015;
  var MAX_GAP_QUESTIONS = 2;
  var PASS_SCORE = 4;
  var MAX_ATTEMPTS = 3;
  function meter(stream) {
    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);
    let peak = 0;
    const timer = setInterval(() => {
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      peak = Math.max(peak, Math.sqrt(sum / buf.length));
    }, 50);
    return () => {
      clearInterval(timer);
      const running = ctx.state === "running";
      ctx.close();
      return running ? peak : Infinity;
    };
  }
  function browserSay(text) {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-IN";
    const v = speechSynthesis.getVoices().find((v2) => v2.lang.replace("_", "-") === "en-IN");
    if (v) u.voice = v;
    speechSynthesis.speak(u);
  }
  function createSession(host2) {
    let saved = null;
    try {
      saved = localStorage.getItem(LANGUAGE_KEY);
    } catch {
    }
    let problem = host2.problem?.();
    let state = freshState(isLanguage(saved) ? saved : DEFAULT_LANGUAGE, problem);
    let turns = [];
    let questionsAsked = 0;
    let attempts = 0;
    let understood = null;
    let mic2 = null;
    const set = (patch) => {
      state = { ...state, ...patch };
      host2.onChange(state);
    };
    const add = (c) => set({ cards: [...state.cards, c] });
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
      if (!same && turns.length === 0 && state.phase === "explain") {
        set({ cards: [greetingCard(state.ui, problem)] });
      }
    }
    const voices = /* @__PURE__ */ new Map();
    let playing = null;
    let sayId = 0;
    function hush() {
      sayId++;
      speechSynthesis.cancel();
      playing?.pause();
    }
    async function say(text) {
      hush();
      const id = sayId;
      if (!voices.has(text))
        voices.set(
          text,
          host2.api.speak(text).then((b) => b?.size ? URL.createObjectURL(b) : null).catch(() => null).then((url2) => {
            if (!url2) voices.delete(text);
            return url2;
          })
        );
      set({ voiceLoading: text });
      const url = await voices.get(text);
      if (state.voiceLoading === text) set({ voiceLoading: null });
      if (id !== sayId) return;
      if (!url) return browserSay(text);
      playing = new Audio(url);
      playing.play().catch(() => browserSay(text));
    }
    async function coach(body) {
      set({ busy: true });
      try {
        const r = await host2.api.coach({ ...body, problem, language: state.language });
        if (!r.ok) throw new Error(r.data?.error || `HTTP ${r.status}`);
        return r.data;
      } catch (e) {
        add({ who: "error", text: `Coach unavailable: ${e instanceof Error ? e.message : e}` });
        return null;
      } finally {
        set({ busy: false });
      }
    }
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
      understood = u;
      if (u.move === "question" && u.message && (!u.restatement?.trim() || questionsAsked < MAX_GAP_QUESTIONS)) {
        const hasRestatement = !!u.restatement?.trim();
        if (hasRestatement) questionsAsked++;
        turns.push(`Nischay (question): ${u.message}`);
        add({ who: "nischay", text: u.message });
        return set({ phase: hasRestatement ? "gap" : "explain" });
      }
      if ((u.move === "hint" || u.move === "question") && u.message) {
        turns.push(`Nischay (hint): ${u.message}`);
        add({ who: "nischay", title: u.move === "hint" ? state.ui.hintTitle : void 0, text: u.message });
        if (u.pseudocode && u.pseudocode.length > 0) {
          host2.writePseudocode(u.pseudocode, problem?.title);
        }
        if (!u.restatement?.trim()) return set({ phase: "explain" });
      }
      turns.push(`Nischay (restatement): ${u.restatement}`);
      add({ who: "nischay", title: state.ui.restated, text: `${u.restatement}

${state.ui.confirmAsk}` });
      set({ phase: "confirm" });
    }
    function accept() {
      if (!understood) return;
      host2.writePseudocode(understood.pseudocode, problem?.title);
      attempts = 0;
      add({ who: "nischay", title: state.ui.interviewTitle, text: understood.interview, speak: true });
      add({ who: "nischay", text: state.ui.nowYou });
      set({ phase: "repeat" });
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
        turns.push(`Student (reply to restatement): ${text}`);
        return understand();
      }
      if (state.phase === "done") return add({ who: "nischay", text: state.ui.done });
      const s = await coach({ step: "score", transcript: text, reference: understood?.interview });
      if (!s) return;
      if (!s.attempt) return add({ who: "nischay", text: state.ui.nowYou });
      attempts++;
      add({ who: "nischay", title: `Score: ${s.score}/5`, text: `Strength: ${s.strength}
Improve: ${s.improve}` });
      if (s.score >= PASS_SCORE || attempts >= MAX_ATTEMPTS) {
        add({ who: "nischay", text: state.ui.done });
        set({ phase: "done" });
      }
    }
    let warnedFallback = false;
    async function transcribe(blob) {
      set({ busy: true });
      try {
        const r = await host2.api.transcribe(blob, state.language);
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
    function micDown() {
      if (mic2 || state.busy) return;
      const w = window;
      const SR = w.SpeechRecognition || w.webkitSpeechRecognition;
      const canRecord = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
      if (!SR && !canRecord) return add({ who: "error", text: "Voice input needs Chrome or Edge." });
      hush();
      let heard = "";
      let stopped = false;
      let denied = false;
      let recorder;
      const pressedAt = Date.now();
      let opened = false;
      const speech = SR ? new SR() : null;
      const speechDone = new Promise((resolve) => {
        if (!speech) return resolve();
        speech.lang = LANGUAGES[state.language].browser;
        speech.continuous = true;
        speech.interimResults = true;
        speech.onresult = (e) => {
          heard = Array.from(e.results, (x) => x[0].transcript).join(" ");
          set({ live: heard });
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
          const loudness = meter(stream);
          recorder = new MediaRecorder(stream);
          recorder.ondataavailable = (e) => chunks.push(e.data);
          recorder.onstop = () => {
            const peak = loudness();
            stream.getTracks().forEach((t) => t.stop());
            resolve({ blob: new Blob(chunks, { type: recorder.mimeType }), peak });
          };
          recorder.start();
          if (stopped) recorder.stop();
          else {
            opened = true;
            set({ listening: true });
          }
        })
      ).catch(() => {
        denied = true;
        return null;
      }) : Promise.resolve(null);
      const limit = setTimeout(() => mic2?.stop(), MAX_UTTERANCE_MS);
      mic2 = {
        stop() {
          if (stopped) return;
          stopped = true;
          clearTimeout(limit);
          speech?.stop();
          if (recorder?.state === "recording") recorder.stop();
        }
      };
      if (!canRecord) set({ listening: true });
      Promise.all([speechDone, audio]).then(async ([, rec]) => {
        set({ listening: false, live: "" });
        const tap = Date.now() - pressedAt < MIN_HOLD_MS || canRecord && !opened && !denied;
        const worthSending = !!rec?.blob.size && !tap && rec.peak >= SPEECH_LEVEL;
        const text = (worthSending ? await transcribe(rec.blob) : null) ?? heard.trim();
        mic2 = null;
        if (text) hear(text);
        else if (denied) add({ who: "error", text: state.ui.micDenied });
        else if (tap) add({ who: "nischay", text: state.ui.holdLonger });
        else add({ who: "nischay", text: state.ui.notHeard });
      });
    }
    function reset(language) {
      hush();
      mic2?.stop();
      turns = [];
      questionsAsked = 0;
      attempts = 0;
      understood = null;
      problem = host2.problem?.();
      set(freshState(language, problem));
    }
    const askHint = () => state.phase === "gap" && !state.busy && hear(state.ui.askHint);
    return {
      get state() {
        return state;
      },
      micDown,
      micUp: () => mic2?.stop(),
      accept,
      reject,
      say,
      askHint,
      setLanguage,
      updateProblem,
      restart: () => reset(state.language),
      note: add,
      dispose: () => {
        hush();
        mic2?.stop();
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
    coach: (body) => send({ type: "coach", body }),
    transcribe: async (audio, language) => send({ type: "transcribe", audio: await toDataUrl(audio), language }),
    speak: async (text) => {
      const r = await send({ type: "speak", text });
      return r.ok && r.audio ? (await fetch(r.audio)).blob() : null;
    }
  };
  function readProblem() {
    // LeetCode
    if (window.location.hostname.includes("leetcode.com")) {
      const title =
        document.querySelector('[data-e2e-locator="question-title"]')?.textContent?.trim() ||
        document.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim();
      const rawStatement =
        document.querySelector('[data-track-load="description_content"]')?.textContent ||
        document.querySelector('[data-qd-rendered-description]')?.textContent ||
        "";
      const statement = rawStatement.trim();
      return { title, statement };
    }

    // HackerRank
    if (window.location.hostname.includes("hackerrank.com")) {
      const title =
        document.querySelector(".challenge-page-label, h1.ui-icon-label")?.textContent?.trim() ||
        document.title.replace(/\s*\|\s*HackerRank\s*$/i, "").trim();
      const statement = document.querySelector(".challenge-body-html, .challenge_problem_statement")?.textContent?.trim() || "";
      return { title, statement };
    }

    // CodeChef
    if (window.location.hostname.includes("codechef.com")) {
      const title =
        document.querySelector("h1[class*='problem-title'], h1")?.textContent?.trim() ||
        document.title.replace(/\s*\|\s*CodeChef\s*$/i, "").trim();
      const statement = document.querySelector("#problem-statement, div[class*='problem-statement']")?.textContent?.trim() || "";
      return { title, statement };
    }

    const title = document.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim();
    return { title, statement: "" };
  }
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
  .live { opacity: .7; font-style: italic; }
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
  <header><strong>Nischay</strong><select id="language" aria-label="Language"></select>
    <button id="restart"></button><button id="min" aria-label="Minimise">\u2013</button></header>
  <ol class="stages"></ol>
  <div class="feed" aria-live="polite"></div>
  <div class="actions"></div>
  <button class="mic" aria-pressed="false"></button>
</section>`;
  var $ = (sel) => root.querySelector(sel);
  var panel = $(".panel");
  var feed = $(".feed");
  var actions = $(".actions");
  var mic = $(".mic");
  var languageSelect = $("#language");
  languageSelect.append(
    ...Object.entries(LANGUAGES).map(([k, l]) => Object.assign(document.createElement("option"), { value: k, textContent: l.label }))
  );
  languageSelect.onchange = () => session.setLanguage(languageSelect.value);
  function cardEl(c, s, extra = "") {
    const el = document.createElement("div");
    el.className = `card ${c.who} ${extra}`;
    if (c.title) el.append(Object.assign(document.createElement("h3"), { textContent: c.title }));
    el.append(Object.assign(document.createElement("p"), { textContent: c.text }));
    if (c.speak) {
      const loading = s.voiceLoading === c.text;
      const b = button(loading ? s.ui.voiceLoading : s.ui.listen, () => session.say(c.text));
      b.className = "speak";
      b.disabled = loading;
      el.append(b);
    }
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
      ...s.live ? [cardEl({ who: "you", text: s.live }, s, "live")] : [],
      ...s.busy ? [cardEl({ who: "nischay", text: s.ui.thinking }, s)] : []
    );
    feed.scrollTop = feed.scrollHeight;
    actions.replaceChildren(
      ...s.phase === "confirm" && !s.busy ? [button(s.ui.confirmYes, session.accept), button(s.ui.confirmNo, session.reject)] : [],
      ...s.phase === "gap" && !s.busy ? [button(s.ui.askHint, session.askHint)] : []
    );
    languageSelect.value = s.language;
    $("#restart").textContent = s.ui.startOver;
    mic.classList.toggle("on", s.listening);
    mic.setAttribute("aria-pressed", String(s.listening));
    mic.disabled = s.busy;
    mic.replaceChildren(
      s.listening ? s.ui.listening : s.busy ? "\u2026" : s.ui.hold,
      Object.assign(document.createElement("small"), { textContent: s.ui.holdSpace })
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
  let lastTitle = "";
  const checkProblem = () => {
    const p = readProblem();
    if (p.title && p.title !== lastTitle) {
      lastTitle = p.title;
      session.updateProblem(p);
    }
  };
  checkProblem();
  const observer = new MutationObserver(checkProblem);
  observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
  var stop = () => session.micUp();
  mic.addEventListener("pointerdown", () => session.micDown());
  mic.addEventListener("pointerup", stop);
  mic.addEventListener("pointerleave", stop);
  mic.addEventListener("pointercancel", stop);
  mic.addEventListener("contextmenu", (e) => e.preventDefault());
  $("#restart").onclick = session.restart;
  $("#min").onclick = () => panel.classList.toggle("min");
  bindSpaceKey(session);
  render(session.state);
})();
