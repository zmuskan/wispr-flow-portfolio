const W = "/assets/work/";

// Order is deliberate: strongest implementation first.
export const PROJECTS = [
  {
    id: "ansme",
    name: "ANSME",
    kind: "Product research and decision engine",
    hook: "Paste a product link and what you need. It checks the page line by line and tells you what is true, what isn't, and what the page never says.",
    problem:
      "A star rating can't tell you whether something suits you, and a missing spec isn't the same as a bad one. ANSME reads what a listing really states, checks each of your requirements against it, and gives a verdict you can recompute by hand.",
    role: "My own project, front to back: extraction, scoring, API, database, interface and evaluation.",
    accent: "#F0744A",
    ground: "#121110",
    hero: { src: W + "ansme-landing.webp", alt: "ANSME landing page: an orange desk lamp lights a product listing, with one requirement marked not met." },
    second: { src: W + "ansme-result.webp", alt: "ANSME verdict screen: Consider, 7.9 out of 10, with each requirement and the quote that decided it." },
    gallery: [
      { src: W + "ansme-workspace.webp", alt: "Request form that splits a sentence into separate requirements.", note: "It repeats back what it understood." },
      { src: W + "ansme-comparison.webp", alt: "Two lamps compared, the better buy named first.", note: "Comparison: a winner only when the evidence supports one." },
    ],
    video: { src: "/assets/images/projects/ansmevid.mp4", poster: "/assets/posters/ansme-v1.webp", title: "The first version, for contrast", alt: "Screen recording of the first ANSME: neon doodles on black, one product analysed." },
    stack: ["Python", "FastAPI", "PostgreSQL", "SQLAlchemy", "Alembic", "LangGraph", "MCP", "React", "TypeScript", "Docker"],
    proof: [
      { figure: "81%", label: "of requirements judged correctly on wording it had not seen (42 cases), up from 36%" },
      { figure: "434", label: "backend tests, with no network or paid calls" },
      { figure: "0", label: "verdicts set by a language model" },
    ],
    flow: [
      { title: "Product URL", text: "Up to five links, a budget, and requirements in plain words. Every link is checked so it can't be used to reach a private network." },
      { title: "Extraction", text: "Structured data on the page is preferred over visible text. Title, price, rating and specifications, or an honest blank." },
      { title: "Normalisation", text: "Prices in different formats, struck-through prices, currencies and units are cleaned into values a rule can compare." },
      { title: "AI evidence", optional: true, text: "Off by default. When on, a model may suggest evidence, but every claim must quote the page word for word or it is thrown out." },
      { title: "Requirement check", text: "Each need is met, not met or unknown. “Under 2 kg” is compared as a number. “Not waterproof” is not waterproof." },
      { title: "Verdict", text: "Fixed weights and gates give Worth it, Consider or Skip. The same input always gives the same answer." },
    ],
    decisions: [
      { title: "Unknown stays unknown", text: "The first version scored a missing rating as 5 out of 10. Now a missing value is left out, and nothing can be Worth it without a real price and rating." },
      { title: "The model never decides", text: "AI can suggest evidence or word an explanation. It can't change a score, a verdict or a winner, so a page with hidden instructions can't either." },
      { title: "Sometimes there is no winner", text: "The old comparison let a product one rupee cheaper win. The new one weighs value, quality and fit, and names nobody when neither listing confirms enough." },
    ],
    capabilities: ["Product extraction and comparison", "Negation-aware and numeric requirement matching", "Quote validation with one bounded repair round", "MCP server with two tools", "SSRF guard, rate limits and sign-in", "History, preferences and an opt-in leaderboard"],
    limits: [
      "All test sets are small and were not independently checked. There is no production evaluation.",
      "The AI layer has only been measured with a small local model, and is off by default.",
      "Pages that load prices with JavaScript, or block automated requests, give partial results.",
    ],
    live: "https://ansme-five.vercel.app/",
    github: "https://github.com/zmuskan/ANSME",
  },
  {
    id: "nivaas",
    name: "NIVAAS",
    kind: "Locality intelligence for Bengaluru renters",
    hook: "Listing sites answer “which flat?”. NIVAAS answers “which neighbourhood, and why?”, and shows the arithmetic.",
    problem:
      "Choosing an area to rent in means piecing together listings, maps and other people's opinions. NIVAAS turns raw listings into features for each locality, ranks them with a formula you can open up, and lets you question the result.",
    role: "My own project: data pipeline, feature engineering, recommendation engine, assistant, API and interface.",
    accent: "#D9B36A",
    ground: "#0F1216",
    hero: { src: W + "nivaas-landing.webp", alt: "NIVAAS landing page over a Bengaluru metro line at dusk: Find where you belong." },
    second: { src: W + "nivaas-map.webp", alt: "OpenStreetMap view of HSR Layout with one verified reference point and a one-kilometre ring. Map data © OpenStreetMap contributors." },
    gallery: [
      { src: W + "nivaas-find-results.webp", alt: "Ranked results with HSR Layout as the top match.", note: "Five questions, one ranked shortlist." },
      { src: W + "nivaas-nivbot.webp", alt: "NivBot explaining a ranking with numbered sources.", note: "NivBot cites every figure it states." },
      { src: W + "nivaas-compare.webp", alt: "Three localities compared; amenities read Not yet mapped.", note: "Missing data says “not yet mapped”, never zero." },
    ],
    video: { src: "/assets/images/projects/nivas.mp4", poster: "/assets/posters/nivaas-v1.webp", title: "Walkthrough of an earlier version", alt: "Screen recording of an earlier NIVAAS: the questions, the results, a locality page and NivBot." },
    stack: ["Python", "FastAPI", "PostgreSQL", "PostGIS", "Supabase", "BM25", "React", "TypeScript", "Leaflet", "Docker"],
    proof: [
      { figure: "183", label: "localities scored, from 500 rental listings" },
      { figure: "9 ms", label: "median NivBot answer, measured locally over 260 requests" },
      { figure: "895", label: "backend tests passing on 28 December 2026" },
    ],
    flow: [
      { title: "Raw data", text: "A 2021 rental listing dataset, OpenStreetMap places and ward boundaries." },
      { title: "ELT", text: "Loaded raw, then staged and validated (23,540 rows), then a fixed sample is promoted to the core tables. Jobs can be re-run safely." },
      { title: "Feature engineering", text: "Rent, inventory and activity scores per locality, computed in order inside one transaction." },
      { title: "Locality intelligence", text: "PostGIS measures what is near each verified reference point. Each value carries a status that says why it might be missing." },
      { title: "Recommendation", text: "A weighted formula plus a small similarity bonus. Every result opens into input × weight = points." },
      { title: "NivBot", text: "Works out the question, fetches facts with fixed SQL and BM25, then checks its own answer. Unsupported numbers never leave the server." },
    ],
    decisions: [
      { title: "No language model by default", text: "Nearly half of a local model's raw drafts contained a claim the evidence didn't support. The deterministic answer is faster, free and grounded, so it is the default." },
      { title: "Accessibility stays out of the score", text: "Map coverage is uneven and leans towards higher-rent areas. Mixing it in for everyone would have distorted the ranking, so it only counts when you ask for it." },
      { title: "A point, not a boundary", text: "Only localities matched to a verified OpenStreetMap point get a map. The others say so instead of guessing." },
    ],
    capabilities: ["Staged ELT with migrations", "Weighted, explainable ranking", "17 PostGIS accessibility features", "Deterministic assistant with citations and follow-ups", "Side-by-side comparison with shareable links", "Frozen hold-out evaluation"],
    limits: [
      "Rents come from a dataset published in June 2021. They are not current prices.",
      "Amenity data exists in my local database only. It is not loaded in production, and the live site says so.",
      "The API sleeps when idle, so the first request can take about half a minute.",
    ],
    live: "https://nivaas-frontend.vercel.app",
    github: "https://github.com/zmuskan/NIVAAS-V1",
  },
  {
    id: "kal-kar",
    name: "Kal-Kar",
    kind: "A 3D city about procrastination",
    hook: "Tell Zoya what you keep putting off. She gives you one small thing to do in real life, and the city grows when you do it.",
    problem:
      "People who procrastinate rarely lack a list. They lack a first step that feels small enough to take now. Kal-Kar asks what is stuck, offers one mission of 2 to 45 minutes, and never punishes a missed day.",
    role: "Made for the Sarvam AI Year-End Hackathon. I built it with Claude, and the commit history shows that openly.",
    accent: "#D98352",
    ground: "#1A1512",
    hero: { src: W + "kalkar-opening-screen.webp", alt: "Kal-Kar opening screen over an evening street: Stop postponing. Start progressing." },
    second: { src: W + "kalkar-mission-ticket.webp", alt: "Zoya offers a five-minute mission: Find one job posting." },
    gallery: [
      { src: W + "kalkar-telling-zoya.webp", alt: "The player telling Zoya what they are avoiding.", note: "Say it in your own words." },
      { src: W + "kalkar-city-changed.webp", alt: "New banners on the lamp posts of Studio Row.", note: "The street changes after you do the thing." },
      { src: W + "kalkar-chai-stall.webp", alt: "The player at Raju's chai stall.", note: "Raju's chai stall." },
    ],
    video: { src: W + "kalkar-walkthrough.mp4", poster: "/assets/posters/kalkar-walk.webp", title: "A walk through the city", alt: "Recording from the live game on 27 December 2026: walking, a mission from Zoya, a focus session and the lane lighting up." },
    stack: ["JavaScript", "Three.js", "Node.js", "WebSocket", "PostgreSQL", "Sarvam 105B", "Saaras", "Bulbul"],
    proof: [
      { figure: "3", label: "Sarvam models: one to plan, one to listen, one to speak" },
      { figure: "330", label: "automated tests passing on 29 December 2026, using a stand-in for Sarvam" },
      { figure: "₹7.5", label: "estimated Sarvam credit used in testing, from list prices" },
    ],
    flow: [
      { title: "What you say", text: "Typed, or spoken and turned into text by Saaras. You can fix the words before they are sent." },
      { title: "Safety check", text: "A word list on the server looks for signs of distress before any AI call." },
      { title: "Sarvam 105B", text: "Returns structured data: a line to say, a mood and perhaps one mission." },
      { title: "Field checks", text: "The server checks every field. The model never writes to the database." },
      { title: "Your answer", text: "Nothing is saved until you accept. You do it away from the screen, then come back and say how it went." },
      { title: "The city changes", text: "Fixed rules decide what grows. The AI doesn't." },
    ],
    decisions: [
      { title: "A budget in rupees", text: "Each visitor, and the whole site, has a daily spending limit kept in the database, so a restart can't reset it." },
      { title: "Neighbours don't use AI", text: "City life runs on written lines and simulation. It costs nothing and still works when Sarvam is down." },
      { title: "One rules file", text: "The browser and the server import the same mission rules, so they can't disagree." },
    ],
    capabilities: ["Missions in English and Hinglish", "Speech-to-text, and spoken replies when the server has voice on", "Groups of up to eight with text and voice chat", "Character creator", "Installable, with an offline city", "A fallback list when Sarvam is unavailable"],
    limits: [
      "Early access. Tested in Chromium only, not on a physical phone, Safari or Firefox.",
      "Spoken replies are switched off on the live server.",
      "The free server sleeps, so the first visit can take a minute.",
    ],
    live: "https://kal-kar.onrender.com/game/",
    github: "https://github.com/zmuskan/kal-kar",
  },
  {
    id: "specora",
    name: "Specora",
    kind: "Smartphone shopping assistant",
    hook: "Describe the phone you want. A local model works out what you mean, and plain Python makes sure you get it.",
    problem:
      "Filters make you think like a database. A chatbot lets you talk, then recommends a phone over budget. Specora splits the job: the model interprets the sentence and code enforces every must-have.",
    role: "My prototype for a product challenge, built with AI coding tools.",
    accent: "#A58BD6",
    ground: "#17141C",
    hero: { src: W + "specora-requirements.webp", alt: "Specora showing how many phones each requirement removed: 500 to 220 to 117 to 86 to 36. The screenshot carries the project's earlier name, ShopCircle." },
    second: { src: W + "specora-compare.webp", alt: "Two phones compared side by side." },
    gallery: [{ src: W + "specora-catalogue.webp", alt: "The 500-phone catalogue beside the assistant.", note: "Browse, or just ask. Screens show the old name, ShopCircle." }],
    stack: ["Python", "Streamlit", "Pandas", "Llama 3.2", "Ollama", "Pytest"],
    proof: [
      { figure: "500", label: "phones in the supplied catalogue" },
      { figure: "14", label: "tests passing, 37% coverage" },
      { figure: "0", label: "hosted model calls. It runs on a laptop" },
    ],
    flow: [
      { title: "A sentence", text: "“A 5G phone under ₹25,000 with 8 GB RAM and good battery life.”" },
      { title: "Llama 3.2", text: "A local model turns it into constraints and preferences." },
      { title: "Validation", text: "The output is checked. If the model is unavailable, a rule-based parser takes over for common phrasings." },
      { title: "Hard filters", text: "Must-haves remove phones. You can see how many each one removed." },
      { title: "Ranking", text: "Preferences such as battery or weight order whatever is left." },
      { title: "Reasons", text: "Each pick is explained from catalogue data." },
    ],
    decisions: [
      { title: "Filters, not RAG", text: "The catalogue is a table and the questions are exact. A vector database would add work and lose precision." },
      { title: "Follow-ups edit the search", text: "“Remove the budget” drops the budget and keeps the rest." },
    ],
    capabilities: ["Conversational search with follow-ups", "Compare up to three phones", "Cart and a checkout preview"],
    limits: ["A prototype. The checkout is a preview: no orders, no payments.", "Prices and stock are not connected to live shops, and there is no hosted demo."],
    github: "https://github.com/zmuskan/specora",
  },
];

