// Per-site problem title and statement readers, with a generic fallback for any coding site.
// Coding-specific statement selectors used to detect unlisted coding pages without matching generic prose like "privacy-statement".
export const PROBE_STATEMENT_SELECTORS = [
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
] as const;

export const GENERIC_STATEMENT_SELECTORS = [...PROBE_STATEMENT_SELECTORS, '[class*="statement" i]'] as const;

// Secondary DOM fallback for unlisted coding platforms. Kept free of module-level references
// so chrome.scripting.executeScript({ func: probeCodingPage, args: [[...PROBE_STATEMENT_SELECTORS]] }) can serialize it.
export function probeCodingPage(statementSelectors: readonly string[], doc?: Document): boolean {
  const root = doc ?? document;
  const docs: Document[] = [root];
  for (const frame of root.querySelectorAll("iframe")) {
    try {
      if (frame.contentDocument) docs.push(frame.contentDocument);
    } catch {}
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

  const hasStatement = docs.some((d) =>
    statementSelectors.some((sel) =>
      [...d.querySelectorAll(sel)].some((el) => {
        if ((el.textContent ?? "").trim().length === 0) return false;
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      }),
    ),
  );
  if (!hasStatement) return false;

  return docs.some((d) =>
    [...d.querySelectorAll("textarea, [contenteditable]:not([contenteditable='false' i])")].some((el) => {
      if (el.closest("#nischay-root, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor")) return false;
      if ("readOnly" in el && (el as HTMLTextAreaElement).readOnly) return false;
      if ("disabled" in el && (el as HTMLTextAreaElement).disabled) return false;
      const r = el.getBoundingClientRect();
      return r.width >= 150 && r.height >= 80;
    }),
  );
}

const cleanText = (raw?: string | null) =>
  (raw ?? "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

// The domain itself or a subdomain; includes() would also match leetcode.com.evil.tld
const on = (hostname: string, domain: string) => hostname === domain || hostname.endsWith(`.${domain}`);

const MAX_ERROR_CHARS = 3000;
const STATUS_EXCLUDE = [
  "#nischay-root",
  ".monaco-editor",
  ".ace_editor",
  ".CodeMirror",
  ".cm-editor",
  ...GENERIC_STATEMENT_SELECTORS,
].join(", ");

const ERROR_SIGNAL =
  /\b(?:compile\s*error|compilation\s*error|runtime\s*error|wrong\s*answer|time\s*limit\s*exceeded|memory\s*limit\s*exceeded|output\s*limit\s*exceeded|presentation\s*error|internal\s*error|syntax\s*error|type\s*error|reference\s*error|name\s*error|index\s*error|key\s*error|value\s*error|segmentation\s*fault|stack\s*overflow|traceback|exception)\b/i;

const isAcceptedText = (text: string) =>
  /\bAccepted\b/i.test(text) && !/\bnot\s+accepted\b/i.test(text) && !ERROR_SIGNAL.test(text);

const isErrorText = (text: string) => ERROR_SIGNAL.test(text) || /\b(?:error|failed)\b/i.test(text);

const isHiddenEl = (el: Element, doc: Document): boolean => {
  if (el.closest("[hidden]")) return true;
  const view = doc.defaultView;
  for (let cur: Element | null = el; cur; cur = cur.parentElement) {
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

function collectAlertErrors(doc: Document, into: string[]) {
  const pushUnique = (text: string) => {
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

const visibleLocatorText = (doc: Document, selector: string) =>
  cleanText(
    [...doc.querySelectorAll(selector)]
      .filter((el) => !isHiddenEl(el, doc))
      .map((el) => cleanText(el.textContent))
      .filter(Boolean)
      .join("\n"),
  );

function leetcodeStatus(doc: Document): { error: string; accepted: boolean } {
  const subText = visibleLocatorText(doc, '[data-e2e-locator="submission-result"]');
  const conText = visibleLocatorText(doc, '[data-e2e-locator="console-result"]');

  const errorParts: string[] = [];
  if (subText && !isAcceptedText(subText) && isErrorText(subText)) errorParts.push(subText);
  if (conText && !isAcceptedText(conText) && isErrorText(conText) && !errorParts.some((e) => e.includes(conText))) {
    errorParts.push(conText);
  }
  collectAlertErrors(doc, errorParts);

  const error = cleanText(errorParts.join("\n")).slice(0, MAX_ERROR_CHARS);
  const accepted = Boolean(subText && isAcceptedText(subText) && !error);
  return { error, accepted };
}

function genericStatus(doc: Document): { error: string; accepted: boolean } {
  const errorParts: string[] = [];
  collectAlertErrors(doc, errorParts);
  return { error: cleanText(errorParts.join("\n")).slice(0, MAX_ERROR_CHARS), accepted: false };
}

export function readerFor(hostname: string, doc: Document = document) {
  if (on(hostname, "leetcode.com"))
    return {
      title: () =>
        doc.querySelector('[data-e2e-locator="question-title"]')?.textContent?.trim() ||
        doc.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim(),
      statement: () =>
        cleanText(
          doc.querySelector('[data-track-load="description_content"]')?.textContent ||
            doc.querySelector("[data-qd-rendered-description]")?.textContent,
        ),
      status: () => leetcodeStatus(doc),
    };
  if (on(hostname, "hackerrank.com"))
    return {
      title: () =>
        doc.querySelector(".challenge-page-label, h1.ui-icon-label, h1")?.textContent?.trim() ||
        doc.title.replace(/\s*\|\s*HackerRank\s*$/i, "").trim(),
      statement: () => cleanText(doc.querySelector(".challenge-body-html, .challenge_problem_statement, .problem-statement")?.textContent),
      status: () => genericStatus(doc),
    };
  if (on(hostname, "codechef.com"))
    return {
      title: () =>
        doc.querySelector("h1[class*='problem-title'], h1")?.textContent?.trim() ||
        doc.title.replace(/\s*\|\s*CodeChef\s*$/i, "").trim(),
      statement: () => cleanText(doc.querySelector("#problem-statement, div[class*='problem-statement']")?.textContent),
      status: () => genericStatus(doc),
    };

  // Generic reader for any coding website outside LeetCode, HackerRank, and CodeChef.
  return {
    title: () =>
      doc
        .querySelector('h1[class*="problem" i], h1[class*="title" i], [class*="problem-title" i], [class*="question-title" i], main h1, article h1, h1')
        ?.textContent?.trim() ||
      doc.title.replace(/\s*[-|–]\s*[^-|–]+$/, "").trim() ||
      doc.title.trim(),
    statement: () => {
      for (const sel of GENERIC_STATEMENT_SELECTORS) {
        const t = cleanText(doc.querySelector(sel)?.textContent);
        if (t) return t;
      }
      const container = doc.querySelector("main, article, [role='main']") || doc.body;
      if (!container) return "";
      const clone = container.cloneNode(true) as Element;
      clone.querySelectorAll("nav, header, footer, aside, script, style, noscript, textarea, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor, #nischay-root").forEach((n) => n.remove());
      return cleanText(clone.textContent);
    },
    status: () => genericStatus(doc),
  };
}
