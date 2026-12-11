// Per-site problem title and statement readers, with a generic fallback for any coding site.
const GENERIC_STATEMENT_SELECTORS = [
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
  '[class*="challenge-body" i]',
  '[class*="statement" i]',
];

const GENERIC_TITLE_SELECTORS = [
  'h1[class*="problem" i]',
  '[class*="problem-title" i]',
  '[class*="question-title" i]',
  "main h1",
  "article h1",
  '[role="main"] h1',
  'h1[class*="title" i]',
  "h1",
];

const IGNORE_CHROMELESS =
  'dialog, [role="dialog"], [role="alertdialog"], [aria-modal="true"], [class*="modal" i], [class*="dialog" i], [class*="popup" i], [class*="drawer" i], [class*="overlay" i], [hidden], [aria-hidden="true"], #nischay-root';
const IGNORE_LANDMARK = `${IGNORE_CHROMELESS}, nav, footer, aside`;
const STRIP_EMBEDDED = "script, style, noscript, template, select, datalist, textarea, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor, #nischay-root";
const STRIP_CONTAINER = `nav, header, footer, aside, dialog, [role="dialog"], [role="alertdialog"], [aria-modal="true"], [class*="modal" i], [class*="dialog" i], button, input, ${STRIP_EMBEDDED}`;

const cleanText = (raw?: string | null) =>
  (raw ?? "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

const isHidden = (doc: Document, el: Element) => {
  const win = doc.defaultView;
  if (!win) return false;
  for (let cur: Element | null = el; cur; cur = cur.parentElement) {
    const cs = win.getComputedStyle(cur);
    if (cs.display === "none" || (cur === el && cs.visibility === "hidden")) return true;
  }
  return false;
};

const firstHeading = (doc: Document, selectors: string[], ignoreLandmarks = false) => {
  const ignore = ignoreLandmarks ? IGNORE_LANDMARK : IGNORE_CHROMELESS;
  for (const sel of selectors) {
    for (const el of doc.querySelectorAll(sel)) {
      if (el.closest(ignore)) continue;
      if (ignoreLandmarks && el.closest("header") && !el.closest("main, article, [role='main']") && !sel.includes("problem")) continue;
      if (isHidden(doc, el)) continue;
      const text = el.textContent?.trim();
      if (text) return text;
    }
  }
  return "";
};

const textWithout = (el: Element, stripSelector: string) => {
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll(stripSelector).forEach((n) => n.remove());
  return cleanText(clone.textContent);
};

// The domain itself or a subdomain; includes() would also match leetcode.com.evil.tld
const on = (hostname: string, domain: string) => hostname === domain || hostname.endsWith(`.${domain}`);

export function readerFor(hostname: string, doc: Document = document) {
  if (on(hostname, "leetcode.com"))
    return {
      title: () =>
        firstHeading(doc, ['[data-e2e-locator="question-title"]']) ||
        doc.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim(),
      statement: () =>
        cleanText(
          doc.querySelector('[data-track-load="description_content"]')?.textContent ||
            doc.querySelector("[data-qd-rendered-description]")?.textContent,
        ),
    };
  if (on(hostname, "hackerrank.com"))
    return {
      title: () =>
        firstHeading(doc, [".challenge-page-label", "h1.ui-icon-label", "h1"]) ||
        doc.title.replace(/\s*\|\s*HackerRank\s*$/i, "").trim(),
      statement: () => cleanText(doc.querySelector(".challenge-body-html, .challenge_problem_statement, .problem-statement")?.textContent),
    };
  if (on(hostname, "codechef.com"))
    return {
      title: () =>
        firstHeading(doc, ["h1[class*='problem-title']", "h1"]) ||
        doc.title.replace(/\s*\|\s*CodeChef\s*$/i, "").trim(),
      statement: () => cleanText(doc.querySelector("#problem-statement, div[class*='problem-statement']")?.textContent),
    };

  // Generic reader for any coding website outside LeetCode, HackerRank, and CodeChef.
  return {
    title: () =>
      firstHeading(doc, GENERIC_TITLE_SELECTORS, true) ||
      doc.title.replace(/\s*[-|–]\s*[^-|–]+$/, "").trim() ||
      doc.title.trim(),
    statement: () => {
      for (const sel of GENERIC_STATEMENT_SELECTORS) {
        for (const el of doc.querySelectorAll(sel)) {
          if (el.closest(IGNORE_LANDMARK) || isHidden(doc, el)) continue;
          const t = textWithout(el, STRIP_EMBEDDED);
          if (t) return t;
        }
      }
      const container = doc.querySelector("main, article, [role='main']") || doc.body;
      return container ? textWithout(container, STRIP_CONTAINER) : "";
    },
  };
}
