// Runs in the page's own JS world, where window.monaco / window.ace / CodeMirror live (content scripts can't see them).
// Inserts Pseudocode comments or generated code into the solution editor, keeping undo history.
const COMMENT = { python: "#", python3: "#", ruby: "#", r: "#", shell: "#", sql: "--", mysql: "--", pgsql: "--" };

function commentFor(langId = "") {
  const l = String(langId).toLowerCase();
  if (COMMENT[l]) return COMMENT[l];
  if (l.includes("python") || l.includes("ruby")) return "#";
  if (l.includes("sql")) return "--";
  return "//";
}

function findEditor() {
  // 1. Monaco Editor (LeetCode, HackerRank, CodeChef)
  if (window.monaco?.editor?.getEditors) {
    const editors = window.monaco.editor.getEditors() ?? [];
    // the solution editor is the tallest one; the testcase editor is small
    const ed = [...editors].sort((a, b) => (b.getLayoutInfo?.()?.height ?? 0) - (a.getLayoutInfo?.()?.height ?? 0))[0];
    const model = ed?.getModel?.();
    if (model) {
      const lang = model.getLanguageId?.() || "";
      return {
        lang,
        getValue: () => model.getValue?.() ?? "",
        prepend: (text) => {
          ed.pushUndoStop();
          ed.executeEdits("nischay", [{ range: new window.monaco.Range(1, 1, 1, 1), text, forceMoveMarkers: true }]);
          ed.pushUndoStop();
        },
        replaceAll: (text) => {
          ed.pushUndoStop();
          const range = model.getFullModelRange ? model.getFullModelRange() : new window.monaco.Range(1, 1, 1, 1);
          ed.executeEdits("nischay-code", [{ range, text, forceMoveMarkers: true }]);
          ed.pushUndoStop();
        },
      };
    }
  }

  // 2. Ace Editor (HackerRank, CodeChef)
  if (window.ace) {
    const aceEl = document.querySelector(".ace_editor");
    if (aceEl && window.ace.edit) {
      const editor = window.ace.edit(aceEl);
      if (editor) {
        const mode = editor.session?.getMode?.()?.$id || "";
        const lang = mode.split("/").pop() || mode;
        return {
          lang,
          getValue: () => editor.getValue?.() ?? "",
          prepend: (text) => editor.session.insert({ row: 0, column: 0 }, text),
          replaceAll: (text) => editor.setValue(text, -1),
        };
      }
    }
  }

  // 3. CodeMirror (CodeChef / other platforms)
  const cmEl = document.querySelector(".CodeMirror");
  if (cmEl && cmEl.CodeMirror) {
    const cm = cmEl.CodeMirror;
    const mode = cm.getMode?.()?.name || "";
    return {
      lang: mode,
      getValue: () => cm.getValue?.() ?? "",
      prepend: (text) => cm.replaceRange(text, { line: 0, ch: 0 }),
      replaceAll: (text) => cm.setValue(text),
    };
  }

  return null;
}

function leadingCommentBlock(source, commentPrefix) {
  const lines = String(source || "").split("\n");
  const kept = [];
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed.startsWith(commentPrefix) || trimmed.startsWith("//") || trimmed.startsWith("#") || trimmed.startsWith("--")) {
      kept.push(line);
    } else if (trimmed === "" && kept.length > 0) {
      break;
    } else {
      break;
    }
  }
  return kept.join("\n").trim();
}

window.addEventListener("message", (e) => {
  if (e.source !== window) return;

  if (e.data?.nischay === "get-editor-language") {
    const ed = findEditor();
    window.postMessage({ nischay: "editor-language", language: ed?.lang || "" }, "*");
    return;
  }

  if (e.data?.nischay === "pseudocode") {
    const title = e.data.title;
    const steps = e.data.steps || [];
    if (!steps.length && !title) return;
    const ed = findEditor();
    if (!ed) return window.postMessage({ nischay: "pseudocode-failed" }, "*");
    const c = commentFor(ed.lang);
    const header = title ? `${c} Problem: ${title}\n` : "";
    const stepsText = steps.map((s, i) => `${c} ${i + 1}. ${s}`).join("\n");
    ed.prepend(header + stepsText + "\n\n");
    return;
  }

  if (e.data?.nischay === "code") {
    const code = e.data.code || "";
    if (!code) return;
    const ed = findEditor();
    if (!ed) return window.postMessage({ nischay: "pseudocode-failed" }, "*");
    const c = commentFor(ed.lang);
    const comments = leadingCommentBlock(ed.getValue(), c);
    const nextText = comments && !code.trimStart().startsWith(comments) ? `${comments}\n\n${code}` : code;
    ed.replaceAll(nextText);
  }
});
