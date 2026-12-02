import { dispatch, meetsContract } from "./examples/irodori/night-policy.mjs";
const study = JSON.parse(document.getElementById("study").textContent);
const get = (id) => document.getElementById(id);
const controls = ["contract", "night-plate", "capacity", "ranker", "reader"];
const marks = new Set();
const receipts = [];
const settings = () => ({
  plate: Number(get("night-plate").value),
  capacity: Number(get("capacity").value),
  ranker: get("ranker").value,
  reader: get("reader").value,
});
const key = "miko-irodori-commission-v1/";
function restore() {
  for (const name of ["pocket", "express"]) {
    try {
      const raw = localStorage.getItem(key + name);
      let c;
      try {
        c = JSON.parse(raw);
      } catch {
        c = null;
      }
      if (
        c &&
        [0, 1].includes(c.plate) &&
        Number.isInteger(c.capacity) &&
        c.capacity >= 1 &&
        c.capacity <= 5 &&
        ["proxy", "exact"].includes(c.ranker) &&
        ["first", "row"].includes(c.reader) &&
        meetsContract(
          name,
          c,
          study.shelf.asks.map((a) => dispatch(study, c, a)),
        )
      )
        marks.add(name);
      else marks.delete(name);
    } catch {
      /* The current desk remains playable with storage unavailable. */
    }
  }
}
function book() {
  get("commissions").textContent =
    "Night commissions · " +
    marks.size +
    " / 2" +
    (marks.size === 2 ? " · ✿ Lantern Archivist" : "");
}
function update() {
  const total = receipts.length;
  get("serve").disabled = total === study.shelf.asks.length;
  get("serve").textContent =
    total === 0
      ? "Serve the first guest"
      : total === 5
        ? "All five guests served"
        : "Serve guest " + (total + 1);
  const count = (field) => receipts.filter((r) => r[field]).length;
  get("meter").textContent =
    total +
    " served · " +
    count("found") +
    " requested sheets on cart → " +
    count("rightPage") +
    " selected → " +
    count("grounded") +
    " supported replies.";
}
function reset() {
  receipts.length = 0;
  get("night-log").replaceChildren();
  get("verdict").textContent = "";
  get("contract-rule").textContent =
    get("contract").value === "pocket"
      ? "Serve all five guests with the pocket plate. Find the smallest uniform cart that earns five supported replies."
      : "Serve all five guests with a one-page cart and return five supported replies.";
  update();
  book();
}
function serve() {
  const a = study.shelf.asks[receipts.length];
  if (!a) return;
  const c = settings(),
    r = dispatch(study, c, a),
    sheet = study.shelf.pages.find((p) => p.id === r.selected);
  receipts.push(r);
  const li = document.createElement("li");
  const name = document.createElement("strong");
  name.textContent = a.q;
  const text = document.createElement("p");
  text.textContent =
    sheet.station +
    " · " +
    sheet.sheet +
    " · " +
    sheet.edition +
    ". " +
    r.answer.text;
  const trace = document.createElement("small");
  trace.textContent =
    (r.found ? "Sheet aboard" : "Sheet left on shelf") +
    " → " +
    (r.rightPage ? "correct page" : "wrong page") +
    " → " +
    (r.grounded ? "supported reply" : "reply needs repair") +
    ". Exact vector pairs · " +
    r.exactPairs.toLocaleString("en-US");
  li.className = r.grounded ? "success" : "fix";
  li.append(name, text, trace);
  get("night-log").append(li);
  update();
  if (receipts.length !== study.shelf.asks.length) return;
  const nameOfContract = get("contract").value;
  if (meetsContract(nameOfContract, c, receipts)) {
    marks.add(nameOfContract);
    try {
      localStorage.setItem(key + nameOfContract, JSON.stringify(c));
      restore();
    } catch {}
    get("verdict").textContent =
      "Commission sealed. All five guests received a supported reply within the printing contract.";
  } else {
    const missing = receipts.find((r) => !r.found),
      selection = receipts.find((r) => r.found && !r.rightPage),
      reading = receipts.find((r) => r.rightPage && !r.grounded);
    get("verdict").textContent = missing
      ? "Repair the shortlist. A requested sheet stayed on the shelf. Try a wider cart or a different plate."
      : selection
        ? "Repair page selection. The cart carries a needed sheet, but the reader opened another. Try rescoring the cart."
        : reading
          ? "Repair the answer rule. You reached the requested page. Check the guest’s name and preserve an absent entry."
          : "The replies are supported. Recheck the commission’s plate and cart limits.";
  }
  book();
}
for (const id of controls) get(id).addEventListener("change", reset);
get("serve").addEventListener("click", serve);
get("restart").addEventListener("click", reset);
window.addEventListener("storage", (event) => {
  if (event.key === null || event.key.startsWith(key)) {
    restore();
    book();
  }
});
restore();
reset();
get("night-controls").disabled = false;
