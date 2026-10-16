// The handout itself: its markup, its print stylesheet, and pagination into A4 pages.
// Paged.js lays the document out into real page boxes; the preview shows those boxes and
// printing prints them, so what is on screen is exactly what comes out of the printer.
"use strict";

const HANDOUT_CSS = `
@page {
  size: A4;
  margin: 14mm 16mm 22mm;
  @bottom-left {
    content: "";
    width: 45mm; /* the 12mm-tall footer strip is about 36mm wide; an empty box gets less */
    background: url("assets/footer.png") no-repeat left center / auto 12mm;
  }
  @bottom-right {
    content: "Page " counter(page) " of " counter(pages);
    width: 45mm;
    font: 9pt "Times New Roman", Times, serif;
    color: #444;
  }
}

.doc { color: #000; font: 11pt/1.4 "Times New Roman", Times, serif; }
.doc .letterhead { display: flex; align-items: center; justify-content: center; gap: 12px; margin-bottom: 18px; }
.doc .letterhead img { height: 62px; }
.doc .letterhead .inst { font: 700 17pt/1.1 Arial, Helvetica, sans-serif; color: #2b2f86; letter-spacing: -.2px; }
.doc .letterhead .inst span { font-weight: 400; }
.doc .letterhead .campus { font: 11pt Arial, Helvetica, sans-serif; color: #2b2f86; margin-top: 2px; }
.doc .title { text-align: center; }
.doc .title strong { display: block; font-size: 12pt; text-transform: uppercase; }
.doc .title u { font-size: 12pt; }
.doc .date { text-align: right; margin: 10px 0 12px; }
.doc p { margin: 0 0 8px; text-align: justify; }
.doc .meta { border-collapse: collapse; margin: 10px 0 14px; }
.doc .meta td { padding: 1px 0; vertical-align: top; }
.doc .meta td:first-child { width: 42mm; font-style: italic; }
.doc .meta td:nth-child(2) { width: 5mm; }
.doc h2 { font-size: 12pt; margin: 16px 0 6px; break-after: avoid; }
.doc h3 { font-size: 12pt; margin: 14px 0 6px; break-after: avoid; }
.doc.idoc .banner { text-align: center; margin: 0 0 16px; }
.doc.idoc .banner p { text-align: center; margin: 0; }
.doc.idoc .banner .inst { font: 700 12.5pt/1.25 Arial, Helvetica, sans-serif; color: #1a237e; letter-spacing: .02em; }
.doc.idoc .banner .unit { font: 700 11.5pt/1.3 Arial, Helvetica, sans-serif; color: #1a237e; margin-top: 2px; }
.doc.idoc .banner .wing { font: 11pt/1.3 Arial, Helvetica, sans-serif; color: #1a237e; margin-top: 1px; }
.doc.idoc h2 { font-size: 13pt; margin: 18px 0 8px; }
.doc.idoc .legend { font-size: 10.5pt; font-style: italic; margin: 0 0 8px; text-align: left; }
.doc.idoc table.pairs td:first-child { font-weight: 700; }
.doc ul, .doc ol { margin: 0 0 8px; padding-left: 22px; }
.doc li { margin-bottom: 3px; text-align: justify; }
.doc .books { list-style: none; padding-left: 0; }
.doc .books li { padding-left: 28px; text-indent: -28px; }
.doc .books b { display: inline-block; width: 28px; text-indent: 0; }
.doc table.grid-table { width: 100%; table-layout: fixed; border-collapse: collapse; margin: 6px 0 10px; font-size: 10.5pt; }
.doc .grid-table th, .doc .grid-table td { box-sizing: border-box; border: 1px solid #000; padding: 4px 6px; vertical-align: top; text-align: left; overflow-wrap: break-word; }
.doc .grid-table th { background: #e4e6f2; text-align: center; vertical-align: middle; }
.doc .grid-table td.c { text-align: center; }
.doc .grid-table tr { break-inside: avoid; }
.doc .grid-table tfoot td { font-weight: 700; }
.doc .bloom { position: relative; display: flex; gap: 1pt; margin: 1pt 0 4pt; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.doc .bloom b { flex: 1; height: 1.5pt; background: #d6d6de; }
.doc .bloom b.on { background: #2b2f86; }
.doc .bloom span { position: absolute; left: 0; top: 0; font-size: 1.5pt; line-height: 1; white-space: nowrap; color: transparent; }
.doc .muted { color: #777; font-style: italic; }
.doc .sign { text-align: right; margin-top: 36px; break-inside: avoid; }
.doc .sign b { display: block; text-transform: uppercase; font-size: 10.5pt; }
`;

