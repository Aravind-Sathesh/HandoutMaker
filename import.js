// Importing an existing handout: the prompt an instructor gives their chatbot, and pulling
// the JSON back out of whatever the chatbot replies with.
'use strict';

// `options` holds the allowed values of each dropdown, read from the form so the prompt
// can never disagree with it.
function importPrompt(options) {
  const oneOf = (k) => options[k].map((o) => `"${o}"`).join(' | ');
  return `Convert the attached course handout into JSON with exactly the structure of the attached handout-sample.json. The sample is for a different course: copy its keys and formatting, never its values. Include "format": "v1".

Reply with only the JSON, in one \`\`\`json code block.

RULES
1. Copy the handout's wording exactly. Do not summarise, rephrase or invent anything. You may correct formatting (stray spaces, broken punctuation, inconsistent capitalisation), as long as the meaning stays the same. If something is missing, use "" for text and [] for lists.
2. Line breaks: older handouts wrap text in the middle of sentences, including inside table cells. Join those wrapped lines back into one. Use "\\n\\n" only between real paragraphs, and put each item of a list inside a text field on its own line starting with "- ".
3. Lists (instructors, objectives, books): one string per item, without numbering.
4. "textbooks" and "references": leave out the label in front of each book ("T1.", "T2.", "R1.", "R2.", "1." and so on); the form numbers the books itself. Keep labels where the plan refers to a book, e.g. "T1: Ch. 5".
5. Write each book as: Book name, Author (Year, Edition). For example: "Fundamentals of Database Systems, Elmasri, R. & Navathe, S. B. (2017, 7th Edition)". This is the one place to reorder the handout's wording. Keep the names and numbers exactly as printed, and leave out any part the handout does not give, e.g. "Power Electronics, C. W. Lander".
6. "ic" is the Instructor-in-charge; "instructors" are the other instructors. Every other group of people the handout names (teaching assistants, tutorial instructors, lab instructors, research scholars, …) is one entry in "staff": {"heading": the group's heading as printed, "names": all its names in one string, separated by commas, e.g. "Ravi Teja, Sneha Iyer"}. Never put these groups in "extra".
7. "plan": one entry per row of the course plan. "lectures" is only the number or range, e.g. "1" or "3-6". If there is no chapter or reading column, "chapter" is "". "planUnit" is "Week" if the plan is numbered by week, otherwise "Lecture No.". "bloom" is the Bloom's taxonomy level (Remember, Understand, Apply, Analyze, Evaluate or Create) only if the handout states it; otherwise "". The top-level "prereq" holds the course prerequisites, or "".
8. "evaluation": one entry per component. "weight" is a number without %, e.g. 30. Write CB and OB out as "Closed Book" and "Open Book". "evalNote" is any remark printed just below the evaluation table, e.g. which part is held before the mid-semester test.
9. "labEnabled" is true only if the handout lists lab experiments. "experiments": one entry per experiment, {"name": the experiment, without its number, "ref": its reference to the text, or ""}.
10. Sections with no field of their own (attendance, project guidelines, …) go in "extra" as {"heading": …, "body": …}.
11. "campus" is one of ${oneOf('campus')}. "semester" is one of ${oneOf('semester')}. "date" is the handout's date.
12. Write every date as DD/MM/YYYY, e.g. 26/07/2026, in any field. If the handout gives no year, write DD/MM. Keep times as printed.`;
}

