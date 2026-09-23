// Course handout builder: one state object, a form that edits it, a preview that renders it.
"use strict";

const STORE = "handout-draft-v1";
const form = document.getElementById("form");
const pages = document.getElementById("pages");

// Repeatable sections. `inline` rows are a single field labelled by `tag` (T1, R2, …); the
// rest are collapsible cards titled by `title(item, i)`, with `half` fields sharing a line.
const LISTS = {
  objectives: { inline: true, tag: () => "•", add: "Add objective",
    fields: [{ f: "text", ph: "Understand the principles of …" }] },
  instructors: { inline: true, tag: (i) => `${i + 1}.`, add: "Add instructor",
    fields: [{ f: "text", ph: "Prof. …" }] },
  staff: { add: "Add group", title: (r, i) => r.heading.trim() || `Group ${i + 1}`, fields: [
    { f: "heading", label: "Heading", ph: "Teaching Assistants" },
    { f: "names", label: "Names", ph: "Separated by commas, e.g. Ravi Teja, Sneha Iyer" },
  ] },
  textbooks: { inline: true, tag: (i) => `T${i + 1}`, add: "Add text book",
    fields: [{ f: "text", ph: "Book name, Author (Year, Edition)" }] },
  references: { inline: true, tag: (i) => `R${i + 1}`, add: "Add reference book",
    fields: [{ f: "text", ph: "Book name, Author (Year, Edition)" }] },
  plan: { add: "Add plan row", title: (r, i) => (r.lectures.trim() ? `${state.planUnit === "Week" ? "Week" : "Lectures"} ${r.lectures.trim()}` : `Plan row ${i + 1}`), fields: [
    { f: "lectures", label: "Lectures / week", ph: "1-2", half: true },
    { f: "chapter", label: "Chapter / reading", ph: "T1: Ch. 1", half: true },
    { f: "objective", label: "Learning objective", area: 2, ph: "To understand …" },
    { f: "topics", label: "Topics to be covered", area: 3 },
  ] },
  evaluation: { add: "Add component", title: (r, i) => r.component.trim() || `Component ${i + 1}`, fields: [
    { f: "component", label: "Component", ph: "Mid-Semester Test" },
    { f: "duration", label: "Duration", ph: "90 min", half: true },
    { f: "weight", label: "Weightage (%)", type: "number", half: true },
    { f: "schedule", label: "Date & time", ph: "As per Institute Timetable", half: true },
    { f: "nature", label: "Nature", suggest: ["Closed Book", "Open Book", "Partially Open Book"], half: true },
  ] },
  experiments: { inline: true, tag: (i) => `${i + 1}.`, add: "Add experiment", fields: [
    { f: "name", label: "Experiment", ph: "Experiment", flex: 3 },
    { f: "ref", label: "Reference to text", ph: "Reference, e.g. TB2 Exp 5", flex: 1 },
  ] },
  extra: { add: "Add section", title: (r, i) => r.heading.trim() || `Section ${i + 1}`, fields: [
    { f: "heading", label: "Heading" },
    { f: "body", label: "Text", area: 4, ph: "Start lines with - for a bulleted list" },
  ] },
};

function defaults() {
  const now = new Date();
  const y = now.getFullYear();
  const first = now.getMonth() >= 5; // June onwards plans the first semester
  return {
    campus: "Hyderabad",
    semester: first ? "First Semester" : "Second Semester",
    year: first ? `${y}-${y + 1}` : `${y - 1}-${y}`,
    date: fromInputDate(now.toISOString().slice(0, 10)),
    courseNo: "", courseTitle: "", ic: "", instructors: [{ text: "" }],
    staff: [{ heading: "Teaching Assistants", names: "" }],
    scope: "", description: "",
    objectivesIntro: "At the end of this course, students will be able to:",
    objectives: [{ text: "" }],
    textbooks: [{ text: "" }],
    references: [{ text: "" }],
    planUnit: "Lecture No.", chapterHeading: "Chapter in the Text Book", planNote: "",
    plan: [{ lectures: "1-2", objective: "", topics: "", chapter: "" }],
    evaluation: [
      { component: "Quizzes", duration: "", weight: 10, schedule: "During class hours", nature: "Open Book" },
      { component: "Mid-Semester Test", duration: "90 min", weight: 30, schedule: "As per Institute Timetable", nature: "Closed Book" },
      { component: "Comprehensive Examination", duration: "180 min", weight: 40, schedule: "As per Institute Timetable", nature: "Closed Book" },
      { component: "Assignments", duration: "", weight: 20, schedule: "TBA", nature: "Open Book" },
    ],
    evalNote: "",
    labEnabled: false, experiments: [{ name: "", ref: "" }],
    chamber: "To be announced in the class.",
    notices: "All notices concerning the course will be displayed on the LMS.",
    makeup: "Make-up shall be granted only for genuine cases with prior intimation and valid documentary proof, at least one day before the exam.",
    nc: "",
    honesty: "Academic honesty and integrity are to be maintained by all the students throughout the semester and no type of academic dishonesty is acceptable.",
    extra: [],
  };
}

