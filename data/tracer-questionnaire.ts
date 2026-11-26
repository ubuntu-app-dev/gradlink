import type { Answers, ChoiceAnswer, Questionnaire } from "@/types/survey";

/**
 * L-NU Graduate Tracer Study, item for item (question numbers match the paper form).
 * Items 1, 4, 6 and 7 (name, address, degree, date graduated) are not asked: they come from the graduate's record.
 *
 * Skip rules, from the form's own wording:
 *  - 11 (time to first job) and 13 to 20 (about the current job) are for graduates who are employed.
 *  - 13 (applications filed) is hidden for the self-employed.
 *  - 12 (reason for delay) is for graduates who were NOT employed a year after graduating: the unemployed, and the
 *    employed who answered 11 with more than a year. (The paper form's wording of 12 and of the note under 10 is
 *    ambiguous; this is the reading that makes the items consistent. Confirm it with the tracer office.)
 */
const statusOf = (a: Answers) =>
  (a.q10 as ChoiceAnswer | undefined)?.value ?? "";
const employed = (a: Answers) =>
  ["employed-local", "employed-abroad", "self-employed"].includes(statusOf(a));
const unemployed = (a: Answers) => statusOf(a).startsWith("unemployed");
const slowToFirstJob = (a: Answers) =>
  ["18m", "2y", "after-2y"].includes(
    (a.q11 as ChoiceAnswer | undefined)?.value ?? "",
  );

