// Course handout builder: one state object, a form that edits it, a preview that renders it.
"use strict";

const FORMAT_KEY = "handout-format";
const formV1 = document.getElementById("form");
const formV2 = document.getElementById("form-v2");
const formV3 = document.getElementById("form-v3");
const pages = document.getElementById("pages");
let format = localStorage.getItem(FORMAT_KEY);

function activeForm() {
  return fmt().form();
}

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
    { f: "bloom", label: "Intended Bloom level", suggest: BLOOM, required: true },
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

// Instructional design (v2). Modules are nested and rendered on their own.
const LISTS_V2 = {
  outcomes: { inline: true, tag: (i) => `LO${i + 1}`, add: "Add outcome",
    fields: [{ f: "text", ph: "Identify …" }] },
  glossary: { add: "Add term", title: (r, i) => {
    const name = r.type.trim() || `Term ${i + 1}`;
    return r.proposed.trim() ? `${name} · ${r.proposed.trim()}` : name;
  }, fields: [
    { f: "type", label: "Type", ph: "Module", half: true },
    { f: "legend", label: "Legend", ph: "M", half: true },
    { f: "description", label: "Description", area: 4 },
    { f: "proposed", label: "Proposed no.", ph: "11" },
  ] },
  workload: { add: "Add row", title: (r, i) => {
    const label = r.label.trim() || `Row ${i + 1}`;
    const value = r.value.trim().split("\n")[0];
    return value ? `${label} · ${value}` : label;
  }, fields: [
    { f: "label", label: "Item", ph: "No of instruction modules" },
    { f: "value", label: "Value", area: 2, ph: "11" },
  ] },
  evaluation: { add: "Add component", title: (r, i) => r.name.trim() || r.no.trim() || `Component ${i + 1}`, fields: [
    { f: "no", label: "No.", ph: "EC-1", half: true },
    { f: "name", label: "Name", ph: "Mid-Semester Test", half: true },
    { f: "type", label: "Type", suggest: ["Online", "Closed Book", "Open Book"], half: true },
    { f: "duration", label: "Duration", ph: "1.5 hours", half: true },
    { f: "weight", label: "Weightage (%)", type: "number", half: true },
    { f: "schedule", label: "Day, date, session, time", ph: "To be announced" },
  ] },
};

const LISTS_V3 = {
  outcomes: { add: "Add outcome", title: (r, i) => r.text.trim() || `LO${i + 1}`, fields: [
    { f: "text", label: "Outcome", area: 2, ph: "Explain how data is stored and retrieved." },
    { f: "concepts", label: "Concepts it draws on", ph: "Data, Information, Database" },
  ] },
  evaluation: { add: "Add component", title: (r, i) => r.name.trim() || r.no.trim() || `Component ${i + 1}`, fields: [
    { f: "no", label: "No.", ph: "EC-1", half: true },
    { f: "name", label: "Name", ph: "Mid-Semester Test", half: true },
    { f: "type", label: "Type", suggest: ["Online", "Closed Book", "Open Book"], half: true },
    { f: "duration", label: "Duration", ph: "1.5 hours", half: true },
    { f: "weight", label: "Weightage (%)", type: "number", half: true },
    { f: "schedule", label: "When", ph: "To be announced", half: true },
    { f: "examines", label: "Examines", ph: "LO1, LO2" },
  ] },
};