export const BENCH = [
  {
    id: "relayops",
    name: "RelayOps",
    status: "In progress, 5 of 9 phases done",
    text: "Support operations for a fictional bank: an intent classifier, policy search that can refuse to answer, and a database gate that moves no money until a person approves that exact action. The agent, interface and deployment are not built yet.",
    credit: "My part is directing the AI-assisted implementation: reviewing code and pull requests, tracking dependencies and checking test evidence. It is a shared repository, and most of the commits are by Hardik29.",
    stack: ["Python", "FastAPI", "PostgreSQL", "pgvector", "MCP"],
    github: "https://github.com/zmuskan/relayops-platform",
  },
  {
    id: "minirag",
    name: "Mini RAG Bot",
    status: "A learning project",
    text: "Upload a document, ask it questions, get answers from that document only. Chunking, embeddings, FAISS search and Llama 3, all running locally. Small on purpose: I wanted to see every step.",
    stack: ["Python", "Streamlit", "FAISS", "Sentence Transformers", "Ollama"],
    github: "https://github.com/zmuskan/mini-rag-bot",
  },
];

// Scene 4: the same seven stages, told with what really happened in two projects.
export const STAGES = ["Problem", "Research", "Data", "Engineering", "Intelligence", "Interface", "Deployment"];
export const PROCESS = {
  nivaas: {
    name: "NIVAAS",
    steps: [
      { head: "“Which flat?” is answered. “Which area?” isn't.", text: "Listing sites rarely compare neighbourhoods, and when they rank them they don't show how." },
      { head: "What can I measure honestly?", text: "Map coverage turned out to be uneven and tilted towards higher-rent areas. That finding kept it out of the main score." },
      { head: "500 listings, 183 localities.", text: "Raw, staging, core, then features. A missing value keeps its reason: not mapped, outside coverage, no verified point." },
      { head: "One transaction, fixed order.", text: "Feature jobs run in dependency order. If one fails, everything rolls back." },
      { head: "A formula first, a model only if invited.", text: "Ranking is arithmetic. NivBot answers from SQL and BM25, and a validator blocks numbers it can't trace." },
      { head: "Every score opens up.", text: "Input × weight = points, right under the result." },
      { head: "Vercel, Render, Supabase.", text: "The API is read-only. Data jobs run offline and never on the server. Production has no amenity data yet, and the site says so." },
    ],
  },
  ansme: {
    name: "ANSME",
    steps: [
      { head: "A rating doesn't know what you need.", text: "Buyers weigh specs, price and must-haves across pages that are often incomplete." },
      { head: "Read the first version's mistakes.", text: "Missing data was scored as if it were real, and “not waterproof” counted as waterproof. Version 2 started from that list." },
      { head: "Take what the page states.", text: "Structured data first, visible text second, and a blank when there is nothing." },
      { head: "Treat every page as hostile.", text: "Links can't reach private addresses, downloads are capped and page text is never followed as an instruction." },
      { head: "Quote it or lose it.", text: "An optional model can suggest evidence. Anything it can't quote from the page is removed. Rules make the decision." },
      { head: "Show the line that decided it.", text: "Each requirement sits beside the sentence that met it, broke it or never mentioned it." },
      { head: "Vercel, Docker, Supabase.", text: "Migrations run when the container starts. Every push runs the tests." },
    ],
  },
};
