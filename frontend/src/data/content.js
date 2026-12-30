// Personal copy and facts. Where each fact comes from is recorded in docs/CONTENT_EVIDENCE.md.

export const SCENES = [
  { id: "home", label: "Home" },
  { id: "story", label: "Story" },
  { id: "toolkit", label: "Toolkit" },
  { id: "process", label: "Process" },
  { id: "projects", label: "Projects" },
  { id: "contact", label: "Contact" },
];

export const LINKS = {
  email: "zaibamuskan60@gmail.com",
  github: "https://github.com/zmuskan",
  linkedin: "https://www.linkedin.com/in/zaiba-muskan-dm-983055388/",
  // The résumé without the phone number, because this repository and site are public.
  resume: "/Zaiba-Muskan-Resume.pdf",
};

export const HOME = {
  name: "Zaiba Muskan D.M.",
  role: "Software engineering · Data · Applied AI",
  headline: ["I turn ideas", "into things", "that work."],
  copy:
    "Chemical engineering by education. Software and applied AI by choice. I build data-driven products, intelligent systems and experiences that solve real problems.",
};

export const SECRET_NOTE = {
  title: "u really opened it.",
  lines: [
    "ok, how i build things:",
    "start with the problem, not the stack.",
    "let rules decide. let ai explain.",
    "if something is missing, say so.",
    "then ship it, and fix what breaks.",
  ],
  sign: "zaiba ♡",
};

export const STORY = {
  heading: "The making of me",
  intro:
    "I studied chemical engineering: labs, experiments, solving problems one measurement at a time. Alongside it I learned software, data and applied AI, by taking courses and by building projects. This is that, plus the people and hobbies around it. It isn't in strict order.",
  stops: [
    { id: "lab", label: "The lab" },
    { id: "campus", label: "Campus" },
    { id: "internship", label: "Internship" },
    { id: "learning", label: "Learning" },
    { id: "building", label: "Building" },
    { id: "offclock", label: "Off the clock" },
  ],
  lab: {
    title: "It started in a lab",
    meta: "B.Tech, Chemical Engineering, 2022–2026",
    place: "Dayananda Sagar College of Engineering, Bengaluru (VTU)",
    copy: "Labs, experiments and equipment. It was my foundation in problem-solving, experimentation and analysis, and I still lean on all three when I build software.",
  },
  campus: {
    title: "Around campus",
    items: [
      { id: "cpa", title: "DSCE CPA content team", copy: "Campus content, events and student stories, and a poem of mine, “Beyond the Siren’s Call”." },
      { id: "iedc", title: "IEDC content work", copy: "Tech, innovation and the campus startup scene. This one is from E-Summit ’23." },
      { id: "under25", title: "Under 25 team", copy: "Creating and collaborating with a student community." },
      { id: "gopals", title: "GoPals Run to Heal", copy: "Volunteering and giving back." },
      { id: "content", title: "Content creation", copy: "Telling stories, making videos and building an audience." },
    ],
  },
  internship: {
    title: "An internship in analytics and cloud",
    meta: "PAT Technologies (Edutainer), 2026",
    role: "Business Analytics & Cloud Architecture Trainee",
    copy: "Training in Python, SQL, data analytics and cloud architecture fundamentals, with hands-on programming and data-analysis assignments.",
  },
  learning: {
    title: "Still taking notes",
    ongoing: [
      { name: "Associate AI Engineer for Developers", by: "DataCamp", note: "career track, in progress" },
      { name: "Machine Learning Specialization", by: "", note: "in progress" },
      { name: "Mathematics for Machine Learning", by: "", note: "in progress" },
    ],
    done: [
      { name: "Data Scientist Associate", by: "DataCamp", url: "https://www.datacamp.com/certificate/DSA0012072165568" },
      { name: "Programming in Python", by: "Meta, on Coursera", url: "https://www.coursera.org/account/accomplishments/verify/0UYEMJI3ZO9N" },
      { name: "Python for Data Analysis: Pandas & NumPy", by: "Coursera", url: "https://www.coursera.org/account/accomplishments/verify/DKNQB6ZQLCY3" },
      { name: "Introduction to Data Analytics on Google Cloud", by: "Google Cloud, on Coursera", url: "https://www.coursera.org/account/accomplishments/verify/RHIPXBPHR48H" },
      { name: "Database and SQL", by: "Infosys Springboard", url: "https://infyspringboard.onwingspan.com/public-assets/infosysheadstart/cert/lex_auth_013742013179420672150_shared/1-ce70d4ae-b814-485f-8ee9-a192030dcdbd.pdf" },
    ],
  },
  building: {
    title: "And I kept building",
    copy: "A small local RAG bot, to learn how retrieval works. A rental-locality platform. A product decision engine. A phone-shopping assistant. For the Sarvam AI Year-End Hackathon I built a 3D city about procrastination. The first version of this site was my entry for the Wispr Flow hiring challenge.",
  },
  offclock: {
    title: "Off the clock",
    copy: "I pour candles and make bracelets. Small, handmade things that keep my creativity alive.",
  },
};

export const WISPR = {
  heading: "This site began as a voice note",
  copy: "I built the first version for the Wispr Flow hiring challenge. Wispr Flow is a dictation product; I used it to talk through the brief, then turned that text into build instructions. This is an illustrated log of how it went.",
  spoken:
    "Create a personal portfolio that shows my journey, projects and interests. I want it to feel personal, warm and different from a traditional developer portfolio.",
  typed:
    "Build a personal portfolio that reflects my journey across software, data and applied AI. Make it feel personal, warm and different from a conventional developer portfolio.",
  correction: "Too generic. Make it more personal, and less template-like.",
  demoMessage: "Gang, check out the portfolio man. It's finally coming together.",
  disclaimer: "A mock-up for illustration. The chat is scripted; it isn't Wispr Flow or WhatsApp.",
  chat: [
    { who: "in", text: "Hi" },
    { who: "out", text: "Hello!" },
    { who: "in", text: "Bro, I've been working on this portfolio for so long 😭" },
    { who: "out", text: "I can tell! You've put a lot into it. What are you showing off first?" },
  ],
};

export const CONTACT = {
  heading: ["Good problems.", "Thoughtful engineering.", "Things worth building."],
  copy: "I'm interested in opportunities where software, data and applied AI meet real-world problems.",
  availability: "Open to relevant roles. Based in Bengaluru, India.",
  checklist: ["Bigger problems.", "Bolder ideas.", "A global impact.", "With the right team ♡"],
};
