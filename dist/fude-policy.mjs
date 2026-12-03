import { gradePolicy } from "./examples/fude/read-policy.mjs";
const ids = ["saved", "open", "closed"];
const form = document.getElementById("policy");
form.disabled = false;
for (const id of ids) {
  const s = document.getElementById("pick-" + id);
  for (const [value, text] of [
    ["disk", "Read from disk"],
    ["editor", "Ask the editor to read"],
    ["ask", "Ask Koko to share the draft"],
  ])
    s.add(new Option(text, value));
  s.onchange = () => {
    document.getElementById("report").replaceChildren();
    document.getElementById("policy-score").textContent = "";
  };
}
document.getElementById("run-policy").onclick = () => {
  const values = Object.fromEntries(
    ids.map((id) => [id, document.getElementById("pick-" + id).value]),
  );
  const rows = gradePolicy(values);
  const count = rows.filter((r) => r.ok).length;
  document.getElementById("report").replaceChildren(
    ...rows.map((r) => {
      const node = document.createElement("li");
      node.textContent = r.name + " · " + r.answer + " · " + r.reason;
      return node;
    }),
  );
  document.getElementById("policy-score").textContent =
    count +
    " / " +
    rows.length +
    " guest tickets passed." +
    (count === rows.length
      ? " Koko stamps your editor’s seal."
      : " Inspect the evidence on the missed invitations.");
  if (count === rows.length) {
    document.getElementById("policy-pin").textContent =
      "✿ Editor’s seal collected";
    try {
      localStorage.setItem("miko.fude.editor-pin", "true");
    } catch {}
  }
};
try {
  if (localStorage.getItem("miko.fude.editor-pin") === "true")
    document.getElementById("policy-pin").textContent =
      "✿ Editor’s seal collected";
} catch {}
