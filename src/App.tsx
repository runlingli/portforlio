import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import * as d3 from "d3";
import * as topojson from "topojson-client";

declare global {
  interface Window {
    lucide?: {
      createIcons: () => void;
    };
  }
}

type Lang = "en" | "zh";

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
  name: Record<Lang, string>;
  summary: Record<Lang, string>;
  description: Record<Lang, string[]>;
  tags: string[];
  github: string | null;
  demo: string | null;
  previewImgs?: string[];
  minor?: boolean;
};

type Experience = {
  hue: number;
  short: Record<Lang, string>;
  role: Record<Lang, string>;
  org: Record<Lang, string>;
  period: Record<Lang, string>;
  stats: { value: string; label: Record<Lang, string> }[];
  stack: string[];
  bullets: Record<Lang, [string, string][]>;
};

type InfoRow = {
  icon: string;
  tone: string;
  title: Record<Lang, string>;
  subtitle: Record<Lang, string>;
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
    name: { en: "LingoCafe", zh: "LingoCafe" },
    summary: {
      en: "A language learning community platform with SMS auth, distributed counters, AI-powered feed, and full-text search, live at lingocafe.online.",
      zh: "语言学习社区平台，含短信登录、分布式计数器、AI Feed 和全文搜索，已上线 lingocafe.online。",
    },
    description: {
      en: [
        "Auth & Publish: Spring Security SMS OTP, dual-token stateless sessions; OSS presigned URL frontend direct upload for images, video, and Markdown; DeepSeek one-click article summarization.",
        "Counter & Like: Redis SDS binary-compact counting, Lua atomic updates, self-healing consistency rebuild; bitmap idempotency with Kafka async aggregation and disaster-replay fallback.",
        "Feed & Social Graph: Three-tier cache (Caffeine + Redis), hotkey detection, adaptive TTL, single-flight lock; social graph synced via Outbox → Canal → Kafka pipeline.",
        "Search & AI: Elasticsearch function_score (BM25 + business signals), search_after cursor pagination, RAG Q&A with streaming LLM response.",
      ],
      zh: [
        "认证与发布：Spring Security 短信 OTP 双 token 无状态登录；OSS 预签名 URL 前端直传图文视频 Markdown；DeepSeek 一键文章摘要。",
        "计数与点赞：Redis SDS 紧凑存储 + Lua 原子更新 + 自愈一致性重建；Bitmap 幂等 + Kafka 异步聚合写入。",
        "Feed 与社交图：三级缓存（Caffeine + Redis）+ 热点检测 + 自适应 TTL；Outbox → Canal → Kafka 管道同步。",
        "搜索与 AI：Elasticsearch function_score（BM25 + 业务信号）+ search_after 游标分页 + 向量 RAG 流式 LLM 响应。",
      ],
    },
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
    name: { en: "EvoAgent", zh: "EvoAgent" },
    summary: {
      en: "A self-evolving PR governance agent: specialist agents review pull requests, and failure cases feed back into new prompt and skill versions that ship only after evaluation.",
      zh: "自我进化的 PR 治理 Agent：多个专职 agent 审查 PR，误报、漏报等失败案例回流生成新的 prompt 与 skill 版本，评测通过后才启用。",
    },
    description: {
      en: ["Agent runtime harness: task state, execution budget, node retries, persisted checkpoints, cancellation and resume, all traced into a replayable execution chain.", "Security, Reliability, LLM and dynamic-Skill agents share one Finding/Evidence structure for dedup, conflict arbitration and confidence calibration.", "Evaluated on 100 controlled PR diffs (40 risky, 60 clean, validation/holdout split by repo): versus a single-agent baseline, risk-detection F1 rose from 71.4% to 82.5% and high-risk recall from 84.2% to 94.7%.", "GitHub App webhooks and isolated-branch auto-fix on Redis Streams (ACK, worker lease, retry, dead-letter), instrumented with OpenTelemetry and Prometheus; 27 automated tests passing."],
      zh: ["Agent 运行时 harness：统一管理任务状态、执行预算、节点重试、持久化 checkpoint、取消与恢复，全部记录成可回放的执行链路。", "Security、Reliability、LLM 和动态 Skill 四类 agent 共用统一的 Finding/Evidence 结构，用于去重、冲突仲裁和置信度校准。", "在 100 个受控 PR diff（40 个有风险、60 个干净，按仓库划分验证集/保留集）上评测：相比单 agent 基线，风险识别 F1 从 71.4% 提升到 82.5%，高风险召回率从 84.2% 提升到 94.7%。", "基于 Redis Streams（ACK、worker 租约、重试、死信队列）接入 GitHub App webhook 和隔离分支自动修复，用 OpenTelemetry 与 Prometheus 做可观测性；27 个自动化测试全部通过。"],
    },
    tags: ["Python", "Multi-Agent", "Redis Streams", "PostgreSQL", "OpenTelemetry", "Docker"],
    github: "https://github.com/runlingli/EvoAgent",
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
    name: { en: "CommerceCare", zh: "CommerceCare" },
    summary: {
      en: "A six-agent after-sales platform for cross-border e-commerce, with policy checks, human approval and a full trace for every run.",
      zh: "跨境电商售后多 agent 平台：六个 agent 分工协作，带政策校验、人工审批，每次运行都有完整轨迹。",
    },
    description: {
      en: ["Router, Product, Order, After-sales, Complaint and Verifier agents route each request by intent, order context and risk level.", "Every request gets a runId recording intent, confidence, risk level, cited evidence and step trace, ending as RESOLVED, WAITING_APPROVAL or WAITING_HUMAN.", "On a 150-sample harness (normal, boundary and adversarial cases), Router/Verifier iterations lifted intent accuracy from 72.6% to 96.2% and end-to-end task success from 63.3% to 92.5%.", "Next.js ops console with 5 pages on Cloudflare Workers; sessions, agent runs, approvals and audit logs persisted in Cloudflare D1."],
      zh: ["Router、Product、Order、After-sales、Complaint、Verifier 六个 agent，按用户意图、订单上下文和风险等级分流每个请求。", "每个请求分配一个 runId，记录意图、置信度、风险等级、引用证据和逐步轨迹，最终落到 RESOLVED、WAITING_APPROVAL 或 WAITING_HUMAN。", "在 150 条样本（正常、边界、对抗各 50 条）上评测：迭代 Router/Verifier 后，意图准确率从 72.6% 提升到 96.2%，端到端任务成功率从 63.3% 提升到 92.5%。", "Next.js 运营后台共 5 个页面，部署在 Cloudflare Workers；会话、agent 运行记录、审批和审计日志存在 Cloudflare D1。"],
    },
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
    name: { en: "MindBridge", zh: "MindBridge" },
    summary: {
      en: "A campus mental-health platform where a supervisor agent coordinates six specialist agents, with a QLoRA-tuned Qwen2.5 model for risk recognition.",
      zh: "校园心理健康平台：主管 agent 协调六个专职 agent，用 QLoRA 微调的 Qwen2.5 识别心理风险。",
    },
    description: {
      en: ["Spring Boot + Spring AI with dual models (local Ollama and OpenAI), WebFlux SSE streaming chat, Chroma RAG and a MemoryAgent for persistent context.", "Fine-tuned Qwen2.5 with QLoRA on the PsychQA counseling dataset, reaching 90% accuracy in student risk recognition.", "File, email and report tools exposed as MCP services; a RiskGuardianAgent flags high-risk students and alerts counselors through Spring Mail.", "Spring Security RBAC separates admin and student data; the full stack deploys with Docker Compose."],
      zh: ["Spring Boot + Spring AI 双模型调度（本地 Ollama 与 OpenAI），WebFlux SSE 流式对话，Chroma 做 RAG，MemoryAgent 持久化上下文。", "在 PsychQA 心理咨询数据集上用 QLoRA 微调 Qwen2.5，学生心理风险识别准确率达到 90%。", "把文件、邮件和报告工具封装成 MCP 服务；RiskGuardianAgent 识别高风险学生，并通过 Spring Mail 提醒心理老师。", "Spring Security RBAC 隔离管理员与学生数据；整套服务用 Docker Compose 一键部署。"],
    },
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
    name: { en: "OFFER · Job-Search Agent", zh: "OFFER · 求职 Agent" },
    summary: {
      en: "My own job-search system across iPhone, Mac and a cloud server: an iOS app with a share extension, a Claude Code agent on the Mac, and a self-hosted job board with CI/CD.",
      zh: "横跨 iPhone、Mac 和云服务器的个人求职系统：带分享扩展的 iOS App、跑在 Mac 上的 Claude Code agent，以及自托管、带 CI/CD 的 Job Board。",
    },
    description: {
      en: [
        "iOS app (SwiftUI) with a Share Extension: links shared from YouTube, Bilibili or Xiaohongshu are queued as JSON requests and synced to the Mac through iCloud Drive.",
        "Mac agent: a launchd-watched Python worker runs Claude Code headless (claude -p) over the request and my career files, then writes the answer back for the app to display.",
        "Job board web app served at offer.runling.online from Docker behind Traefik; every push to main auto-deploys through GitHub Actions with a restricted deploy key, and data volumes are backed up daily.",
      ],
      zh: [
        "iOS App（SwiftUI）+ 分享扩展：从 YouTube、B 站、小红书分享的内容写成 JSON 请求，经 iCloud Drive 同步到 Mac。",
        "Mac 端 agent：launchd 监听的 Python 进程以无界面方式调用 Claude Code（claude -p），结合我的求职资料处理请求，再把结果写回给 App 显示。",
        "Job Board 网页部署在 offer.runling.online（Docker + Traefik）；推送到 main 即由 GitHub Actions 通过受限部署钥匙自动上线，数据卷每日备份。",
      ],
    },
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
    name: { en: "Aconn", zh: "Aconn" },
    summary: {
      en: "UC Davis campus social app on the App Store; cut search latency from >30s to <3s with hybrid RAG, DeepSeek intent parsing, and ~85% infra cost reduction.",
      zh: "已上架 App Store 的 UC Davis 校园社交应用：混合 RAG + DeepSeek 意图解析，搜索延迟从 30 秒降至 3 秒，基础设施成本降低约 85%。",
    },
    description: {
      en: [
        "Replaced Voyage AI (rate-limited, 3 RPM) with locally-served bge-small; DeepSeek LLM intent parsing for query routing; async SSE; latency >30s → <3s.",
        "Scraped 10+ UC Davis dept sites via Cloudflare bypass; pgvector HNSW fusing tsvector (×1.9) + cosine (×1.35); P@5 = 1.00, R@10 = 1.00 vs 0.80/0.50 baseline.",
        "Cloud Run → Cloud SQL via Unix domain socket (eliminated 120s TCP hang); weekly Cloud Scheduler pipeline, idempotent Datastore sync; ~85% infra cost reduction.",
        "Published to App Store.",
      ],
      zh: [
        "用本地 bge-small 替代限流 Voyage AI；DeepSeek 意图解析路由查询；异步 SSE，延迟从 30 秒降至 3 秒。",
        "绕过 Cloudflare 抓取 10+ UC Davis 部门网站；pgvector HNSW 融合 tsvector（×1.9）+ 余弦（×1.35）；P@5=1.00，R@10=1.00。",
        "Cloud Run → Cloud SQL Unix socket 消除 120 秒 TCP 超时；Cloud Scheduler 每周内容管道 + 幂等 Datastore 同步；基础设施成本降低约 85%。",
        "已上架 App Store。",
      ],
    },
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
    name: { en: "TaxCounsel RAG", zh: "TaxCounsel RAG" },
    summary: {
      en: "AI-powered tax advisory with hybrid retrieval, LLM critic query repair, and RAGAS-validated accuracy (faithfulness 0.89, relevancy 0.92, recall 0.87).",
      zh: "AI 税务问答系统，含混合检索与 LLM critic 查询修复，RAGAS 验证：faithfulness 0.89，relevancy 0.92，recall 0.87。",
    },
    description: {
      en: [
        "Hybrid Retrieval: BM25 + dense vector with RRF fusion and CrossEncoder reranking for sparse IRS terminology; FastAPI + Qdrant + LangGraph orchestration.",
        "LLM Critic: LLM-based sufficiency evaluator replaces hard confidence threshold; query-rewrite retry loop with structured refusal for out-of-scope requests.",
        "Evaluation: RAGAS-validated: faithfulness 0.89, relevancy 0.92, context recall 0.87; page-level IRS citations via PyMuPDF.",
      ],
      zh: [
        "混合检索：BM25 + 向量检索通过 RRF 融合和 CrossEncoder 重排处理 IRS 稀疏术语；FastAPI + Qdrant + LangGraph 编排。",
        "LLM Critic：基于 LLM 的充分性评估器替代固定置信阈值；查询重写重试循环 + 结构化拒答。",
        "RAGAS 验证：faithfulness 0.89，relevancy 0.92，recall 0.87；PyMuPDF 提取页级 IRS 引用。",
      ],
    },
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
    name: { en: "TinyRent", zh: "TinyRent" },
    summary: {
      en: "A rental listing platform built as Go microservices, with async email and logging over RabbitMQ.",
      zh: "用 Go 微服务构建的租房信息平台，邮件与日志通过 RabbitMQ 异步处理。",
    },
    description: {
      en: [
        "Seven Go services (broker, auth, post, favorite, logger, mail, listener) built with Chi and containerized with Docker.",
        "JWT and OAuth2 authentication with email verification; Redis for tokens and sessions.",
        "Property CRUD, geolocation-based search and favorites on PostgreSQL and MongoDB; notifications and audit logs flow asynchronously through RabbitMQ.",
      ],
      zh: [
        "七个 Go 服务（broker、auth、post、favorite、logger、mail、listener），基于 Chi，全部 Docker 化。",
        "JWT + OAuth2 认证与邮箱验证；Redis 存储 token 与会话。",
        "房源增删改查、地理位置搜索与收藏，数据存于 PostgreSQL 和 MongoDB；通知和审计日志经 RabbitMQ 异步流转。",
      ],
    },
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
    name: { en: "Prompt Evaluation Platform", zh: "Prompt 评测平台" },
    summary: {
      en: "Run one prompt across 8 LLMs side by side; parallel dispatch cut average response time by about 88%.",
      zh: "一个 prompt 同时跑 8 个大模型并排比较；并行调度让平均响应时间缩短约 88%。",
    },
    description: {
      en: [
        "FastAPI + LiteLLM unified API across 8 models; asyncio fires every request concurrently instead of sequentially.",
        "Results persisted to PostgreSQL for history and replay.",
        "React + TypeScript side-by-side comparison UI with Markdown rendering and Zustand-synchronized state.",
      ],
      zh: [
        "FastAPI + LiteLLM 统一封装 8 个模型；asyncio 并发发起请求，取代串行调用。",
        "结果写入 PostgreSQL，可查看历史与回放。",
        "React + TypeScript 并排对比界面，Markdown 渲染，Zustand 同步状态。",
      ],
    },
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
    name: { en: "reHome", zh: "reHome" },
    summary: {
      en: "HackDavis 2026: a move-out marketplace where graduating students give away or sell furniture to local residents.",
      zh: "HackDavis 2026 作品：毕业季搬家市场，毕业生把家具送给或卖给本地居民。",
    },
    description: {
      en: [
        "SwiftUI + Combine iOS app and a React + Zustand web app sharing one Firebase backend (Auth + Firestore).",
        "AI-assisted listing generation from photos, pickup time windows, real-time messaging and two-sided handoff confirmation.",
        "Unclaimed items are routed to donation.",
      ],
      zh: [
        "SwiftUI + Combine iOS 端与 React + Zustand 网页端共用 Firebase 后端（Auth + Firestore）。",
        "上传照片由 AI 辅助生成商品信息；取货时间窗口、实时消息、双方交接确认。",
        "无人认领的物品自动转为捐赠。",
      ],
    },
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
    name: { en: "SchoolCMS", zh: "SchoolCMS" },
    summary: {
      en: "Prototype school administration and staff evaluation platform with role-based access control.",
      zh: "学校行政与教职工绩效评估平台原型，带基于角色的权限控制。",
    },
    description: {
      en: [
        "FastAPI + SQLAlchemy + PostgreSQL backend with JWT auth and RBAC; pytest suite on an isolated in-memory database.",
        "React + TypeScript + Vite frontend with TanStack Query and Recharts dashboards; Docker Compose for one-command setup.",
      ],
      zh: [
        "FastAPI + SQLAlchemy + PostgreSQL 后端，JWT 认证与 RBAC；pytest 测试使用独立内存数据库。",
        "React + TypeScript + Vite 前端，TanStack Query 与 Recharts 仪表盘；Docker Compose 一键启动。",
      ],
    },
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
    name: { en: "Scribe Desktop", zh: "Scribe Desktop" },
    summary: {
      en: "A Windows video player for language learners, with offline bilingual SRT subtitles.",
      zh: "面向语言学习者的 Windows 视频播放器，支持离线中英双语 SRT 字幕。",
    },
    description: {
      en: [
        "Built with Tauri, React and TypeScript.",
        "Matches subtitle files to videos by filename (video.zh.srt, video.en.srt) and shows both languages side by side in a transcript view.",
      ],
      zh: [
        "基于 Tauri、React 和 TypeScript。",
        "按文件名自动匹配字幕（video.zh.srt、video.en.srt），在字幕视图中并排显示两种语言。",
      ],
    },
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
    name: { en: "OSS Contributor Skill", zh: "开源贡献 Skill" },
    summary: {
      en: "A Claude Code / Codex skill that finds unclaimed issues in AI/ML repos and tracks my claims and PRs.",
      zh: "一个 Claude Code / Codex skill：在 AI/ML 仓库里找没人认领的 issue，并跟踪认领与 PR 进度。",
    },
    description: {
      en: [
        "Five-point verification filters out issues that are already claimed or stale.",
        "Daily claim tracking, PR status monitoring and deadline reminders; Python standard library only.",
      ],
      zh: [
        "五项校验过滤掉已被认领或过期的 issue。",
        "每日跟踪认领与 PR 状态并提醒截止时间；只用 Python 标准库。",
      ],
    },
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
    name: { en: "CoStudy", zh: "CoStudy" },
    summary: {
      en: "A study-with-a-partner web app that runs on one machine and serves other devices over the local network.",
      zh: "和固定搭档一起学习的网页应用，在一台电脑上运行，局域网内其他设备都能访问。",
    },
    description: {
      en: [
        "React + TypeScript + Tailwind frontend served from a single Express port.",
        "Accounts and progress stored with Node's built-in SQLite.",
      ],
      zh: [
        "React + TypeScript + Tailwind 前端，与 Express 后端共用一个端口。",
        "账号与进度用 Node 内置 SQLite 存储。",
      ],
    },
    tags: ["React", "TypeScript", "Express", "SQLite"],
    github: "https://github.com/runlingli/CoStudy",
    demo: null,
    minor: true,
  },
];

