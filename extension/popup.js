(() => {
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
  function probeCodingPage(statementSelectors, doc) {
    const root = doc ?? document;
    const docs = [root];
    for (const frame of root.querySelectorAll("iframe")) {
      try {
        if (frame.contentDocument) docs.push(frame.contentDocument);
      } catch {
      }
    }
    for (const d of docs) {
      const hasEditor = [...d.querySelectorAll(".monaco-editor, .ace_editor, .CodeMirror, .cm-editor")].some((el) => {
        if (el.getAttribute("aria-readonly") === "true") return false;
        if (el.classList.contains("CodeMirror-readonly") || el.classList.contains("ace_readOnly")) return false;
        if (el.querySelector('[aria-readonly="true"], .cm-content[contenteditable="false" i], textarea[readonly]')) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      });
      if (hasEditor) return true;
    }
    const hasStatement = docs.some(
      (d) => statementSelectors.some(
        (sel) => [...d.querySelectorAll(sel)].some((el) => {
          if ((el.textContent ?? "").trim().length === 0) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0;
        })
      )
    );
    if (!hasStatement) return false;
    return docs.some(
      (d) => [...d.querySelectorAll("textarea, [contenteditable]:not([contenteditable='false' i])")].some((el) => {
        if (el.closest("#nischay-root, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor")) return false;
        if ("readOnly" in el && el.readOnly) return false;
        if ("disabled" in el && el.disabled) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 150 && r.height >= 80;
      })
    );
  }
  var STATUS_EXCLUDE = [
    "#nischay-root",
    ".monaco-editor",
    ".ace_editor",
    ".CodeMirror",
    ".cm-editor",
    ...GENERIC_STATEMENT_SELECTORS
  ].join(", ");

  // ../extension/src/urls.ts
  var PROBLEM_PATHS = [
    ["leetcode.com", /^\/problems\/[^/]+/],
    ["hackerrank.com", /^\/(challenges|contests\/[^/]+\/challenges)\/[^/]+/],
    ["codechef.com", /^\/([^/]+\/)?problems\/[^/]+/],
    ["geeksforgeeks.org", /^\/problems\/[^/]+/],
    ["codeforces.com", /^\/(problemset\/problem|contest\/[^/]+\/problem|gym\/[^/]+\/problem)\/[^/]+/],
    ["atcoder.jp", /^\/contests\/[^/]+\/tasks\/[^/]+/],
    ["neetcode.io", /^\/problems\/[^/]+/],
    ["interviewbit.com", /^\/problems\/[^/]+/]
  ];
  function isProblemUrl(url) {
    if (!url) return false;
    let u;
    try {
      u = new URL(url);
    } catch {
      return false;
    }
    if (u.protocol !== "https:") return false;
    return PROBLEM_PATHS.some(
      ([domain, path]) => (u.hostname === domain || u.hostname.endsWith(`.${domain}`)) && path.test(u.pathname)
    );
  }
  function isInjectableUrl(url) {
    if (!url) return false;
    let u;
    try {
      u = new URL(url);
    } catch {
      return false;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    if (u.hostname === "chromewebstore.google.com") return false;
    if (u.hostname === "chrome.google.com" && u.pathname.startsWith("/webstore")) return false;
    return true;
  }

  // ../extension/src/popup.ts
  var defaultDeps = () => ({
    queryActiveTab: async () => (await chrome.tabs.query({ active: true, currentWindow: true }))[0],
    sendMessage: (tabId, msg) => chrome.tabs.sendMessage(tabId, msg),
    executeScript: (opts) => chrome.scripting.executeScript(opts),
    showPopup: () => {
      document.body.hidden = false;
    },
    closePopup: () => window.close()
  });
  async function runPopup(deps = defaultDeps()) {
    try {
      const tab = await deps.queryActiveTab();
      if (tab?.id !== void 0 && isInjectableUrl(tab.url)) {
        try {
          await deps.sendMessage(tab.id, { type: "toggle" });
          deps.closePopup();
          return "toggled";
        } catch {
          try {
            let coding = isProblemUrl(tab.url);
            if (!coding) {
              const res = await deps.executeScript({
                target: { tabId: tab.id, allFrames: true },
                func: probeCodingPage,
                args: [[...PROBE_STATEMENT_SELECTORS]]
              });
              coding = res?.some((r) => Boolean(r?.result)) ?? false;
            }
            if (coding) {
              await deps.executeScript({ target: { tabId: tab.id }, files: ["main-world.js"], world: "MAIN" });
              await deps.executeScript({ target: { tabId: tab.id }, files: ["content.js"] });
              await deps.sendMessage(tab.id, { type: "open" }).catch(() => {
              });
              deps.closePopup();
              return "injected";
            }
          } catch {
          }
        }
      }
    } catch {
    }
    deps.showPopup();
    return "popup";
  }
  if (typeof chrome !== "undefined" && chrome?.tabs && typeof document !== "undefined") {
    document.getElementById("interview")?.setAttribute("href", `${"https://nischay.533bc4bx10x1e.ap-southeast-2.cs.amazonlightsail.com"}/interview`);
    void runPopup();
  }
})();