let state = load() || defaults();

function load() {
  try {
    const raw = localStorage.getItem(STORE);
    return raw ? normalize(JSON.parse(raw)) : null;
  } catch { return null; }
}
// Bring a draft into the shape the form expects: a saved draft, or JSON a chatbot wrote.
// Whatever had to be changed or dropped is described in `notes`.
function normalize(data, notes = []) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Expected a JSON object with the handout's fields.");
  const base = defaults();
  const out = {};
  for (const [k, def] of Object.entries(base)) {
    const v = data[k];
    if (LISTS[k]) out[k] = v == null ? [] : normalizeList(k, v, notes);
    else if (v == null) out[k] = def;
    else if (typeof def === "boolean") out[k] = v === true || v === "true";
    else out[k] = String(v);
  }
  if (data.labEnabled == null && out.experiments.length) out.labEnabled = true;
  for (const [k, allowed] of Object.entries(choices())) {
    if (!allowed.includes(out[k])) {
      notes.push(`"${out[k]}" is not a ${k === "planUnit" ? "plan numbering" : k} option, so "${base[k]}" was kept.`);
      out[k] = base[k];
    }
  }
  if (out.date) {
    const date = parseDate(out.date);
    if (!date) notes.push(`The date "${out.date}" is not in DD/MM/YYYY form and was left blank.`);
    out.date = date;
  }
  const unknown = Object.keys(data).filter((k) => !(k in base));
  if (unknown.length) notes.push(`Ignored fields the form does not have: ${unknown.join(", ")}.`);
  return out;
}

// A list is rows of objects; a single-field list may also be plain strings, as the import
// prompt asks for. Empty rows are dropped.
function normalizeList(key, value, notes) {
  const fields = LISTS[key].fields.map((fd) => fd.f);
  if (!Array.isArray(value)) {
    notes.push(`"${key}" should be a list and was ignored.`);
    return [];
  }
  return value
    .map((item) => {
      if (item === null || typeof item !== "object") item = { [fields[0]]: item };
      // A list of names given as an array becomes one comma-separated string.
      const text = (v) => (Array.isArray(v) ? v.join(", ") : String(v ?? "")).trim();
      return Object.fromEntries(fields.map((f) => [f, f === "weight" ? toWeight(item[f], notes) : text(item[f])]));
    })
    .filter((row) => fields.some((f) => String(row[f]).trim()));
}

function toWeight(v, notes) {
  if (v === "" || v == null) return "";
  const n = typeof v === "number" ? v : parseFloat(String(v).replace("%", ""));
  if (Number.isFinite(n)) return n;
  notes.push(`Weightage "${v}" is not a number and was left blank.`);
  return "";
}

// Dates are DD/MM/YYYY everywhere: in the draft, saved files, imports and the handout.
// Only the native date input speaks YYYY-MM-DD, so it is converted at that one boundary.
// `parseDate` also takes - or . as the separator and single digits, and gives "" for
// anything else or an impossible date.
function parseDate(text) {
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(text.trim());
  if (!m) return "";
  const [d, mo, y] = [+m[1], +m[2], +m[3]];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) return "";
  return `${String(d).padStart(2, "0")}/${String(mo).padStart(2, "0")}/${y}`;
}
function toInputDate(date) {
  return date.split("/").reverse().join("-");
}
function fromInputDate(value) {
  return value ? value.split("-").reverse().join("/") : "";
}