const EXPERIENCES: Experience[] = [
  {
    hue: 198,
    short: { en: "UC Davis IET", zh: "UC Davis IET" },
    role: { en: "Student Software Developer", zh: "学生软件开发" },
    org: { en: "Information & Educational Technology · MyInfoVault", zh: "信息与教育技术部 · MyInfoVault" },
    period: { en: "Sep 2026 - Present", zh: "2026.09 - 至今" },
    stats: [{ value: "~15,000", label: { en: "users on the faculty review system", zh: "名教职评审系统用户" } }, { value: "AI + OCR", label: { en: "CV extraction pipeline", zh: "简历提取流程" } }],
    stack: ["Java", "Spring MVC", "JSP/JSTL", "JavaScript", "jQuery", "MariaDB", "Tomcat 9", "OpenAI API", "Python"],
    bullets: {
      en: [["AI-assisted CV import", "PDF and Word upload and review workflows that replace manual record-by-record entry: users inspect, correct and confirm AI-extracted academic records before import."], ["Structured extraction", "OpenAI extraction in Java/Spring MVC turns unstructured CVs into validated records mapped to publication, grant, teaching and service categories."], ["Scanned-PDF handling", "Python preprocessing, PyMuPDF text checks and PyMuPDF4LLM OCR, tested across layouts and scan quality to fix omissions, misclassifications and import failures."], ["Production debugging", "Traced a save failure through the browser, Apache/Tomcat logs and MariaDB to an enum rename shipped without a schema migration; corrected the values and documented the constraint."], ["Server-side authorization", "Permission checks before mutation and filtered assignable roles block unauthorized user-category changes instead of trusting client-side controls."], ["Approval digests", "Combined VP Office, Post Senate and Post Appeal queues with batched SQL, arrival-time ordering, review links and timezone-aware scheduling."]],
      zh: [["AI 简历导入", "开发 PDF 与 Word 简历上传和审核流程，取代逐条手工录入：用户在导入前查看、修改并确认 AI 提取出的学术记录。"], ["结构化提取", "在 Java/Spring MVC 中接入 OpenAI 提取，把非结构化简历转成经过校验的记录，映射到论文、经费、教学和服务等类别。"], ["扫描件处理", "用 Python 预处理、PyMuPDF 文本检测和 PyMuPDF4LLM OCR 处理扫描页，在不同排版和扫描质量下解决漏提、分类错误和导入失败。"], ["线上排错", "沿浏览器、Apache/Tomcat 日志和 MariaDB 排查一个保存失败，定位到枚举改名时漏了数据库迁移；修正取值并在代码中注明约束。"], ["服务端权限", "修改前加入服务端权限校验并过滤可分配角色，阻止越权修改用户类别，不再只依赖前端控制。"], ["审批摘要", "合并 VP Office、Post Senate 和 Post Appeal 三个队列，使用批量 SQL、按到达时间排序、附审核链接，并按时区定时发送。"]],
    },
  },
  {
    hue: 280,
    short: { en: "TCR · Remote", zh: "TCR · 远程" },
    role: { en: "Software Engineer Intern", zh: "软件工程实习生" },
    org: { en: "Technical Consulting & Research, Inc.", zh: "Technical Consulting & Research, Inc." },
    period: { en: "Jul 2026 - Sep 2026", zh: "2026.07 - 2026.09" },
    stats: [{ value: "33", label: { en: "SQL tables designed", zh: "张数据表" } }, { value: "~300", label: { en: "compliance cases to date", zh: "个合规案例" } }],
    stack: ["Python", "Flask", "React", "JavaScript", "PostgreSQL", "Jinja"],
    bullets: {
      en: [["Data model", "Designed the schema for a cybersecurity compliance platform, linking assessments, framework controls, evidence, remediation plans and reports."], ["Platform refactor", "Built and refactored the Flask assessment platform (versioned assessments, evidence linking, POA&M tracking, PDF/DOCX/CSV reports), splitting a monolithic app.py into Blueprints plus a services layer."], ["Full SDLC", "From requirements to testing and docs; presented weekly progress and roadmap to the CEO and VP of Engineering."]],
      zh: [["数据建模", "为网络安全合规平台设计数据库结构，关联评估、框架控制项、证据、整改计划和报告。"], ["平台重构", "开发并重构 Flask 评估平台（带版本的评估、证据关联、POA&M 跟踪、PDF/DOCX/CSV 报告），把单体 app.py 拆成 Blueprints 加 service 层。"], ["完整开发流程", "从需求到测试和文档全程参与，每周向 CEO 与工程副总裁汇报进展与路线图。"]],
    },
  },
  {
    hue: 150,
    short: { en: "CodeLab × Google", zh: "CodeLab × Google" },
    role: { en: "Contract Software Engineer", zh: "合约软件工程师" },
    org: { en: "Google Careers site", zh: "Google Careers 网站" },
    period: { en: "Jan 2026 - Jun 2026", zh: "2026.01 - 2026.06" },
    stats: [{ value: "139", label: { en: "real Google jobs matched", zh: "个真实 Google 岗位" } }, { value: "20 to 50×", label: { en: "faster PDF parsing", zh: "PDF 解析提速" } }],
    stack: ["Python", "FastAPI", "Pydantic", "pytest", "Docker", "GCP Cloud Run", "Next.js", "TypeScript"],
    bullets: {
      en: [["Recommender API", "Wrapped the team's resume-to-job recommender in a FastAPI service with 5 endpoints, returning match reasons, seniority and skill overlap."], ["Cloud Run delivery", "Containerized the service, replaced sys.path hacks with a pyproject.toml install, and added 10 smoke tests covering every endpoint and its 400/413/422 paths."], ["Frontend from Figma", "Built the Mountain View locations page in Next.js + TypeScript with a reusable auto-scroll carousel, video player, map card and mobile layout."], ["Parsing benchmark", "Compared pymupdf4llm with Docling for resume PDF-to-text and wrote the FastAPI vs. Flask and Cloud Run cost analysis."]],
      zh: [["推荐服务", "把团队的简历-岗位推荐模型封装成 FastAPI 服务，共 5 个接口，返回匹配理由、职级和技能重合度。"], ["部署上云", "为 Cloud Run 容器化，用 pyproject.toml 安装替代 sys.path 拼接，补了 10 个冒烟测试，覆盖所有接口及 400/413/422 错误路径。"], ["按 Figma 实现前端", "用 Next.js + TypeScript 实现 Mountain View 地点页面，含可复用的自动滚动轮播、视频播放器、地图卡片和移动端布局。"], ["解析方案对比", "对比 pymupdf4llm 与 Docling 的简历 PDF 转文本效果，并完成 FastAPI 与 Flask、Cloud Run 成本分析。"]],
    },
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
    title: { en: "B.S. in Computer Science", zh: "计算机科学本科" },
    subtitle: { en: "UC Davis · Expected Dec 2026", zh: "UC Davis · 2026 年 12 月毕业" },
  },
  {
    icon: "cpu",
    tone: "p",
    title: { en: "Student Software Developer · UC Davis IET", zh: "学生软件开发 · UC Davis IET" },
    subtitle: { en: "MyInfoVault · AI CV import, Java", zh: "MyInfoVault · AI 简历导入、Java" },
    modal: true,
  },
  {
    icon: "zap",
    tone: "g",
    title: { en: "Open to new grad roles", zh: "开放 2026 届校招岗位" },
    subtitle: { en: "Backend · LLM agents · full-stack", zh: "后端 · LLM Agent · 全栈" },
  },
];