// Paged.js rebuilds a table that runs onto a new page without its header row. Put the
// header back while the page is being laid out, so the room it takes counts.
class RepeatTableHeaders extends Paged.Handler {
  renderNode(clone, node) {
    const el = (n) => (n.nodeType === 1 ? n : n.parentElement);
    const source = el(node)?.closest("tbody, tfoot")?.closest("table");
    const table = el(clone)?.closest("table");
    if (!source?.tHead || !table || table.tHead) return;
    const head = source.tHead.cloneNode(true);
    for (const n of [head, ...head.querySelectorAll("[data-ref]")]) n.removeAttribute("data-ref");
    table.insertBefore(head, table.firstChild);
  }
}

// Paged.js ignores `break-after: avoid`, so a page can end on a heading, or on a table
// whose header fits but whose first row does not. Move those over to the next page.
class KeepWithNext extends Paged.Handler {
  afterPageLayout(pageElement, page, breakToken, chunker) {
    const doc = pageElement.querySelector(".pagedjs_page_content .doc");
    if (!breakToken || !doc) return;
    let first = null;
    let last = doc.lastElementChild;
    if (last?.tagName === "TABLE" && !last.tBodies[0]?.rows.length) first = last, last = last.previousElementSibling;
    if (last?.tagName === "H2" || last?.tagName === "H3") first = last;
    if (!first || first === doc.firstElementChild) return; // nothing to move, or it would loop
    const source = chunker.source.querySelector(`[data-ref="${first.dataset.ref}"]`);
    if (!source) return;
    while (first.nextSibling) first.nextSibling.remove();
    first.remove();
    breakToken.node = source;
    breakToken.offset = 0;
  }
}
Paged.registerHandlers(RepeatTableHeaders, KeepWithNext);

// Column widths follow the content, and are pinned on each table's header cells. Fixed
// layout reads the header row, and the header is what a continued page repeats, so every
// page of a split table keeps the same columns.
const TEXT_WIDTH = "178mm"; // A4's 210mm less the 16mm side margins in @page above
const MIN_COLUMN = "28mm"; // no column narrower, unless its text fits on one line in less

// Short columns get their full one-line width; the long-text columns share what is left in
// proportion to how much text they hold, never narrower than `min`.
function shareWidths(min, max, room) {
  const w = [];
  const rest = max.map((_, i) => i).sort((a, b) => max[a] - max[b]);
  while (rest.length && max[rest[0]] <= room / rest.length) {
    const i = rest.shift();
    w[i] = max[i];
    room -= max[i];
  }
  if (!rest.length) {
    // Everything fits on one line: spare room goes to the columns with the most text.
    const used = w.reduce((sum, x) => sum + x, 0);
    return w.map((x) => x + (room * x) / used);
  }
  let pool = rest;
  while (pool.length) {
    const text = pool.reduce((sum, i) => sum + max[i], 0);
    const share = (i) => (room * max[i]) / text;
    const pinned = pool.filter((i) => share(i) < min[i]); // would break mid-word
    if (!pinned.length) {
      for (const i of pool) w[i] = share(i);
      break;
    }
    for (const i of pinned) {
      w[i] = min[i];
      room -= min[i];
    }
    pool = pool.filter((i) => !pinned.includes(i));
  }
  return w;
}

