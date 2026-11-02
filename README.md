# create-handout

A form that fills in a BITS Pilani course document. Three formats share one builder.

Open `index.html` in a browser. There is no build step and nothing to install.

The **Document** menu in the bar switches format. Each format keeps its own draft in the browser. A saved file carries `"format": "v1"`, `"v2"`, or `"v3"`, and opening it switches the builder. A file with no format field opens as v1.

## The three formats

**v1 — Part II handout.** The campus course handout: semester, staff, scope, objectives, books, a lecture plan, labs, evaluation, and policies. The form checks lecture numbering.

**v2 — Instructional design.** A copy of the Work Integrated Learning Programmes design document. You type the glossary essays and the workload numbers yourself. Inside a module, each activity is a code, a title, and a list of lines (videos, quizzes, agenda items, exercises). A review between modules is its own block: leave the module number blank and put the session name in the title. This is the long, lecture-by-lecture document.

**v3 — Course plan.** The same WILP delivery shape as v2: modules, lecture sequences (LS), contact hours (CH), homework (HW), a review with a blank module number, a high-level module list, and an evaluation table. What is written inside each block is different, because this is the document a knowledge graph can read without guessing.

| | v2 Instructional design | v3 Course plan |
| --- | --- | --- |
| What a block contains | A shot list: one video, quiz, or exercise per line | One topic, a sentence of what it covers, the concepts in it, and an objective |
| Concepts | Not a field | Each concept is a name plus a short phrase of what it covers |
| Links | Not a field | `REQUIRES` or `RELATED_TO`, naming a concept |
| Glossary | Editable essays, with a proposed count you type | Printed once, as a fixed legend. Not edited, not counted by hand |
| Workload | A table of numbers you type | Counted from the plan: modules, LS, LS per module, self-study (LS × 1.5 hours), contact hours, homework |
| Recordings | The body of the activity | An optional note. They are not the topic, the concepts, or the coverage sentence |
| Outcomes | The outcome text | The outcome, plus the concepts it draws on |
| Evaluation | No, name, type, duration, weight, when | Those, plus which outcomes the component examines |

v2 is the document you hand to someone who needs the recording inventory. v3 is the document you hand to someone who needs the ideas: what the block is about, which concepts it contains, and which earlier concept it depends on. Filling v3 by pasting the video titles back into the topic or the recordings note recreates v2 and loses the point.

- The preview on the right is the printout, page breaks included. [Paged.js](https://pagedjs.org) lays the handout out into A4 pages, and printing prints those same pages.
- **Print / PDF** opens the browser's print dialog. Choose "Save as PDF", and turn the browser's own headers and footers off.
- **Save draft** downloads the form as a `.json` file. **Open…** loads that file back in, which is also how to hand a draft to a colleague. The browser also keeps the current draft between visits.
- **Import** (beta) moves an existing handout into the form in four steps. Copy the prompt and download the sample JSON, give both to ChatGPT, Gemini or Claude along with the old handout, then paste the reply back in. The import is forgiving about how the chatbot formats its reply and lists anything it had to fix.
- Any section left empty is dropped from the handout. **Additional sections** takes whatever a department needs beyond the standard ones. Lines starting with `-` turn into bullets.
- The notes at the top of the form flag missing required fields and weightage that doesn't total 100%. Lecture-numbering gaps are checked on v1 only.

Files: `handout.js` is the document (markup, print styles, page-break rules), `app.js` is the form, `vendor/paged.js` is Paged.js 0.4.3 (MIT), and the logos are in `assets/`.

## Status

Maintained. This builder is a live dependency of the curriculum analyzer: the Bloom
level it writes into each lecture-plan row is what makes handout extraction
deterministic downstream. See `CONTRIBUTING.md` for the two guarantees that must hold.

## Licence

Apache-2.0, see `LICENSE`. Bundles Paged.js v0.4.3 under MIT, see `NOTICE`.
