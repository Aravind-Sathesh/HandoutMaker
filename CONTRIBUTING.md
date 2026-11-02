# Contributing

Maintained. Issues and pull requests are welcome.

## Running it

Open `index.html` in a browser. There is no build step, no package manager and no
server. If a change needs either, raise it as an issue first — staying installable by
double-click is deliberate.

## What the builder guarantees

Downstream tooling parses the PDFs this builder prints, so two things must not break:

- **Every lecture-plan row carries a Bloom level**, written into the PDF as extractable
  but non-printing text. An extractor reads it from the text layer; a row without one
  is rejected rather than guessed.
- **The plan table keeps its repeated header** ("Lecture No." or "Week"), which is how
  the plan is told apart from the lab and evaluation tables.

Change either and the curriculum analyzer stops reading handouts produced here. Say so
in the pull request if you have to.

## Pull requests

- One change per pull request, with a note on which of the three formats it touches.
- Check a printed PDF, not just the on-screen preview: pagination is done by Paged.js
  at print time, and column widths are computed from content.
- Do not edit `vendor/paged.js`. It is upstream code, vendored unmodified.
