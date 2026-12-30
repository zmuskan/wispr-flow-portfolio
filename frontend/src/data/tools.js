// Every claim points at a file. Levels:
//   built     central to more than one shipped project
//   used      used in at least one project
//   familiar  coursework or light use, no project to point at
//   learning  studying it now
export const LEVELS = {
  built: { label: "Built with", hint: "central to more than one project" },
  used: { label: "Used in a project", hint: "in the code of at least one" },
  familiar: { label: "Familiar with", hint: "courses or light use" },
  learning: { label: "Currently learning", hint: "studying it now" },
};

export const REPOS = {
  ansme: { name: "ANSME", url: "https://github.com/zmuskan/ANSME", branch: "main" },
  nivaas: { name: "NIVAAS", url: "https://github.com/zmuskan/NIVAAS-V1", branch: "main" },
  kalkar: { name: "Kal-Kar", url: "https://github.com/zmuskan/kal-kar", branch: "main" },
  specora: { name: "Specora", url: "https://github.com/zmuskan/specora", branch: "main" },
  minirag: { name: "Mini RAG Bot", url: "https://github.com/zmuskan/mini-rag-bot", branch: "main" },
};

const t = (id, name, level, use, proof = {}) => ({ id, name, level, use, proof });

export const TOOL_GROUPS = [
  {
    id: "programming",
    title: "Programming & data",
    tools: [
      t("python", "Python", "built", "Backends, data pipelines, scoring engines and evaluation scripts.", {
        ansme: "backend/app/services/verdict_engine.py",
        nivaas: "backend/app/services/recommendation_service.py",
        specora: "src/recommendation_engine.py",
        minirag: "rag_engine.py",
      }),
      t("sql", "SQL", "built", "Parameterised queries, migrations and staged ELT.", {
        nivaas: "db/migrations",
        kalkar: "src/schema.sql",
      }),
      t("pandas", "Pandas", "used", "Loading, filtering and ranking a phone catalogue.", { specora: "src/ranking.py" }),
      t("numpy", "NumPy", "used", "Embedding arrays for similarity search.", { minirag: "rag_engine.py" }),
      t("sklearn", "scikit-learn", "familiar", "Used in tests to check my own cosine similarity against a reference.", {
        nivaas: "tests/integration/test_similarity_equivalence.py",
      }),
    ],
  },
  {
    id: "backend",
    title: "Backend & systems",
    tools: [
      t("fastapi", "FastAPI", "built", "The API behind ANSME and NIVAAS: validation, auth, rate limits, health checks.", {
        ansme: "backend/app/main.py",
        nivaas: "backend/app/main.py",
      }),
      t("rest", "REST APIs", "built", "Designed and consumed in every full-stack project.", {
        ansme: "backend/app/api/analyze.py",
        nivaas: "backend/app/main.py",
        kalkar: "src/game.js",
      }),
      t("pydantic", "Pydantic", "used", "Strict schemas for model output, so a loose claim is rejected.", { ansme: "backend/app/ai/schemas.py" }),
      t("node", "Node.js", "used", "One process for the page, the JSON API and the WebSocket groups.", { kalkar: "server.js" }),
    ],
  },
  {
    id: "frontend",
    title: "Frontend",
    tools: [
      t("react", "React", "built", "Product interfaces, and this site.", {
        ansme: "frontend/src",
        nivaas: "frontend/nivaas-frontend/src",
      }),
      t("typescript", "TypeScript", "built", "Typed clients for both main products.", {
        ansme: "frontend/src/lib",
        nivaas: "frontend/nivaas-frontend/src",
      }),
      t("javascript", "JavaScript", "built", "Kal-Kar is plain JavaScript end to end. So is this site.", { kalkar: "game/main.js" }),
      t("css", "CSS", "built", "Hand-written here, Tailwind in NIVAAS.", { ansme: "frontend/src/styles.css", nivaas: "frontend/nivaas-frontend/src" }),
      t("three", "Three.js", "used", "A walkable 3D city that runs in the browser.", { kalkar: "game/city.js" }),
      t("streamlit", "Streamlit", "used", "Fast interfaces for the two Python prototypes.", { specora: "app.py", minirag: "app.py" }),
    ],
  },
  {
    id: "databases",
    title: "Data engineering & databases",
    tools: [
      t("postgres", "PostgreSQL", "built", "The store behind three projects.", {
        ansme: "backend/app/db/database.py",
        nivaas: "db/schema",
        kalkar: "src/schema.sql",
      }),
      t("postgis", "PostGIS", "used", "Counts and distances around each locality's reference point.", { nivaas: "elt/features/locality.py" }),
      t("elt", "ELT & data modelling", "used", "Raw, staging, core and feature layers, in a fixed order.", { nivaas: "elt" }),
      t("supabase", "Supabase", "built", "Hosted Postgres for both products, and sign-in for ANSME.", {
        ansme: "backend/app/auth.py",
        nivaas: "docs/07_DEPLOYMENT.md",
      }),
      t("sqlalchemy", "SQLAlchemy", "used", "Models and repositories.", { ansme: "backend/app/repositories" }),
      t("alembic", "Alembic", "used", "Schema migrations that run on deploy.", { ansme: "backend/alembic" }),
    ],
  },
  {
    id: "ai",
    title: "Applied AI",
    tools: [
      t("llm", "LLM integration", "built", "Models that read and phrase things, behind code that checks them.", {
        ansme: "backend/app/ai/providers.py",
        kalkar: "src/sarvam.js",
        specora: "src/ai_query_interpreter.py",
        minirag: "rag_engine.py",
      }),
      t("rag", "RAG", "built", "From a small FAISS bot to NivBot, which answers with cited evidence.", {
        nivaas: "backend/app/rag/pipeline.py",
        minirag: "rag_engine.py",
      }),
      t("embeddings", "Embeddings & vector search", "used", "Sentence Transformers with a FAISS index.", { minirag: "rag_engine.py" }),
      t("bm25", "BM25 retrieval", "used", "Chosen over embeddings for NivBot: about as good, with no model to run.", { nivaas: "backend/app/rag/knowledge.py" }),
      t("extraction", "Structured extraction", "built", "Messy pages and sentences into fields a rule can use.", {
        ansme: "backend/app/services/product_extractor.py",
        specora: "src/ai_query_interpreter.py",
      }),
      t("evaluation", "Evaluation", "built", "Labelled sets, a frozen hold-out, and tests that fail on a regression.", { ansme: "backend/eval", nivaas: "eval" }),
      t("langgraph", "LangGraph", "used", "The optional evidence and explanation workflows.", { ansme: "backend/app/ai/workflow.py" }),
      t("mcp", "MCP", "used", "ANSME's two tools, served over stdio.", { ansme: "backend/app/mcp_server.py" }),
      t("openai", "OpenAI API", "learning", "Part of the DataCamp Associate AI Engineer track I'm working through."),
    ],
  },
  {
    id: "delivery",
    title: "Infrastructure & delivery",
    tools: [
      t("docker", "Docker", "used", "A small non-root image for ANSME, a local PostGIS for NIVAAS.", {
        ansme: "backend/Dockerfile",
        nivaas: "docker-compose.yml",
      }),
      t("git", "Git & GitHub", "built", "Everything here, with CI on ANSME.", { ansme: ".github/workflows/ci.yml" }),
      t("vercel", "Vercel", "built", "Hosts both product frontends.", { nivaas: "frontend/nivaas-frontend/vercel.json" }),
      t("render", "Render", "used", "Hosts the NIVAAS API and Kal-Kar.", { kalkar: "render.yaml", nivaas: "docs/07_DEPLOYMENT.md" }),
      t("netlify", "Netlify", "used", "Hosts this site."),
      t("fabric", "Microsoft Fabric", "familiar", "Introductory use only."),
    ],
  },
];
