import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";
import CosmosCard from "./CosmosCard";

declare global {
  interface Window {
    lucide?: {
      createIcons: () => void;
    };
  }
}

const _base = import.meta.env.BASE_URL;
const _p = (file: string) => `${_base}previews/${file}`;

type Project = {
  icon: string;
  iconBackground: string;
  iconColor: string;
  surface: string;
  surfaceAccent: string;
  labelColor: string;
  patternRotation?: string;
  name: string;
  summary: string;
  description: string[];
  tags: string[];
  github: string | null;
  demo: string | null;
  previewImgs?: string[];
  minor?: boolean;
};

type Experience = {
  hue: number;
  short: string;
  role: string;
  org: string;
  period: string;
  stats: { value: string; label: string }[];
  stack: string[];
  bullets: [string, string][];
};

type InfoRow = {
  icon: string;
  tone: string;
  title: string;
  subtitle: string;
  modal?: boolean;
};

const PROJECTS: Project[] = [
  {
    icon: "book-open",
    iconBackground: "oklch(.92 .05 250)",
    iconColor: "oklch(.40 .12 250)",
    surface: "oklch(.92 .04 250)",
    surfaceAccent: "oklch(.87 .055 250)",
    labelColor: "oklch(.45 .08 250)",
    patternRotation: "rotate(30)",
    name: "LingoCafe",
    summary: "A language learning community platform with SMS auth, distributed counters, AI-powered feed, and full-text search, live at lingocafe.online.",
    description: [
      "Auth & Publish: Spring Security SMS OTP, dual-token stateless sessions; OSS presigned URL frontend direct upload for images, video, and Markdown; DeepSeek one-click article summarization.",
      "Counter & Like: Redis SDS binary-compact counting, Lua atomic updates, self-healing consistency rebuild; bitmap idempotency with Kafka async aggregation and disaster-replay fallback.",
      "Feed & Social Graph: Three-tier cache (Caffeine + Redis), hotkey detection, adaptive TTL, single-flight lock; social graph synced via Outbox → Canal → Kafka pipeline.",
      "Search & AI: Elasticsearch function_score (BM25 + business signals), search_after cursor pagination, RAG Q&A with streaming LLM response.",
    ],
    tags: ["Java 21", "Spring Boot", "Redis", "Kafka", "Elasticsearch", "Spring AI"],
    github: "https://github.com/runlingli/LingoCafe",
    demo: "https://lingocafe.online",
    previewImgs: [_p("lingocafe1.png"), _p("lingocafe2.png"), _p("lingocafe3.png")],
  },
  {
    icon: "bot",
    iconBackground: "oklch(.92 .05 160)",
    iconColor: "oklch(.40 .12 160)",
    surface: "oklch(.92 .04 160)",
    surfaceAccent: "oklch(.87 .055 160)",
    labelColor: "oklch(.45 .08 160)",
    patternRotation: "rotate(30)",
    name: "PRism",
    summary: "A code review agent that coordinates specialist checks on pull requests and resumes interrupted reviews from saved checkpoints.",
    description: [
      "Tracked task state, execution budgets, node retries and persistent checkpoints so interrupted reviews could resume.",
      "Combined specialist findings in a shared evidence format and used a critic to check them against the pull request diff.",
      "Built an offline benchmark of 100 synthetic pull request diffs and held out entire repositories for evaluation.",
      "Processed pull request webhooks with Redis Streams, using worker leases, retries and a dead-letter queue. Recorded traces and metrics with OpenTelemetry and Prometheus.",
    ],
    tags: ["Python", "Multi-Agent", "Redis Streams", "PostgreSQL", "OpenTelemetry", "Docker"],
    github: "https://github.com/runlingli/prism",
    demo: null,
  },
  {
    icon: "shopping-cart",
    iconBackground: "oklch(.92 .05 80)",
    iconColor: "oklch(.40 .12 80)",
    surface: "oklch(.92 .04 80)",
    surfaceAccent: "oklch(.87 .055 80)",
    labelColor: "oklch(.45 .08 80)",
    patternRotation: "rotate(30)",
    name: "CommerceCare",
    summary: "A six-agent after-sales platform for cross-border e-commerce, with policy checks, human approval and a full trace for every run.",
    description: ["Router, Product, Order, After-sales, Complaint and Verifier agents route each request by intent, order context and risk level.", "Every request gets a runId recording intent, confidence, risk level, cited evidence and step trace, ending as RESOLVED, WAITING_APPROVAL or WAITING_HUMAN.", "On a 150-sample harness (normal, boundary and adversarial cases), Router/Verifier iterations lifted intent accuracy from 72.6% to 96.2% and end-to-end task success from 63.3% to 92.5%.", "Next.js ops console with 5 pages on Cloudflare Workers; sessions, agent runs, approvals and audit logs persisted in Cloudflare D1."],
    tags: ["TypeScript", "Multi-Agent", "Cloudflare Workers", "Cloudflare D1", "Next.js", "React"],
    github: "https://github.com/runlingli/CommerceCare",
    demo: null,
  },
  {
    icon: "heart-handshake",
    iconBackground: "oklch(.92 .05 300)",
    iconColor: "oklch(.40 .12 300)",
    surface: "oklch(.92 .04 300)",
    surfaceAccent: "oklch(.87 .055 300)",
    labelColor: "oklch(.45 .08 300)",
    patternRotation: "rotate(30)",
    name: "MindBridge",
    summary: "A campus mental-health platform where a supervisor agent coordinates six specialist agents, with a QLoRA-tuned Qwen2.5 model for risk recognition.",
    description: ["Spring Boot + Spring AI with dual models (local Ollama and OpenAI), WebFlux SSE streaming chat, Chroma RAG and a MemoryAgent for persistent context.", "Fine-tuned Qwen2.5 with QLoRA on the PsychQA counseling dataset, reaching 90% accuracy in student risk recognition.", "File, email and report tools exposed as MCP services; a RiskGuardianAgent flags high-risk students and alerts counselors through Spring Mail.", "Spring Security RBAC separates admin and student data; the full stack deploys with Docker Compose."],
    tags: ["Java", "Spring AI", "WebFlux", "MCP", "Chroma", "Qwen2.5"],
    github: "https://github.com/runlingli/MindBridge",
    demo: null,
  },
  {
    icon: "briefcase",
    iconBackground: "oklch(.92 .05 160)",
    iconColor: "oklch(.40 .12 160)",
    surface: "oklch(.92 .04 160)",
    surfaceAccent: "oklch(.87 .055 160)",
    labelColor: "oklch(.45 .08 160)",
    patternRotation: "rotate(-30)",
    name: "OFFER · Job-Search Agent",
    summary: "My own job-search system across iPhone, Mac and a cloud server: an iOS app with a share extension, a Claude Code agent on the Mac, and a self-hosted job board with CI/CD.",
    description: [
      "iOS app (SwiftUI) with a Share Extension: links shared from YouTube, Bilibili or Xiaohongshu are queued as JSON requests and synced to the Mac through iCloud Drive.",
      "Mac agent: a launchd-watched Python worker runs Claude Code headless (claude -p) over the request and my career files, then writes the answer back for the app to display.",
      "Job board web app served at offer.runling.online from Docker behind Traefik; every push to main auto-deploys through GitHub Actions with a restricted deploy key, and data volumes are backed up daily.",
    ],
    tags: ["Swift", "SwiftUI", "Python", "Claude Code", "Docker", "GitHub Actions"],
    github: null,
    demo: null,
  },
  {
    icon: "layers",
    iconBackground: "oklch(.92 .05 290)",
    iconColor: "oklch(.40 .12 290)",
    surface: "oklch(.92 .04 290)",
    surfaceAccent: "oklch(.87 .055 290)",
    labelColor: "oklch(.45 .08 290)",
    patternRotation: "rotate(-45)",
    name: "Aconn",
    summary: "UC Davis campus social app on the App Store; cut search latency from >30s to <3s with hybrid RAG, DeepSeek intent parsing, and ~85% infra cost reduction.",
    description: [
      "Replaced Voyage AI (rate-limited, 3 RPM) with locally-served bge-small; DeepSeek LLM intent parsing for query routing; async SSE; latency >30s → <3s.",
      "Scraped 10+ UC Davis dept sites via Cloudflare bypass; pgvector HNSW fusing tsvector (×1.9) + cosine (×1.35); P@5 = 1.00, R@10 = 1.00 vs 0.80/0.50 baseline.",
      "Cloud Run → Cloud SQL via Unix domain socket (eliminated 120s TCP hang); weekly Cloud Scheduler pipeline, idempotent Datastore sync; ~85% infra cost reduction.",
      "Published to App Store.",
    ],
    tags: ["Python", "Flask", "pgvector", "DeepSeek", "GCP Cloud Run", "Cloud SQL"],
    github: null,
    demo: "https://apps.apple.com/us/app/aconn/id6760412162",
    previewImgs: [_p("aconn1.png"), _p("aconn2.png"), _p("aconn3.png")],
  },
  {
    icon: "brain",
    iconBackground: "oklch(.92 .05 220)",
    iconColor: "oklch(.40 .12 220)",
    surface: "oklch(.92 .04 220)",
    surfaceAccent: "oklch(.87 .055 220)",
    labelColor: "oklch(.45 .08 220)",
    patternRotation: "rotate(45)",
    name: "TaxCounsel RAG",
    summary: "AI-powered tax advisory with hybrid retrieval, LLM critic query repair, and RAGAS-validated accuracy (faithfulness 0.89, relevancy 0.92, recall 0.87).",
    description: [
      "Hybrid Retrieval: BM25 + dense vector with RRF fusion and CrossEncoder reranking for sparse IRS terminology; FastAPI + Qdrant + LangGraph orchestration.",
      "LLM Critic: LLM-based sufficiency evaluator replaces hard confidence threshold; query-rewrite retry loop with structured refusal for out-of-scope requests.",
      "Evaluation: RAGAS-validated: faithfulness 0.89, relevancy 0.92, context recall 0.87; page-level IRS citations via PyMuPDF.",
    ],
    tags: ["Python", "LlamaIndex", "Qdrant", "LangGraph", "FastAPI", "RAGAS"],
    github: "https://github.com/runlingli/TaxCounsel",
    demo: null,
    minor: true,
  },
  {
    icon: "building-2",
    iconBackground: "oklch(.92 .05 30)",
    iconColor: "oklch(.40 .12 30)",
    surface: "oklch(.92 .04 30)",
    surfaceAccent: "oklch(.87 .055 30)",
    labelColor: "oklch(.45 .08 30)",
    patternRotation: "rotate(60)",
    name: "TinyRent",
    summary: "A rental listing platform built as Go microservices, with async email and logging over RabbitMQ.",
    description: [
      "Seven Go services (broker, auth, post, favorite, logger, mail, listener) built with Chi and containerized with Docker.",
      "JWT and OAuth2 authentication with email verification; Redis for tokens and sessions.",
      "Property CRUD, geolocation-based search and favorites on PostgreSQL and MongoDB; notifications and audit logs flow asynchronously through RabbitMQ.",
    ],
    tags: ["Go", "RabbitMQ", "PostgreSQL", "MongoDB", "Redis", "Docker"],
    github: "https://github.com/runlingli/TinyRent",
    demo: null,
    minor: true,
  },
  {
    icon: "scale",
    iconBackground: "oklch(.92 .05 330)",
    iconColor: "oklch(.40 .12 330)",
    surface: "oklch(.92 .04 330)",
    surfaceAccent: "oklch(.87 .055 330)",
    labelColor: "oklch(.45 .08 330)",
    patternRotation: "rotate(-60)",
    name: "Prompt Evaluation Platform",
    summary: "Run one prompt across 8 LLMs side by side; parallel dispatch cut average response time by about 88%.",
    description: [
      "FastAPI + LiteLLM unified API across 8 models; asyncio fires every request concurrently instead of sequentially.",
      "Results persisted to PostgreSQL for history and replay.",
      "React + TypeScript side-by-side comparison UI with Markdown rendering and Zustand-synchronized state.",
    ],
    tags: ["Python", "FastAPI", "LiteLLM", "PostgreSQL", "React", "TypeScript"],
    github: "https://github.com/runlingli/Prompt_evaluation_platform",
    demo: null,
    minor: true,
  },
  {
    icon: "recycle",
    iconBackground: "oklch(.92 .05 15)",
    iconColor: "oklch(.40 .12 15)",
    surface: "oklch(.92 .04 15)",
    surfaceAccent: "oklch(.87 .055 15)",
    labelColor: "oklch(.45 .08 15)",
    patternRotation: "rotate(45)",
    name: "reHome",
    summary: "HackDavis 2026: a move-out marketplace where graduating students give away or sell furniture to local residents.",
    description: [
      "SwiftUI + Combine iOS app and a React + Zustand web app sharing one Firebase backend (Auth + Firestore).",
      "AI-assisted listing generation from photos, pickup time windows, real-time messaging and two-sided handoff confirmation.",
      "Unclaimed items are routed to donation.",
    ],
    tags: ["SwiftUI", "React", "Firebase", "Firestore"],
    github: "https://github.com/runlingli/reHome",
    demo: null,
    minor: true,
  },
  {
    icon: "school",
    iconBackground: "oklch(.92 .05 200)",
    iconColor: "oklch(.40 .12 200)",
    surface: "oklch(.92 .04 200)",
    surfaceAccent: "oklch(.87 .055 200)",
    labelColor: "oklch(.45 .08 200)",
    patternRotation: "rotate(45)",
    name: "SchoolCMS",
    summary: "Prototype school administration and staff evaluation platform with role-based access control.",
    description: [
      "FastAPI + SQLAlchemy + PostgreSQL backend with JWT auth and RBAC; pytest suite on an isolated in-memory database.",
      "React + TypeScript + Vite frontend with TanStack Query and Recharts dashboards; Docker Compose for one-command setup.",
    ],
    tags: ["FastAPI", "PostgreSQL", "React", "TypeScript"],
    github: "https://github.com/runlingli/schoolCMS",
    demo: null,
    minor: true,
  },
  {
    icon: "subtitles",
    iconBackground: "oklch(.92 .05 260)",
    iconColor: "oklch(.40 .12 260)",
    surface: "oklch(.92 .04 260)",
    surfaceAccent: "oklch(.87 .055 260)",
    labelColor: "oklch(.45 .08 260)",
    patternRotation: "rotate(45)",
    name: "Scribe Desktop",
    summary: "A Windows video player for language learners, with offline bilingual SRT subtitles.",
    description: [
      "Built with Tauri, React and TypeScript.",
      "Matches subtitle files to videos by filename (video.zh.srt, video.en.srt) and shows both languages side by side in a transcript view.",
    ],
    tags: ["Tauri", "React", "TypeScript"],
    github: "https://github.com/runlingli/Scribe_desktop",
    demo: null,
    minor: true,
  },
  {
    icon: "git-pull-request",
    iconBackground: "oklch(.92 .05 100)",
    iconColor: "oklch(.40 .12 100)",
    surface: "oklch(.92 .04 100)",
    surfaceAccent: "oklch(.87 .055 100)",
    labelColor: "oklch(.45 .08 100)",
    patternRotation: "rotate(45)",
    name: "OSS Contributor Skill",
    summary: "A Claude Code / Codex skill that finds unclaimed issues in AI/ML repos and tracks my claims and PRs.",
    description: [
      "Five-point verification filters out issues that are already claimed or stale.",
      "Daily claim tracking, PR status monitoring and deadline reminders; Python standard library only.",
    ],
    tags: ["Python", "Claude Code"],
    github: "https://github.com/runlingli/oss-contributor-skill",
    demo: null,
    minor: true,
  },
  {
    icon: "users",
    iconBackground: "oklch(.92 .05 60)",
    iconColor: "oklch(.40 .12 60)",
    surface: "oklch(.92 .04 60)",
    surfaceAccent: "oklch(.87 .055 60)",
    labelColor: "oklch(.45 .08 60)",
    patternRotation: "rotate(45)",
    name: "CoStudy",
    summary: "A study-with-a-partner web app that runs on one machine and serves other devices over the local network.",
    description: [
      "React + TypeScript + Tailwind frontend served from a single Express port.",
      "Accounts and progress stored with Node's built-in SQLite.",
    ],
    tags: ["React", "TypeScript", "Express", "SQLite"],
    github: "https://github.com/runlingli/CoStudy",
    demo: null,
    minor: true,
  },
];

