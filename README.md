# create-handout

A form that fills in a BITS Pilani Course Handout (Part II).

Open `index.html` in a browser. There is no build step and nothing to install.

- The preview on the right is the printout, page breaks included. [Paged.js](https://pagedjs.org) lays the handout out into A4 pages, and printing prints those same pages.
- **Print / PDF** opens the browser's print dialog. Choose "Save as PDF", and turn the browser's own headers and footers off.
- **Save draft** downloads the form as a `.json` file. **Open…** loads that file back in, which is also how to hand a draft to a colleague. The browser also keeps the current draft between visits.
- **Import** (beta) moves an existing handout into the form in four steps. Copy the prompt and download the sample JSON, give both to ChatGPT, Gemini or Claude along with the old handout, then paste the reply back in. The import is forgiving about how the chatbot formats its reply and lists anything it had to fix.
- Any section left empty is dropped from the handout. **Additional sections** takes whatever a department needs beyond the standard ones. Lines starting with `-` turn into bullets.
- The notes at the top of the form flag missing required fields, weightage that doesn't total 100%, and gaps in lecture numbering.

Files: `handout.js` is the document (markup, print styles, page-break rules), `app.js` is the form, `vendor/paged.js` is Paged.js 0.4.3 (MIT), and the logos are in `assets/`.