// Everything that differs between the three documents, in one table. Adding a format is
// a row here, not a hunt for `format === …` through the file. Values that live in
// another script, or read the DOM, are thunks so load order and timing stay irrelevant.
const FORMATS = {
  v1: {
    store: "handout-draft-v1", form: () => formV1, lists: LISTS, defaults: defaultsV1,
    render: (s) => render(s),
    noun: "handout", titleWord: "Handout", fallbackFile: "handout",
    totalId: "weight-total",
    importHeading: "Import an existing handout",
    importLead: "Have a handout from an earlier semester? A chatbot can move it into this form in four steps.",
    importPrompt: () => importPrompt(choices()),
    sampleFile: "handout-sample.json", sampleData: () => SAMPLE_HANDOUT,
    required: { courseNo: "Course No.", courseTitle: "Course Title", ic: "Instructor-in-charge", scope: "Scope", year: "Academic year" },
    checksPlan: true,
    occupiedBy: ["courseNo", "scope"],
    // An imported draft keeps only the rows it actually carried.
    emptyMissingLists: true,
    snapshot: () => ({ format, ...state }),
    afterFill: () => { document.getElementById("lab-fields").hidden = !state.labEnabled; },
  },
  v2: {
    store: "handout-draft-v2", form: () => formV2, lists: LISTS_V2, defaults: defaultsV2,
    render: (s) => renderV2(s),
    noun: "instructional design", titleWord: "Instructional design", fallbackFile: "instructional-design",
    totalId: "weight-total-v2",
    importHeading: "Import an instructional design",
    importLead: "Have an instructional design already? A chatbot can move it into this form in four steps.",
    importPrompt: () => importPromptV2(),
    sampleFile: "design-sample.json", sampleData: () => SAMPLE_DESIGN,
    required: { courseNo: "Course No(s)", courseTitle: "Course Title" },
    occupiedBy: ["courseNo", "courseTitle"],
    normalizeModules: (v, notes) => normalizeModules(v, notes),
    // Older designs spelled these fields the way v1 does.
    aliases: { evaluation: { name: "component", type: "nature", no: "number" } },
    snapshot: () => ({ format, ...state, modules: state.modules.filter((m) => m.title.trim() || m.activities.some(activityFilled)) }),
    afterFill: () => { if (!state.modules.length) state.modules.push(blankModule()); renderModules(); },
  },
  v3: {
    store: "handout-draft-v3", form: () => formV3, lists: LISTS_V3, defaults: defaultsV3,
    render: (s) => renderV3(s),
    noun: "course plan", titleWord: "Course plan", fallbackFile: "course-plan",
    totalId: "weight-total-v3",
    importHeading: "Import a course plan",
    importLead: "Have a course plan already? A chatbot can move it into this form in four steps.",
    importPrompt: () => importPromptV3(),
    sampleFile: "plan-sample.json", sampleData: () => SAMPLE_PLAN,
    required: { courseNo: "Course No(s)", courseTitle: "Course Title" },
    occupiedBy: ["courseNo", "courseTitle"],
    normalizeModules: (v, notes) => normalizePlan(v, notes),
    hasPlanUI: true,
    snapshot: () => ({
      format,
      ...state,
      modules: state.modules.filter(planModuleHasBody).map((m) => ({
        no: m.no,
        title: m.title,
        blocks: m.blocks.filter(blockFilled).map((b) => ({
          kind: b.kind, code: b.code, topic: b.topic, contains: b.contains,
          concepts: parseConcepts(b.conceptsText),
          objective: b.objective, reading: b.reading, practice: b.practice, recordings: b.recordings,
          links: parseLinks(b.linksText),
        })),
      })).filter((m) => m.title.trim() || m.blocks.length),
    }),
    afterFill: () => { if (!state.modules.length) state.modules.push(blankPlanModule()); renderPlan(); },
  },
};
const DEFAULT_FORMAT = "v1";
if (!FORMATS[format]) format = DEFAULT_FORMAT; // unset, or a format this build no longer has

function fmt(f = format) {
  return FORMATS[f] || FORMATS[DEFAULT_FORMAT];
}

function listSpec(key, f = format) {
  return fmt(f).lists[key];
}