const EXPERIENCES: Experience[] = [
  {
    hue: 198,
    short: "UC Davis IET",
    role: "Student Software Developer",
    org: "Information & Educational Technology · MyInfoVault",
    period: "Sep 2026 - Dec 2026",
    stats: [{ value: "~15,000", label: "users on the academic merit and promotion system" }, { value: "AI + OCR", label: "CV extraction pipeline" }],
    stack: ["Java", "Spring MVC", "JSP/JSTL", "JavaScript", "jQuery", "MariaDB", "Tomcat 9", "OpenAI API", "Python"],
    bullets: [["AI-assisted CV import", "PDF and Word upload and review workflows that replace manual record-by-record entry: users inspect, correct and confirm AI-extracted academic records before import."], ["Structured extraction", "OpenAI extraction in Java/Spring MVC turns unstructured CVs into validated records mapped to publication, grant, teaching and service categories."], ["Scanned CVs", "Used OCR to extract text from scanned CVs so they could be processed by the import workflow."], ["Production debugging", "Traced a save failure through the browser, Apache/Tomcat logs and MariaDB to an enum rename shipped without a schema migration; corrected the values and documented the constraint."], ["Server-side authorization", "Permission checks before mutation and filtered assignable roles block unauthorized user-category changes instead of trusting client-side controls."], ["Approval digests", "Combined VP Office, Post Senate and Post Appeal queues with batched SQL, arrival-time ordering, review links and timezone-aware scheduling."]],
  },
  {
    hue: 280,
    short: "TCR · Remote",
    role: "Software Engineer Intern",
    org: "Technical Consulting & Research, Inc.",
    period: "Jul 2026 - Sep 2026",
    stats: [{ value: "33", label: "SQL tables designed" }, { value: "~300", label: "compliance cases to date" }],
    stack: ["Python", "Flask", "React", "JavaScript", "PostgreSQL", "Jinja"],
    bullets: [["Data model", "Designed the schema for a cybersecurity compliance platform, linking assessments, framework controls, evidence, remediation plans and reports."], ["Platform refactor", "Built and refactored the Flask assessment platform (versioned assessments, evidence linking, POA&M tracking, PDF/DOCX/CSV reports), splitting a monolithic app.py into Blueprints plus a services layer."], ["Full SDLC", "From requirements to testing and docs; presented weekly progress and roadmap to the CEO and VP of Engineering."]],
  },
  {
    hue: 150,
    short: "CodeLab × Google",
    role: "Contract Software Engineer",
    org: "Google Careers site",
    period: "Jan 2026 - Jun 2026",
    stats: [{ value: "139", label: "real Google jobs matched" }, { value: "20 to 50×", label: "faster PDF parsing" }],
    stack: ["Python", "FastAPI", "Pydantic", "pytest", "Docker", "GCP Cloud Run", "Next.js", "TypeScript"],
    bullets: [["Recommender API", "Wrapped the team's resume-to-job recommender in a FastAPI service with 5 endpoints, returning match reasons, seniority and skill overlap."], ["Cloud Run delivery", "Containerized the service, replaced sys.path hacks with a pyproject.toml install, and added 10 smoke tests covering every endpoint and its 400/413/422 paths."], ["Frontend from Figma", "Built the Mountain View locations page in Next.js + TypeScript with a reusable auto-scroll carousel, video player, map card and mobile layout."], ["Parsing benchmark", "Compared pymupdf4llm with Docling for resume PDF-to-text and wrote the FastAPI vs. Flask and Cloud Run cost analysis."]],
  },
];

