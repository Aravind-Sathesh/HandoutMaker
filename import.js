// Importing an existing handout: the prompt an instructor gives their chatbot, and pulling
// the JSON back out of whatever the chatbot replies with.
'use strict';

// `options` holds the allowed values of each dropdown, read from the form so the prompt
// can never disagree with it.
function importPrompt(options) {
  const oneOf = (k) => options[k].map((o) => `"${o}"`).join(' | ');
  return `Convert the attached course handout into JSON with exactly the structure of the attached handout-sample.json. The sample is for a different course: copy its keys and formatting, never its values.

Reply with only the JSON, in one \`\`\`json code block.

RULES
1. Copy the handout's wording exactly. Do not summarise, rephrase or invent anything. You may correct formatting (stray spaces, broken punctuation, inconsistent capitalisation), as long as the meaning stays the same. If something is missing, use "" for text and [] for lists.
2. Line breaks: older handouts wrap text in the middle of sentences, including inside table cells. Join those wrapped lines back into one. Use "\\n\\n" only between real paragraphs, and put each item of a list inside a text field on its own line starting with "- ".
3. Lists (instructors, objectives, books): one string per item, without numbering.
4. "textbooks" and "references": leave out the label in front of each book ("T1.", "T2.", "R1.", "R2.", "1." and so on); the form numbers the books itself. Keep labels where the plan refers to a book, e.g. "T1: Ch. 5".
5. Write each book as: Book name, Author (Year, Edition). For example: "Fundamentals of Database Systems, Elmasri, R. & Navathe, S. B. (2017, 7th Edition)". This is the one place to reorder the handout's wording. Keep the names and numbers exactly as printed, and leave out any part the handout does not give, e.g. "Power Electronics, C. W. Lander".
6. "ic" is the Instructor-in-charge; "instructors" are the other instructors. Every other group of people the handout names (teaching assistants, tutorial instructors, lab instructors, research scholars, …) is one entry in "staff": {"heading": the group's heading as printed, "names": all its names in one string, separated by commas, e.g. "Ravi Teja, Sneha Iyer"}. Never put these groups in "extra".
7. "plan": one entry per row of the course plan. "lectures" is only the number or range, e.g. "1" or "3-6". If there is no chapter or reading column, "chapter" is "". "planUnit" is "Week" if the plan is numbered by week, otherwise "Lecture No.".
8. "evaluation": one entry per component. "weight" is a number without %, e.g. 30. Write CB and OB out as "Closed Book" and "Open Book". "evalNote" is any remark printed just below the evaluation table, e.g. which part is held before the mid-semester test.
9. "labEnabled" is true only if the handout lists lab experiments. "experiments": one entry per experiment, {"name": the experiment, without its number, "ref": its reference to the text, or ""}.
10. Sections with no field of their own (attendance, project guidelines, …) go in "extra" as {"heading": …, "body": …}.
11. "campus" is one of ${oneOf('campus')}. "semester" is one of ${oneOf('semester')}. "date" is the handout's date.
12. Write every date as DD/MM/YYYY, e.g. 26/07/2026, in any field. If the handout gives no year, write DD/MM. Keep times as printed.`;
}

// A complete, filled-in handout for the chatbot to copy the shape of. Every key is present
// and every list has at least one entry, so nothing about the format is left to guess.
const SAMPLE_HANDOUT = {
  campus: 'Hyderabad',
  semester: 'First Semester',
  year: '2026-2027',
  date: '26/07/2026',
  courseNo: 'CS F212',
  courseTitle: 'Database Systems',
  ic: 'Prof. Manik Gupta',
  instructors: ['Prof. Prajna Devi Upadhyay'],
  staff: [
    { heading: 'Teaching Assistants', names: 'Ravi Teja, Sneha Iyer' },
    { heading: 'Lab Instructors', names: 'Prof. Prajna Devi Upadhyay' },
  ],
  scope:
    'This course provides a comprehensive introduction to the principles and practice of database systems.\n\nEmphasis is placed on both the theoretical foundations of relational database systems and the practical skills required to design robust database applications.',
  description: '',
  objectivesIntro: 'At the end of this course, students will be able to:',
  objectives: [
    'Understand the principles, architecture and components of Database Management Systems.',
    'Design conceptual and logical database schemas using ER modelling and normalization.',
  ],
  textbooks: [
    'Fundamentals of Database Systems, Elmasri, R. & Navathe, S. B. (2017, 7th Edition)',
  ],
  references: [
    'Database System Concepts, Silberschatz, A., Korth, H. F. & Sudarshan, S. (2019, 7th Edition)',
  ],
  planUnit: 'Lecture No.',
  chapterHeading: 'Chapter in the Text Book',
  planNote: '',
  plan: [
    {
      lectures: '1-2',
      objective:
        'To understand the evolution of database systems and the architecture of modern DBMS.',
      topics:
        'Introduction to Database Systems; File System Limitations; Three-Schema Architecture; Data Independence.',
      chapter: 'T1: Ch. 1 & 2',
    },
    {
      lectures: '3-5',
      objective:
        'To understand the relational data model and integrity constraints.',
      topics:
        'Relational Data Model; Keys; Entity Integrity; Referential Integrity.',
      chapter: 'T1: Ch. 5',
    },
  ],
  evaluation: [
    {
      component: 'Mid-Semester Examination',
      duration: '90 min',
      weight: 30,
      schedule: '08/10/2026, 2.00 - 3.30 PM',
      nature: 'Closed Book',
    },
    {
      component: 'Assignments',
      duration: '',
      weight: 20,
      schedule: 'TBA',
      nature: 'Open Book',
    },
    {
      component: 'Comprehensive Examination',
      duration: '180 min',
      weight: 50,
      schedule: 'As per Institute Timetable',
      nature: 'Closed Book',
    },
  ],
  evalNote:
    'Half of the assignments will be due before the mid-semester examination.',
  labEnabled: true,
  experiments: [
    { name: 'Introduction to Oracle SQL and schema creation', ref: 'T1 Ch. 6' },
    { name: 'Joins, grouping and nested queries', ref: 'T1 Ch. 7' },
  ],
  chamber: 'H-126 (Tuesdays 11-12)',
  notices:
    'All notices pertaining to this course will be made available on Google Classroom.',
  makeup:
    '- No make-up for class participation and lab evaluations.\n- Prior permission of the Instructor-in-Charge is required for a make-up of the mid-semester exam.',
  nc: '',
  honesty:
    'Academic honesty and integrity are to be maintained by all the students throughout the semester and no type of academic dishonesty is acceptable.',
  extra: [
    { heading: 'Attendance', body: 'Attendance will be taken in every class.' },
  ],
};

// The JSON object in a chatbot reply: inside a ```json fence if there is one, otherwise
// from the first "{" to the last "}".
function extractJson(text) {
  const fenced = /```(?:json)?\s*([\s\S]*?)```/i.exec(text);
  const body = fenced ? fenced[1] : text;
  const start = body.indexOf('{'),
    end = body.lastIndexOf('}');
  if (start < 0 || end < start)
    throw new Error(
      'No JSON object found. Paste the whole reply, including the { … } block.',
    );
  try {
    return JSON.parse(body.slice(start, end + 1));
  } catch (err) {
    throw new Error(
      `The JSON could not be read (${err.message}). Ask the chatbot to "return only valid JSON" and paste again.`,
    );
  }
}