function defaultsV1() {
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
    scope: "", description: "", prereq: "",
    objectivesIntro: "At the end of this course, students will be able to:",
    objectives: [{ text: "" }],
    textbooks: [{ text: "" }],
    references: [{ text: "" }],
    planUnit: "Lecture No.", chapterHeading: "Chapter in the Text Book", planNote: "",
    plan: [{ lectures: "1-2", objective: "", bloom: "", topics: "", chapter: "" }],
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

function defaultsV2() {
  return {
    courseTitle: "", courseNo: "", creditUnits: "", creditModel: "", authors: "",
    outcomes: [{ text: "" }],
    glossary: [
      { type: "Module", legend: "M", proposed: "11", description: "Module is a standalone quantum of designed content. A typical course is delivered using a string of modules. M2 means module 2." },
      { type: "Lecture Sequence", legend: "LS", proposed: "20 (2 per module)", description: "A Lecture sequence will consist of a sequence of topic recordings (average 6 minutes each) interwoven with quiz/questions. The average time for completion of one online LS is 1.5 hours. The total edited video length should not exceed 45 min." },
      { type: "Contact hour", legend: "CH", proposed: "20 (2 per module; 1 per LS)", description: "Each CH (one hour long), facilitated by the course instructor, should be designed in a modular way for effective flow & feedback (in form of student work); should focus on application, analysis & evaluation" },
      { type: "Homework", legend: "HW", proposed: "10 (1 per module)", description: "Homework sheets; Contact hours plan will provide the model for development of homeworks sheets; the actual conduct of the contact hour will provide a model approach to the student for solving homework assignments" },
    ],
    workload: [
      { label: "No of instruction modules", value: "11" },
      { label: "No of lecture sequences per module", value: "2" },
      { label: "Self Study time per lecture sequence", value: "1.5 hours" },
      { label: "Total number of lecture sequences", value: "20" },
      { label: "Self Study time on lecture sequences", value: "20 hours (3 hours per module)" },
      { label: "Total number of instruction contact hours", value: "20" },
      { label: "Contact hour - Introduction to course", value: "1" },
      { label: "Contact hour - Closing the course", value: "1" },
      { label: "Total number of contact hours", value: "22" },
      { label: "Total number of Homework assignments", value: "10 (1 per module)" },
      { label: "Workload per homework assignment per module", value: "2.5 hours (3 credit)\n5 hours (4 credit)\n7.5 hours (5 credit)" },
    ],
    modules: [blankModule()],
    evaluation: [
      { no: "EC-1", name: "Assignment I", type: "Online", duration: "", weight: 10, schedule: "To be announced" },
      { no: "", name: "Assignment II", type: "Online", duration: "", weight: 10, schedule: "" },
      { no: "EC-2", name: "Mid-Semester Test", type: "Closed Book", duration: "1.5 hours", weight: 30, schedule: "" },
      { no: "EC-3", name: "Comprehensive Exam", type: "Open Book", duration: "3 hours", weight: 50, schedule: "" },
    ],
    evalNote: "",
  };
}

function defaultsV3() {
  return {
    courseTitle: "", courseNo: "", creditUnits: "", creditModel: "", authors: "",
    outcomes: [{ text: "", concepts: "" }],
    modules: [blankPlanModule()],
    evaluation: [
      { no: "EC-1", name: "Assignment", type: "Online", duration: "", weight: 20, schedule: "To be announced", examines: "" },
      { no: "EC-2", name: "Mid-Semester Test", type: "Closed Book", duration: "1.5 hours", weight: 30, schedule: "", examines: "" },
      { no: "EC-3", name: "Comprehensive Exam", type: "Open Book", duration: "3 hours", weight: 50, schedule: "", examines: "" },
    ],
    evalNote: "",
  };
}

function defaults() {
  return fmt().defaults();
}

function blankBlock() {
  return { kind: "LS", code: "", topic: "", contains: "", conceptsText: "", objective: "", reading: "", practice: "", recordings: "", linksText: "" };
}
function blankPlanModule(no = "M1") {
  return { no, title: "", blocks: [blankBlock()] };
}
function canonKind(value) {
  const s = String(value || "").trim().toLowerCase();
  if (s === "ch" || s.startsWith("contact")) return "CH";
  if (s === "hw" || s.startsWith("home")) return "HW";
  if (s === "review") return "Review";
  if (!s || s === "ls" || s.startsWith("lect")) return "LS";
  return String(value).trim();
}

function blankActivity() {
  return { code: "", title: "", details: "", remark: "" };
}
function blankModule(no = "M1") {
  return { no, title: "", activities: [blankActivity()] };
}
function nextModuleNo(modules) {
  let n = 0;
  for (const m of modules) {
    const x = /^M?\s*(\d+)/i.exec(m.no.trim());
    if (x) n = Math.max(n, +x[1]);
  }
  return `M${n + 1}`;
}
function moduleTitle(m, i) {
  if (m.title.trim()) return m.title.trim();
  if (m.no.trim()) return `Module ${m.no.trim()}`;
  return `Block ${i + 1}`;
}
function activityLabel(a, i) {
  if (a.code.trim() && a.title.trim()) return `${a.code.trim()} · ${a.title.trim()}`;
  return a.code.trim() || a.title.trim() || `Activity ${i + 1}`;
}

let state = load() || defaults();

function load(f = format) {
  try {
    const raw = localStorage.getItem(fmt(f).store);
    return raw ? normalize(JSON.parse(raw), [], f) : null;
  } catch { return null; }
}
// Bring a draft into the shape the form expects: a saved draft, or JSON a chatbot wrote.
// Whatever had to be changed or dropped is described in `notes`.
function formatOf(data) {
  const f = String((data && data.format) || "").toLowerCase();
  return FORMATS[f] ? f : DEFAULT_FORMAT;
}

function normalize(data, notes = [], f = format) {
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Expected a JSON object with the handout's fields.");
  const body = { ...data };
  delete body.format;
  const base = fmt(f).defaults();
  const out = {};
  for (const [k, def] of Object.entries(base)) {
    const v = body[k];
    if (k === "modules") out[k] = v == null ? base.modules : fmt(f).normalizeModules(v, notes);
    else if (listSpec(k, f)) out[k] = v == null ? (fmt(f).emptyMissingLists ? [] : base[k]) : normalizeList(k, v, notes, f);
    else if (v == null) out[k] = def;
    else if (typeof def === "boolean") out[k] = v === true || v === "true";
    else out[k] = String(v);
  }
  if (fmt(f).emptyMissingLists && body.labEnabled == null && out.experiments.length) out.labEnabled = true;
  if (f === DEFAULT_FORMAT) {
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
  }
  const unknown = Object.keys(body).filter((k) => !(k in base));
  if (unknown.length) notes.push(`Ignored fields the form does not have: ${unknown.join(", ")}.`);
  return out;
}

function normalizeModules(value, notes) {
  if (!Array.isArray(value)) {
    notes.push(`"modules" should be a list and was ignored.`);
    return [];
  }
  const lines = (v) => (Array.isArray(v) ? v.map((x) => String(x ?? "").trim()).filter(Boolean).join("\n") : String(v ?? "").trim());
  return value
    .map((item, i) => {
      if (item === null || typeof item !== "object" || Array.isArray(item)) item = { title: String(item ?? "") };
      let activities = item.activities;
      if (activities == null) activities = [];
      else if (!Array.isArray(activities)) {
        notes.push(`Activities in module ${i + 1} should be a list and were ignored.`);
        activities = [];
      }
      return {
        no: String(item.no ?? "").trim(),
        title: String(item.title ?? "").trim(),
        activities: activities
          .map((a) => {
            if (a === null || typeof a !== "object" || Array.isArray(a)) a = { details: a };
            return {
              code: String(a.code ?? "").trim(),
              title: String(a.title ?? "").trim(),
              details: lines(a.details ?? a.items),
              remark: lines(a.remark ?? a.note),
            };
          })
          .filter((a) => a.code || a.title || a.details || a.remark),
      };
    })
    .filter((m) => m.title || m.activities.length);
}

function normalizePlan(value, notes) {
  if (!Array.isArray(value)) {
    notes.push(`"modules" should be a list and was ignored.`);
    return [];
  }
  const text = (v) => String(v ?? "").trim();
  return value.map((item, i) => {
    if (item === null || typeof item !== "object" || Array.isArray(item)) item = { title: String(item ?? "") };
    let blocks = item.blocks ?? item.activities;
    if (blocks == null) blocks = [];
    else if (!Array.isArray(blocks)) {
      notes.push(`Blocks in module ${i + 1} should be a list and were ignored.`);
      blocks = [];
    }
    return {
      no: text(item.no),
      title: text(item.title),
      blocks: blocks.map((b) => {
        if (b === null || typeof b !== "object" || Array.isArray(b)) b = { topic: b };
        return {
          kind: canonKind(b.kind),
          code: text(b.code),
          topic: text(b.topic || b.title),
          contains: text(b.contains),
          conceptsText: conceptsToText(b.concepts ?? b.conceptsText),
          objective: text(b.objective),
          reading: text(b.reading || b.chapter),
          practice: text(b.practice),
          recordings: text(b.recordings),
          linksText: linksToText(b.links ?? b.linksText),
        };
      }).filter(blockFilled),
    };
  }).filter((m) => m.title || m.blocks.length);
}

// A list is rows of objects; a single-field list may also be plain strings, as the import
// prompt asks for. Empty rows are dropped.
function normalizeList(key, value, notes, f = format) {
  const fields = listSpec(key, f).fields.map((fd) => fd.f);
  if (!Array.isArray(value)) {
    notes.push(`"${key}" should be a list and was ignored.`);
    return [];
  }
  return value
    .map((item) => {
      if (item === null || typeof item !== "object" || Array.isArray(item)) item = { [fields[0]]: item };
      else item = { ...item };
      if (key === "glossary" && item.proposed == null && item.proposedNo != null) item.proposed = item.proposedNo;
      for (const [to, from] of Object.entries((fmt(f).aliases || {})[key] || {})) {
        if (item[to] == null && item[from] != null) item[to] = item[from];
      }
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
  return Object.fromEntries([...formV1.querySelectorAll("select")].map((sel) => [sel.name, [...sel.options].map((o) => o.value)]));
}
function snapshot() {
  return fmt().snapshot();
}
function persist() {
  try {
    localStorage.setItem(fmt().store, JSON.stringify(snapshot()));
    localStorage.setItem(FORMAT_KEY, format);
  } catch { /* private mode: draft stays in memory */ }
}

// ---------- form ----------

function fillForm() {
  const form = activeForm();
  for (const input of form.elements) {
    if (!input.name || !(input.name in state)) continue;
    if (input.type === "checkbox") input.checked = !!state[input.name];
    else if (input.type === "date") input.value = toInputDate(state[input.name]);
    else input.value = state[input.name] ?? "";
  }
  for (const box of form.querySelectorAll("[data-list]")) renderList(box.dataset.list);
  fmt().afterFill();
  syncSelects(form);
}

function renderList(key) {
  const spec = listSpec(key);
  const box = activeForm().querySelector(`[data-list="${key}"]`);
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
      if (fd.required) input.required = true;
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
function refreshTitles(key, form = activeForm()) {
  const spec = listSpec(key);
  form.querySelectorAll(`[data-act="toggle"][data-list="${key}"] .card-title`).forEach((t, i) => {
    t.textContent = spec.title(state[key][i], i);
  });
}

function refreshModuleChrome(mi) {
  const mod = state.modules[mi];
  const title = formV2.querySelector(`[data-act="toggle-module"][data-mod="${mi}"] .card-title`);
  if (title) title.textContent = moduleTitle(mod, mi);
  mod.activities.forEach((actRow, j) => {
    const label = formV2.querySelector(`.activity-label[data-mod="${mi}"][data-ai="${j}"]`);
    if (label) label.textContent = activityLabel(actRow, j);
  });
}

function field(tag, attrs, value) {
  const input = el(tag, attrs);
  input.value = value ?? "";
  return input;
}

function activityCard(actRow, mi, j) {
  const btn = (act, glyph, title) => el("button", {
    type: "button", "data-act": act, "data-mod": mi, "data-ai": j, title, "aria-label": title,
  }, glyph);
  const tools = el("div", { class: "row-tools" });
  tools.append(btn("up-activity", "▲", "Move up"), btn("down-activity", "▼", "Move down"), btn("del-activity", "✕", "Remove"));
  const block = el("div", { class: "activity" });
  block.append(
    el("div", { class: "activity-head" },
      el("span", { class: "activity-label", "data-mod": mi, "data-ai": j }, activityLabel(actRow, j)),
      tools),
    el("div", { class: "grid" },
      el("label", {}, "Code", field("input", { "data-mod": mi, "data-ai": j, "data-f": "code", placeholder: "LS1.1", "aria-label": `Activity code ${j + 1}` }, actRow.code)),
      el("label", {}, "Title", field("input", { "data-mod": mi, "data-ai": j, "data-f": "title", placeholder: "Title", "aria-label": `Activity title ${j + 1}` }, actRow.title))),
    el("label", {}, "Details", field("textarea", { "data-mod": mi, "data-ai": j, "data-f": "details", rows: 4, placeholder: "One video, quiz, agenda line or exercise per line", "aria-label": `Activity details ${j + 1}` }, actRow.details)),
    el("label", {}, "Remark", field("textarea", { "data-mod": mi, "data-ai": j, "data-f": "remark", rows: 2, placeholder: "Description, optional", "aria-label": `Activity remark ${j + 1}` }, actRow.remark)),
  );
  return block;
}

function renderModules() {
  const box = document.getElementById("modules");
  box.replaceChildren();
  state.modules.forEach((mod, i) => {
    const tools = el("div", { class: "row-tools" });
    const btn = (act, glyph, title) => el("button", {
      type: "button", "data-act": act, "data-mod": i, title, "aria-label": title,
    }, glyph);
    tools.append(btn("up-module", "▲", "Move up"), btn("down-module", "▼", "Move down"), btn("del-module", "✕", "Remove"));
    const open = !collapsed.has(mod);
    const id = `card-module-${i}`;
    const body = el("div", { class: "card-body", id });
    body.hidden = !open;
    const activities = el("div", { class: "span-all" });
    activities.append(el("p", { class: "modules-label" }, "Activities"));
    mod.activities.forEach((actRow, j) => activities.append(activityCard(actRow, i, j)));
    activities.append(el("button", { type: "button", class: "add", "data-act": "add-activity", "data-mod": i }, "+ Add activity"));
    body.append(
      el("label", { class: "half" }, "Module no.", field("input", { "data-mod": i, "data-f": "no", placeholder: "M1", "aria-label": `Module number ${i + 1}` }, mod.no)),
      el("label", { class: "half" }, "Title", field("input", { "data-mod": i, "data-f": "title", placeholder: "Introduction to …", "aria-label": `Module title ${i + 1}` }, mod.title)),
      activities,
    );
    const row = el("div", { class: "card" });
    row.append(el("div", { class: "card-head" },
      el("button", { type: "button", class: "card-toggle", "data-act": "toggle-module", "data-mod": i, "aria-expanded": String(open), "aria-controls": id },
        el("span", { class: "card-title" }, moduleTitle(mod, i))),
      tools), body);
    box.append(row);
  });
  box.append(el("button", { type: "button", class: "add", "data-act": "add-module" }, "+ Add module"));
}

function onModuleClick(b) {
  const act = b.dataset.act;
  const mi = +b.dataset.mod;
  const ai = +b.dataset.ai;
  const modules = state.modules;
  if (act === "toggle-module") {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open));
    document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    if (open) collapsed.delete(modules[mi]); else collapsed.add(modules[mi]);
    return;
  }
  if (act === "add-module") modules.push(blankModule(nextModuleNo(modules)));
  else if (act === "del-module") modules.splice(mi, 1);
  else if (act === "up-module" || act === "down-module") {
    const j = act === "up-module" ? mi - 1 : mi + 1;
    if (j < 0 || j >= modules.length) return;
    [modules[mi], modules[j]] = [modules[j], modules[mi]];
  } else if (act === "add-activity") modules[mi].activities.push(blankActivity());
  else if (act === "del-activity") modules[mi].activities.splice(ai, 1);
  else if (act === "up-activity" || act === "down-activity") {
    const arr = modules[mi].activities;
    const j = act === "up-activity" ? ai - 1 : ai + 1;
    if (j < 0 || j >= arr.length) return;
    [arr[ai], arr[j]] = [arr[j], arr[ai]];
  } else return;
  renderModules();
  update();
  if (act === "add-module") formV2.querySelector(`[data-mod="${modules.length - 1}"][data-f="title"]:not([data-ai])`)?.focus();
  if (act === "add-activity") formV2.querySelector(`[data-mod="${mi}"][data-ai="${modules[mi].activities.length - 1}"][data-f="code"]`)?.focus();
}

function blockLabel(b, i) {
  const code = [b.kind, b.code].filter((x) => String(x || "").trim()).join(" ");
  if (code && b.topic.trim()) return `${code} · ${b.topic.trim()}`;
  return code || b.topic.trim() || `Block ${i + 1}`;
}

function planCard(b, mi, j) {
  const btn = (act, glyph, title) => el("button", {
    type: "button", "data-act": act, "data-mod": mi, "data-ai": j, title, "aria-label": title,
  }, glyph);
  const tools = el("div", { class: "row-tools" });
  tools.append(btn("up-activity", "▲", "Move up"), btn("down-activity", "▼", "Move down"), btn("del-activity", "✕", "Remove"));
  const at = { "data-mod": mi, "data-ai": j };
  const block = el("div", { class: "activity" });
  block.append(
    el("div", { class: "activity-head" },
      el("span", { class: "activity-label", "data-mod": mi, "data-ai": j }, blockLabel(b, j)),
      tools),
    el("div", { class: "grid" },
      el("label", {}, "Kind", field("input", { ...at, "data-f": "kind", "data-suggest": "LS|CH|HW|Review", placeholder: "LS", "aria-label": `Block kind ${j + 1}` }, b.kind)),
      el("label", {}, "Code", field("input", { ...at, "data-f": "code", placeholder: "LS1.1", "aria-label": `Block code ${j + 1}` }, b.code))),
    el("div", { class: "grid" },
      el("label", {}, "Topic", field("input", { ...at, "data-f": "topic", placeholder: "What a database is", "aria-label": `Topic ${j + 1}` }, b.topic)),
      el("label", {}, "Reading", field("input", { ...at, "data-f": "reading", placeholder: "T1: Ch. 1", "aria-label": `Reading ${j + 1}` }, b.reading))),
    el("label", {}, "What this block covers", field("textarea", { ...at, "data-f": "contains", rows: 2, placeholder: "One or two sentences, from this block only.", "aria-label": `Coverage ${j + 1}` }, b.contains)),
    el("label", {}, "Concepts", field("textarea", { ...at, "data-f": "conceptsText", rows: 3, placeholder: "Name: what it covers, one per line", "aria-label": `Concepts ${j + 1}` }, b.conceptsText)),
    el("label", {}, "Objective", field("textarea", { ...at, "data-f": "objective", rows: 2, placeholder: "What the student can do with these concepts.", "aria-label": `Objective ${j + 1}` }, b.objective)),
    el("label", {}, "Contact hour or homework", field("textarea", { ...at, "data-f": "practice", rows: 2, placeholder: "Problems, or the homework sheet. Not a retelling of the recordings.", "aria-label": `Practice ${j + 1}` }, b.practice)),
    el("label", {}, "Recordings", field("input", { ...at, "data-f": "recordings", placeholder: "Optional note, not the body of the block", "aria-label": `Recordings ${j + 1}` }, b.recordings)),
    el("label", {}, "Links", field("textarea", { ...at, "data-f": "linksText", rows: 2, placeholder: "REQUIRES Earlier concept\nRELATED_TO A peer concept", "aria-label": `Links ${j + 1}` }, b.linksText)),
  );
  return block;
}

function renderPlan() {
  const box = document.getElementById("modules-v3");
  box.replaceChildren();
  state.modules.forEach((mod, i) => {
    const tools = el("div", { class: "row-tools" });
    const btn = (act, glyph, title) => el("button", {
      type: "button", "data-act": act, "data-mod": i, title, "aria-label": title,
    }, glyph);
    tools.append(btn("up-module", "▲", "Move up"), btn("down-module", "▼", "Move down"), btn("del-module", "✕", "Remove"));
    const open = !collapsed.has(mod);
    const id = `plan-module-${i}`;
    const body = el("div", { class: "card-body", id });
    body.hidden = !open;
    const blocks = el("div", { class: "span-all" });
    blocks.append(el("p", { class: "modules-label" }, "Blocks"));
    mod.blocks.forEach((b, j) => blocks.append(planCard(b, i, j)));
    blocks.append(el("button", { type: "button", class: "add", "data-act": "add-activity", "data-mod": i }, "+ Add block"));
    body.append(
      el("label", { class: "half" }, "Module no.", field("input", { "data-mod": i, "data-f": "no", placeholder: "M1", "aria-label": `Module number ${i + 1}` }, mod.no)),
      el("label", { class: "half" }, "Title", field("input", { "data-mod": i, "data-f": "title", placeholder: "Introduction to data", "aria-label": `Module title ${i + 1}` }, mod.title)),
      blocks,
    );
    const row = el("div", { class: "card" });
    row.append(el("div", { class: "card-head" },
      el("button", { type: "button", class: "card-toggle", "data-act": "toggle-module", "data-mod": i, "aria-expanded": String(open), "aria-controls": id },
        el("span", { class: "card-title" }, moduleTitle(mod, i))),
      tools), body);
    box.append(row);
  });
  box.append(el("button", { type: "button", class: "add", "data-act": "add-module" }, "+ Add module"));
}

function onPlanClick(b) {
  const act = b.dataset.act;
  const mi = +b.dataset.mod;
  const ai = +b.dataset.ai;
  const modules = state.modules;
  if (act === "toggle-module") {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open));
    document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    if (open) collapsed.delete(modules[mi]); else collapsed.add(modules[mi]);
    return;
  }
  if (act === "add-module") modules.push(blankPlanModule(nextModuleNo(modules)));
  else if (act === "del-module") modules.splice(mi, 1);
  else if (act === "up-module" || act === "down-module") {
    const j = act === "up-module" ? mi - 1 : mi + 1;
    if (j < 0 || j >= modules.length) return;
    [modules[mi], modules[j]] = [modules[j], modules[mi]];
  } else if (act === "add-activity") modules[mi].blocks.push(blankBlock());
  else if (act === "del-activity") modules[mi].blocks.splice(ai, 1);
  else if (act === "up-activity" || act === "down-activity") {
    const arr = modules[mi].blocks;
    const j = act === "up-activity" ? ai - 1 : ai + 1;
    if (j < 0 || j >= arr.length) return;
    [arr[ai], arr[j]] = [arr[j], arr[ai]];
  } else return;
  renderPlan();
  update();
  if (act === "add-module") formV3.querySelector(`#modules-v3 [data-mod="${modules.length - 1}"][data-f="title"]:not([data-ai])`)?.focus();
  if (act === "add-activity") formV3.querySelector(`#modules-v3 [data-mod="${mi}"][data-ai="${modules[mi].blocks.length - 1}"][data-f="topic"]`)?.focus();
}