// Allowed values of each dropdown, as the form defines them.
function choices() {
  return Object.fromEntries([...form.querySelectorAll("select")].map((sel) => [sel.name, [...sel.options].map((o) => o.value)]));
}
function persist() {
  try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* private mode: draft stays in memory */ }
}

// ---------- form ----------

function fillForm() {
  for (const input of form.elements) {
    if (!input.name || !(input.name in state)) continue;
    if (input.type === "checkbox") input.checked = !!state[input.name];
    else if (input.type === "date") input.value = toInputDate(state[input.name]);
    else input.value = state[input.name] ?? "";
  }
  for (const box of form.querySelectorAll("[data-list]")) renderList(box.dataset.list);
  document.getElementById("lab-fields").hidden = !state.labEnabled;
  syncSelects();
}

function renderList(key) {
  const spec = LISTS[key];
  const box = form.querySelector(`[data-list="${key}"]`);
  box.replaceChildren();
  state[key].forEach((item, i) => {
    const tools = el("div", { class: "row-tools" });
    tools.append(
      el("button", { type: "button", "data-act": "up", "data-list": key, "data-i": i, title: "Move up", "aria-label": "Move up" }, "▲"),
      el("button", { type: "button", "data-act": "down", "data-list": key, "data-i": i, title: "Move down", "aria-label": "Move down" }, "▼"),
      el("button", { type: "button", "data-act": "del", "data-list": key, "data-i": i, title: "Remove", "aria-label": "Remove" }, "✕"),
    );
    const row = el("div", { class: spec.inline ? "row inline" : "card" });
    let fields = row;
    if (spec.inline) row.append(el("span", { class: "tag" }, spec.tag(i)));
    else {
      const open = !collapsed.has(item);
      const id = `card-${key}-${i}`;
      fields = el("div", { class: "card-body", id });
      fields.hidden = !open;
      row.append(el("div", { class: "card-head" },
        el("button", { type: "button", class: "card-toggle", "data-act": "toggle", "data-list": key, "data-i": i, "aria-expanded": String(open), "aria-controls": id },
          el("span", { class: "card-title" }, spec.title(item, i))),
        tools), fields);
    }
    for (const fd of spec.fields) {
      const input = el(fd.area ? "textarea" : "input", {
        "data-list": key, "data-i": i, "data-f": fd.f,
        placeholder: fd.ph || "", "aria-label": `${fd.label || key} ${i + 1}`,
      });
      if (fd.area) input.rows = fd.area;
      if (fd.flex) input.style.flex = fd.flex;
      if (fd.type) input.type = fd.type;
      if (fd.suggest) {
        input.dataset.suggest = fd.suggest.join("|");
        for (const [k, v] of Object.entries({ role: "combobox", "aria-autocomplete": "list", "aria-expanded": "false" })) input.setAttribute(k, v);
      }
      input.value = item[fd.f] ?? "";
      fields.append(spec.inline ? input : el("label", { class: fd.half ? "half" : "" }, fd.label, input));
    }
    if (spec.inline) row.append(tools);
    box.append(row);
  });
  box.append(el("button", { type: "button", class: "add", "data-act": "add", "data-list": key }, `+ ${spec.add}`));
}

// Cards the user folded away. Keyed by the item itself, so it survives reordering.
const collapsed = new WeakSet();

// Card titles follow what is typed into them.
function refreshTitles(key) {
  const spec = LISTS[key];
  form.querySelectorAll(`[data-act="toggle"][data-list="${key}"] .card-title`).forEach((t, i) => {
    t.textContent = spec.title(state[key][i], i);
  });
}

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

form.addEventListener("input", (e) => {
  const t = e.target;
  if (t.dataset.f) {
    const v = t.type === "number" ? (t.value === "" ? "" : Number(t.value)) : t.value;
    state[t.dataset.list][+t.dataset.i][t.dataset.f] = v;
    if (LISTS[t.dataset.list].title) refreshTitles(t.dataset.list);
  } else if (t.name) {
    state[t.name] = t.type === "checkbox" ? t.checked : t.type === "date" ? fromInputDate(t.value) : t.value;
    if (t.name === "planUnit") refreshTitles("plan");
    if (t.name === "labEnabled") document.getElementById("lab-fields").hidden = !t.checked;
  }
  update();
});