const INTERESTS = [
  "Spring Boot & distributed systems",
  "Hybrid retrieval & reranking",
  "Kafka & event streaming",
  "Elasticsearch full-text search",
  "RAG pipelines",
  "LLM agents & tool use",
  "Agent harness & evaluation",
  "MCP servers",
  "LLM evaluation with RAGAS",
  "GCP Cloud Run & Cloud SQL",
  "React + TypeScript",
  "FastAPI backends",
  "Language learning tech",
];

const STATUS_ROWS: InfoRow[] = [
  {
    icon: "graduation-cap",
    tone: "b",
    title: "B.S. in Computer Science",
    subtitle: "UC Davis · Dec 2026",
  },
  {
    icon: "cpu",
    tone: "p",
    title: "Previously at UC Davis IET",
    subtitle: "MyInfoVault · AI CV import, Java",
    modal: true,
  },
  {
    icon: "zap",
    tone: "g",
    title: "Open to new grad roles",
    subtitle: "Backend · LLM agents · full-stack",
  },
];

/* ── GLOBE ── */
type GlobeCity = { name: string; country: string; lat: number; lon: number };

const GLOBE_CITIES: GlobeCity[] = [
  // North America
  { name: "San Francisco", country: "USA", lat: 37.8, lon: -122.4 },
  { name: "Seattle", country: "USA", lat: 47.6, lon: -122.3 },
  { name: "Los Angeles", country: "USA", lat: 34.1, lon: -118.2 },
  { name: "New York", country: "USA", lat: 40.7, lon: -74.0 },
  { name: "Chicago", country: "USA", lat: 41.9, lon: -87.6 },
  { name: "Boston", country: "USA", lat: 42.4, lon: -71.1 },
  { name: "Austin", country: "USA", lat: 30.3, lon: -97.7 },
  { name: "Vancouver", country: "Canada", lat: 49.3, lon: -123.1 },
  { name: "Toronto", country: "Canada", lat: 43.7, lon: -79.4 },
  { name: "Montreal", country: "Canada", lat: 45.5, lon: -73.6 },
  { name: "Mexico City", country: "Mexico", lat: 19.4, lon: -99.1 },
  // South America
  { name: "Bogotá", country: "Colombia", lat: 4.7, lon: -74.1 },
  { name: "Lima", country: "Peru", lat: -12.1, lon: -77.0 },
  { name: "São Paulo", country: "Brazil", lat: -23.5, lon: -46.6 },
  { name: "Rio de Janeiro", country: "Brazil", lat: -22.9, lon: -43.2 },
  { name: "Buenos Aires", country: "Argentina", lat: -34.6, lon: -58.4 },
  { name: "Santiago", country: "Chile", lat: -33.5, lon: -70.7 },
  // Western Europe
  { name: "London", country: "UK", lat: 51.5, lon: -0.1 },
  { name: "Dublin", country: "Ireland", lat: 53.3, lon: -6.3 },
  { name: "Lisbon", country: "Portugal", lat: 38.7, lon: -9.1 },
  { name: "Madrid", country: "Spain", lat: 40.4, lon: -3.7 },
  { name: "Barcelona", country: "Spain", lat: 41.4, lon: 2.2 },
  { name: "Paris", country: "France", lat: 48.9, lon: 2.4 },
  { name: "Amsterdam", country: "Netherlands", lat: 52.4, lon: 4.9 },
  { name: "Brussels", country: "Belgium", lat: 50.8, lon: 4.4 },
  { name: "Zurich", country: "Switzerland", lat: 47.4, lon: 8.5 },
  { name: "Berlin", country: "Germany", lat: 52.5, lon: 13.4 },
  { name: "Munich", country: "Germany", lat: 48.1, lon: 11.6 },
  { name: "Vienna", country: "Austria", lat: 48.2, lon: 16.4 },
  // Scandinavia & Eastern Europe
  { name: "Oslo", country: "Norway", lat: 59.9, lon: 10.7 },
  { name: "Stockholm", country: "Sweden", lat: 59.3, lon: 18.1 },
  { name: "Copenhagen", country: "Denmark", lat: 55.7, lon: 12.6 },
  { name: "Helsinki", country: "Finland", lat: 60.2, lon: 25.0 },
  { name: "Warsaw", country: "Poland", lat: 52.2, lon: 21.0 },
  { name: "Prague", country: "Czech Republic", lat: 50.1, lon: 14.4 },
  { name: "Rome", country: "Italy", lat: 41.9, lon: 12.5 },
  { name: "Milan", country: "Italy", lat: 45.5, lon: 9.2 },
  { name: "Athens", country: "Greece", lat: 37.9, lon: 23.7 },
  { name: "Kyiv", country: "Ukraine", lat: 50.5, lon: 30.5 },
  { name: "Moscow", country: "Russia", lat: 55.8, lon: 37.6 },
  { name: "Istanbul", country: "Turkey", lat: 41.0, lon: 28.9 },
  // Middle East & Africa
  { name: "Tel Aviv", country: "Israel", lat: 32.1, lon: 34.8 },
  { name: "Dubai", country: "UAE", lat: 25.2, lon: 55.3 },
  { name: "Riyadh", country: "Saudi Arabia", lat: 24.7, lon: 46.7 },
  { name: "Cairo", country: "Egypt", lat: 30.0, lon: 31.2 },
  { name: "Lagos", country: "Nigeria", lat: 6.5, lon: 3.4 },
  { name: "Nairobi", country: "Kenya", lat: -1.3, lon: 36.8 },
  { name: "Johannesburg", country: "South Africa", lat: -26.2, lon: 28.0 },
  { name: "Cape Town", country: "South Africa", lat: -33.9, lon: 18.4 },
  // South & Southeast Asia
  { name: "Mumbai", country: "India", lat: 19.1, lon: 72.9 },
  { name: "Delhi", country: "India", lat: 28.6, lon: 77.2 },
  { name: "Bangalore", country: "India", lat: 12.9, lon: 77.6 },
  { name: "Karachi", country: "Pakistan", lat: 24.9, lon: 67.0 },
  { name: "Dhaka", country: "Bangladesh", lat: 23.8, lon: 90.4 },
  { name: "Bangkok", country: "Thailand", lat: 13.8, lon: 100.5 },
  { name: "Ho Chi Minh City", country: "Vietnam", lat: 10.8, lon: 106.7 },
  { name: "Hanoi", country: "Vietnam", lat: 21.0, lon: 105.8 },
  { name: "Kuala Lumpur", country: "Malaysia", lat: 3.1, lon: 101.7 },
  { name: "Singapore", country: "Singapore", lat: 1.3, lon: 103.8 },
  { name: "Jakarta", country: "Indonesia", lat: -6.2, lon: 106.8 },
  { name: "Manila", country: "Philippines", lat: 14.6, lon: 121.0 },
  // East Asia
  { name: "Beijing", country: "China", lat: 39.9, lon: 116.4 },
  { name: "Shanghai", country: "China", lat: 31.2, lon: 121.5 },
  { name: "Shenzhen", country: "China", lat: 22.5, lon: 114.1 },
  { name: "Hong Kong", country: "China", lat: 22.3, lon: 114.2 },
  { name: "Chengdu", country: "China", lat: 30.6, lon: 104.1 },
  { name: "Seoul", country: "South Korea", lat: 37.6, lon: 127.0 },
  { name: "Tokyo", country: "Japan", lat: 35.7, lon: 139.7 },
  { name: "Osaka", country: "Japan", lat: 34.7, lon: 135.5 },
  { name: "Taipei", country: "Taiwan", lat: 25.0, lon: 121.5 },
  // Oceania & Central Asia
  { name: "Sydney", country: "Australia", lat: -33.9, lon: 151.2 },
  { name: "Melbourne", country: "Australia", lat: -37.8, lon: 145.0 },
  { name: "Auckland", country: "New Zealand", lat: -36.9, lon: 174.8 },
  { name: "Almaty", country: "Kazakhstan", lat: 43.3, lon: 76.9 },
];