function el(tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  node.append(...children);
  return node;
}

function onFormInput(e) {
  const t = e.target;
  if (t.dataset.mod != null && t.dataset.f && !t.dataset.list) {
    const mod = state.modules[+t.dataset.mod];
    if (fmt().hasPlanUI) {
      if (t.dataset.ai != null) mod.blocks[+t.dataset.ai][t.dataset.f] = t.dataset.f === "kind" ? canonKind(t.value) : t.value;
      else mod[t.dataset.f] = t.value;
      const label = formV3.querySelector(`#modules-v3 .activity-label[data-mod="${t.dataset.mod}"][data-ai="${t.dataset.ai}"]`);
      if (t.dataset.ai != null && label) label.textContent = blockLabel(mod.blocks[+t.dataset.ai], +t.dataset.ai);
      const title = formV3.querySelector(`#modules-v3 [data-act="toggle-module"][data-mod="${t.dataset.mod}"] .card-title`);
      if (title) title.textContent = moduleTitle(mod, +t.dataset.mod);
    } else if (t.dataset.ai != null) {
      mod.activities[+t.dataset.ai][t.dataset.f] = t.value;
      refreshModuleChrome(+t.dataset.mod);
    } else {
      mod[t.dataset.f] = t.value;
      refreshModuleChrome(+t.dataset.mod);
    }
  } else if (t.dataset.f) {
    const v = t.type === "number" ? (t.value === "" ? "" : Number(t.value)) : t.value;
    state[t.dataset.list][+t.dataset.i][t.dataset.f] = v;
    if (listSpec(t.dataset.list).title) refreshTitles(t.dataset.list, e.currentTarget);
  } else if (t.name && t.name in state) {
    state[t.name] = t.type === "checkbox" ? t.checked : t.type === "date" ? fromInputDate(t.value) : t.value;
    if (t.name === "planUnit") refreshTitles("plan", e.currentTarget);
    if (t.name === "labEnabled") document.getElementById("lab-fields").hidden = !t.checked;
  }
  update();
}