form.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  const key = b.dataset.list, i = +b.dataset.i, arr = state[key];
  if (b.dataset.act === "toggle") {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open));
    document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    if (open) collapsed.delete(arr[i]); else collapsed.add(arr[i]);
    return;
  }
  if (b.dataset.act === "add") {
    const blank = Object.fromEntries(LISTS[key].fields.map((fd) => [fd.f, ""]));
    if (key === "plan") blank.lectures = nextLectures(arr);
    arr.push(blank);
  } else if (b.dataset.act === "del") arr.splice(i, 1);
  else {
    const j = b.dataset.act === "up" ? i - 1 : i + 1;
    if (j < 0 || j >= arr.length) return;
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  renderList(key);
  update();
  if (b.dataset.act === "add") [...form.querySelectorAll(`[data-list="${key}"][data-f]`)].at(-LISTS[key].fields.length)?.focus();
});

// Suggest the range after the last row: "7-9" → "10-".
function nextLectures(plan) {
  const last = plan.length && parseRange(plan[plan.length - 1].lectures);
  return last ? `${last[1] + 1}-` : "";
}
function parseRange(s) {
  const m = /^\s*(\d{1,3})\s*(?:[-–—]\s*(\d{1,3}))?\s*$/.exec(s || "");
  return m ? [+m[1], m[2] ? +m[2] : +m[1]] : null;
}

// ---------- checks ----------

function issues(s) {
  const list = [];
  const required = { courseNo: "Course No.", courseTitle: "Course Title", ic: "Instructor-in-charge", scope: "Scope", year: "Academic year" };
  const missing = Object.entries(required).filter(([k]) => !String(s[k]).trim()).map(([, v]) => v);
  if (missing.length) list.push(`Still to fill: ${missing.join(", ")}.`);

  const total = s.evaluation.reduce((a, r) => a + (Number(r.weight) || 0), 0);
  if (total !== 100) list.push(`Evaluation weightage adds up to ${total}%, not 100%.`);

  let prev = null;
  s.plan.forEach((r, i) => {
    const span = parseRange(r.lectures);
    if (!span) { list.push(`Plan row ${i + 1}: "${r.lectures || "blank"}" is not a number or range like 3-6.`); prev = null; return; }
    if (span[1] < span[0]) list.push(`Plan row ${i + 1}: range ${r.lectures} runs backwards.`);
    else if (prev && span[0] !== prev[1] + 1) list.push(`Plan row ${i + 1}: starts at ${span[0]}, expected ${prev[1] + 1} after the row before.`);
    if (!r.objective.trim() && !r.topics.trim()) list.push(`Plan row ${i + 1}: no objective or topics yet.`);
    prev = span;
  });
  return list;
}

// ---------- preview ----------

// One pagination at a time; edits made while it runs trigger one more pass afterwards.
let running = null, dirty = false, timer = 0;
function refreshPreview() {
  clearTimeout(timer);
  timer = 0;
  dirty = true;
  running ||= (async () => {
    while (dirty) {
      dirty = false;
      try {
        const n = await paginate(render(state), pages);
        document.getElementById("page-count").textContent = `${n} page${n === 1 ? "" : "s"}`;
      } catch (err) {
        console.error(err);
        document.getElementById("page-count").textContent = "Preview failed, see console";
      }
      fitPreview();
    }
    running = null;
  })();
  return running;
}

// Scale the A4 pages down to the pane. A transform is purely visual, so the layout the
// printer gets is untouched.
function fitPreview() {
  const sizer = pages.parentElement;
  const room = sizer.parentElement.clientWidth - 32; // holder minus its padding
  const scale = Math.min(1, room / pages.offsetWidth);
  pages.style.transform = `scale(${scale})`;
  sizer.style.width = `${pages.offsetWidth * scale}px`;
  sizer.style.height = `${pages.offsetHeight * scale}px`;
}
new ResizeObserver(fitPreview).observe(pages.parentElement.parentElement);