export const tracerQuestionnaire: Questionnaire = {
  id: "tracer-study",
  title: "Graduate Tracer Study",
  intro:
    "Lyceum-Northwestern University's Graduate Tracer Study. It takes about 10 minutes, and you can save and finish later.",
  sections: [
    {
      id: "personal",
      title: "About you",
      description:
        "Part I: Personal data. Questions marked optional can be skipped.",
      questions: [
        {
          id: "q2",
          number: 2,
          kind: "number",
          label: "Age",
          min: 15,
          max: 100,
          optional: true,
          placeholder: "For example, 25",
        },
        {
          id: "q3",
          number: 3,
          kind: "choice",
          label: "Sex",
          optional: true,
          options: [
            { value: "male", label: "Male" },
            { value: "female", label: "Female" },
          ],
        },
        {
          id: "q5",
          number: 5,
          kind: "choice",
          label: "Civil status",
          optional: true,
          options: [
            { value: "single", label: "Single" },
            { value: "married", label: "Married" },
            { value: "widowed", label: "Widowed" },
            { value: "separated", label: "Separated" },
            {
              value: "other",
              label: "Other",
              detail: { label: "Please specify" },
            },
          ],
        },
        {
          id: "q8",
          number: 8,
          kind: "board-exam",
          label: "Date board exam passed",
          hint: "If your program has a board exam.",
        },
        {
          id: "q9",
          number: 9,
          kind: "choice",
          label:
            "What was your motivation in taking up the course or program you graduated from?",
          options: [
            { value: "abroad", label: "To be able to work abroad" },
            {
              value: "higher-program",
              label:
                "Preparatory for a higher program (for example medicine or law)",
            },
            { value: "peer", label: "Peer pressure" },
            { value: "parents", label: "Decision of parents" },
            {
              value: "other",
              label: "Others",
              detail: { label: "Please specify", required: true },
            },
          ],
        },
      ],
    },
    {
      id: "employment",
      title: "Your employment",
      description: "Part II: Employment data.",
      questions: [
        {
          id: "q10",
          number: 10,
          kind: "choice",
          label: "Current employment status?",
          options: [
            {
              value: "unemployed-never",
              label: "Never been employed before",
              group: "Unemployed",
            },
            {
              value: "unemployed-previously",
              label: "Previously employed",
              group: "Unemployed",
            },
            {
              value: "employed-local",
              label: "Employed locally",
              group: "Employed",
            },
            {
              value: "employed-abroad",
              label: "Employed in a foreign country",
              group: "Employed",
            },
            {
              value: "self-employed",
              label: "Self-employed",
              group: "Employed",
            },
          ],
        },
        {
          id: "q11",
          number: 11,
          kind: "choice",
          label: "How long from graduation date before you landed a job?",
          showIf: employed,
          options: [
            { value: "6m", label: "Within six (6) months" },
            { value: "1y", label: "Within a year" },
            { value: "18m", label: "Within a year and a half" },
            { value: "2y", label: "Within two (2) years" },
            { value: "after-2y", label: "After two (2) years" },
          ],
        },
        {
          id: "q12",
          number: 12,
          kind: "choice",
          label:
            "What is the primary reason it took you more than a year to find employment?",
          showIf: (a) => unemployed(a) || (employed(a) && slowToFirstJob(a)),
          options: [
            { value: "no-vacancies", label: "No job vacancies" },
            { value: "few-openings", label: "Very few job openings" },
            {
              value: "stiff-competition",
              label: "Very stiff competition in my field of specialization",
            },
            {
              value: "no-license",
              label:
                "Lack of professional eligibility requirements (for example a PRC license)",
            },
            {
              value: "not-in-field",
              label: "Available jobs are not along my field of training",
            },
            { value: "low-salary", label: "Salary being offered is too low" },
            {
              value: "no-connections",
              label: "No personal connections or strong referrals",
            },
            { value: "no-experience", label: "Lack of work experience" },
            {
              value: "poor-preparation",
              label: "Poor preparation or training in my field",
            },
            {
              value: "skills-mismatch",
              label:
                "Skills learned in school are not aligned to industry requirements",
            },
            { value: "did-not-seek", label: "Did not seek a job at once" },
            {
              value: "other",
              label: "Others",
              detail: { label: "Please specify", required: true },
            },
          ],
        },
        {
          id: "q13",
          number: 13,
          kind: "number",
          label: "How many applications did you file before you landed a job?",
          min: 0,
          max: 999,
          showIf: (a) => employed(a) && statusOf(a) !== "self-employed",
        },
        {
          id: "q14",
          number: 14,
          kind: "text",
          label: "How long have you stayed with your current employer?",
          placeholder: "For example, 2 years and 3 months",
          showIf: employed,
        },
        {
          id: "q15",
          number: 15,
          kind: "choice",
          label: "What nature of business does your company engage in?",
          showIf: employed,
          options: [
            {
              value: "agriculture",
              label: "Agriculture",
              detail: { label: "Please specify", required: true },
            },
            {
              value: "industry",
              label: "Industry",
              detail: { label: "Please specify", required: true },
            },
            {
              value: "services",
              label: "Services",
              detail: { label: "Please specify", required: true },
            },
          ],
        },
        {
          id: "q16",
          number: 16,
          kind: "choice",
          label: "What is your present position?",
          showIf: employed,
          options: [
            {
              value: "rank-and-file",
              label: "Rank and file",
              detail: { label: "Your job title", required: true },
            },
            {
              value: "supervisory",
              label: "Supervisory level",
              detail: { label: "Your job title", required: true },
            },
            {
              value: "managerial",
              label: "Managerial level",
              detail: { label: "Your job title", required: true },
            },
            { value: "proprietor", label: "Proprietor" },
            { value: "consultant", label: "Consultant" },
            {
              value: "other",
              label: "Others",
              detail: { label: "Please specify", required: true },
            },
          ],
        },
        {
          id: "q17",
          number: 17,
          kind: "choice",
          label: "What is your employment status?",
          showIf: employed,
          options: [
            { value: "contractual", label: "Contractual" },
            { value: "regular", label: "Regular or permanent" },
            { value: "temporary", label: "Temporary or probationary" },
            {
              value: "other",
              label: "Others",
              detail: { label: "Please specify", required: true },
            },
          ],
        },
        {
          id: "q18",
          number: 18,
          kind: "choice",
          label: "To which sector does your current company or firm belong?",
          showIf: employed,
          options: [
            { value: "private", label: "Private sector" },
            { value: "government", label: "Government sector" },
          ],
        },
        {
          id: "q19",
          number: 19,
          kind: "choice",
          label: "What is your approximate gross monthly income?",
          optional: true,
          showIf: employed,
          hint: "Optional. Skip it if you prefer not to say.",
          options: [
            { value: "below-5000", label: "Below PhP 5,000" },
            { value: "5000-9999", label: "PhP 5,000 to 9,999" },
            { value: "10000-14999", label: "PhP 10,000 to 14,999" },
            { value: "15000-19999", label: "PhP 15,000 to 19,999" },
            { value: "20000-24999", label: "PhP 20,000 to 24,999" },
            { value: "25000-29999", label: "PhP 25,000 to 29,999" },
            { value: "30000-34999", label: "PhP 30,000 to 34,999" },
            { value: "35000-up", label: "PhP 35,000 and above" },
          ],
        },
        {
          id: "q20",
          number: 20,
          kind: "choice",
          label: "How do you rate your employment?",
          showIf: employed,
          options: [
            {
              value: "underemployed",
              label:
                "Underemployed for my degree earned and competencies possessed",
            },
            {
              value: "properly-employed",
              label:
                "Properly employed for my degree earned and competencies possessed",
            },
            { value: "dis-aligned", label: "Dis-aligned to my degree" },
          ],
        },
      ],
    },
    {
      id: "experience",
      title: "Your time at L-NU",
      description: "Part III: your experience as a student.",
      questions: [
        {
          id: "q21",
          number: 21,
          kind: "matrix",
          label:
            "Colleges and universities differ in how much they emphasize various aspects of students' development. On reflection as a student at L-NU, do you feel each of these areas was emphasized?",
          scale: [
            { value: "1", label: "Strongly disagree" },
            { value: "2", label: "Disagree" },
            { value: "3", label: "Neither disagree nor agree" },
            { value: "4", label: "Agree" },
            { value: "5", label: "Strongly agree" },
          ],
          rows: [
            {
              id: "a",
              label:
                "Emphasis on developing academic, scholarly, and intellectual qualities",
            },
            {
              id: "b",
              label:
                "Emphasis on developing aesthetic, expressive, and creative qualities",
            },
            {
              id: "c",
              label:
                "Emphasis on developing critical, evaluative, and analytical qualities",
            },
            {
              id: "d",
              label:
                "Emphasis on developing information literacy skills (using computers and other information resources)",
            },
            {
              id: "e",
              label:
                "Emphasis on developing vocational and occupational competence",
            },
            {
              id: "f",
              label:
                "Emphasis on the personal relevance and practical value of your courses",
            },
          ],
        },
        {
          id: "q22",
          number: 22,
          kind: "matrix",
          label:
            "In thinking about your college experience, to what extent do you feel you gained or made progress in these transferable skills?",
          hint: "A transferable skill is the ability to use knowledge and skills learned in one situation when working in another.",
          scale: [
            { value: "1", label: "Very little" },
            { value: "2", label: "Some" },
            { value: "3", label: "Quite a bit" },
            { value: "4", label: "Very much" },
          ],
          rows: [
            { id: "a", label: "Communication skill" },
            { id: "b", label: "Team work" },
            { id: "c", label: "Problem solving" },
            { id: "d", label: "Human relation and interpersonal skill" },
            { id: "e", label: "Numeracy and application of numbers" },
            { id: "f", label: "Computer literacy and IT skill" },
            { id: "g", label: "Leadership" },
            { id: "h", label: "Initiative skill" },
            { id: "i", label: "Being adaptable" },
            {
              id: "j",
              label: "Acquiring skills applicable to a specific job or work",
            },
            {
              id: "k",
              label:
                "Gaining a range of information that may be relevant to a career",
            },
            {
              id: "l",
              label: "Acquiring knowledge applicable to a specific job or work",
            },
          ],
        },
      ],
    },
    {
      id: "recommendations",
      title: "Your recommendations",
      description: "Last one.",
      questions: [
        {
          id: "q23",
          number: 23,
          kind: "longtext",
          label:
            "What are your recommendations to further improve the current curriculum of your alma mater?",
          hint: "For example: subjects to offer, skills to develop.",
          optional: true,
        },
      ],
    },
  ],
};

export const findQuestion = (id: string) =>
  tracerQuestionnaire.sections
    .flatMap((s) => s.questions)
    .find((q) => q.id === id);