function fitColumns(fragment) {
  const tables = [...fragment.querySelectorAll("table.grid-table")].filter((t) => t.tHead?.rows[0]?.cells.length);
  if (!tables.length) return;
  const style = document.createElement("style");
  style.textContent = HANDOUT_CSS.replace(/@page\s*{[\s\S]*?\n}\n/, "") +
    ".doc.column-probe table.grid-table { table-layout: auto; width: auto; }";
  const probe = document.createElement("div");
  probe.className = "doc column-probe";
  probe.style.cssText = "position: absolute; left: -99999px; top: 0; visibility: hidden;";
  probe.append(...[...tables].map((t) => t.cloneNode(true)));
  document.body.append(style, probe);
  // Fractional widths: offsetWidth rounds, and a word that needs 67.4px wraps in 67.
  const measure = (width, table) => {
    probe.style.width = width;
    return [...table.tHead.rows[0].cells].map((c) => c.getBoundingClientRect().width);
  };
  try {
    probe.style.width = MIN_COLUMN;
    const standard = probe.getBoundingClientRect().width;
    probe.style.width = TEXT_WIDTH;
    const room = probe.getBoundingClientRect().width;
    tables.forEach((table, i) => {
      const copy = probe.children[i];
      const max = measure("100000px", copy); // every cell on one line
      // Floor: the standard width, or the one-line width if that is less, and never below
      // the longest word.
      const min = measure("0px", copy).map((word, j) => Math.max(word, Math.min(max[j], standard)));
      const widths = shareWidths(min, max, room).map((w) => w + 0.5); // slack against rounding
      const widest = widths.indexOf(Math.max(...widths));
      widths[widest] -= widths.reduce((a, w) => a + w, 0) - room;
      [...table.tHead.rows[0].cells].forEach((th, j) => {
        th.style.width = `${((widths[j] / room) * 100).toFixed(3)}%`;
      });
    });
  } finally {
    style.remove();
    probe.remove();
  }
}

// Lay `html` out into pages and put them in `target`. Rendering happens off screen and
// the finished pages are swapped in, so the preview never shows a half-built state.
async function paginate(html, target) {
  const stage = document.createElement("div");
  stage.className = "paged-stage";
  document.body.append(stage);
  const oldStyles = document.querySelectorAll("style[data-pagedjs-inserted-styles]");
  const content = document.createElement("template");
  content.innerHTML = html;
  fitColumns(content.content);
  try {
    const flow = await new Paged.Previewer().preview(content.content, [{ [location.href]: HANDOUT_CSS }], stage);
    for (const s of oldStyles) s.remove();
    target.replaceChildren(...stage.childNodes);
    return flow.total;
  } finally {
    stage.remove();
  }
}

// ---------- markup ----------

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const blank = (label) => `<span class="muted">[${esc(label)}]</span>`;
const val = (v, label) => (String(v ?? "").trim() ? esc(v) : blank(label));
const filled = (arr, f = "text") => arr.filter((x) => String(x[f] ?? "").trim());

// Paragraphs on blank lines, bullets on lines starting with - or •, <br> otherwise.
function prose(text) {
  return String(text || "").trim().split(/\n\s*\n/).map((block) => {
    const lines = block.split("\n");
    if (lines.every((l) => /^\s*[-•*]\s+/.test(l))) {
      return `<ul>${lines.map((l) => `<li>${esc(l.replace(/^\s*[-•*]\s+/, ""))}</li>`).join("")}</ul>`;
    }
    return `<p>${lines.map(esc).join("<br>")}</p>`;
  }).join("");
}
const cell = (text) => esc(text).replace(/\n/g, "<br>");

// Bloom's taxonomy, lowest level first. The form suggests these.
const BLOOM = ["Remember", "Understand", "Apply", "Analyze", "Evaluate", "Create"];
const bloomRank = (level) => BLOOM.findIndex((l) => l.toLowerCase() === level.trim().toLowerCase());

// The topic's Bloom level: a thin six-step bar across the top of the cell, filled up to the
// level. A level outside BLOOM has no rank to show, so it gets no bar. The level is also
// there as transparent text over the bar: unseen, but in the PDF's text layer for anything
// that extracts it (Chrome keeps transparent text; hidden or clipped text it drops).
function bloom(level) {
  const rank = bloomRank(level);
  return rank < 0 ? "" : `<span class="bloom">${BLOOM.map((_, i) => `<b${i <= rank ? ' class="on"' : ""}></b>`).join("")}<span>Bloom level: ${BLOOM[rank]}</span></span>`;
}

