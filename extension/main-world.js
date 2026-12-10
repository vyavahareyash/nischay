// Runs in the page's own JS world, where window.monaco / window.ace / CodeMirror live (content scripts can't see them).
// Inserts Pseudocode as comments at the top of the solution editor, keeping the student's code and undo history.
const COMMENT = { python: "#", python3: "#", ruby: "#", r: "#", shell: "#", sql: "--", mysql: "--", pgsql: "--" };

// The comment block for the top of the editor, `c` being the language's comment marker. Steps arrive one line each.
const commentBlock = (c, title, steps) =>
  (title ? `${c} Problem: ${title}\n` : "") + steps.map((s, i) => `${c} ${i + 1}. ${s}`).join("\n") + "\n\n";

if (!window.__nischayMainWorld) {
window.__nischayMainWorld = true;

window.addEventListener("message", (e) => {
  if (e.source !== window || e.data?.nischay !== "pseudocode") return;

  const title = e.data.title;
  const steps = e.data.steps || [];
  if (!steps.length && !title) return;

  // 1. Monaco Editor (LeetCode, HackerRank, CodeChef)
  if (window.monaco?.editor?.getEditors) {
    const editors = window.monaco.editor.getEditors() ?? [];
    // the solution editor is the tallest one; the testcase editor is small
    const ed = [...editors].sort((a, b) => (b.getLayoutInfo?.()?.height ?? 0) - (a.getLayoutInfo?.()?.height ?? 0))[0];
    const model = ed?.getModel?.();
    if (model) {
      const text = commentBlock(COMMENT[model.getLanguageId?.()] ?? "//", title, steps);
      ed.pushUndoStop();
      ed.executeEdits("nischay", [{ range: new window.monaco.Range(1, 1, 1, 1), text, forceMoveMarkers: true }]);
      ed.pushUndoStop();
      return;
    }
  }

  // 2. Ace Editor (HackerRank, CodeChef)
  if (window.ace) {
    const aceEl = document.querySelector(".ace_editor");
    if (aceEl && window.ace.edit) {
      const editor = window.ace.edit(aceEl);
      if (editor) {
        const mode = editor.session?.getMode?.()?.$id || "";
        const c = mode.includes("python") || mode.includes("ruby") ? "#" : "//";
        editor.session.insert({ row: 0, column: 0 }, commentBlock(c, title, steps));
        return;
      }
    }
  }

  // 3. CodeMirror (CodeChef / other platforms)
  const cmEl = document.querySelector(".CodeMirror");
  if (cmEl && cmEl.CodeMirror) {
    const cm = cmEl.CodeMirror;
    const mode = cm.getMode?.()?.name || "";
    const c = mode.includes("python") || mode.includes("ruby") ? "#" : "//";
    cm.replaceRange(commentBlock(c, title, steps), { line: 0, ch: 0 });
    return;
  }

  window.postMessage({ nischay: "pseudocode-failed" }, "*");
});
}