const copy = (lang: Lang, en: string, zh: string) => (lang === "zh" ? zh : en);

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

function Globe({ lang }: { lang: Lang }) {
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
          ? copy(lang, `→ open to relocate: ${pinned.name}, ${pinned.country}`, `→ 愿意迁居：${pinned.name}，${pinned.country}`)
          : copy(lang, "spin · click any city", "旋转 · 点击任意城市")}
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
  const [lang, setLang] = useState<Lang>("en");
  const [activeNav, setActiveNav] = useState("top");
  const [activeProject, setActiveProject] = useState<number | null>(null);
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const planetCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const planetCardRef = useRef<HTMLDivElement | null>(null);
  const planetHintRef = useRef<HTMLDivElement | null>(null);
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
  }, [lang, activeProject]);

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

  useEffect(() => {
    const card = planetCardRef.current;
    const canvas = planetCanvasRef.current;
    const hint = planetHintRef.current;
    const ctx = canvas?.getContext("2d");
    if (!card || !canvas || !hint || !ctx) return;

    type Particle = { x: number; y: number; vx: number; vy: number; sz: number; op: number; hue: number; ambient: boolean };
    let W = 0, H = 0;
    // mass starts at 0; set to initial value after layout is measured
    const st = { p: [] as Particle[], mx: 0, my: 0, active: false, px: 0, py: 0, mass: 0, raf: null as number | null, timer: 0, interacted: false };

    const spawnAmbient = () => {
      if (!W || !H) return;
      st.p.push({ x: Math.random() * W, y: Math.random() * H, vx: (Math.random() - .5) * .45, vy: (Math.random() - .5) * .45, sz: Math.random() * 1.1 + .25, op: .06 + Math.random() * .14, hue: 195 + Math.random() * 80, ambient: true });
    };

    const init = () => {
      const r = card.getBoundingClientRect();
      if (!r.width || !r.height) return false; // layout not ready
      W = canvas.width = r.width; H = canvas.height = r.height;
      if (st.p.length === 0) {
        st.px = W / 2; st.py = H / 2;
        st.mass = 38; // visible initial planet in card center
        for (let i = 0; i < 24; i++) spawnAmbient();
      }
      return true;
    };

    const planetR = (mass: number) => mass * .38;

    const loop = () => {
      // Self-heal if layout wasn't ready at mount time
      if (!W || !H) { init(); }

      ctx.clearRect(0, 0, W, H);

      if (st.active && ++st.timer % 2 === 0 && st.p.filter(p => !p.ambient).length < 180) {
        const e = Math.floor(Math.random() * 4);
        const px = (e === 0 || e === 2) ? Math.random() * W : (e === 1 ? W : 0);
        const py = e === 0 ? 0 : e === 2 ? H : Math.random() * H;
        st.p.push({ x: px + (Math.random() - .5) * 30, y: py + (Math.random() - .5) * 30, vx: (Math.random() - .5) * .8, vy: (Math.random() - .5) * .8, sz: Math.random() * 1.8 + .4, op: .4 + Math.random() * .6, hue: 195 + Math.random() * 70, ambient: false });
      }

      if (st.active) { st.px += (st.mx - st.px) * .1; st.py += (st.my - st.py) * .1; }

      const dead: number[] = [];
      for (let i = 0; i < st.p.length; i++) {
        const p = st.p[i];
        if (p.ambient) {
          if (st.active) { p.ambient = false; p.op = .35 + Math.random() * .4; }
          else {
            p.x += p.vx; p.y += p.vy;
            if (p.x < -8) p.x = W + 8; if (p.x > W + 8) p.x = -8;
            if (p.y < -8) p.y = H + 8; if (p.y > H + 8) p.y = -8;
          }
        } else {
          const dx = st.px - p.x, dy = st.py - p.y, dist = Math.sqrt(dx * dx + dy * dy) || .1;
          if (st.active && dist < 14) { st.mass += .9; dead.push(i); continue; }
          if (st.active) {
            const f = Math.min(220 / (dist * dist), 3.5);
            p.vx += dx / dist * f; p.vy += dy / dist * f;
            const sp = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
            if (sp > 5.5) { p.vx *= 5.5 / sp; p.vy *= 5.5 / sp; }
          } else { p.op -= .013; if (p.op <= 0) { dead.push(i); continue; } }
          p.vx *= .93; p.vy *= .93; p.x += p.vx; p.y += p.vy;
        }
        ctx.save(); ctx.globalAlpha = p.op;
        ctx.fillStyle = p.ambient ? `hsl(${p.hue},55%,72%)` : `hsl(${p.hue},85%,82%)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.sz, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
      }
      for (let i = dead.length - 1; i >= 0; i--) st.p.splice(dead[i], 1);

      if (!st.active) {
        const ambientCount = st.p.filter(p => p.ambient).length;
        if (ambientCount < 24) spawnAmbient();
      }

      if (st.mass > .5) {
        const r = planetR(st.mass);
        const col = planetColors(st.mass);
        const aura = ctx.createRadialGradient(st.px, st.py, 0, st.px, st.py, r * 3.8);
        aura.addColorStop(0, col.a0); aura.addColorStop(.5, col.am); aura.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(st.px, st.py, r * 3.8, 0, Math.PI * 2); ctx.fill();
        const core = ctx.createRadialGradient(st.px - r * .35, st.py - r * .35, r * .05, st.px, st.py, r);
        core.addColorStop(0, col.c0); core.addColorStop(.5, col.c1); core.addColorStop(1, col.c2);
        ctx.fillStyle = core; ctx.beginPath(); ctx.arc(st.px, st.py, r, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.globalAlpha = .28;
        ctx.strokeStyle = col.ring; ctx.lineWidth = .9;
        ctx.beginPath(); ctx.ellipse(st.px, st.py, r * 1.7, r * .5, performance.now() * .0003, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        // Shrink proportionally when not active so large planets don't linger forever
        if (!st.active && st.interacted) st.mass = Math.max(st.mass - 1.8, 0);
      }

      st.raf = requestAnimationFrame(loop);
    };

    const handleEnter = (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      st.active = true;
      st.interacted = true;
      st.mx = e.clientX - rect.left;
      st.my = e.clientY - rect.top;
      hint.style.opacity = "0";
    };
    const handleMove = (e: MouseEvent) => {
      const rect = card.getBoundingClientRect();
      st.mx = e.clientX - rect.left; st.my = e.clientY - rect.top;
    };
    const handleLeave = () => {
      st.active = false;
      for (const p of st.p) {
        if (!p.ambient) { const dx = p.x - st.mx, dy = p.y - st.my, d = Math.sqrt(dx * dx + dy * dy) || 1; p.vx = dx / d * (Math.random() * 7 + 2); p.vy = dy / d * (Math.random() * 7 + 2); }
      }
      hint.style.opacity = "1";
    };
    const handleResize = () => {
      const r = card.getBoundingClientRect();
      W = canvas.width = r.width; H = canvas.height = r.height;
    };

    // Defer to next RAF to guarantee layout is painted before measuring
    const initRaf = requestAnimationFrame(() => {
      if (init()) st.raf = requestAnimationFrame(loop);
      else {
        // Fallback: retry once after a frame if layout still not ready
        st.raf = requestAnimationFrame(() => { init(); st.raf = requestAnimationFrame(loop); });
      }
    });
    card.addEventListener("mouseenter", handleEnter);
    card.addEventListener("mousemove", handleMove);
    card.addEventListener("mouseleave", handleLeave);
    window.addEventListener("resize", handleResize);

    return () => {
      cancelAnimationFrame(initRaf);
      if (st.raf) cancelAnimationFrame(st.raf);
      card.removeEventListener("mouseenter", handleEnter);
      card.removeEventListener("mousemove", handleMove);
      card.removeEventListener("mouseleave", handleLeave);
      window.removeEventListener("resize", handleResize);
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

      <div className="lang-toggle-dock">
        <button type="button" className={`ltbtn ${lang === "en" ? "active" : ""}`} onClick={() => setLang("en")}>EN</button>
        <button type="button" className={`ltbtn ${lang === "zh" ? "active" : ""}`} onClick={() => setLang("zh")}>中</button>
      </div>

      <main className="main-content" id="top">
        <div className="bento">
          <div className="card card-hero">
            <div>
              <div className="hero-avail">
                <span className="dot" />
                <span>{copy(lang, "Open to new grad SWE roles · Dec 2026", "开放 2026 届校招软件工程岗位 · 2026 年 12 月毕业")}</span>
              </div>
              <h1 className="hero-name">
                Lynn <span className="aw">Li</span>
              </h1>
              <div className="hero-sub">
                <span>{copy(lang, "Backend & LLM Agent Engineer", "后端与 LLM Agent 工程师")}</span>
                <span className="cursor" />
              </div>
            </div>
            <p className="hero-bio">
              {copy(
                lang,
                "I'm a UC Davis CS senior (graduating Dec 2026) who builds LLM agents and backend systems. At UC Davis IET I build AI-assisted CV import for MyInfoVault, a faculty review system with ~15,000 users. On my own I build multi-agent platforms with evaluation harnesses, plus a Java Spring Boot community platform live at lingocafe.online and an iOS app on the App Store.",
                "我是 UC Davis 计算机科学大四学生（2026 年 12 月毕业），做 LLM Agent 和后端系统。在 UC Davis IET，我为 MyInfoVault（约 15,000 名用户的教职评审系统）开发 AI 辅助的简历导入。业余时间做带评测体系的多 agent 平台，还有已上线 lingocafe.online 的 Java Spring Boot 社区平台和已上架 App Store 的 iOS 应用。",
              )}
            </p>
            <div className="hero-cta">
              <a href="#projects" className="btn btn-p">
                <LucideIcon name="layout-grid" size={13} />
                <span>{copy(lang, "View Projects", "查看项目")}</span>
              </a>
              <a href="#contact" className="btn btn-g">
                <LucideIcon name="mail" size={13} />
                <span>{copy(lang, "Get in touch", "联系我")}</span>
              </a>
            </div>
          </div>

          <div className="card card-planet" id="planet-card" ref={planetCardRef}>
            <canvas id="planet-canvas" ref={planetCanvasRef} />
            <div className="planet-hint" id="planet-hint" ref={planetHintRef}>
              {copy(lang, "hover · every star is a spark of inspiration", "悬停 · 每颗星都是灵感的火花")}
            </div>
          </div>

          <div className="card card-status hov">
            <div className="ctitle">{copy(lang, "// currently", "// 当前状态")}</div>
            {STATUS_ROWS.map((row) => (
              <StatusRow
                key={row.title.en}
                icon={row.icon}
                tone={row.tone}
                title={row.title[lang]}
                subtitle={row.subtitle[lang]}
                onClick={row.modal ? () => document.getElementById("experience")?.scrollIntoView({ behavior: "smooth" }) : undefined}
              />
            ))}
          </div>

          <div className="card card-about hov">
            <div>
              <div className="ctitle">{copy(lang, "// about me", "// 关于我")}</div>
              <p
                className="about-q"
                dangerouslySetInnerHTML={{
                  __html: copy(
                    lang,
                    "I care about building software that feels <em>fast, reliable, and obvious</em> to use.",
                    "快、稳、不用想，这是我对自己代码的<em>基本要求</em>。",
                  ),
                }}
              />
            </div>
            <div className="about-foot">
              // gpa: 3.80/4.0 · {copy(lang, "engineering gpa: 3.97", "工程 GPA：3.97")}
            </div>
          </div>

          <div className="card card-contact hov" id="contact">
            <div>
              <div className="ctact-title">{copy(lang, "Let's build useful AI products.", "一起做真正有用的 AI 产品。")}</div>
              <div className="ctact-sub">{copy(lang, "Open to backend, LLM / agent and full-stack engineering roles.", "开放后端、LLM / Agent 和全栈工程岗位。")}</div>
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
            <div className="ctitle">{copy(lang, "// skills & tools", "// 技能与工具")}</div>
            <div className="skills-grid">
              <SkillGroup
                lang={lang}
                labelEn="Backend"
                labelZh="后端"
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
                lang={lang}
                labelEn="LLM / Agents"
                labelZh="LLM / Agent"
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
                lang={lang}
                labelEn="Frontend + Infra"
                labelZh="前端与基础设施"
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
              <span className="proj-hdr-lbl">{copy(lang, "// experience", "// 经历")}</span>
              <div className="proj-hdr-line" />
              <span className="proj-hdr-count">{EXPERIENCES.length}</span>
            </div>
            <div className="exp-list">
              {EXPERIENCES.map((exp) => (
                <div
                  key={exp.org.en}
                  className="card exp-card hov"
                  style={{ "--h": exp.hue } as CSSProperties}
                >
                  <div className="exp-top">
                    <span className="exp-co">
                      <span className="exp-dot" />
                      {exp.short[lang]}
                    </span>
                    <span className="exp-period">{exp.period[lang]}</span>
                  </div>
                  <div className="exp-role">{exp.role[lang]}</div>
                  <div className="exp-org">{exp.org[lang]}</div>
                  <div className="exp-stats">
                    {exp.stats.map((st) => (
                      <div key={st.value} className="exp-stat">
                        <div className="exp-stat-v">{st.value}</div>
                        <div className="exp-stat-l">{st.label[lang]}</div>
                      </div>
                    ))}
                  </div>
                  <ol className="exp-points">
                    {exp.bullets[lang].map(([lead, rest], i) => (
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
            <div className="globe-bg-text">{copy(lang, "Anywhere.", "任何地方。")}</div>
            <div className="globe-inner">
              <div>
                <div className="ctitle">{copy(lang, "// relocation", "// 工作地点")}</div>
                <h2 className="globe-h2">{copy(lang, "Available anywhere on Earth.", "愿意前往地球上任何地方。")}</h2>
                <p className="globe-sub">
                  {copy(
                    lang,
                    "Genuinely open to relocating globally for the right opportunity: research labs, startups, or tech teams anywhere in the world. Visa sponsorship welcome.",
                    "为合适的机会愿意全球搬迁：研究实验室、初创公司、世界各地的技术团队，签证支持亦可接受。",
                  )}
                </p>
                <div className="globe-tags">
                  {["North America", "Europe", "Asia Pacific", "Remote"].map((r) => (
                    <span key={r} className="ptag">{r}</span>
                  ))}
                </div>
              </div>
              <Globe lang={lang} />
            </div>
          </div>

          <div className="proj-section" id="projects">
            <div className="proj-hdr">
              <span className="proj-hdr-lbl">{copy(lang, "// projects", "// 项目")}</span>
              <div className="proj-hdr-line" />
              <span className="proj-hdr-count">{PROJECTS.filter((p) => !p.minor).length}</span>
            </div>
            <div className="proj-grid">
              {PROJECTS.map((project, index) => project.minor ? null : (
                <button type="button" key={project.name.en} className="card card-proj" onClick={() => setActiveProject(index)}>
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
                    <div className="pname">{project.name[lang]}</div>
                    <div className="pdesc">{project.summary[lang]}</div>
                    <div className="ptags">
                      {project.tags.slice(0, 3).map((tag) => (
                        <span key={tag} className="ptag">
                          {tag}
                        </span>
                      ))}
                    </div>
                    <div className="pcta">
                      <LucideIcon name="mouse-pointer-click" size={11} />
                      <span>{copy(lang, "View details", "查看详情")}</span>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="proj-section more-section">
            <div className="proj-hdr">
              <span className="proj-hdr-lbl">{copy(lang, "// more builds", "// 更多作品")}</span>
              <div className="proj-hdr-line" />
              <span className="proj-hdr-count">{PROJECTS.filter((p) => p.minor).length}</span>
            </div>
            <div className="proj-grid">
              {PROJECTS.map((project, index) => !project.minor ? null : (
                <button type="button" key={project.name.en} className="card card-proj card-mini" onClick={() => setActiveProject(index)}>
                  <div className="pbody">
                    <div className="ptop">
                      <div className="picon" style={{ background: project.iconBackground }}>
                        <LucideIcon name={project.icon} size={18} style={{ color: project.iconColor }} />
                      </div>
                      <span className="parrow">
                        <LucideIcon name="arrow-up-right" size={17} />
                      </span>
                    </div>
                    <div className="pname">{project.name[lang]}</div>
                    <div className="pdesc">{project.summary[lang]}</div>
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
              <span className="proj-hdr-lbl">{copy(lang, "// just for fun", "// 好玩的")}</span>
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
                  <div className="pname">{copy(lang, "Fake LinkedIn Post Machine", "假 LinkedIn 帖子生成器")}</div>
                  <div className="pdesc">{copy(lang, "Generates ridiculously polished fictional professional updates, powered by AI", "AI 生成荒诞而精美的职场炫耀帖")}</div>
                  <div className="ptags">
                    <span className="ptag">DeepSeek</span>
                    <span className="ptag">gpt-image-2</span>
                    <span className="ptag fun-toy-tag">{copy(lang, "just for fun", "好玩的")}</span>
                  </div>
                  <div className="pcta">
                    <LucideIcon name="mouse-pointer-click" size={11} />
                    <span>{copy(lang, "Try it", "去玩玩")}</span>
                  </div>
                </div>
              </button>
            </div>
          </div>

          <div className="card card-ticker hov">
            <div className="ticker-lbl">
              <LucideIcon name="chevrons-right" size={12} />
              <span>{copy(lang, "interests", "兴趣方向")}</span>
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
                  <div className="mtitle">{modalProject.name[lang]}</div>
                </div>
                <button type="button" className="mclose" onClick={() => setActiveProject(null)}>
                  <LucideIcon name="x" size={15} />
                </button>
              </div>
              <ul className="mdesc-list">
                {modalProject.description[lang].map((point, i) => <li key={i}>{point}</li>)}
              </ul>
              <div className="ms-title">{copy(lang, "Tech Stack", "技术栈")}</div>
              <div className="mtags">
                {modalProject.tags.map((tag) => (
                  <span key={tag} className="mtag">
                    {tag}
                  </span>
                ))}
              </div>
              {(modalProject.github || modalProject.demo) && <div className="ms-title">{copy(lang, "Links", "链接")}</div>}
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
                    {modalProject.name.en === "Aconn"
                      ? copy(lang, "App Store", "App Store")
                      : copy(lang, "Live Demo", "查看演示")}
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
  lang: Lang;
  labelEn: string;
  labelZh: string;
  items: Array<[string, boolean]>;
};

function SkillGroup({ lang, labelEn, labelZh, items }: SkillGroupProps) {
  return (
    <div>
      <div className="sg-label">{copy(lang, labelEn, labelZh)}</div>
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
        <img src={project.previewImgs[0]} alt={project.name.en} loading="lazy" className="ppreview-img" />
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
        {project.name.en}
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
        {project.name.en}
      </div>
    </>
  );
}

function LucideIcon({ name, size, style }: { name: string; size: number; style?: CSSProperties }) {
  return <i data-lucide={name} style={{ width: size, height: size, ...style }} />;
}

export default App;