// A row of the header block: a label and its names, comma-separated on one line.
const people = (label, names) =>
  names.length ? `<tr><td>${esc(label)}</td><td>:</td><td>${names.map(esc).join(", ")}</td></tr>` : "";

function render(s) {
  let n = 0;
  const h = (title) => `<h2>${++n}. ${esc(title)}</h2>`;
  const out = [];

  out.push(`
    <header class="letterhead">
      <img src="assets/seal.png" alt="">
      <div>
        <div class="inst">Birla Institute of Technology &amp; Science, <span>Pilani</span></div>
        <div class="campus">${esc(s.campus)} Campus</div>
      </div>
    </header>
    <div class="title"><strong>${esc(s.semester)} ${val(s.year, "Academic year")}</strong><u>Course Handout Part II</u></div>
    <p class="date">Date: ${val(s.date, "Date")}</p>
    <p>In addition to Part I (General Handout for all courses appended to the timetable) this portion gives further specific details regarding the course.</p>
    <table class="meta">
      <tr><td>Course No.</td><td>:</td><td><b>${val(s.courseNo, "Course No.")}</b></td></tr>
      <tr><td>Course Title</td><td>:</td><td><b>${val(s.courseTitle, "Course Title")}</b></td></tr>
      <tr><td>Instructor-in-Charge</td><td>:</td><td>${val(s.ic, "Instructor-in-charge")}</td></tr>
      ${people("Instructors", filled(s.instructors).map((x) => x.text))}
      ${filled(s.staff, "names").map((g) => people(g.heading.trim() || "Staff", g.names.split(/[,\n]/).map((n) => n.trim()).filter(Boolean))).join("")}
      ${s.prereq.trim() ? `<tr><td>Prerequisites</td><td>:</td><td>${cell(s.prereq)}</td></tr>` : ""}
    </table>`);

  out.push(h("Scope and Objectives of the Course"), s.scope.trim() ? prose(s.scope) : `<p>${blank("Scope of the course")}</p>`);
  const objs = filled(s.objectives);
  if (objs.length) {
    out.push(s.objectivesIntro.trim() ? `<p>${esc(s.objectivesIntro)}</p>` : "",
      `<ul>${objs.map((o) => `<li>${esc(o.text)}</li>`).join("")}</ul>`);
  }
  if (s.description.trim()) out.push(h("Course Description"), prose(s.description));

  const books = (arr, p) => `<ul class="books">${arr.map((b, i) => `<li><b>${p}${i + 1}.</b>${esc(b.text)}</li>`).join("")}</ul>`;
  const tb = filled(s.textbooks), rb = filled(s.references);
  out.push(h(tb.length > 1 ? "Text Books" : "Text Book"), tb.length ? books(tb, "T") : `<p>${blank("Text book")}</p>`);
  if (rb.length) out.push(h("Reference Books"), books(rb, "R"));

  out.push(h("Course Plan"), s.planNote.trim() ? `<p>${esc(s.planNote)}</p>` : "");
  out.push(`<table class="grid-table plan">
    <thead><tr><th>${esc(s.planUnit)}</th><th>Learning Objectives</th><th>Topics to be Covered</th><th>${esc(s.chapterHeading || "Chapter in the Text Book")}</th></tr></thead>
    <tbody>${s.plan.map((r) => `<tr><td class="c">${cell(r.lectures)}</td><td>${cell(r.objective)}</td><td>${bloom(r.bloom)}${cell(r.topics)}</td><td>${cell(r.chapter)}</td></tr>`).join("")}</tbody>
  </table>`);

  if (s.labEnabled) {
    const exps = filled(s.experiments, "name");
    out.push(h("Lab Experiments"), exps.length ? `<table class="grid-table">
    <thead><tr><th>Sl. No.</th><th>Experiment</th><th>Reference to Text</th></tr></thead>
    <tbody>${exps.map((x, i) => `<tr><td class="c">${i + 1}</td><td>${cell(x.name)}</td><td class="c">${cell(x.ref)}</td></tr>`).join("")}</tbody>
  </table>` : `<p>${blank("Experiments")}</p>`);
  }

  const total = s.evaluation.reduce((a, r) => a + (Number(r.weight) || 0), 0);
  out.push(h("Evaluation Scheme"), `<table class="grid-table">
    <thead><tr><th>S. No.</th><th>Evaluation Component</th><th>Duration</th><th>Weightage (%)</th><th>Date &amp; Time</th><th>Nature of Component</th></tr></thead>
    <tbody>${s.evaluation.map((r, i) => `<tr><td class="c">${i + 1}</td><td>${cell(r.component)}</td><td class="c">${cell(r.duration) || "—"}</td><td class="c">${cell(r.weight)}</td><td class="c">${cell(r.schedule)}</td><td class="c">${cell(r.nature)}</td></tr>`).join("")}</tbody>
    <tfoot><tr><td></td><td>Total</td><td></td><td class="c">${total}</td><td></td><td></td></tr></tfoot>
  </table>`);
  if (s.evalNote.trim()) out.push(prose(s.evalNote));

  if (s.nc.trim()) out.push(h("Criterion for NC"), prose(s.nc));
  if (s.chamber.trim()) out.push(h("Chamber Consultation Hour"), prose(s.chamber));
  if (s.notices.trim()) out.push(h("Notices"), prose(s.notices));
  if (s.makeup.trim()) out.push(h("Make-up Policy"), prose(s.makeup));
  if (s.honesty.trim()) out.push(h("Academic Honesty and Integrity Policy"), prose(s.honesty));
  for (const x of s.extra) if (x.heading.trim() || x.body.trim()) out.push(h(x.heading || "Untitled section"), prose(x.body));

  out.push(`<div class="sign">${val(s.ic, "Instructor-in-charge")}<b>Instructor-in-charge</b>${val(s.courseNo, "Course No.")}</div>`);

  return `<div class="doc">${out.join("")}</div>`;
}