function update() {
  clearTimeout(timer);
  timer = setTimeout(refreshPreview, 350);
  const found = issues(state);
  document.getElementById("issues").innerHTML = found.map((t) => `<li>${esc(t)}</li>`).join("");
  const total = state.evaluation.reduce((a, r) => a + (Number(r.weight) || 0), 0);
  const tEl = document.getElementById("weight-total");
  tEl.textContent = `Total weightage: ${total}%`;
  tEl.className = `total ${total === 100 ? "ok" : "bad"}`;
  persist();
}

// ---------- toolbar ----------

document.getElementById("new").addEventListener("click", () => {
  if (!confirm("Start a new handout? The current draft will be cleared (save it first if you need it).")) return;
  state = defaults();
  fillForm();
  update();
});

function downloadJson(name, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const a = el("a", { href: URL.createObjectURL(blob), download: name });
  a.click();
  URL.revokeObjectURL(a.href);
}

document.getElementById("save").addEventListener("click", () => downloadJson(`${fileBase()}.json`, state));

document.getElementById("open").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    state = normalize(JSON.parse(await file.text()));
    fillForm();
    update();
  } catch (err) {
    alert(`Could not open ${file.name}: ${err.message}`);
  }
});

document.getElementById("print").addEventListener("click", async () => {
  await (timer ? refreshPreview() : running); // print the current text, not the last render
  const title = document.title;
  document.title = `${fileBase()} Handout`; // browsers use this as the PDF file name
  window.print();
  document.title = title;
});

function fileBase() {
  return (state.courseNo || "handout").replace(/[^\w-]+/g, "_");
}

// ---------- import from an existing handout ----------

const importDialog = document.getElementById("import-dialog");
const importJson = document.getElementById("import-json");
const importResult = document.getElementById("import-result");
const importButton = document.getElementById("do-import");

document.getElementById("import").addEventListener("click", () => {
  document.getElementById("import-prompt").value = importPrompt(choices());
  importJson.value = "";
  importResult.replaceChildren();
  importButton.textContent = "Import";
  importDialog.showModal();
});

document.getElementById("copy-prompt").addEventListener("click", async (e) => {
  const prompt = document.getElementById("import-prompt");
  try {
    await navigator.clipboard.writeText(prompt.value);
  } catch {
    prompt.select();
    document.execCommand("copy");
  }
  e.target.textContent = "Copied";
  setTimeout(() => (e.target.textContent = "Copy prompt"), 2000);
});

document.getElementById("download-sample").addEventListener("click", () => downloadJson("handout-sample.json", SAMPLE_HANDOUT));

importButton.addEventListener("click", () => {
  if (importButton.textContent === "Done") return importDialog.close();
  const notes = [];
  let next;
  try {
    next = normalize(extractJson(importJson.value), notes);
  } catch (err) {
    importResult.replaceChildren(el("p", { class: "error" }, err.message));
    return;
  }
  if ((state.courseNo.trim() || state.scope.trim()) && !confirm("Replace what is in the form now with the imported handout?")) return;
  state = next;
  fillForm();
  update();
  if (!notes.length) return importDialog.close();
  importResult.replaceChildren(
    el("p", {}, `Imported ${state.courseNo || "the handout"}. A few things needed attention:`),
    el("ul", {}, ...notes.map((n) => el("li", {}, n))));
  importButton.textContent = "Done";
});

// ---------- dropdowns ----------
// One listbox popup serves every <select> (shown as a button, the hidden select keeps the
// value) and every text field with suggestions (`data-suggest`, typing stays free).

const popup = el("ul", { class: "popup", id: "popup", role: "listbox", hidden: "" });
document.body.append(popup);
let anchor = null, onPick = null, active = -1;

function openPopup(target, options, current, pick) {
  anchor = target;
  onPick = pick;
  popup.replaceChildren(...options.map((o, i) =>
    el("li", { role: "option", id: `opt-${i}`, "aria-selected": String(o === current) }, o)));
  if (!options.length) return closePopup();
  popup.hidden = false;
  const r = target.getBoundingClientRect();
  const below = innerHeight - r.bottom > 220 || r.top < 220;
  Object.assign(popup.style, {
    left: `${r.left}px`, width: `${r.width}px`,
    top: below ? `${r.bottom + 4}px` : "", bottom: below ? "" : `${innerHeight - r.top + 4}px`,
  });
  target.setAttribute("aria-expanded", "true");
  target.setAttribute("aria-controls", "popup");
  highlight(Math.max(0, options.indexOf(current)));
}

