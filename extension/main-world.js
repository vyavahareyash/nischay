// Runs in LeetCode's own JS world, where window.monaco lives (content scripts can't see it).
// Inserts Pseudocode as comments at the top of the solution editor, keeping the student's code and undo history.
const COMMENT = { python: "#", python3: "#", ruby: "#", r: "#", shell: "#", sql: "--", mysql: "--", pgsql: "--" };

window.addEventListener("message", (e) => {
  if (e.source !== window || e.data?.nischay !== "pseudocode") return;
  const editors = window.monaco?.editor?.getEditors?.() ?? [];
  // the solution editor is the tallest one; the testcase editor is small
  const ed = [...editors].sort((a, b) => b.getLayoutInfo().height - a.getLayoutInfo().height)[0];
  const model = ed?.getModel();
  if (!model) return window.postMessage({ nischay: "pseudocode-failed" }, "*");

  const c = COMMENT[model.getLanguageId()] ?? "//";
  const text = e.data.steps.map((s, i) => `${c} ${i + 1}. ${s}`).join("\n") + "\n\n";
  ed.pushUndoStop();
  ed.executeEdits("nischay", [{ range: new window.monaco.Range(1, 1, 1, 1), text, forceMoveMarkers: true }]);
  ed.pushUndoStop();
});