// Instructional design (v2). Section order follows the WILP design document.
function renderV2(s) {
  const out = [];
  out.push(`<header class="banner">
      <p class="inst">BIRLA INSTITUTE OF TECHNOLOGY &amp; SCIENCE, PILANI</p>
      <p class="unit">WORK INTEGRATED LEARNING PROGRAMMES</p>
      <p class="wing">Digital Learning</p>
    </header>`);

  out.push(`<h2>About the course</h2>`, grid(
    null,
    [
      ["Course Title", val(s.courseTitle, "Course Title")],
      ["Course No(s)", val(s.courseNo, "Course No(s)")],
      ["Credit Units", s.creditUnits?.trim() ? esc(s.creditUnits) : ""],
      ["Credit Model", s.creditModel?.trim() ? esc(s.creditModel) : ""],
      ["Content Authors", s.authors?.trim() ? esc(s.authors) : ""],
    ],
    false,
  ));

  const outcomes = s.outcomes.map((o, i) => [i, o]).filter(([, o]) => o.text.trim());
  if (outcomes.length) {
    out.push(`<h2>Learning Outcomes</h2>`, grid(
      null,
      outcomes.map(([i, o]) => [`LO${i + 1}`, cell(o.text)]),
    ));
  }

  const glossary = s.glossary.filter((r) => ["type", "legend", "description", "proposed"].some((f) => r[f].trim()));
  if (glossary.length) {
    out.push(`<h2>Glossary of Terms</h2>`, grid(
      ["Type", "Legend", "Description", "Proposed No"],
      glossary.map((r) => [esc(r.type), esc(r.legend), cell(r.description), esc(r.proposed)]),
    ));
  }

  const workload = s.workload.filter((r) => r.label.trim() || r.value.trim());
  if (workload.length) {
    out.push(`<h2>Recommended Workload model</h2>`, grid(
      null,
      workload.map((r) => [esc(r.label), cell(r.value)]),
      false,
    ));
  }

  const numbered = s.modules.filter((m) => m.no.trim() && moduleHasBody(m));
  if (numbered.length) {
    out.push(`<h2>High Level Instruction Design</h2>`, grid(
      ["Module No", "Module Title"],
      numbered.map((m) => [esc(m.no), esc(m.title)]),
    ));
  }

  for (const m of s.modules) {
    if (!moduleHasBody(m)) continue;
    const acts = m.activities.filter(activityFilled);
    out.push(`<h3>${esc(moduleHeading(m))}</h3>`);
    if (!acts.length) continue;
    const remark = acts.some((a) => a.remark.trim());
    const headers = remark ? ["Code", "Title", "Details", "Remark"] : ["Code", "Title", "Details"];
    out.push(grid(headers, acts.map((a) => {
      const row = [esc(a.code), esc(a.title), cell(a.details)];
      if (remark) row.push(cell(a.remark));
      return row;
    })));
  }

  const evaluation = s.evaluation.filter((r) =>
    ["no", "name", "type", "duration", "weight", "schedule"].some((f) => String(r[f] ?? "").trim()));
  if (evaluation.length) {
    const total = evaluation.reduce((a, r) => a + (Number(r.weight) || 0), 0);
    out.push(`<h2>Evaluation Scheme</h2>`);
    out.push(`<p class="legend">Legend: EC = Evaluation Component; AN = After Noon Session; FN = Fore Noon Session</p>`);
    out.push(`<table class="grid-table"><thead><tr>
        <th>No</th><th>Name</th><th>Type</th><th>Duration</th><th>Weight</th><th>Day, Date, Session, Time</th>
      </tr></thead><tbody>${evaluation.map((r) => `<tr>
        <td class="c">${cell(r.no)}</td><td>${cell(r.name)}</td><td class="c">${cell(r.type)}</td>
        <td class="c">${cell(r.duration)}</td><td class="c">${r.weight === "" || r.weight == null ? "" : `${esc(r.weight)}%`}</td>
        <td>${cell(r.schedule)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td></td><td>Total</td><td></td><td></td><td class="c">${total}%</td><td></td></tr></tfoot></table>`);
    if (s.evalNote.trim()) out.push(prose(s.evalNote));
  }

  return `<div class="doc idoc">${out.join("")}</div>`;
}

function moduleHasBody(m) {
  return !!(m.title.trim() || m.activities.some(activityFilled));
}
function activityFilled(a) {
  return !!(a.code.trim() || a.title.trim() || a.details.trim() || a.remark.trim());
}
function moduleHeading(m) {
  const bare = m.no.trim().replace(/^M\s*/i, "");
  const title = m.title.trim();
  if (bare && title) return `Module ${bare} – ${title}`;
  if (bare) return `Module ${bare}`;
  return title;
}

// `headers` is the printed header row, or null for a label/value table with no header.
// Cell HTML is escaped by the caller (`esc`, `cell` or `val`).
function grid(headers, rows, centerFirst = true) {
  const n = (headers || rows[0]).length;
  const first = centerFirst ? 18 : 46;
  const head = headers
    ? `<thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead>`
    : `<colgroup>${Array.from({ length: n }, (_, i) => `<col style="width:${i === 0 ? first : ((100 - first) / (n - 1)).toFixed(2)}%">`).join("")}</colgroup>`;
  const body = rows.map((r) => `<tr>${r.map((c, i) => `<td${centerFirst && i === 0 ? ' class="c"' : ""}>${c}</td>`).join("")}</tr>`).join("");
  return `<table class="grid-table${headers ? "" : " pairs"}">${head}<tbody>${body}</tbody></table>`;
}

// Course plan (v3). A block's concepts and links are edited as lines and stored as lists.
function parseConcepts(text) {
  return String(text || "").split("\n").map((line) => {
    const t = line.trim();
    if (!t) return null;
    const m = /^(.*?)\s+[—–-]\s+(.*)$/.exec(t);
    if (m) return { name: m[1].trim(), contains: m[2].trim() };
    return { name: t, contains: "" };
  }).filter(Boolean);
}
function conceptsToText(value) {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return "";
  return value.map((c) => {
    if (c == null) return "";
    if (typeof c !== "object") return String(c);
    return c.contains ? `${c.name} — ${c.contains}` : (c.name || "");
  }).filter(Boolean).join("\n");
}
function parseLinks(text) {
  return String(text || "").split("\n").map((line) => {
    const t = line.trim();
    if (!t) return null;
    const m = /^(REQUIRES|RELATED_TO|requires|related(?:\s*to)?)\s*[:\s]\s*(.+)$/i.exec(t);
    if (!m) return { type: "RELATED_TO", target: t };
    return { type: /^req/i.test(m[1]) ? "REQUIRES" : "RELATED_TO", target: m[2].trim() };
  }).filter((l) => l && l.target);
}
function linksToText(value) {
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) return "";
  return value.map((l) => {
    if (l == null || typeof l !== "object") return String(l || "");
    const target = l.target || l.to || "";
    return target ? `${l.type || "RELATED_TO"} ${target}` : "";
  }).filter(Boolean).join("\n");
}
function blockText(b, key) {
  if (key === "concepts") return b.conceptsText != null ? b.conceptsText : conceptsToText(b.concepts);
  if (key === "links") return b.linksText != null ? b.linksText : linksToText(b.links);
  return String(b[key] ?? "");
}
function blockFilled(b) {
  return ["code", "topic", "contains", "objective", "reading", "practice", "recordings"].some((k) => blockText(b, k).trim())
    || parseConcepts(blockText(b, "concepts")).length
    || parseLinks(blockText(b, "links")).length;
}
function planModuleHasBody(m) {
  return !!(String(m.title || "").trim() || (m.blocks || []).some(blockFilled));
}

const PLAN_LEGEND = [
  ["Module", "M", "A standalone quantum of the course. A typical course is a string of modules."],
  ["Lecture sequence", "LS", "Topic recordings interwoven with questions. About 1.5 hours of self-study; edited video under 45 minutes."],
  ["Contact hour", "CH", "One live hour for application and student work, not a retelling of the recordings."],
  ["Homework", "HW", "A sheet the student works after the contact hour. Normally one per module."],
];

function renderV3(s) {
  const out = [];
  out.push(`<header class="banner">
      <p class="inst">BIRLA INSTITUTE OF TECHNOLOGY &amp; SCIENCE, PILANI</p>
      <p class="unit">WORK INTEGRATED LEARNING PROGRAMMES</p>
      <p class="wing">Digital Learning</p>
    </header>`);
  out.push(`<h2>About the course</h2>`, grid(null, [
    ["Course Title", val(s.courseTitle, "Course Title")],
    ["Course No(s)", val(s.courseNo, "Course No(s)")],
    ["Credit Units", s.creditUnits?.trim() ? esc(s.creditUnits) : ""],
    ["Credit Model", s.creditModel?.trim() ? esc(s.creditModel) : ""],
    ["Content Authors", s.authors?.trim() ? esc(s.authors) : ""],
  ], false));

  const outcomes = (s.outcomes || []).map((o, i) => [i, o]).filter(([, o]) => String(o.text || "").trim());
  if (outcomes.length) {
    out.push(`<h2>Learning Outcomes</h2>`, grid(
      ["", "Outcome", "Concepts"],
      outcomes.map(([i, o]) => [`LO${i + 1}`, cell(o.text), cell(o.concepts)]),
    ));
  }

  out.push(`<h2>Glossary of Terms</h2>`, grid(
    ["Type", "Legend", "Description"],
    PLAN_LEGEND.map((row) => row.map(esc)),
  ));

  const numbered = (s.modules || []).filter((m) => String(m.no || "").trim() && planModuleHasBody(m));
  const counts = { LS: 0, CH: 0, HW: 0 };
  for (const m of s.modules || []) for (const b of m.blocks || []) if (blockFilled(b) && counts[b.kind] != null) counts[b.kind]++;
  if (numbered.length || counts.LS || counts.CH || counts.HW) {
    const per = numbered.length ? String(Math.round((counts.LS / numbered.length) * 10) / 10) : "0";
    out.push(`<h2>Recommended Workload</h2>`, grid(null, [
      ["No of instruction modules", esc(String(numbered.length))],
      ["Lecture sequences", esc(String(counts.LS))],
      ["Lecture sequences per module", esc(per)],
      ["Self-study time on lecture sequences", esc(`${counts.LS * 1.5} hours`)],
      ["Contact hours", esc(String(counts.CH))],
      ["Homework assignments", esc(String(counts.HW))],
    ].map(([k, v]) => [k, v]), false));
  }

  if (numbered.length) {
    out.push(`<h2>High Level Instruction Design</h2>`, grid(
      ["Module No", "Module Title"],
      numbered.map((m) => [esc(m.no), esc(m.title)]),
    ));
  }

  for (const m of s.modules || []) {
    if (!planModuleHasBody(m)) continue;
    const blocks = (m.blocks || []).filter(blockFilled);
    out.push(`<h3>${esc(moduleHeading(m))}</h3>`);
    if (blocks.length) {
      out.push(grid(
        ["Code", "Topic", "Concepts", "Objective"],
        blocks.map((b) => [
          esc([b.kind, b.code].filter(Boolean).join(" ")),
          `<b>${esc(b.topic)}</b>${blockText(b, "contains").trim() ? `<br>${cell(blockText(b, "contains"))}` : ""}`,
          conceptsCell(blockText(b, "concepts")),
          cell(b.objective),
        ]),
      ));
      for (const b of blocks) {
        const extra = [];
        if (blockText(b, "reading").trim()) extra.push(`<b>Reading.</b> ${cell(blockText(b, "reading"))}`);
        if (blockText(b, "practice").trim()) {
          const practice = b.kind === "HW" ? "Homework" : b.kind === "CH" ? "Contact hour" : "Practice";
          extra.push(`<b>${practice}.</b> ${cell(blockText(b, "practice"))}`);
        }
        if (blockText(b, "recordings").trim()) extra.push(`<b>Recordings.</b> ${cell(blockText(b, "recordings"))}`);
        const links = parseLinks(blockText(b, "links"));
        if (links.length) extra.push(links.map((l) => `${esc(l.type)} ${esc(l.target)}`).join("<br>"));
        if (extra.length) out.push(`<p>${extra.join("<br>")}</p>`);
      }
    }
  }

  const evaluation = (s.evaluation || []).filter((r) =>
    ["no", "name", "type", "duration", "weight", "schedule", "examines"].some((f) => String(r[f] ?? "").trim()));
  if (evaluation.length) {
    const total = evaluation.reduce((a, r) => a + (Number(r.weight) || 0), 0);
    out.push(`<h2>Evaluation Scheme</h2>`);
    out.push(`<p class="legend">Legend: EC = Evaluation Component; AN = After Noon Session; FN = Fore Noon Session</p>`);
    out.push(`<table class="grid-table"><thead><tr>
        <th>No</th><th>Name</th><th>Type</th><th>Duration</th><th>Weight</th><th>When</th><th>Examines</th>
      </tr></thead><tbody>${evaluation.map((r) => `<tr>
        <td class="c">${cell(r.no)}</td><td>${cell(r.name)}</td><td class="c">${cell(r.type)}</td>
        <td class="c">${cell(r.duration)}</td><td class="c">${r.weight === "" || r.weight == null ? "" : `${esc(r.weight)}%`}</td>
        <td>${cell(r.schedule)}</td><td>${cell(r.examines)}</td></tr>`).join("")}</tbody>
      <tfoot><tr><td></td><td>Total</td><td></td><td></td><td class="c">${total}%</td><td></td><td></td></tr></tfoot></table>`);
    if (String(s.evalNote || "").trim()) out.push(prose(s.evalNote));
  }
  return `<div class="doc idoc">${out.join("")}</div>`;
}
function conceptsCell(text) {
  const items = parseConcepts(text);
  if (!items.length) return "";
  return items.map((c) => (c.contains ? `<b>${esc(c.name)}</b> — ${esc(c.contains)}` : esc(c.name))).join("<br>");
}