function Globe() {
  const cRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const rotRef = useRef(0);
  const projRef = useRef<d3.GeoProjection | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const geoRef = useRef<{ land: any; borders: any; graticule: any } | null>(null);
  const [pinned, setPinned] = useState<GlobeCity | null>(null);

  // Fetch real country + border data
  useEffect(() => {
    d3.json("https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json")
      .then((world: unknown) => {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const w = world as any;
        geoRef.current = {
          land: topojson.feature(w, w.objects.land),
          borders: topojson.mesh(w, w.objects.countries, (a: unknown, b: unknown) => a !== b),
          graticule: d3.geoGraticule()(),
        };
      })
      .catch(() => {});
  }, []);

  // Render loop
  useEffect(() => {
    const cv = cRef.current;
    if (!cv) return;
    const S = 200;
    cv.width = S; cv.height = S;

    const projection = d3.geoOrthographic()
      .scale(S / 2 - 3)
      .translate([S / 2, S / 2])
      .clipAngle(90);
    projRef.current = projection;

    const ctx = cv.getContext("2d")!;
    const path = d3.geoPath().projection(projection).context(ctx);
    const graticule = d3.geoGraticule()();

    const draw = () => {
      ctx.clearRect(0, 0, S, S);
      projection.rotate([rotRef.current, -20, 0]);
      rotRef.current += 0.30;

      // Ocean
      ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2);
      ctx.fillStyle = "#e8e7e5"; ctx.fill();

      // Graticule (always visible)
      ctx.beginPath(); path(graticule);
      ctx.strokeStyle = "rgba(0,0,0,0.07)"; ctx.lineWidth = 0.5; ctx.stroke();

      // Land + country borders (when data is loaded)
      const geo = geoRef.current;
      if (geo) {
        ctx.beginPath(); path(geo.land);
        ctx.fillStyle = "#1c1c1c"; ctx.fill();

        ctx.beginPath(); path(geo.borders);
        ctx.strokeStyle = "#e8e7e5"; ctx.lineWidth = 0.45; ctx.stroke();
      }

      // Sphere border
      ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(0,0,0,0.20)"; ctx.lineWidth = 1; ctx.stroke();

      // Gloss highlight
      const grad = ctx.createRadialGradient(S * 0.30, S * 0.25, 0, S / 2, S / 2, S / 2);
      grad.addColorStop(0, "rgba(255,255,255,0.20)");
      grad.addColorStop(0.45, "rgba(255,255,255,0.04)");
      grad.addColorStop(1, "rgba(0,0,0,0)");
      ctx.beginPath(); ctx.arc(S / 2, S / 2, S / 2 - 3, 0, Math.PI * 2);
      ctx.fillStyle = grad; ctx.fill();

      rafRef.current = requestAnimationFrame(draw);
    };
    rafRef.current = requestAnimationFrame(draw);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, []);

  const handleClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const proj = projRef.current;
    const cv = cRef.current;
    if (!proj || !cv) return;
    const S = 200, R = S / 2 - 3;
    const rect = cv.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (S / rect.width);
    const py = (e.clientY - rect.top) * (S / rect.height);
    // Reject clicks outside the sphere circle
    if ((px - S / 2) ** 2 + (py - S / 2) ** 2 > R * R) return;
    const coords = proj.invert?.([px, py]);
    if (!coords) return;
    const [lon, lat] = coords; // D3 returns [longitude, latitude]
    // Normalize longitude difference to [-180, 180] to handle the ±180° wrap
    let best = GLOBE_CITIES[0], bestD = Infinity;
    for (const c of GLOBE_CITIES) {
      const dLat = c.lat - lat;
      const dLon = ((c.lon - lon + 180) % 360 + 360) % 360 - 180;
      const d = dLat * dLat + dLon * dLon;
      if (d < bestD) { bestD = d; best = c; }
    }
    setPinned(best);
  }, []);

  return (
    <div>
      <div className="globe-wrap">
        {/* Outer whirl — CSS-animated dashed SVG rings */}
        <div className="globe-whirl globe-whirl-a">
          <svg viewBox="0 0 256 256" fill="none">
            <circle cx="128" cy="128" r="118" stroke="#1a1a1a" strokeWidth="1.2"
              strokeDasharray="28 12 14 6 8 18 20 8" strokeLinecap="round" fill="none" opacity="0.50"/>
            <circle cx="128" cy="128" r="122" stroke="#1a1a1a" strokeWidth="0.8"
              strokeDasharray="10 22 16 14 24 10" strokeDashoffset="20" strokeLinecap="round" fill="none" opacity="0.28"/>
          </svg>
        </div>
        {/* Inner whirl — counter-rotates */}
        <div className="globe-whirl globe-whirl-b">
          <svg viewBox="0 0 256 256" fill="none">
            <circle cx="128" cy="128" r="114" stroke="#1a1a1a" strokeWidth="1.0"
              strokeDasharray="18 10 8 16 22 6 12" strokeDashoffset="5" strokeLinecap="round" fill="none" opacity="0.22"/>
          </svg>
        </div>
        <canvas ref={cRef} className="globe-canvas-round" style={{ width: 200, height: 200 }} onClick={handleClick} />
      </div>
      <p className="globe-label" style={{ opacity: pinned ? 1 : 0.45 }}>
        {pinned
          ? `→ open to relocate: ${pinned.name}, ${pinned.country}`
          : "spin · click any city"}
      </p>
    </div>
  );
}