// A complete, filled-in handout for the chatbot to copy the shape of. Every key is present
// and every list has at least one entry, so nothing about the format is left to guess.
const SAMPLE_HANDOUT = {
  format: 'v1',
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
  prereq: 'Basic programming and discrete mathematics.',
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
      bloom: 'Understand',
      chapter: 'T1: Ch. 1 & 2',
    },
    {
      lectures: '3-5',
      objective:
        'To understand the relational data model and integrity constraints.',
      topics:
        'Relational Data Model; Keys; Entity Integrity; Referential Integrity.',
      bloom: 'Apply',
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

function importPromptV2() {
  return `Convert the attached instructional design document into JSON with exactly the structure of the attached design-sample.json. The sample is for a different course: copy its keys and formatting, never its values. Include "format": "v2".

Reply with only the JSON, in one \`\`\`json code block.

RULES
1. Copy the document's wording exactly. Do not summarise, rephrase or invent anything. You may correct formatting (stray spaces, broken punctuation, inconsistent capitalisation), as long as the meaning stays the same. If something is missing, use "" for text and [] for lists.
2. Line breaks: the document wraps text in the middle of sentences, including inside table cells. Join those wrapped lines back into one. In "details" and "remark", put each video, quiz, agenda line or exercise on its own line. Use "\\n\\n" only between real paragraphs in "evalNote", and put each item of a list on its own line starting with "- ".
3. "outcomes": one string per learning outcome, without the LO number. The form numbers them.
4. "glossary": one entry per row, {"type", "legend", "description", "proposed"}. Keep "proposed" as printed, including a note such as "16 (2 per module)".
5. "workload": one entry per row, {"label", "value"}. Keep units and parenthetical notes inside "value".
6. "modules": one entry per module, in order. "no" is the module number as printed, for example "M1". "title" is the module title without a "Module N" prefix. A review session that sits between modules is its own entry: "no" is "" and "title" is the session name, for example "Contact Hour 3: Review session". Do not also make a separate high-level list; the form builds that from "modules".
7. "activities": one entry per lecture sequence, contact hour, lab or exercise row inside that module. "code" is the label as printed (LS1.1, CH1.1, LE2, and so on). "title" is the row title. "details" is the list of videos, quizzes, agenda items or exercises, one per line. "remark" is the description beside that row, or "".
8. "evaluation": one entry per component. "no" is the label as printed (EC-1, and so on) or "". "name" is the component. "type" is as printed (Online, Closed Book, Open Book, and so on). "weight" is a number without %, for example 30. "schedule" is the day, date, session and time as printed.
9. "evalNote" is any text printed under the evaluation table, including assignment notes, remote-lab exercises and links.`;
}

// A short filled-in instructional design, so the chatbot can see every key.
const SAMPLE_DESIGN = {
  format: 'v2',
  courseTitle: 'Data Management',
  courseNo: 'CS ZC213',
  creditUnits: '4',
  creditModel: '',
  authors: 'A. Sharma',
  outcomes: [
    'Explain how data is stored and retrieved in a database.',
    'Design a relational schema for a small application.',
  ],
  glossary: [
    {
      type: 'Module',
      legend: 'M',
      description:
        'Module is a standalone quantum of designed content. A typical course is delivered using a string of modules. M2 means module 2.',
      proposed: '8',
    },
    {
      type: 'Lecture Sequence',
      legend: 'LS',
      description:
        'A Lecture sequence will consist of a sequence of topic recordings interwoven with quiz questions.',
      proposed: '16 (2 per module)',
    },
  ],
  workload: [
    { label: 'No of instruction modules', value: '8' },
    { label: 'No of lecture sequences per module', value: '2' },
    {
      label: 'Workload per homework assignment per module',
      value: '2.5 hours (3 credit)\n5 hours (4 credit)\n7.5 hours (5 credit)',
    },
  ],
  modules: [
    {
      no: 'M1',
      title: 'Introduction to Data',
      activities: [
        {
          code: 'LS1.1',
          title: 'What a database is',
          details: 'LS1.1 - Data and information\nLS1.1 - Video 1\nQuiz 1.1',
          remark: 'This sequence introduces data, information and a database.',
        },
        {
          code: 'CH1.1',
          title: 'Data and information',
          details: 'Summary of the videos\nExamples of data versus information',
          remark: '',
        },
      ],
    },
    { no: '', title: 'Contact Hour 3: Review session', activities: [] },
    {
      no: 'M2',
      title: 'The Relational Model',
      activities: [
        {
          code: 'LS2.1',
          title: 'Tables, keys and integrity',
          details: 'LS2.1 - Relations\nLS2.1 - Video 1\nQuiz 2.1',
          remark: 'Keys and integrity constraints.',
        },
      ],
    },
  ],
  evaluation: [
    { no: 'EC-1', name: 'Assignment', type: 'Online', duration: '', weight: 20, schedule: 'To be announced' },
    { no: 'EC-2', name: 'Mid-Semester Test', type: 'Closed Book', duration: '1.5 hours', weight: 30, schedule: '' },
    {
      no: 'EC-3',
      name: 'Comprehensive Exam',
      type: 'Open Book',
      duration: '3 hours',
      weight: 50,
      schedule: 'As per Institute Timetable',
    },
  ],
  evalNote:
    '- Assignment is based on the virtual lab.\n- Remote lab exercises are listed on the course page.\n\nLink: www.rlab.bits-pilani.ac.in',
};

function importPromptV3() {
  return `Convert the attached course document into JSON with exactly the structure of the attached plan-sample.json. The sample is for a different course: copy its keys and formatting, never its values. Include "format": "v3".

Reply with only the JSON, in one \`\`\`json code block.

RULES
1. Copy the document's wording exactly. Do not summarise, rephrase or invent anything. You may correct formatting, as long as the meaning stays the same. If something is missing, use "" for text and [] for lists.
2. "outcomes": one entry per learning outcome. "text" is the outcome without its LO number. "concepts" names the concepts it draws on, separated by commas.
3. "modules": one entry per module, in order. "no" is the module number as printed, for example "M1". "title" is the module title without a "Module N" prefix. A review session between modules is its own entry with "no" equal to "" and the session name as "title".
4. "blocks": one entry per lecture sequence (LS), contact hour (CH), homework (HW) or review inside that module. "kind" is "LS", "CH", "HW" or "Review". "code" is the label as printed, for example "LS1.1".
5. "topic" is a short name. "contains" is one or two sentences of what the block covers, built only from that block's wording. Do not write "the student will learn".
6. "concepts": the ideas in the block, not the video titles. Each is {"name", "contains"}. "contains" is a short phrase, at most 25 words, from the block's own wording. If the block gives only the term, "contains" is "".
7. "objective" is what the student can do with those concepts. Do not leave it as only "to understand".
8. "reading" is the chapter or text, or "". "practice" is the contact-hour problems or the homework sheet, or "". "recordings" is an optional note of video titles, or "". Do not put the video list into "concepts" or "contains".
9. "links": concepts this block depends on or sits beside. {"type": "REQUIRES" or "RELATED_TO", "target": the concept name}. Use [] when the document states none.
10. "evaluation": one entry per component. "weight" is a number without %. "examines" names the outcomes, for example "LO1, LO2", or "".
11. Do not invent a glossary or a workload table. The form calculates those from the modules.`;
}

const SAMPLE_PLAN = {
  format: 'v3',
  courseTitle: 'Data Management',
  courseNo: 'CS ZC213',
  creditUnits: '4',
  creditModel: '',
  authors: 'A. Sharma',
  outcomes: [
    { text: 'Explain how data is stored and retrieved in a database.', concepts: 'Data, Information, Database' },
    { text: 'Design a relational schema for a small application.', concepts: 'Relation, Key, Integrity' },
  ],
  modules: [
    {
      no: 'M1',
      title: 'Introduction to Data',
      blocks: [
        {
          kind: 'LS',
          code: 'LS1.1',
          topic: 'What a database is',
          contains: 'Data is stored facts. Information is data arranged so a question can be answered. A database keeps both under one definition.',
          concepts: [
            { name: 'Data', contains: 'Stored facts, before they answer a question.' },
            { name: 'Information', contains: 'Data arranged so a question can be answered.' },
            { name: 'Database', contains: 'A defined store of data and the relationships among it.' },
          ],
          objective: 'Distinguish data, information and a database for a stated question.',
          reading: '',
          practice: '',
          recordings: '',
          links: [],
        },
        {
          kind: 'CH',
          code: 'CH1.1',
          topic: 'Data and information',
          contains: 'The same fact is data or information depending on the question asked of it.',
          concepts: [
            { name: 'Data', contains: 'A fact with no question attached.' },
            { name: 'Information', contains: 'That fact used to answer a question.' },
          ],
          objective: 'Turn a short list of facts into the information a given question needs.',
          reading: '',
          practice: 'Given ten facts about a library, say which ones answer "who has the book".',
          recordings: '',
          links: [{ type: 'REQUIRES', target: 'Data' }],
        },
        {
          kind: 'HW',
          code: 'HW1',
          topic: 'A small collection',
          contains: 'A collection needs a question, the facts that answer it, and the facts that do not.',
          concepts: [{ name: 'Database', contains: 'The facts kept, and the question they serve.' }],
          objective: 'Write the facts a small database must keep for one question.',
          reading: '',
          practice: 'Choose a question about a workplace and list the facts the database must store.',
          recordings: '',
          links: [{ type: 'REQUIRES', target: 'Database' }],
        },
      ],
    },
    { no: '', title: 'Contact Hour 3: Review session', blocks: [] },
  ],
  evaluation: [
    { no: 'EC-1', name: 'Assignment', type: 'Online', duration: '', weight: 20, schedule: 'To be announced', examines: 'LO1' },
    { no: 'EC-2', name: 'Mid-Semester Test', type: 'Closed Book', duration: '1.5 hours', weight: 30, schedule: '', examines: 'LO1' },
    { no: 'EC-3', name: 'Comprehensive Exam', type: 'Open Book', duration: '3 hours', weight: 50, schedule: 'As per Institute Timetable', examines: 'LO1, LO2' },
  ],
  evalNote: 'The assignment is the homework sheet from module 1.',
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