function closePopup() {
  popup.hidden = true;
  anchor?.setAttribute("aria-expanded", "false");
  anchor?.removeAttribute("aria-activedescendant");
  anchor = null;
  active = -1;
}

function highlight(i) {
  const items = popup.children;
  if (!items.length) return;
  active = (i + items.length) % items.length;
  for (const li of items) li.classList.toggle("active", li === items[active]);
  items[active].scrollIntoView({ block: "nearest" });
  anchor.setAttribute("aria-activedescendant", items[active].id);
}

function choose(i) {
  const pick = onPick, value = popup.children[i]?.textContent;
  closePopup();
  if (value != null) pick(value);
}

popup.addEventListener("mousedown", (e) => e.preventDefault()); // keep focus on the anchor
popup.addEventListener("click", (e) => {
  const li = e.target.closest("li");
  if (li) choose([...popup.children].indexOf(li));
});
document.addEventListener("mousedown", (e) => {
  if (anchor && !anchor.contains(e.target) && !popup.contains(e.target)) closePopup();
});
addEventListener("resize", closePopup);
document.addEventListener("scroll", (e) => { if (!popup.contains(e.target)) closePopup(); }, true);

// Keys shared by both kinds of anchor. Returns true when the popup handled the key.
function popupKeys(e) {
  if (popup.hidden) return false;
  if (e.key === "ArrowDown") highlight(active + 1);
  else if (e.key === "ArrowUp") highlight(active - 1);
  else if (e.key === "Home") highlight(0);
  else if (e.key === "End") highlight(-1);
  else if ((e.key === "Enter" || (e.key === " " && anchor.tagName === "BUTTON")) && active >= 0) choose(active);
  else if (e.key === "Escape") closePopup();
  else if (e.key === "Tab") { closePopup(); return false; }
  else return false;
  e.preventDefault();
  return true;
}

// Selects
function openSelect(button) {
  const select = button.nextElementSibling;
  openPopup(button, [...select.options].map((o) => o.value), select.value, (v) => {
    select.value = v;
    select.dispatchEvent(new Event("input", { bubbles: true }));
    syncSelects();
    button.focus();
  });
}
for (const select of form.querySelectorAll("select")) {
  select.hidden = true;
  // The button comes first so the surrounding <label> labels it, not the hidden select.
  select.before(el("button", { type: "button", class: "select", "aria-haspopup": "listbox", "aria-expanded": "false" }));
}
function syncSelects() {
  for (const b of form.querySelectorAll("button.select")) b.textContent = b.nextElementSibling.value;
}
form.addEventListener("click", (e) => {
  const b = e.target.closest("button.select");
  if (!b) return;
  if (anchor === b) closePopup();
  else openSelect(b);
});
form.addEventListener("keydown", (e) => {
  const b = e.target.closest?.("button.select");
  if (!b || (anchor === b && popupKeys(e))) return;
  if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
    e.preventDefault();
    openSelect(b);
  }
});

// A button fires its click on Space's keyup; the keydown already opened or chose.
form.addEventListener("keyup", (e) => { if (e.key === " " && e.target.closest?.("button.select")) e.preventDefault(); });

// Text fields with suggestions
function suggest(input) {
  const all = input.dataset.suggest.split("|");
  const typed = input.value.trim().toLowerCase();
  const matches = all.includes(input.value) ? all : all.filter((o) => o.toLowerCase().includes(typed));
  openPopup(input, matches, input.value, (v) => {
    input.value = v;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
form.addEventListener("focusin", (e) => { if (e.target.dataset?.suggest) suggest(e.target); });
form.addEventListener("focusout", (e) => { if (e.target === anchor && e.target.dataset.suggest) closePopup(); });
form.addEventListener("input", (e) => { if (e.target.dataset?.suggest && e.isTrusted) suggest(e.target); });
form.addEventListener("keydown", (e) => {
  if (!e.target.dataset?.suggest || popupKeys(e)) return;
  if (e.key === "ArrowDown") { e.preventDefault(); suggest(e.target); }
});

fillForm();
update();
refreshPreview();
