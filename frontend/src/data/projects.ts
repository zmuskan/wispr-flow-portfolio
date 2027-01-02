export type Slug = "nivaas" | "ansme" | "specora" | "kal-kar";

export interface Project {
  slug: Slug;
  name: string;
  numeral: string;
  side: "left" | "right";
  world: string;
  kind: string;
  hook: string;
  enter: string;
  /** what there is to do once you are in */
  play: string;
  /** what it does and why the engineering matters, for someone skimming */
  matters: string;
  problem: string[];
  solution: string[];
  flow: { step: string; detail: string; aside?: string }[];
  flowNote: string;
  decisions: { choice: string; why: string }[];
  stack: { group: string; items: string[] }[];
  results: { figure: string; label: string; note: string }[];
  resultsSource: { label: string; href: string };
  limits: string[];
  shots: { src: string; alt: string; caption: string }[];
  video?: { src: string; caption: string };
  repo: string;
  live?: { href: string; note: string };
  demo?: { href: string; note: string };
}

const shot = (name: string, alt: string, caption: string) => ({ src: `/media/projects/${name}.webp`, alt, caption });

/** Every claim below is taken from the README, source or test reports of the linked repository. */
export const PROJECTS: Project[] = [
  {
    slug: "nivaas",
    name: "NIVAAS",
    numeral: "I",
    side: "left",
    world: "The City",
    kind: "Finds the Bengaluru neighbourhood that fits you",
    hook: "Everyone in this city has an opinion about where you should live. NIVAAS has a formula, and shows you the sums.",
    enter: "Walk into the city",
    play: "Pick any neighbourhood and see its rent.",
    matters: "It ranks the city’s localities by rent, fit and budget, then opens every score into its parts. Ask NivBot a question and each number in the reply comes with a source. No language model required.",
    problem: [
      "Listing sites answer “which flat?”. They rarely answer “which neighbourhood, and why?”, and when one does rank areas it seldom shows how.",
      "So people choose a part of the city from a friend’s certainty, a map, and eleven open tabs.",
    ],
    solution: [
      "NIVAAS ranks localities with a fixed formula and opens every score into its terms: input × weight = points. Same input, same order, every time.",
      "NivBot answers questions in plain language from the same data and cites the figures it states. It needs no language model. One can be switched on to reword an answer, but it can’t change a number, and a draft that fails validation is never served.",
    ],
    flow: [
      { step: "Raw data", detail: "Rental listings, OpenStreetMap, ward polygons", aside: "Offline jobs only" },
      { step: "ELT", detail: "Normalise, match localities, promote valid rows" },
      { step: "PostgreSQL + PostGIS", detail: "Core tables, 17 accessibility features, scores" },
      { step: "Ranking engine", detail: "Deterministic formula over rent, fit, priorities, budget", aside: "Golden-output tests pin the order" },
      { step: "NivBot", detail: "Understand, retrieve by SQL and BM25, compose, validate", aside: "Optional LLM rewords only" },
      { step: "React app", detail: "Find, Explore, Compare, map, chat" },
    ],
    flowNote: "The API only reads. Serving a request never triggers ingestion or scraping.",
    decisions: [
      { choice: "Structured retrieval before semantic retrieval", why: "Facts come from parameterised SQL and the engine itself. BM25 covers the 23 methodology passages. Dense retrieval scored higher on hit@1 (0.833 against 0.750) but needs an embedding model at query time, so BM25 stayed the default." },
      { choice: "A validator between the model and the reader", why: "It rejects unsupported numbers, wrong citations, invented localities and reordered rankings. Nearly half of a local model’s raw drafts failed it, which is why deterministic mode is the default." },
      { choice: "Missing is not zero", why: "Each feature stores a status, so the interface can say why a value is absent instead of quietly showing 0." },
      { choice: "Accessibility stays out of the headline score", why: "A study found coverage was uneven and biased towards higher-rent areas. Adding it for everyone would have distorted the ranking." },
    ],
    stack: [
      { group: "Backend", items: ["Python 3.12", "FastAPI", "Pydantic", "psycopg 3"] },
      { group: "Data", items: ["PostgreSQL 17", "PostGIS 3.5", "Supabase", "OpenStreetMap"] },
      { group: "Retrieval", items: ["SQL templates", "BM25", "Ollama (optional)"] },
      { group: "Frontend", items: ["React 19", "TypeScript", "Vite", "Tailwind CSS", "Leaflet"] },
    ],
    results: [
      { figure: "9 ms", label: "median NivBot latency", note: "p95 16.5 ms, 260 requests, local benchmark, no model" },
      { figure: "0.971", label: "answers grounded, first blind run", note: "31 frozen hold-out cases; citation correctness 1.000" },
      { figure: "51.6%", label: "raw model drafts the validator accepted", note: "16 of 31 from llama3.2. The rest were replaced, not served" },
      { figure: "895", label: "backend tests passing", note: "1 skipped, plus 63 frontend tests, 28 December 2026" },
    ],
    resultsSource: { label: "Evaluation section and result files", href: "https://github.com/zmuskan/NIVAAS-V1#evaluation" },
    limits: [
      "Rents come from a dataset published in June 2021. They are history, not quotes.",
      "103 of 183 scored localities have a verified reference point.",
      "Mapped amenities are built locally but not loaded in production yet, and the app says so.",
    ],
    shots: [
      shot("nivaas-results", "NIVAAS results page with HSR Layout as the top match and the rent behind it", "Find. A ranked shortlist, with the reason in a sentence."),
      shot("nivaas-nivbot", "NivBot explaining why HSR Layout is ranked first, with numbered sources", "NivBot, asked to defend itself."),
      shot("nivaas-map", "Street map of HSR Layout with a single reference point and a one kilometre ring", "A point, not a boundary, because that is what was verified."),
      shot("nivaas-landing", "NIVAAS landing page over an illustrated Bengaluru evening", "Five questions. One neighbourhood."),
    ],
    repo: "https://github.com/zmuskan/NIVAAS-V1",
    live: { href: "https://nivaas-frontend.vercel.app", note: "The API sleeps on a free plan. Give it half a minute to wake." },
  },
  {
    slug: "ansme",
    name: "ANSME",
    numeral: "II",
    side: "right",
    world: "The Knowledge World",
    kind: "Checks a product page against what you actually need",
    hook: "The listing says “studio-grade brightness”. Further down, it also says 470 lumens. ANSME reads further down.",
    enter: "Question the lamp",
    play: "Choose a requirement and watch it find the proof, or not.",
    matters: "Paste a product page and what you need. It answers worth it, consider or skip, with the quote that settled each point. If the page doesn’t say, neither does ANSME.",
    problem: [
      "Product pages are incomplete, inconsistent and written to persuade. A star rating can’t tell you whether a thing suits you, and a missing field isn’t the same as a bad one.",
      "The first version had the usual sins: confidence unrelated to evidence, keyword matching that missed the word “not”, and sentiment inferred from stars. Version 2.0 is the correction.",
    ],
    solution: [
      "Paste a product page, a budget and what you need. ANSME extracts the listing, checks each requirement against what the page says, and returns WORTH IT, CONSIDER or SKIP with the quote behind it.",
      "The optional AI layer only proposes evidence. Every claim must quote the page verbatim and is checked against the exact text that was sent. The verdict, the scores and the winner always come from rules you could recompute by hand.",
    ],
    flow: [
      { step: "Safe fetch", detail: "Public IPs only, pinned connection, redirects re-checked", aside: "SSRF guard" },
      { step: "Extraction", detail: "JSON-LD, microdata, meta, visible text" },
      { step: "AI evidence", detail: "LangGraph: extract, check, repair once, sanitise", aside: "Off by default" },
      { step: "Requirement matching", detail: "Negation-aware keywords, numbers with units", aside: "Met, not met or unknown" },
      { step: "Verdict engine", detail: "Weighted score, decision gates, evidence cap" },
      { step: "Result", detail: "Verdict, quotes, coverage and what stayed unknown" },
    ],
    flowNote: "Every AI failure degrades to the deterministic result. The same analysis is exposed as tools through an MCP server.",
    decisions: [
      { choice: "Structure against hallucination, not prompting", why: "Quotes must be substrings of the sent text. Claimed numbers must appear in their quote. One flattering quote can’t outweigh a denial elsewhere on the page." },
      { choice: "Unknown is an answer", why: "Unverified requirements are excluded from the score, not counted as failures, and coverage is always shown beside it." },
      { choice: "Ratings only from structured data", why: "“Our customers rated us 5 stars!” is seller copy. So is injected text. Neither counts." },
      { choice: "No winner without enough evidence", why: "A comparison names a better buy only if its listing confirms at least half of the required items." },
    ],
    stack: [
      { group: "Backend", items: ["Python 3.12", "FastAPI", "Pydantic 2", "SQLAlchemy 2.1", "Alembic"] },
      { group: "AI layer", items: ["LangGraph", "Anthropic SDK", "OpenAI-compatible servers", "Langfuse", "MCP"] },
      { group: "Extraction", items: ["HTTPX", "Beautiful Soup", "lxml", "Trafilatura"] },
      { group: "Frontend", items: ["React 19", "TypeScript", "TanStack Start", "Tailwind CSS 4"] },
    ],
    results: [
      { figure: "36% → 81%", label: "requirement status on unseen wording", note: "42 cases, first run after the rewrite" },
      { figure: "33% → 85%", label: "no false credit, same cases", note: "27 cases, first run" },
      { figure: "0", label: "confidently wrong requirement statuses", note: "On both the synthetic and the gold development sets" },
      { figure: "434", label: "backend tests", note: "Plus 49 frontend tests. No network, no paid calls" },
    ],
    resultsSource: { label: "Evaluation section, including what each number is not", href: "https://github.com/zmuskan/ANSME#evaluation" },
    limits: [
      "All sets are small and developer-labelled. There is no independent benchmark yet.",
      "The AI layer is off by default and unvalidated in production.",
      "About one requirement in five still got the wrong status on wording the rules had never seen.",
    ],
    shots: [
      shot("ansme-landing", "ANSME landing page with an orange desk lamp lighting a printed product listing", "The lamp does the explaining."),
      shot("ansme-result", "A Consider verdict for the Marlo Studio Lamp with each requirement and its quote", "A verdict with its receipts. The product is fictional, the output isn’t."),
      shot("ansme-comparison", "Comparison page naming the Pell Clamp Lamp as the better buy", "Two lamps enter."),
      shot("ansme-workspace", "Request form listing how each requirement was understood", "It reads your requirements back before judging anything."),
    ],
    repo: "https://github.com/zmuskan/ANSME",
    live: { href: "https://ansme-five.vercel.app/", note: "Guest sign-in works." },
  },
  {
    slug: "specora",
    name: "SPECORA",
    numeral: "III",
    side: "left",
    world: "The Product World",
    kind: "A phone-shopping assistant that won’t bend your rules",
    hook: "500 phones walk into a room. You say four things. 36 are still standing.",
    enter: "Meet the phones",
    play: "Add a requirement and watch them sit down.",
    matters: "You talk, it shops. A local Llama 3.2 turns your sentence into requirements, and plain Python enforces them, so a lovely battery can’t sneak a phone past your budget.",
    problem: [
      "People don’t shop in filters. They say “5G, under twenty-five thousand, good battery”, then change their mind twice.",
      "A language model is happy to follow along. It’s also happy to recommend a phone that breaks the one rule you cared about.",
    ],
    solution: [
      "Shoppie, the assistant, turns a sentence into structured requirements with a local Llama 3.2. Python does the rest: hard filters first, ranking second, explanations drawn from the catalogue.",
      "Follow-ups edit the search instead of restarting it. Add NFC, drop the budget, ask for something lighter. Only the relevant part changes.",
    ],
    flow: [
      { step: "A sentence", detail: "“5G under ₹25,000 with 8 GB RAM”" },
      { step: "Interpreter", detail: "Llama 3.2 through Ollama returns structured fields", aside: "Runs locally" },
      { step: "Validation", detail: "Checks fields, merges with the conversation so far", aside: "Rule-based parser if the model fails" },
      { step: "Hard filters", detail: "Price, RAM, storage, 5G, NFC, weight, stock", aside: "Unknown never passes" },
      { step: "Ranking", detail: "Battery, performance, display, weight" },
      { step: "Shop", detail: "Compare, cart, checkout preview" },
    ],
    flowNote: "The model interprets language. Python decides eligibility.",
    decisions: [
      { choice: "No RAG", why: "The catalogue is a table and the questions are exact. Semantic similarity is a poor way to enforce a maximum price, so there is no vector database here on purpose." },
      { choice: "Filter, then rank", why: "A wonderful battery should never compensate for being ₹8,000 over budget." },
      { choice: "A local model", why: "No per-request bill and no data leaving the machine. The price is depending on your own hardware." },
      { choice: "An honest checkout", why: "The last screen says it is a prototype and that no order was placed. It would have been easy not to." },
    ],
    stack: [
      { group: "Application", items: ["Python", "Streamlit", "Pandas", "openpyxl"] },
      { group: "Language", items: ["Llama 3.2", "Ollama", "Rule-based fallback parser"] },
      { group: "Testing", items: ["pytest"] },
    ],
    results: [
      { figure: "500 → 36", label: "phones after four requirements", note: "Recorded run: ₹25,000 cap, 8 GB RAM, 5G, NFC" },
      { figure: "14 / 14", label: "tests passing", note: "Interpreter and recommendation engine, latest recorded run" },
      { figure: "37%", label: "test coverage", note: "Quoted because it is true, not because it is good" },
    ],
    resultsSource: { label: "Testing and evaluation section", href: "https://github.com/zmuskan/specora#20-testing-and-evaluation" },
    limits: [
      "A prototype. Prices and stock aren’t connected to any real shop.",
      "Checkout is a preview. No payment exists.",
      "Not deployed. It runs locally, next to its model.",
    ],
    shots: [
      shot("specora-filters", "Specora showing how each requirement reduced 500 phones to 36", "The funnel, shown instead of implied."),
      shot("specora-chat", "Specora catalogue with the Shoppie assistant receiving a request", "Shoppie, mid-interview. The screenshots carry the earlier name, ShopCircle."),
      shot("specora-compare", "Side by side comparison table of two phones", "“Not listed” never pretends to be “no”."),
      shot("specora-catalogue", "Catalogue of phones with prices and specifications", "All five hundred, before you said anything."),
    ],
    repo: "https://github.com/zmuskan/specora",
  },
  {
    slug: "kal-kar",
    name: "KAL-KAR",
    numeral: "IV",
    side: "right",
    world: "The Unexpected World",
    kind: "A 3D Indian city that grows when you stop procrastinating",
    hook: "In Hindi, kal means tomorrow. It also means yesterday. This explains a great deal.",
    enter: "Do it now. Or kal.",
    play: "Light a lamp, or press the other button. We know you will.",
    matters: "Tell Zoya what you’re avoiding. She gives you one small task, you go and do it, and the city grows a little. The AI can talk, but it can’t touch the rules or your data.",
    problem: [
      "People who procrastinate rarely lack a list. They lack a first step small enough to take now.",
      "Most productivity tools ask for planning first, then punish the days you miss.",
    ],
    solution: [
      "You walk into a fictional Indian city and tell Zoya what you’re avoiding. She hands back one mission of 2 to 45 minutes. You leave, do it in real life, come back and say what happened. Lamps, gardens and furniture appear.",
      "No streaks. Nothing is taken away if you stay away. It is a game that would like you to close it.",
    ],
    flow: [
      { step: "What you’re avoiding", detail: "Typed or spoken, in English or Hinglish", aside: "Saaras speech recognition" },
      { step: "Distress check", detail: "A word list runs before any AI call", aside: "Helplines, not missions" },
      { step: "Sarvam 105B", detail: "Returns structured data: words, mood, maybe one mission" },
      { step: "Server checks", detail: "Every field validated. The model never writes to the database" },
      { step: "Your decision", detail: "Nothing is saved until you accept" },
      { step: "The city", detail: "Fixed rules decide what changes", aside: "The AI doesn’t" },
    ],
    flowNote: "If the model is slow, missing or over budget, the game says so and offers first steps from its own list.",
    decisions: [
      { choice: "29 neighbours, zero of them AI", why: "Written lines and simulation. Ambient life costs nothing and doesn’t fall over with an API." },
      { choice: "One rules file, two sides", why: "Browser and server import the same mission rules, so they can’t disagree." },
      { choice: "No web framework", why: "One Node process serves the page, the API and the group connections." },
      { choice: "Groups live in memory", why: "Chat and voice are never stored. The cost is that a restart ends the party." },
    ],
    stack: [
      { group: "World", items: ["Three.js", "Web Audio", "JavaScript modules", "Blender assets"] },
      { group: "Server", items: ["Node.js", "WebSocket", "PostgreSQL", "PGlite"] },
      { group: "AI", items: ["Sarvam 105B", "Saaras (speech in)", "Bulbul (speech out)"] },
      { group: "Testing", items: ["Node test runner", "Playwright"] },
    ],
    results: [
      { figure: "304", label: "automated tests passing", note: "They use a stand-in for Sarvam and cost nothing" },
      { figure: "91 / 91", label: "touch checks", note: "At each of four phone-sized viewports, in Chromium" },
      { figure: "27", label: "places you can visit", note: "Across five districts. One is haunted, and optional" },
    ],
    resultsSource: { label: "The full test report", href: "https://github.com/zmuskan/kal-kar/blob/main/docs/TEST_REPORT.md" },
    limits: [
      "Early access, built for the Sarvam AI Year-End Hackathon.",
      "Not yet verified on a physical phone, Safari or Firefox.",
      "It can’t check that you really did the thing. It takes your word for it.",
    ],
    shots: [
      shot("kalkar-zoya", "The player telling Zoya what they have been avoiding on an evening street", "Zoya, who has heard this one before."),
      shot("kalkar-lane", "Nilgiri Lane with shops, a parked car and a cow", "Nilgiri Lane. The cow has right of way."),
      shot("kalkar-mission", "A mission ticket offering one five minute task", "One small mission. Take it, shrink it, or leave it."),
      shot("kalkar-chai", "The player beside a chai stall with an auto waiting", "Strategic planning session."),
    ],
    video: { src: "/media/projects/kalkar-walkthrough.mp4", caption: "A walk through the city, 27 December 2026. No sound." },
    repo: "https://github.com/zmuskan/kal-kar",
    live: { href: "https://kal-kar.onrender.com/game/", note: "The free server naps too. The first visit can take a minute." },
    demo: { href: "https://drive.google.com/file/d/14JCAU5jPj5IzKJ6iaB2UelHXm6sg8X3O/view?usp=sharing", note: "Demo film, 2 min 31 s" },
  },
];