/* ── PLANET PHYSICS ── */
function lerp(a: number, b: number, t: number) {
  return Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
}
function planetColors(mass: number) {
  const t = Math.min(1, mass / 450);
  if (t < 0.30) {
    const s = t / 0.30;
    return {
      c0: `rgba(${lerp(185,105,s)},${lerp(225,175,s)},255,.95)`,
      c1: `rgba(${lerp(105,65,s)},${lerp(175,135,s)},255,.88)`,
      c2: `rgba(${lerp(65,42,s)},${lerp(135,105,s)},252,.65)`,
      a0: `rgba(${lerp(125,85,s)},${lerp(195,155,s)},255,.33)`,
      am: `rgba(${lerp(125,85,s)},${lerp(195,155,s)},255,.08)`,
      ring: `rgba(${lerp(155,115,s)},${lerp(205,175,s)},255,.65)`,
    };
  } else if (t < 0.65) {
    const s = (t - 0.30) / 0.35;
    return {
      c0: `rgba(${lerp(105,255,s)},${lerp(175,132,s)},${lerp(255,48,s)},.95)`,
      c1: `rgba(${lerp(65,222,s)},${lerp(135,92,s)},${lerp(252,28,s)},.88)`,
      c2: `rgba(${lerp(42,188,s)},${lerp(105,58,s)},${lerp(252,14,s)},.65)`,
      a0: `rgba(${lerp(85,255,s)},${lerp(155,112,s)},${lerp(255,58,s)},.33)`,
      am: `rgba(${lerp(85,255,s)},${lerp(155,112,s)},${lerp(255,58,s)},.08)`,
      ring: `rgba(${lerp(115,255,s)},${lerp(175,152,s)},${lerp(255,78,s)},.65)`,
    };
  } else {
    const s = (t - 0.65) / 0.35;
    return {
      c0: `rgba(255,${lerp(132,248,s)},${lerp(48,182,s)},.95)`,
      c1: `rgba(255,${lerp(92,215,s)},${lerp(28,132,s)},.88)`,
      c2: `rgba(${lerp(188,255,s)},${lerp(58,168,s)},${lerp(14,68,s)},.65)`,
      a0: `rgba(255,${lerp(112,232,s)},${lerp(58,162,s)},.38)`,
      am: `rgba(255,${lerp(112,232,s)},${lerp(58,162,s)},.10)`,
      ring: `rgba(255,${lerp(152,238,s)},${lerp(78,182,s)},.65)`,
    };
  }
}

