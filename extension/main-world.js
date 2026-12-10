// Runs in the page's own JS world, where editor instances live (content scripts can't see them).
// Inserts Pseudocode as comments at the top of the solution editor, keeping the student's code and undo history.
if (!window.__nischayMainWorld) {
  window.__nischayMainWorld = true;

  const COMMENT = {
    python: "#",
    python3: "#",
    py: "#",
    ruby: "#",
    rb: "#",
    r: "#",
    shell: "#",
    sh: "#",
    bash: "#",
    zsh: "#",
    perl: "#",
    yaml: "#",
    sql: "--",
    mysql: "--",
    pgsql: "--",
    plsql: "--",
    sqlite: "--",
    lua: "--",
    haskell: "--",
  };

  const commentFor = (lang = "") => {
    const k = String(lang).toLowerCase().replace(/^.*[/:-]/, "").trim();
    return COMMENT[k] ?? "//"; // exact: a prefix match would give rust/racket the "r" marker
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

  const applyMonaco = (ed, langHint, title, steps) => {
    const model = ed?.getModel?.();
    if (!model) return false;
    const lang = model.getLanguageId?.() || langHint || "";
    const text = commentBlock(commentFor(lang), title, steps);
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
      if (applyMonaco(ed, ed?.getDomNode?.()?.dataset?.modeId, title, steps)) return true;
    }

    // 2. Bundled Monaco Editor without window.monaco (HackerRank, Webpack/Vite apps)
    for (const el of byHeightDesc(doc.querySelectorAll(".monaco-editor"))) {
      const langHint = el.dataset?.modeId || el.querySelector("[data-mode-id]")?.getAttribute("data-mode-id") || "";
      const ed = findMonacoInDom(el);
      if (applyMonaco(ed, langHint, title, steps)) return true;

      const input = el.querySelector("textarea.inputarea");
      if (input) {
        const text = commentBlock(commentFor(langHint), title, steps);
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
        editor.session.insert({ row: 0, column: 0 }, commentBlock(commentFor(mode), title, steps));
        return true;
      }
    }

    // 4. CodeMirror 5
    for (const el of byHeightDesc(doc.querySelectorAll(".CodeMirror"))) {
      if (el.CodeMirror?.replaceRange) {
        const mode = el.CodeMirror.getMode?.()?.name || "";
        el.CodeMirror.replaceRange(commentBlock(commentFor(mode), title, steps), { line: 0, ch: 0 });
        return true;
      }
    }

    // 5. CodeMirror 6 (.cm-editor / .cm-content)
    for (const el of byHeightDesc(doc.querySelectorAll(".cm-editor"))) {
      const content = el.querySelector(".cm-content");
      const view = el.cmView?.view ?? content?.cmView?.view ?? el.cmView?.rootView?.view;
      const langHint = content?.dataset?.language || el.dataset?.language || "";
      const text = commentBlock(commentFor(langHint), title, steps);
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
      const langHint = target.dataset?.language || target.getAttribute("data-mode") || "";
      const text = commentBlock(commentFor(langHint), title, steps);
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