function onFormClick(e) {
  const form = e.currentTarget;
  const b = e.target.closest("button[data-act]");
  if (!b) return;
  if (/-module$|-activity$/.test(b.dataset.act)) {
    if (fmt().hasPlanUI) onPlanClick(b);
    else onModuleClick(b);
    return;
  }
  const key = b.dataset.list, i = +b.dataset.i, arr = state[key];
  if (b.dataset.act === "toggle") {
    const open = b.getAttribute("aria-expanded") !== "true";
    b.setAttribute("aria-expanded", String(open));
    document.getElementById(b.getAttribute("aria-controls")).hidden = !open;
    if (open) collapsed.delete(arr[i]); else collapsed.add(arr[i]);
    return;
  }
  if (b.dataset.act === "add") {
    const blank = Object.fromEntries(listSpec(key).fields.map((fd) => [fd.f, ""]));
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
  if (b.dataset.act === "add") [...form.querySelectorAll(`[data-list="${key}"][data-f]`)].at(-listSpec(key).fields.length)?.focus();
}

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
  const required = fmt().required;
  const missing = Object.entries(required).filter(([k]) => !String(s[k]).trim()).map(([, v]) => v);
  if (missing.length) list.push(`Still to fill: ${missing.join(", ")}.`);

  const total = s.evaluation.reduce((a, r) => a + (Number(r.weight) || 0), 0);
  if (total !== 100) list.push(`Evaluation weightage adds up to ${total}%, not 100%.`);
  if (!fmt().checksPlan) return list;

  let prev = null;
  s.plan.forEach((r, i) => {
    const span = parseRange(r.lectures);
    if (!span) { list.push(`Plan row ${i + 1}: "${r.lectures || "blank"}" is not a number or range like 3-6.`); prev = null; return; }
    if (span[1] < span[0]) list.push(`Plan row ${i + 1}: range ${r.lectures} runs backwards.`);
    else if (prev && span[0] !== prev[1] + 1) list.push(`Plan row ${i + 1}: starts at ${span[0]}, expected ${prev[1] + 1} after the row before.`);
    if (!r.objective.trim() && !r.topics.trim()) list.push(`Plan row ${i + 1}: no objective or topics yet.`);
    if (!r.bloom.trim()) list.push(`Plan row ${i + 1}: no Bloom level yet.`);
    else if (bloomRank(r.bloom) < 0) list.push(`Plan row ${i + 1}: "${r.bloom}" is not a Bloom level (${BLOOM.join(", ")}).`);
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
        const n = await paginate(fmt().render(state), pages);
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
  const tEl = document.getElementById(fmt().totalId);
  tEl.textContent = `Total weightage: ${total}%`;
  tEl.className = `total ${total === 100 ? "ok" : "bad"}`;
  persist();
}

function showFormat() {
  document.getElementById("format").value = format;
  for (const [id, def] of Object.entries(FORMATS)) def.form().hidden = id !== format;
}

function setFormat(next) {
  if (!FORMATS[next]) return;
  if (next === format) return;
  persist();
  format = next;
  state = load() || defaults();
  showFormat();
  fillForm();
  update();
}

function adopt(data, notes = []) {
  const next = formatOf(data);
  const parsed = normalize(data, notes, next);
  if (next !== format) {
    persist();
    format = next;
    showFormat();
  }
  state = parsed;
  fillForm();
  update();
}

// ---------- toolbar ----------

document.getElementById("format").addEventListener("change", (e) => setFormat(e.target.value));

document.getElementById("new").addEventListener("click", () => {
  const noun = fmt().noun;
  if (!confirm(`Start a new ${noun}? The current draft will be cleared (save it first if you need it).`)) return;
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

document.getElementById("save").addEventListener("click", () => downloadJson(`${fileBase()}.json`, snapshot()));

document.getElementById("open").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  if (!file) return;
  try {
    adopt(JSON.parse(await file.text()));
  } catch (err) {
    alert(`Could not open ${file.name}: ${err.message}`);
  }
});

document.getElementById("print").addEventListener("click", async () => {
  await (timer ? refreshPreview() : running); // print the current text, not the last render
  const title = document.title;
  document.title = `${fileBase()} ${fmt().titleWord}`; // browsers use this as the PDF file name
  window.print();
  document.title = title;
});

document.getElementById("theme").addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("theme", next); } catch { /* private mode: lasts for this visit */ }
});