function App() {
  const [activeNav, setActiveNav] = useState("top");
  const [activeProject, setActiveProject] = useState<number | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const navLockRef = useRef(false);
  const navLockTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const modalProject = activeProject === null ? null : PROJECTS[activeProject];
  const tickerItems = useMemo(() => [...INTERESTS, ...INTERESTS], []);

  useEffect(() => {
    document.body.style.overflow = activeProject === null ? "" : "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [activeProject]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setActiveProject(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    const sectionIds = ["top", "contact", "skills", "experience", "projects"];

    const updateActiveSection = () => {
      // Skip while a nav click is still scrolling — prevents flicker
      if (navLockRef.current) return;
      let current = "top";
      for (const id of sectionIds) {
        const element = document.getElementById(id);
        if (element && element.getBoundingClientRect().top <= 180) current = id;
      }
      setActiveNav(current);
    };

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    return () => window.removeEventListener("scroll", updateActiveSection);
  }, []);

  useEffect(() => {
    window.lucide?.createIcons();
  }, [activeProject]);

  useEffect(() => {
    const canvas = bgCanvasRef.current;
    const context = canvas?.getContext("2d");

    if (!canvas || !context) {
      return;
    }

    let width = 0;
    let height = 0;
    let frameId = 0;
    const blobs = [
      { bx: 0.15, by: 0.25, r: 0.5, h: 198 },
      { bx: 0.82, by: 0.15, r: 0.42, h: 280 },
      { bx: 0.5, by: 0.82, r: 0.52, h: 220 },
    ];

    const resize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    const draw = (time: number) => {
      context.clearRect(0, 0, width, height);
      const tick = time * 0.00025;

      blobs.forEach((blob, index) => {
        const x = (blob.bx + Math.sin(tick * 0.7 + index * 2.1) * 0.11) * width;
        const y = (blob.by + Math.cos(tick * 0.5 + index * 1.7) * 0.09) * height;
        const radius = blob.r * Math.max(width, height) * 0.55;
        const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
        gradient.addColorStop(0, `hsla(${blob.h},65%,58%,0.055)`);
        gradient.addColorStop(1, "transparent");
        context.fillStyle = gradient;
        context.fillRect(0, 0, width, height);
      });

      frameId = window.requestAnimationFrame(draw);
    };

    resize();
    frameId = window.requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(frameId);
      window.removeEventListener("resize", resize);
    };
  }, []);


  return (
    <>
      <canvas id="bg-canvas" ref={bgCanvasRef} />

      <aside className="sidebar">
        <nav className="sidebar-nav">
          {(["top", "contact", "skills", "experience", "projects"] as const).map((id, i) => {
            const meta = [
              { icon: "home", label: "Home" },
              { icon: "mail", label: "Contact" },
              { icon: "code-2", label: "Skills" },
              { icon: "briefcase", label: "Experience" },
              { icon: "layers", label: "Projects" },
            ][i];
            return (
              <NavLink
                key={id}
                href={`#${id}`}
                icon={meta.icon}
                label={meta.label}
                active={activeNav === id}
                onClick={() => {
                  setActiveNav(id);
                  navLockRef.current = true;
                  // Cancel any previous unlock timer before starting a new one
                  if (navLockTimerRef.current) clearTimeout(navLockTimerRef.current);
                  navLockTimerRef.current = setTimeout(() => {
                    navLockRef.current = false;
                    navLockTimerRef.current = null;
                  }, 1000);
                }}
              />
            );
          })}
        </nav>
      </aside>

      <main className="main-content" id="top">
        <div className="bento">
          <div className="card card-hero">
            <div>
              <div className="hero-avail">
                <span className="dot" />
                <span>Open to new grad SWE roles</span>
              </div>
              <h1 className="hero-name">
                Lynn <span className="aw">Li</span>
              </h1>
              <div className="hero-sub">
                <span>{"Backend & LLM Agent Engineer"}</span>
                <span className="cursor" />
              </div>
            </div>
            <p className="hero-bio">
              I'm a UC Davis computer science graduate who builds backend systems and LLM agents. At UC Davis IET, I built AI-assisted CV import for MyInfoVault, an academic merit and promotion system serving about 15,000 users. My projects include PRism, a multi-agent code review tool, and LingoCafe, a live language-learning community built with Spring Boot.
            </p>
            <div className="hero-cta">
              <a href="#projects" className="btn btn-p">
                <LucideIcon name="layout-grid" size={13} />
                <span>{"View Projects"}</span>
              </a>
              <a href="#contact" className="btn btn-g">
                <LucideIcon name="mail" size={13} />
                <span>{"Get in touch"}</span>
              </a>
            </div>
          </div>

          <CosmosCard />

          <div className="card card-status hov">
            <div className="ctitle">{"// currently"}</div>
            {STATUS_ROWS.map((row) => (
              <StatusRow
                key={row.title}
                icon={row.icon}
                tone={row.tone}
                title={row.title}
                subtitle={row.subtitle}
                onClick={row.modal ? () => document.getElementById("experience")?.scrollIntoView({ behavior: "smooth" }) : undefined}
              />
            ))}
          </div>

          <div className="card card-about hov">
            <div>
              <div className="ctitle">{"// about me"}</div>
              <p className="about-q">
                I care about building software that feels <em>fast, reliable, and obvious</em> to use.
              </p>
            </div>
            <div className="about-foot">
              // GPA: 3.812/4.0 · CS Course GPA: 3.965/4.0
            </div>
          </div>

          <div className="card card-contact hov" id="contact">
            <div>
              <div className="ctact-title">{"Let's build useful AI products."}</div>
              <div className="ctact-sub">{"Open to backend, LLM / agent and full-stack engineering roles."}</div>
            </div>
            <div className="clinks">
              <a href="mailto:runlingli10@gmail.com" className="clink">
                <LucideIcon name="mail" size={14} />
                runlingli10@gmail.com
              </a>
              <a href="https://github.com/runlingli" target="_blank" rel="noreferrer" className="clink">
                <LucideIcon name="github" size={14} />
                github.com/runlingli
              </a>
              <a href="https://www.linkedin.com/in/runlingli" target="_blank" rel="noreferrer" className="clink">
                <LucideIcon name="linkedin" size={14} />
                linkedin.com/in/runlingli
              </a>
              <a href="tel:+15307606192" className="clink">
                <LucideIcon name="phone" size={14} />
                (530) 760-6192
              </a>
            </div>
          </div>

          <div className="card card-skills hov" id="skills">
            <div className="ctitle">{"// skills & tools"}</div>
            <div className="skills-grid">
              <SkillGroup
                label="Backend"
                items={[
                  ["Java", true],
                  ["Python", true],
                  ["Spring Boot", true],
                  ["Spring Security", false],
                  ["FastAPI", false],
                  ["Flask", false],
                  ["Go", false],
                  ["MySQL", false],
                  ["PostgreSQL", false],
                  ["Redis", false],
                  ["Redis Streams", false],
                  ["Kafka", false],
                  ["Elasticsearch", false],
                ]}
              />
              <SkillGroup
                label="LLM / Agents"
                items={[
                  ["Multi-Agent", true],
                  ["Agent Harness", true],
                  ["RAG", true],
                  ["MCP", false],
                  ["Tool Calling", false],
                  ["LLM Evaluation", false],
                  ["Hybrid Retrieval", false],
                  ["LangGraph", false],
                  ["Claude Code", false],
                  ["LiteLLM", false],
                  ["LlamaIndex", false],
                  ["Qdrant", false],
                  ["pgvector", false],
                  ["Spring AI", false],
                  ["RAGAS", false],
                ]}
              />
              <SkillGroup
                label="Frontend + Infra"
                items={[
                  ["React", true],
                  ["TypeScript", true],
                  ["SwiftUI", false],
                  ["Docker", false],
                  ["GitHub Actions", false],
                  ["Traefik", false],
                  ["GCP Cloud Run", false],
                  ["Cloudflare Workers", false],
                  ["OpenTelemetry", false],
                  ["Linux", false],
                  ["Git", false],
                ]}
              />
            </div>
          </div>

          <div className="exp-section" id="experience">
            <div className="proj-hdr">
              <span className="proj-hdr-lbl">{"// experience"}</span>
              <div className="proj-hdr-line" />
              <span className="proj-hdr-count">{EXPERIENCES.length}</span>
            </div>
            <div className="exp-list">
              {EXPERIENCES.map((exp) => (
                <div
                  key={exp.org}
                  className="card exp-card hov"
                  style={{ "--h": exp.hue } as CSSProperties}
                >
                  <div className="exp-top">
                    <span className="exp-co">
                      <span className="exp-dot" />
                      {exp.short}
                    </span>
                    <span className="exp-period">{exp.period}</span>
                  </div>
                  <div className="exp-role">{exp.role}</div>
                  <div className="exp-org">{exp.org}</div>
                  <div className="exp-stats">
                    {exp.stats.map((st) => (
                      <div key={st.value} className="exp-stat">
                        <div className="exp-stat-v">{st.value}</div>
                        <div className="exp-stat-l">{st.label}</div>
                      </div>
                    ))}
                  </div>
                  <ol className="exp-points">
                    {exp.bullets.map(([lead, rest], i) => (
                      <li key={i}>
                        <span className="exp-num">{String(i + 1).padStart(2, "0")}</span>
                        <div>
                          <div className="exp-lead">{lead}</div>
                          <div className="exp-rest">{rest}</div>
                        </div>
                      </li>
                    ))}
                  </ol>
                  <div className="exp-foot">
                    {exp.stack.map((tag) => <span key={tag} className="ptag">{tag}</span>)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="reloc-section">
            <div className="globe-bg-text">{"Anywhere."}</div>
            <div className="globe-inner">
              <div>
                <div className="ctitle">{"// relocation"}</div>
                <h2 className="globe-h2">{"Available anywhere on Earth."}</h2>
                <p className="globe-sub">
                  {"Genuinely open to relocating globally for the right opportunity: research labs, startups, or tech teams anywhere in the world. Visa sponsorship welcome."}
                </p>
                <div className="globe-tags">
                  {["North America", "Europe", "Asia Pacific", "Remote"].map((r) => (
                    <span key={r} className="ptag">{r}</span>
                  ))}
                </div>
              </div>
              <Globe />
            </div>
          </div>

          <div className="proj-section" id="projects">
            <div className="proj-hdr">
              <span className="proj-hdr-lbl">{"// projects"}</span>
              <div className="proj-hdr-line" />
              <span className="proj-hdr-count">{PROJECTS.filter((p) => !p.minor).length}</span>
            </div>
            <div className="proj-grid">
              {PROJECTS.map((project, index) => project.minor ? null : (
                <button type="button" key={project.name} className="card card-proj" onClick={() => setActiveProject(index)}>
                  <ProjectPreview project={project} index={index} />
                  <div className="pbody">
                    <div className="ptop">
                      <div className="picon" style={{ background: project.iconBackground }}>
                        <LucideIcon name={project.icon} size={18} style={{ color: project.iconColor }} />
                      </div>
                      <span className="parrow">
                        <LucideIcon name="arrow-up-right" size={17} />
                      </span>
                    </div>
                    <div className="pname">{project.name}</div>
                    <div className="pdesc">{project.summary}</div>
                    <div className="ptags">
                      {project.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="ptag">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="pcta">
                      <LucideIcon name="mouse-pointer-click" size={11} />
                      <span>{"View details"}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="proj-section more-section">
            <div className="proj-hdr">
              <span className="proj-hdr-lbl">{"// more builds"}</span>
              <div className="proj-hdr-line" />
              <span className="proj-hdr-count">{PROJECTS.filter((p) => p.minor).length}</span>
            </div>
            <div className="proj-grid">
              {PROJECTS.map((project, index) => !project.minor ? null : (
                <button type="button" key={project.name} className="card card-proj card-mini" onClick={() => setActiveProject(index)}>
                  <div className="pbody">
                    <div className="ptop">
                      <div className="picon" style={{ background: project.iconBackground }}>
                        <LucideIcon name={project.icon} size={18} style={{ color: project.iconColor }} />
                      </div>
                      <span className="parrow">
                        <LucideIcon name="arrow-up-right" size={17} />
                      </span>
                    </div>
                    <div className="pname">{project.name}</div>
                    <div className="pdesc">{project.summary}</div>
                    <div className="ptags">
                      {project.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="ptag">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="fun-section">
            <div className="proj-hdr">
              <span className="proj-hdr-lbl">{"// just for fun"}</span>
              <div className="proj-hdr-line" />
            </div>
            <div className="fun-grid">
              <button
                type="button"
                className="card card-proj fun-card"
                onClick={() => (window as any).navigate?.("/linkedin-post")}
              >
                <div className="ppreview">
                  <img src={_p("linkedin1.png")} alt="LinkedIn Post Machine" loading="lazy" className="ppreview-img" />
                </div>
                <div className="pbody">
                  <div className="ptop">
                    <div className="picon" style={{ background: "oklch(.93 .05 70)" }}>
                      <LucideIcon name="sparkles" size={18} style={{ color: "oklch(.55 .14 60)" }} />
                    </div>
                    <span className="parrow"><LucideIcon name="arrow-up-right" size={17} /></span>
                  </div>
                  <div className="pname">{"Fake LinkedIn Post Machine"}</div>
                  <div className="pdesc">{"Generates ridiculously polished fictional professional updates, powered by AI"}</div>
                  <div className="ptags">
                    <span className="ptag">DeepSeek</span>
                    <span className="ptag">gpt-image-2</span>
                    <span className="ptag fun-toy-tag">{"just for fun"}</span>
                  </div>
                  <div className="pcta">
                    <LucideIcon name="mouse-pointer-click" size={11} />
                    <span>{"Try it"}</span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="card card-ticker hov">
            <div className="ticker-lbl">
              <LucideIcon name="chevrons-right" size={12} />
              <span>{"interests"}</span>
            </div>
            <div className="ticker-track">
              <div className="ticker-inner">
                {tickerItems.map((item, index) => (
                  <span key={`${item}-${index}`}>
                    <b>{item}</b>
                  </span>
                ))}
                <span>·</span>
              </div>
            </div>
          </div>
        </div>
      </main>


      <div className={`modal-bd ${modalProject ? "open" : ""}`} onClick={(event) => event.target === event.currentTarget && setActiveProject(null)}>
        {modalProject ? (
          <div className="modal">
            <div className="modal-prev">
              <ModalPreview project={modalProject} index={activeProject ?? 0} />
            </div>
            <div className="mbody">
              <div className="mtop">
                <div className="micon-title">
                  <div className="micon" style={{ background: modalProject.iconBackground }}>
                    <LucideIcon name={modalProject.icon} size={22} style={{ color: modalProject.iconColor, display: "flex" }} />
                  </div>
                  <div className="mtitle">{modalProject.name}</div>
                </div>
                <button type="button" className="mclose" onClick={() => setActiveProject(null)}>
                  <LucideIcon name="x" size={15} />
                </button>
              </div>
              <ul className="mdesc-list">
                {modalProject.description.map((point, i) => <li key={i}>{point}</li>)}
              </ul>
              <div className="ms-title">{"Tech Stack"}</div>
              <div className="mtags">
                {modalProject.tags.map((tag) => (
                  <span key={tag} className="mtag">
                    {tag}
                  </span>
                ))}
              </div>
              {(modalProject.github || modalProject.demo) && <div className="ms-title">{"Links"}</div>}
              <div className="mlinks">
                {modalProject.github ? (
                  <a href={modalProject.github} className="mlink sec" target="_blank" rel="noreferrer">
                    <LucideIcon name="github" size={13} />
                    GitHub
                  </a>
                ) : null}
                {modalProject.demo ? (
                  <a href={modalProject.demo} className="mlink pri" target="_blank" rel="noreferrer">
                    <LucideIcon name="external-link" size={13} />
                    {modalProject.name === "Aconn" ? "App Store" : "Live Demo"}
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </>
  );
}

type NavLinkProps = {
  href: string;
  icon: string;
  label: string;
  active: boolean;
  onClick: () => void;
};

function NavLink({ href, icon, label, active, onClick }: NavLinkProps) {
  return (
    <a className={`nav-link ${active ? "active" : ""}`} href={href} onClick={onClick}>
      <span className="nav-icon">
        <LucideIcon name={icon} size={14} />
      </span>
      <span className="nl">{label}</span>
    </a>
  );
}

type StatusRowProps = {
  icon: string;
  tone: string;
  title: string;
  subtitle: string;
  onClick?: () => void;
};

function StatusRow({ icon, tone, title, subtitle, onClick }: StatusRowProps) {
  return (
    <div className={`srow ${onClick ? "srow-clickable" : ""}`} onClick={onClick}>
      <div className={`sicon ${tone}`}>
        <LucideIcon name={icon} size={15} />
      </div>
      <div className="srow-body">
        <strong>{title}</strong>
        <span>{subtitle}</span>
      </div>
      {onClick && (
        <span className="srow-chevron">
          <LucideIcon name="arrow-up-right" size={12} />
        </span>
      )}
    </div>
  );
}

type SkillGroupProps = {
  label: string;
  items: Array<[string, boolean]>;
};

function SkillGroup({ label, items }: SkillGroupProps) {
  return (
    <div>
      <div className="sg-label">{label}</div>
      <div className="pills">
        {items.map(([item, highlight]) => (
          <span key={item} className={`pill ${highlight ? "hi" : ""}`}>
            {item}
          </span>
        ))}
      </div>
    </div>
  );
}

function Slideshow({ imgs, imgClassName = "modal-prev-img" }: { imgs: string[]; imgClassName?: string }) {
  const [idx, setIdx] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const startTimer = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (imgs.length <= 1) return;
    timerRef.current = setInterval(() => setIdx((n) => (n + 1) % imgs.length), 3000);
  }, [imgs.length]);

  useEffect(() => {
    startTimer();
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [startTimer]);

  const goTo = (i: number) => { setIdx(i); startTimer(); };

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      <img src={imgs[idx]} alt="" className={imgClassName} />
      {imgs.length > 1 && (
        <div className="slideshow-dots">
          <div className="slideshow-dots-pill">
            {imgs.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`slideshow-dot ${i === idx ? "active" : ""}`}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectPreview({ project, index }: { project: Project; index: number }) {
  const patternId = `project-pattern-${index}`;

  if (project.previewImgs?.length) {
    return (
      <div className="ppreview">
        <img src={project.previewImgs[0]} alt={project.name} loading="lazy" className="ppreview-img" />
      </div>
    );
  }

  return (
    <div className="ppreview">
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id={patternId} patternUnits="userSpaceOnUse" width="12" height="12" patternTransform={project.patternRotation}>
            <rect width="12" height="12" fill={project.surface} />
            {index === 2 ? <rect width="12" height="6" fill={project.surfaceAccent} /> : <rect width="6" height="12" fill={project.surfaceAccent} />}
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        <rect width="100%" height="100%" fill={project.surface.replace(")", " / 0.45)")} />
      </svg>
      <div className="pprev-lbl" style={{ color: project.labelColor, fontSize: "13px", letterSpacing: ".04em" }}>
        {project.name}
      </div>
    </div>
  );
}

function ModalPreview({ project, index }: { project: Project; index: number }) {
  const patternId = `modal-pattern-${index}`;

  if (project.previewImgs?.length) {
    return <Slideshow imgs={project.previewImgs} />;
  }

  return (
    <>
      <svg xmlns="http://www.w3.org/2000/svg" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
        <defs>
          <pattern id={patternId} patternUnits="userSpaceOnUse" width="14" height="14" patternTransform={`rotate(${index * 30})`}>
            <rect width="14" height="14" fill={project.surface} />
            <rect width="7" height="14" fill={project.surfaceAccent} />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        <rect width="100%" height="100%" fill={project.surface.replace(")", "/0.5)")} />
      </svg>
      <div className="modal-prev-lbl" style={{ color: project.labelColor }}>
        {project.name}
      </div>
    </>
  );
}

function LucideIcon({ name, size, style }: { name: string; size: number; style?: CSSProperties }) {
  return <i data-lucide={name} style={{ width: size, height: size, ...style }} />;
}

export default App;