export const bySlug = (slug?: string) => PROJECTS.find((p) => p.slug === slug);

export const EXPERIMENTS = [
  {
    name: "RelayOps",
    what: "An operations agent for a fictional bank’s support desk. It investigates a ticket, proposes one action, and waits. Money moves only through a database function, and only after a person approves that exact action.",
    fact: "Intent classifier: macro F1 0.923 on BANKING77. Policy retrieval: Recall@5 0.938 on 24 questions. Seven of nine phases done, and so far the agent has run with scripted models only.",
    tags: ["Agents", "MCP", "Hybrid retrieval", "PostgreSQL"],
    href: "https://github.com/zmuskan/relayops-platform",
  },
  {
    name: "UIDAI Capacity Pressure Score",
    what: "A score for spotting states where Aadhaar update load outruns enrolment. Update intensity, volatility and age skew, then stress tests to see whether the ranking survives different weights.",
    fact: "Built for the UIDAI Aadhaar Data Hackathon.",
    tags: ["Python", "Analysis", "Anomaly detection"],
    href: "https://github.com/zmuskan/uidai-capacity-pressure-score",
  },
  {
    name: "Mini RAG Bot",
    what: "Ask a document questions, entirely on your own machine. Chunk, embed, retrieve with FAISS, answer with Llama 3. The project where retrieval stopped being a diagram.",
    fact: "No cloud APIs.",
    tags: ["RAG", "FAISS", "Sentence Transformers", "Ollama"],
    href: "https://github.com/zmuskan/mini-rag-bot",
  },
];