function fileBase() {
  return (state.courseNo || fmt().fallbackFile).replace(/[^\w-]+/g, "_");
}

// ---------- import from an existing handout ----------

const importDialog = document.getElementById("import-dialog");
const importJson = document.getElementById("import-json");
const importResult = document.getElementById("import-result");
const importButton = document.getElementById("do-import");

document.getElementById("import").addEventListener("click", () => {
  document.getElementById("import-heading").textContent = fmt().importHeading;
  document.getElementById("import-lead").textContent = fmt().importLead;
  document.getElementById("import-prompt").value = fmt().importPrompt();
  importJson.value = "";
  importJson.placeholder = `{ "format": "${format}", "courseNo": "…", "courseTitle": "…", … }`;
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

document.getElementById("download-sample").addEventListener("click", () => {
  downloadJson(fmt().sampleFile, fmt().sampleData());
});

importButton.addEventListener("click", () => {
  if (importButton.textContent === "Done") return importDialog.close();
  const notes = [];
  let data;
  try {
    data = extractJson(importJson.value);
  } catch (err) {
    importResult.replaceChildren(el("p", { class: "error" }, err.message));
    return;
  }
  const occupied = fmt().occupiedBy.some((k) => String(state[k] ?? "").trim());
  if (occupied && !confirm("Replace what is in the form now with the imported document?")) return;
  try {
    adopt(data, notes);
  } catch (err) {
    importResult.replaceChildren(el("p", { class: "error" }, err.message));
    return;
  }
  if (!notes.length) return importDialog.close();
  importResult.replaceChildren(
    el("p", {}, `Imported ${state.courseNo || "the document"}. A few things needed attention:`),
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

// Selects: the button shows the option's text, the hidden select keeps its value.
function openSelect(button) {
  const select = button.nextElementSibling;
  const options = [...select.options];
  openPopup(button, options.map((o) => o.text), select.selectedOptions[0]?.text, (text) => {
    select.selectedIndex = options.findIndex((o) => o.text === text);
    select.dispatchEvent(new Event("input", { bubbles: true }));
    select.dispatchEvent(new Event("change", { bubbles: true }));
    syncSelects();
    button.focus();
  });
}
function syncSelects() {
  for (const b of document.querySelectorAll("button.select")) b.textContent = b.nextElementSibling.selectedOptions[0]?.text ?? "";
}
document.addEventListener("click", (e) => {
  const b = e.target.closest?.("button.select");
  if (!b) return;
  if (anchor === b) closePopup();
  else openSelect(b);
});
document.addEventListener("keydown", (e) => {
  const b = e.target.closest?.("button.select");
  if (!b || (anchor === b && popupKeys(e))) return;
  if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
    e.preventDefault();
    openSelect(b);
  }
});
// A button fires its click on Space's keyup; the keydown already opened or chose.
document.addEventListener("keyup", (e) => { if (e.key === " " && e.target.closest?.("button.select")) e.preventDefault(); });

function customSelects(root) {
  for (const select of root.querySelectorAll("select")) {
    select.hidden = true;
    // The button comes first so the surrounding <label> labels it, not the hidden select.
    const label = select.getAttribute("aria-label");
    select.before(el("button", { type: "button", class: "select", "aria-haspopup": "listbox", "aria-expanded": "false", ...(label && { "aria-label": label }) }));
  }
}
function bindForm(form) {
  form.addEventListener("input", onFormInput);
  form.addEventListener("click", onFormClick);
  form.addEventListener("focusin", (e) => { if (e.target.dataset?.suggest) suggest(e.target); });
  form.addEventListener("focusout", (e) => { if (e.target === anchor && e.target.dataset.suggest) closePopup(); });
  form.addEventListener("input", (e) => { if (e.target.dataset?.suggest && e.isTrusted) suggest(e.target); });
  form.addEventListener("keydown", (e) => {
    if (!e.target.dataset?.suggest || popupKeys(e)) return;
    if (e.key === "ArrowDown") { e.preventDefault(); suggest(e.target); }
  });
  customSelects(form);
}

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
bindForm(formV1);
bindForm(formV2);
bindForm(formV3);
customSelects(document.querySelector(".bar"));
showFormat();
fillForm();
update();
refreshPreview();

// ---------- first visit ----------
// Shown once. Most professors arrive with last semester's v1 handout, so import leads.
const welcome = document.getElementById("welcome");
try { if (!localStorage.getItem("welcomed")) welcome.showModal(); } catch { /* storage blocked: skip it */ }
welcome.addEventListener("close", () => {
  try { localStorage.setItem("welcomed", "1"); } catch {}
});
document.getElementById("welcome-import").addEventListener("click", () => {
  welcome.close();
  setFormat("v1");
  document.getElementById("import").click();
});
