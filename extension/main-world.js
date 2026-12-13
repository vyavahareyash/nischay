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
    oracle: "--",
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
    vb: "'",
    vba: "'",
    vbnet: "'",
    tcl: "#",
    dockerfile: "#",
    toml: "#",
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

  const ALIASES = {
    "ms sql server": "mssql",
    "sql server": "mssql",
    "shell script": "bash",
    "vb.net": "vbnet",
    "visual basic": "vbnet",
    "visual basic .net": "vbnet",
    "common lisp": "lisp",
    "common-lisp": "lisp",
    rsrc: "r",
    pyth: "python",
  };

  // Own keys only: page text reaches here, and "constructor" must not count as a language.
  const known = (x) => Object.hasOwn(COMMENT, x) || SLASH_LANGS.has(x);
  const resolveLang = (s) => (known(s) ? s : Object.hasOwn(ALIASES, s) ? ALIASES[s] : "");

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
    return resolveLang(cleaned) || resolveLang(cleaned.replace(/\s*v?\d+(?:\.\d+)*$/, ""));
  };

  const commentFor = (lang = "") => COMMENT[normalizeLang(lang)] ?? "//";

  // Inspect page language selectors (e.g. HackerRank's "Language: Python 3" dropdown, LeetCode's picker).
  const detectPageLanguage = (doc) => {
    const isLangSelect = (s) =>
      !s.closest("#nischay-root") &&
      (/lang|mode|compiler/i.test(
        `${s.name} ${s.id} ${s.getAttribute("aria-label") || ""} ${s.getAttribute("data-e2e-locator") || ""} ${s.getAttribute("data-cy") || ""} ${[...(s.labels || [])].map((l) => l.textContent).join(" ")}`,
      ) ||
        /(?:^|[\s_-])lang(?:uage)?(?:$|[\s_-])/i.test(s.className));
    for (const sel of [...doc.querySelectorAll("select")].filter(isLangSelect)) {
      const opt = sel.selectedOptions?.[0] || sel.options?.[sel.selectedIndex];
      for (const candidate of [opt?.textContent, sel.value]) {
        const norm = normalizeLang(candidate);
        if (norm) return norm;
      }
    }
    const found = [];
    for (const el of doc.querySelectorAll('[aria-label*="language" i], [data-e2e-locator*="lang" i], [data-cy*="lang" i], [class*="lang-select" i], [class*="language" i]')) {
      // Skip editors, selects (handled above), and code snippets (the problem statement's <code class="language-*">).
      if (el.closest("#nischay-root, .monaco-editor, .ace_editor, .CodeMirror, .cm-editor, pre, code, select")) continue;
      const text = (el.textContent || "").trim();
      if (!text || text.length > 40) continue;
      const norm = normalizeLang(text.replace(/^language\s*:?\s*/i, ""));
      if (norm) found.push({ el, norm, selected: el.matches('[aria-selected="true"], [aria-checked="true"], [class*="selected" i], [class*="active" i]') });
    }
    const selected = found.find((f) => f.selected);
    if (selected) return selected.norm;
    // Nested widget elements (e.g. .language-selector > .language-value) match twice; collapse to the innermost match.
    const leaves = found.filter((a) => !found.some((b) => b !== a && a.el.contains(b.el)));
    return leaves.length === 1 ? leaves[0].norm : "";
  };

  // Editor text one line per element: Monaco recycles .view-line nodes out of DOM order using style.top,
  // so sort positioned lines visually to keep top-of-file heuristics within the 2,000-char window.
  const domLines = (root, lineSel) =>
    [...(root?.querySelectorAll(lineSel) ?? [])]
      .map((l, i) => {
        const top = parseFloat(l.style?.top);
        return { l, top: Number.isFinite(top) ? top : Infinity, i };
      })
      .sort((a, b) => (a.top !== b.top ? a.top - b.top : a.i - b.i))
      .map(({ l }) => l.textContent.replace(/\u00a0/g, " "))
      .join("\n");

  const inferLanguageFromCode = (code = "") => {
    const sample = String(code).slice(0, 2000);
    if (!sample.trim()) return "";
    const shebang = sample.match(/^\s*#!([^\n]+)/);
    if (shebang) {
      const cmd = shebang[1].trim().replace(/^(?:\/\S*\/)?env\s+(?:-\S+\s+)*/, "").replace(/^.*\//, "").split(/\s+/)[0].toLowerCase();
      if (/^(?:ba|z|k|da)?sh$/.test(cmd)) return "bash";
      if (/^(?:python|pypy)\d*(?:\.\d+)*$/.test(cmd)) return "python";
      if (cmd === "rscript") return "r";
      if (cmd === "node" || cmd === "nodejs" || cmd === "deno" || cmd === "bun") return "javascript";
      if (known(cmd)) return cmd;
    }
    if (
      /(?:^|\n)\s*(?:function\s+[a-zA-Z_][\w-]*(?:\s*\(\s*\))?|[a-zA-Z_][\w-]*\s*\(\s*\))\s*\{(?:[^\n}]*\n){0,4}[^\n}]*\blocal\s+(?:-[a-zA-Z]+\s+)*[a-zA-Z_]\w*=/m.test(sample) ||
      /(?:^|\n)\s*if\s+\[\[[^\n]+\]\]\s*;\s*then\b/m.test(sample)
    )
      return "bash";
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

  const resolveLanguage = (doc, explicitLang = "", codeHint = "") => {
    let explicit = "";
    for (const candidate of Array.isArray(explicitLang) ? explicitLang : [explicitLang]) {
      const raw = String(candidate || "").trim();
      if (!raw || raw.toLowerCase() === "plaintext") continue;
      explicit = normalizeLang(raw);
      if (explicit) break;
    }
    // Check the editor's own document and starter code before falling back to a host page's selector from an iframe.
    return (
      explicit ||
      detectPageLanguage(doc) ||
      inferLanguageFromCode(codeHint) ||
      (doc !== document ? detectPageLanguage(document) : "")
    );
  };

  const resolveCommentMarker = (doc, explicitLang = "", codeHint = "") => commentFor(resolveLanguage(doc, explicitLang, codeHint));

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

  const isVisibleEl = (win, el) => {
    if (!el || el.isConnected === false) return false;
    const r = el.getBoundingClientRect?.();
    if (r && (r.width <= 0 || r.height <= 0)) return false;
    if (typeof win?.Element === "function" && el instanceof win.Element) {
      const s = win.getComputedStyle?.(el);
      if (s && (s.display === "none" || s.visibility === "hidden" || s.visibility === "collapse")) return false;
      if (el.checkVisibility && !el.checkVisibility({ checkVisibilityCSS: true })) return false;
    }
    return true;
  };

  const isReadOnlyMonaco = (win, ed, dom = ed?.getDomNode?.()) => {
    try {
      const roOpt = win.monaco?.editor?.EditorOption?.readOnly;
      if (roOpt != null && ed?.getOption?.(roOpt) === true) return true;
      if (ed?.getRawOptions?.()?.readOnly === true) return true;
    } catch {}
    if (dom?.getAttribute?.("aria-readonly") === "true") return true;
    const input = dom?.querySelector?.("textarea.inputarea");
    return Boolean(input && (input.readOnly || input.disabled || input.getAttribute?.("aria-readonly") === "true"));
  };

  const isUsableMonaco = (win, ed) => {
    const info = ed?.getLayoutInfo?.();
    if (info && ((info.height != null && info.height <= 0) || (info.width != null && info.width <= 0))) return false;
    const dom = ed?.getDomNode?.();
    return (dom ? isVisibleEl(win, dom) : true) && !isReadOnlyMonaco(win, ed, dom);
  };

  const monacoHeight = (ed) => ed?.getDomNode?.()?.getBoundingClientRect?.()?.height || ed?.getLayoutInfo?.()?.height || 0;

  const byHeightDesc = (win, els) =>
    [...els].filter((el) => isVisibleEl(win, el)).sort((a, b) => b.getBoundingClientRect().height - a.getBoundingClientRect().height);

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

  const monacoLangHint = (el) => [el?.dataset?.modeId, el?.querySelector?.("[data-mode-id]")?.getAttribute?.("data-mode-id")];

  const alreadyPresent = (code, text, marker, title, steps, fromHydrate) => {
    const norm = String(code || "").replace(/\r\n/g, "\n").replace(/\u00a0/g, " ");
    if (norm.trimStart().startsWith(text.trimEnd()) || norm.includes(text.trimEnd())) return true;
    if (!fromHydrate) return false;
    if (title && norm.includes(`${marker} Problem: ${title}`)) return true;
    return steps.some((s, i) => norm.includes(`${marker} ${i + 1}. ${s}`));
  };

  const prepareBlock = (doc, hints, code, title, steps, fromHydrate) => {
    const marker = resolveCommentMarker(doc, hints, code);
    const text = commentBlock(marker, title, steps);
    return alreadyPresent(code, text, marker, title, steps, fromHydrate) ? null : text;
  };

  const lineOffset = (code, lineNum) => {
    let offset = 0;
    for (let i = 1; i < lineNum; i++) {
      const nl = code.indexOf("\n", offset);
      if (nl === -1) return code.length;
      offset = nl + 1;
    }
    return offset;
  };

  const resolveTargetLine = (code, targetLine) => {
    const str = String(code || "");
    const lines = str.split("\n");
    const n = targetLine == null || typeof targetLine === "boolean" ? NaN : Number(targetLine);
    const lineNum = Number.isInteger(n) && n >= 1 && n <= lines.length ? n : 1;
    const indent = (lines[lineNum - 1]?.match(/^[ \t]*/) || [""])[0];
    return { lineNum, indent, offset: lineOffset(str, lineNum) };
  };

  const monacoAdapter = (doc, ed, el) => {
    const model = ed?.getModel?.();
    if (!model) return null;
    const dom = el || ed.getDomNode?.();
    return {
      doc,
      langHints: [model.getLanguageId?.(), model.getModeId?.(), ...monacoLangHint(dom)],
      getCode: () => {
        const raw = model.getValue?.();
        return raw != null ? String(raw) : domLines(dom, ".view-line");
      },
      insertAt: (lineNum, _offset, text) => {
        ed.pushUndoStop?.();
        ed.executeEdits("nischay", [{ range: { startLineNumber: lineNum, startColumn: 1, endLineNumber: lineNum, endColumn: 1 }, text, forceMoveMarkers: true }]);
        ed.pushUndoStop?.();
        return true;
      },
    };
  };

  const monacoDomAdapter = (win, doc, el) => {
    const input = el.querySelector("textarea.inputarea");
    if (!input) return null;
    return {
      doc,
      langHints: monacoLangHint(el),
      getCode: () => domLines(el, ".view-line"),
      insertAt: (lineNum, _offset, text) => {
        if (lineNum !== 1) return false;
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
        return Boolean(doc.execCommand?.("insertText", false, text));
      },
    };
  };

  const aceAdapter = (doc, el, editor) => {
    if (!editor?.session?.insert && !editor?.getValue && !editor?.session?.getValue) return null;
    return {
      doc,
      langHints: editor.session?.getMode?.()?.$id || "",
      getCode: () => {
        const raw = editor.getValue?.() ?? editor.session?.getValue?.();
        return raw != null ? String(raw) : domLines(el, ".ace_line");
      },
      insertAt: editor.session?.insert
        ? (lineNum, _offset, text) => {
            editor.session.insert({ row: lineNum - 1, column: 0 }, text);
            return true;
          }
        : null,
    };
  };

  const cm5Adapter = (doc, el) => {
    const cm = el.CodeMirror;
    if (!cm) return null;
    const rawOpt = cm.getOption?.("mode") || "";
    const optMode = typeof rawOpt === "object" ? rawOpt?.name || "" : rawOpt;
    return {
      doc,
      langHints: [cm.getMode?.()?.name || "", optMode],
      getCode: () => {
        const raw = cm.getValue?.();
        return raw != null ? String(raw) : domLines(el, ".CodeMirror-line");
      },
      insertAt: cm.replaceRange
        ? (lineNum, _offset, text) => {
            cm.replaceRange(text, { line: lineNum - 1, ch: 0 });
            return true;
          }
        : null,
    };
  };

  const cm6Adapter = (win, doc, el) => {
    const content = el.querySelector(".cm-content");
    if (content?.getAttribute?.("contenteditable") === "false") return null;
    const view = el.cmView?.view ?? content?.cmView?.view ?? el.cmView?.rootView?.view;
    if (!view?.dispatch && !content) return null;
    return {
      doc,
      langHints: [content?.dataset?.language, el.dataset?.language],
      getCode: () => {
        const raw = view?.state?.doc?.toString?.();
        return raw != null ? String(raw) : domLines(content, ".cm-line") || content?.textContent || "";
      },
      insertAt: (lineNum, offset, text) => {
        if (view?.dispatch) {
          view.dispatch({ changes: { from: offset, insert: text } });
          return true;
        }
        if (content && lineNum === 1) {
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
        return false;
      },
    };
  };

  const textFieldAdapter = (win, doc, target) => ({
    doc,
    langHints: [target.dataset?.language, target.getAttribute("data-mode"), target.getAttribute("aria-label")],
    getCode: () => (target.tagName === "TEXTAREA" ? target.value : target.textContent || ""),
    insertAt: (_lineNum, offset, text) => {
      target.focus();
      if (target.tagName === "TEXTAREA") {
        const before = target.value;
        const expected = before.slice(0, offset) + text + before.slice(offset);
        target.setSelectionRange(offset, offset);
        if (!doc.execCommand?.("insertText", false, text) || target.value !== expected) {
          const setter = Object.getOwnPropertyDescriptor(win.HTMLTextAreaElement.prototype, "value")?.set;
          if (setter) setter.call(target, expected);
          else target.value = expected;
          target.dispatchEvent(new Event("input", { bubbles: true }));
          target.dispatchEvent(new Event("change", { bubbles: true }));
        }
        return true;
      }
      const sel = win.getSelection?.();
      if (sel) {
        const range = doc.createRange();
        if (offset === 0) {
          range.selectNodeContents(target);
          range.collapse(true);
        } else {
          const walker = doc.createTreeWalker(target, win.NodeFilter?.SHOW_TEXT ?? 4);
          let rem = offset;
          let placed = false;
          let node;
          while ((node = walker.nextNode())) {
            const len = node.nodeValue?.length ?? 0;
            if (rem <= len) {
              range.setStart(node, rem);
              range.collapse(true);
              placed = true;
              break;
            }
            rem -= len;
          }
          if (!placed) {
            range.selectNodeContents(target);
            range.collapse(false);
          }
        }
        sel.removeAllRanges();
        sel.addRange(range);
      }
      if (!doc.execCommand?.("insertText", false, text)) {
        if (offset === 0) {
          target.prepend(doc.createTextNode(text));
        } else {
          const val = target.textContent || "";
          target.textContent = val.slice(0, offset) + text + val.slice(offset);
        }
        target.dispatchEvent(new Event("input", { bubbles: true }));
      }
      return true;
    },
  });

  function* discoverEditors(ctxs) {
    for (const { win, doc } of ctxs) {
      // 1. Monaco Editor via global window.monaco (LeetCode, CodeChef, etc.)
      if (win.monaco?.editor?.getEditors) {
        const editors = (win.monaco.editor.getEditors() ?? []).filter((ed) => isUsableMonaco(win, ed)).sort((a, b) => monacoHeight(b) - monacoHeight(a));
        for (const ed of editors) {
          const adapter = monacoAdapter(doc, ed, ed?.getDomNode?.());
          if (adapter) yield adapter;
        }
      }

      // 2. Bundled Monaco Editor without window.monaco (HackerRank, Webpack/Vite apps)
      for (const el of byHeightDesc(win, doc.querySelectorAll(".monaco-editor"))) {
        const ed = findMonacoInDom(el);
        if (isReadOnlyMonaco(win, ed, el)) continue;
        const adapter = monacoAdapter(doc, ed, el) ?? monacoDomAdapter(win, doc, el);
        if (adapter) yield adapter;
      }

      // 3. Ace Editor (global window.ace or bundled el.env.editor)
      for (const el of byHeightDesc(win, doc.querySelectorAll(".ace_editor"))) {
        const editor = el.env?.editor ?? (win.ace?.edit ? win.ace.edit(el) : null);
        if (el.classList?.contains("ace_readOnly") || editor?.getReadOnly?.()) continue;
        const adapter = aceAdapter(doc, el, editor);
        if (adapter) yield adapter;
      }

      // 4. CodeMirror 5
      for (const el of byHeightDesc(win, doc.querySelectorAll(".CodeMirror"))) {
        if (el.classList?.contains("CodeMirror-readonly") || el.CodeMirror?.getOption?.("readOnly") === true) continue;
        const adapter = cm5Adapter(doc, el);
        if (adapter) yield adapter;
      }

      // 5. CodeMirror 6 (.cm-editor / .cm-content)
      for (const el of byHeightDesc(win, doc.querySelectorAll(".cm-editor"))) {
        const adapter = cm6Adapter(win, doc, el);
        if (adapter) yield adapter;
      }
    }

    // 6. Generic <textarea> or [contenteditable] editor on other coding websites. Tried only after every context's
    // editor libraries, so a stray textarea in the page can't beat a real editor in an iframe.
    for (const { win, doc } of ctxs) {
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

      if (candidates[0]) yield textFieldAdapter(win, doc, candidates[0]);
    }
  }

  const handlePseudocode = (title, steps, fromHydrate) => {
    for (const ed of discoverEditors(contexts())) {
      if (!ed.insertAt) continue;
      const text = prepareBlock(ed.doc, ed.langHints, ed.getCode(), title, steps, fromHydrate);
      if (!text) return true;
      if (ed.insertAt(1, 0, text)) return true;
    }
    return false;
  };

  const handleReadCode = (id) => {
    for (const ed of discoverEditors(contexts())) {
      const code = ed.getCode();
      const lang = resolveLanguage(ed.doc, ed.langHints, code);
      window.postMessage({ nischay: "code-read", id, code, lang }, "*");
      return;
    }
    window.postMessage({ nischay: "code-read", id, code: "", lang: "" }, "*");
  };

  const sanitizeHint = (hint) => {
    let clean = String(hint ?? "")
      .replace(/```[a-zA-Z0-9_+-]*(?=\s*[\r\n])/g, "")
      .replace(/```/g, "")
      .replace(/[\r\n]+/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    clean = clean
      .replace(/^(?:(?:\/\/+|--+|#+)\s*)+/, "")
      .replace(/^hint\s*:\s*/i, "")
      .replace(/^(?:(?:\/\/+|--+|#+)\s*)+/, "")
      .trim();
    return clean.slice(0, 160).trim();
  };

  const handleCodeHint = (hint, targetLine) => {
    const cleanHint = sanitizeHint(hint);
    if (!cleanHint) return;
    for (const ed of discoverEditors(contexts())) {
      if (!ed.insertAt) continue;
      const code = ed.getCode();
      const marker = resolveCommentMarker(ed.doc, ed.langHints, code);
      const { lineNum, indent, offset } = resolveTargetLine(code, targetLine);
      const commentLine = `${indent}${marker} Hint: ${cleanHint}\n`;
      if (ed.insertAt(lineNum, offset, commentLine)) return;
    }
    window.postMessage({ nischay: "code-hint-failed" }, "*");
  };

  window.addEventListener("message", (e) => {
    if (e.source !== window || !e.data?.nischay) return;

    if (e.data.nischay === "pseudocode") {
      const title = e.data.title;
      const steps = e.data.steps || [];
      const fromHydrate = Boolean(e.data.fromHydrate);
      if (!steps.length && !title) return;
      if (!handlePseudocode(title, steps, fromHydrate)) {
        window.postMessage({ nischay: "pseudocode-failed", fromHydrate }, "*");
      }
      return;
    }

    if (e.data.nischay === "read-code") {
      handleReadCode(e.data.id);
      return;
    }

    if (e.data.nischay === "code-hint") {
      handleCodeHint(e.data.hint, e.data.targetLine);
    }
  });
}
