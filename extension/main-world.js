// Runs in the page's own JS world, where editor instances live (content scripts can't see them).
// Inserts Pseudocode as comments at the top of the solution editor, keeping the student's code and undo history.
if (!window.__nischayMainWorld) {
  window.__nischayMainWorld = true;

  const COMMENT = {
    python: "#",
    python3: "#",
    py: "#",
    pypy: "#",
    pypy3: "#",
    cython: "#",
    ruby: "#",
    rb: "#",
    r: "#",
    shell: "#",
    sh: "#",
    bash: "#",
    zsh: "#",
    ksh: "#",
    powershell: "#",
    pwsh: "#",
    ps1: "#",
    perl: "#",
    elixir: "#",
    julia: "#",
    nim: "#",
    yaml: "#",
    yml: "#",
    coffeescript: "#",
    coffee: "#",
    crystal: "#",
    sql: "--",
    mysql: "--",
    pgsql: "--",
    postgresql: "--",
    postgres: "--",
    plsql: "--",
    tsql: "--",
    mssql: "--",
    sqlite: "--",
    lua: "--",
    haskell: "--",
    ada: "--",
    vhdl: "--",
    elm: "--",
    clojure: ";",
    clj: ";",
    lisp: ";",
    scheme: ";",
    racket: ";",
    rkt: ";",
    nasm: ";",
    assembly: ";",
    fortran: "!",
    vba: "'",
    vbnet: "'",
    matlab: "%",
    octave: "%",
    erlang: "%",
    erl: "%",
    prolog: "%",
    latex: "%",
    tex: "%",
  };

  const SLASH_LANGS = new Set([
    "c",
    "cpp",
    "c++",
    "cc",
    "cxx",
    "java",
    "javascript",
    "js",
    "node",
    "nodejs",
    "typescript",
    "ts",
    "csharp",
    "c#",
    "go",
    "golang",
    "rust",
    "kotlin",
    "kt",
    "swift",
    "scala",
    "dart",
    "php",
    "objective-c",
    "objc",
    "groovy",
    "solidity",
    "fsharp",
    "f#",
  ]);

  // Own keys only: page text reaches here, and "constructor" must not count as a language.
  const known = (x) => Object.hasOwn(COMMENT, x) || SLASH_LANGS.has(x);

  // The whole text must name a language ("Go to page" or "Ex 1" must not), version suffixes aside.
  const normalizeLang = (raw = "") => {
    const cleaned = String(raw)
      .toLowerCase()
      .trim()
      .replace(/^.*\//, "")
      .replace(/^(?:x-|language-|lang-)/, "")
      .replace(/\s*\([^)]*\)/g, "")
      .trim();
    if (!cleaned) return "";
    if (known(cleaned)) return cleaned;
    if (cleaned === "ms sql server" || cleaned === "sql server") return "mssql";
    if (cleaned === "shell script") return "bash";
    const base = cleaned.replace(/\s*v?\d+(?:\.\d+)*$/, "");
    return known(base) ? base : "";
  };

  const commentFor = (lang = "") => COMMENT[normalizeLang(lang)] ?? "//";

  // Inspect page language selectors (e.g. HackerRank's "Language: Python 3" dropdown, LeetCode's picker).
  const detectPageLanguage = (doc) => {
    const isLangSelect = (s) =>
      !s.closest("#nischay-root") &&
      /lang|mode|compiler/i.test(`${s.name} ${s.id} ${s.getAttribute("aria-label") || ""} ${[...(s.labels || [])].map((l) => l.textContent).join(" ")}`);
    for (const sel of [...doc.querySelectorAll("select")].filter(isLangSelect)) {
      const opt = sel.selectedOptions?.[0] || sel.options?.[sel.selectedIndex];
      for (const candidate of [opt?.textContent, sel.value]) {
        const norm = normalizeLang(candidate);
        if (norm) return norm;
      }
    }
    const found = [];
    for (const el of doc.querySelectorAll('[aria-label*="language" i], [data-e2e-locator*="lang" i], [data-cy*="lang" i], [class*="lang-select" i], [class*="language" i]')) {
      // Skip editors and code snippets (the problem statement's <code class="language-*">).
      if (el.closest("#nischay-root, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor, pre, code")) continue;
      const text = (el.textContent || "").trim();
      if (!text || text.length > 40) continue;
      const norm = normalizeLang(text.replace(/^language\s*:?\s*/i, ""));
      if (norm) found.push({ norm, selected: el.matches('[aria-selected="true"], [aria-checked="true"], [class*="selected" i], [class*="active" i]') });
    }
    // An open menu lists every language: take the selected one, and with no way to tell, don't guess.
    return (found.find((f) => f.selected) ?? (found.length === 1 ? found[0] : null))?.norm ?? "";
  };

  // Editor text one line per element: textContent alone runs the lines together, which the anchored heuristics can't read.
  const domLines = (root, lineSel) =>
    [...(root?.querySelectorAll(lineSel) ?? [])].map((l) => l.textContent.replace(/ /g, " ")).join("\n");

  const inferLanguageFromCode = (code = "") => {
    const sample = String(code).slice(0, 2000);
    if (!sample.trim()) return "";
    if (/(?:^|\n)\s*#!\s*\/(?:usr\/)?bin\/(?:env\s+)?(?:ba|z|k)?sh\b/m.test(sample)) return "bash";
    if (/(?:^|\n)\s*(?:def\s+\w+\s*\([^)]*\)\s*(?:->\s*[^:\n]+)?\s*:[ \t]*(?:#.*)?$|if\s+__name__\s*==\s*['"]__main__['"]|from\s+\w+(?:\.\w+)*\s+import\s+|#\s*Write your code here\b)/m.test(sample))
      return "python";
    if (/^\s*(?:SELECT\s[^;{}]*?\bFROM|INSERT\s+INTO|UPDATE\s+\w+\s+SET|DELETE\s+FROM|CREATE\s+TABLE|WITH\s+\w+\s+AS\s*\()/im.test(sample))
      return "sql";
    if (/(?:^|\n)\s*def\s+\w+[\s\S]*\n\s*end\b/m.test(sample) || /(?:^|\n)\s*puts\s+['"]/m.test(sample))
      return "ruby";
    if (/(?:^|\n)\s*local\s+\w+\s*=/m.test(sample))
      return "lua";
    return "";
  };

  const resolveCommentMarker = (doc, explicitLang = "", codeHint = "") => {
    const raw = String(explicitLang || "").trim();
    const explicit = raw && raw.toLowerCase() !== "plaintext" ? normalizeLang(raw) : "";
    const detected = explicit || detectPageLanguage(doc) || inferLanguageFromCode(codeHint);
    return commentFor(detected);
  };

  // The comment block for the top of the editor, `c` being the language's comment marker. Steps arrive one line each.
  const commentBlock = (c, title, steps) =>
    (title ? `${c} Problem: ${title}\n` : "") + steps.map((s, i) => `${c} ${i + 1}. ${s}`).join("\n") + "\n\n";

  // Collect the top window/document plus any same-origin iframes (some platforms embed editors in iframes).
  const contexts = () => {
    const out = [{ win: window, doc: document }];
    for (const frame of document.querySelectorAll("iframe")) {
      try {
        if (frame.contentWindow && frame.contentDocument) out.push({ win: frame.contentWindow, doc: frame.contentDocument });
      } catch {}
    }
    return out;
  };

  const byHeightDesc = (els) =>
    [...els]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.height > 0;
      })
      .sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height);

  const isMonacoEditor = (v) =>
    v && typeof v === "object" && typeof v.executeEdits === "function" && typeof v.getModel === "function";

  // Bundled Monaco (e.g. HackerRank) often keeps the editor ref inside React fiber without setting window.monaco.
  const findMonacoInDom = (el) => {
    let cur = el;
    for (let i = 0; cur && i < 6; i++, cur = cur.parentElement) {
      for (const k of Object.keys(cur)) {
        const val = cur[k];
        if (isMonacoEditor(val)) return val;
        if (!k.startsWith("__reactFiber$") && !k.startsWith("__reactInternalInstance$") && !k.startsWith("__reactProps$")) continue;
        let fiber = val;
        for (let depth = 0; fiber && depth < 8; depth++, fiber = fiber.return) {
          for (const prop of Object.values(fiber.memoizedProps || {})) {
            if (isMonacoEditor(prop)) return prop;
            if (isMonacoEditor(prop?.current)) return prop.current;
          }
          let st = fiber.memoizedState;
          for (let h = 0; st && h < 20; h++, st = st.next) {
            const ms = st.memoizedState;
            if (isMonacoEditor(ms)) return ms;
            if (isMonacoEditor(ms?.current)) return ms.current;
          }
        }
      }
    }
    return null;
  };

  const applyMonaco = (doc, ed, langHint, title, steps) => {
    const model = ed?.getModel?.();
    if (!model) return false;
    const lang = model.getLanguageId?.() || model.getModeId?.() || langHint || "";
    const code = model.getValue?.() || domLines(ed.getDomNode?.(), ".view-line") || "";
    const text = commentBlock(resolveCommentMarker(doc, lang, code), title, steps);
    ed.pushUndoStop?.();
    ed.executeEdits("nischay", [{ range: { startLineNumber: 1, startColumn: 1, endLineNumber: 1, endColumn: 1 }, text, forceMoveMarkers: true }]);
    ed.pushUndoStop?.();
    return true;
  };

  const insertInDocument = ({ win, doc }, title, steps) => {
    // 1. Monaco Editor via global window.monaco (LeetCode, CodeChef, etc.)
    if (win.monaco?.editor?.getEditors) {
      const editors = win.monaco.editor.getEditors() ?? [];
      const ed = [...editors].sort((a, b) => (b.getLayoutInfo?.()?.height ?? 0) - (a.getLayoutInfo?.()?.height ?? 0))[0];
      if (applyMonaco(doc, ed, ed?.getDomNode?.()?.dataset?.modeId, title, steps)) return true;
    }

    // 2. Bundled Monaco Editor without window.monaco (HackerRank, Webpack/Vite apps)
    for (const el of byHeightDesc(doc.querySelectorAll(".monaco-editor"))) {
      const langHint = el.dataset?.modeId || el.querySelector("[data-mode-id]")?.getAttribute("data-mode-id") || "";
      const ed = findMonacoInDom(el);
      if (applyMonaco(doc, ed, langHint, title, steps)) return true;

      const input = el.querySelector("textarea.inputarea");
      if (input) {
        const code = domLines(el, ".view-line");
        const text = commentBlock(resolveCommentMarker(doc, langHint, code), title, steps);
        input.focus();
        // shortcut: untested on real Monaco; if Ctrl/Cmd+Home is ignored the text lands at the caret, not the top
        for (const mod of ["ctrlKey", "metaKey"])
          input.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Home", code: "Home", keyCode: 36, [mod]: true, bubbles: true, cancelable: true }));
        if (typeof win.ClipboardEvent === "function" && typeof win.DataTransfer === "function") {
          const dt = new win.DataTransfer();
          dt.setData("text/plain", text);
          const ev = new win.ClipboardEvent("paste", { bubbles: true, cancelable: true, clipboardData: dt });
          input.dispatchEvent(ev);
          if (ev.defaultPrevented) return true;
        }
        if (doc.execCommand?.("insertText", false, text)) return true;
      }
    }

    // 3. Ace Editor (global window.ace or bundled el.env.editor)
    for (const el of byHeightDesc(doc.querySelectorAll(".ace_editor"))) {
      const editor = el.env?.editor ?? (win.ace?.edit ? win.ace.edit(el) : null);
      if (editor?.session?.insert) {
        const mode = editor.session?.getMode?.()?.$id || "";
        const code = editor.getValue?.() || domLines(el, ".ace_line") || "";
        editor.session.insert({ row: 0, column: 0 }, commentBlock(resolveCommentMarker(doc, mode, code), title, steps));
        return true;
      }
    }

    // 4. CodeMirror 5
    for (const el of byHeightDesc(doc.querySelectorAll(".CodeMirror"))) {
      if (el.CodeMirror?.replaceRange) {
        const rawMode = el.CodeMirror.getMode?.()?.name || el.CodeMirror.getOption?.("mode") || "";
        const mode = typeof rawMode === "object" ? rawMode?.name || "" : rawMode;
        const code = el.CodeMirror.getValue?.() || "";
        el.CodeMirror.replaceRange(commentBlock(resolveCommentMarker(doc, mode, code), title, steps), { line: 0, ch: 0 });
        return true;
      }
    }

    // 5. CodeMirror 6 (.cm-editor / .cm-content)
    for (const el of byHeightDesc(doc.querySelectorAll(".cm-editor"))) {
      const content = el.querySelector(".cm-content");
      const view = el.cmView?.view ?? content?.cmView?.view ?? el.cmView?.rootView?.view;
      const langHint = content?.dataset?.language || el.dataset?.language || "";
      const code = view?.state?.doc?.toString?.() || content?.textContent || "";
      const text = commentBlock(resolveCommentMarker(doc, langHint, code), title, steps);
      if (view?.dispatch) {
        view.dispatch({ changes: { from: 0, insert: text } });
        return true;
      }
      if (content) {
        content.focus();
        const sel = win.getSelection?.();
        if (sel) {
          const range = doc.createRange();
          range.selectNodeContents(content);
          range.collapse(true);
          sel.removeAllRanges();
          sel.addRange(range);
        }
        if (doc.execCommand?.("insertText", false, text)) return true;
      }
    }

    return false;
  };

  // Generic <textarea> or [contenteditable] editor on other coding websites. Tried only after every context's
  // editor libraries, so a stray textarea in the page can't beat a real editor in an iframe.
  const insertInTextField = ({ win, doc }, title, steps) => {
    const candidates = [...doc.querySelectorAll("textarea, [contenteditable='true']")]
      .filter((el) => {
        if (el.closest("#nischay-root, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor")) return false;
        if ("readOnly" in el && el.readOnly) return false;
        if ("disabled" in el && el.disabled) return false;
        const r = el.getBoundingClientRect();
        return r.width >= 150 && r.height >= 80;
      })
      .sort((a, b) => {
        const ra = a.getBoundingClientRect();
        const rb = b.getBoundingClientRect();
        return rb.width * rb.height - ra.width * ra.height;
      });

    const target = candidates[0];
    if (target) {
      const langHint = target.dataset?.language || target.getAttribute("data-mode") || target.getAttribute("aria-label") || "";
      const code = target.tagName === "TEXTAREA" ? target.value : target.textContent || "";
      const text = commentBlock(resolveCommentMarker(doc, langHint, code), title, steps);
      target.focus();
      if (target.tagName === "TEXTAREA") {
        target.setSelectionRange(0, 0);
        if (!doc.execCommand?.("insertText", false, text) || !target.value.startsWith(text)) {
          const setter = Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, "value")?.set;
          const next = text + target.value;
          if (setter) setter.call(target, next);
          else target.value = next;
          target.dispatchEvent(new Event("input", { bubbles: true }));
          target.dispatchEvent(new Event("change", { bubbles: true }));
        }
        return true;
      }
      const sel = win.getSelection?.();
      if (sel) {
        const range = doc.createRange();
        range.selectNodeContents(target);
        range.collapse(true);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (!doc.execCommand?.("insertText", false, text)) {
        target.prepend(doc.createTextNode(text));
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return true;
    }

    return false;
  };

  window.addEventListener("message", (e) => {
    if (e.source !== window || e.data?.nischay !== "pseudocode") return;

    const title = e.data.title;
    const steps = e.data.steps || [];
    if (!steps.length && !title) return;

    const ctxs = contexts();
    if (ctxs.some((ctx) => insertInDocument(ctx, title, steps)) || ctxs.some((ctx) => insertInTextField(ctx, title, steps))) return;

    window.postMessage({ nischay: "pseudocode-failed" }, "*");
  });
}
