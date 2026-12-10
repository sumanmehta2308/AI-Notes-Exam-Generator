# ExamNotes.AI

**ExamNotes.AI** is a full-stack study notes and exam-prep platform built to turn syllabus topics into structured notes, revision points, Mermaid diagrams, analytics charts, and printable PDFs.

Instead of wrapping an LLM behind a blocking REST endpoint, this project is engineered around **asynchronous job queues (BullMQ)**, **SHA-256 prompt deduplication**, **multi-layer Redis caching**, and **idempotent Razorpay payments** so the backend stays responsive under heavy exam-season traffic spikes.

- **Live App:** [https://ai-notes-exam-generator.vercel.app](https://ai-notes-exam-generator.vercel.app/)
- **Demo Video (5-min Walkthrough):** `[ADD_YOUR_DEMO_VIDEO_LINK_HERE]`
- **Repository:** [https://github.com/sumanmehta2308/AI-Notes-Exam-Generator](https://github.com/sumanmehta2308/AI-Notes-Exam-Generator)

---

## The Problem It Solves

Right before semester exams or placements, students spend hours digging through scattered PDFs and textbooks to make concise notes. Most basic AI tools have three practical issues:
1. **Unstructured output:** Walls of text with no clear exam questions, diagrams, or printable format.
2. **Blocking servers:** Calling an LLM synchronously holds HTTP connections open for 10–15 seconds, crashing small servers during traffic spikes.
3. **Redundant API costs:** Thousands of students search the exact same syllabus topics (e.g., *DBMS Normalization*, *OS Deadlock*), burning API quotas repeatedly.

ExamNotes.AI fixes this by combining structured JSON-enforced prompts with a cache-first, queue-backed Node.js architecture.

---

## Screenshots

*(Upload your 4 screenshots into a `screenshots/` folder in the repo with these names to render them here)*

| Dashboard | Note Generator |
| :---: | :---: |
| ![Dashboard](./screenshots/dashboard.png) | ![Generator](./screenshots/generator.png) |

| Saved Library | Credits & Billing |
| :---: | :---: |
| ![Library](./screenshots/library.png) | ![Pricing](./screenshots/pricing.png) |

---

## Core Features

- **Structured Exam Notes:** Generates executive definitions, core concepts, advantages/disadvantages, short/long exam questions, and an importance score using Gemini (`gemini-2.5-flash`).
- **Visual Learning:** Auto-generates **Mermaid.js** flowcharts and **Recharts** data visualizations alongside Markdown notes.
- **Instant Semantic Cache (`<50ms`):** Normalizes and hashes (`SHA-256`) incoming requests. If another student has already generated notes for the same topic and configuration, it serves instantly from Redis/MongoDB with zero LLM calls.
- **Non-Blocking AI Pipeline:** Cache misses are pushed to a **BullMQ** queue; the API immediately returns `202 Accepted` with a `jobId` while background workers handle generation and retries.
- **One-Click PDF Export (Cloudinary CDN):** Compiles notes via `PDFKit` and uploads once to Cloudinary. A Redis distributed lock (`pdf_lock:<noteId>`) prevents duplicate PDF generation on rapid double-clicks.
- **Secure Auth & Optimistic UI:** Firebase Google Sign-In verified via `firebase-admin` on the backend, issuing HTTP-only JWT cookies with sliding-window refresh and zero-flicker client hydration.
- **Idempotent Credit System:** Razorpay checkout with `HMAC-SHA256` timing-safe signature verification and atomic MongoDB `$inc` updates to prevent double-crediting.

---

## System Architecture

```text
                      [ Client (React + Vite + Redux) ]
                                     │
                 ┌───────────────────┴───────────────────┐
                 ▼                                       ▼
    [ Vercel Edge CDN ]                       [ Cloudinary CDN ]
 (Static UI & JS Bundles)                  (Cached Downloadable PDFs)
                                     │
                                     ▼
                    [ Express API Server (Stateless) ]
                      ├── Helmet + CORS + Compression
                      ├── Redis Distributed Rate Limiter
                      ├── Firebase Token / HTTP-Only JWT Auth
                      └── SHA-256 Request Normalizer
                                     │
            ┌────────────────────────┼────────────────────────┐
            ▼ (Cache Hit <50ms)      ▼ (Cache Miss)           ▼ (Reads/Writes)
    [ Redis (Upstash) ]      [ BullMQ Job Queue ]     [ MongoDB Atlas ]
    • L1 Prompt Cache        • Exponential Backoff    • Connection Pool
    • L1 Single-Note Cache   • Rate-Limited Workers   • Compound Indexes
    • PDF Distributed Locks  • Auto Credit Refund     • Lean Projections
                                     │
                                     ▼
                            [ Background Worker ]
                             └── Gemini 2.5 Flash
```

---

## Scaling Strategy (Handling 20K–50K Concurrent Users)

A single free-tier Node.js instance cannot run 50,000 simultaneous LLM calls. To handle high concurrency on a zero-cost footprint, the system splits traffic by workload:

1. **Offloading 90% Read Traffic:** Static assets are served by Vercel Edge, generated PDFs are served directly from Cloudinary CDN, and individual note views (`GET /notes/:id`) use a **Redis Cache-Aside** pattern (30-min TTL). Origin server and MongoDB load stay minimal.
2. **Eliminating Duplicate AI Calls:** During exams, topic requests follow a heavy power-law distribution. Hashing `topic + description + level + examType + flags` via `SHA-256` lets Redis (L1) and MongoDB (L2) absorb repeated requests in `<50ms`.
3. **Graceful Degradation Under Write Spikes:** Unique AI requests never block the Express event loop. BullMQ buffers incoming jobs and processes them at a controlled concurrency rate (`NOTES_WORKER_CONCURRENCY`) with automatic exponential backoff if Gemini returns `429`.

### Known Limitations & Production Scale-Up Path

| Bottleneck | Free-Tier Constraint | Current Mitigation | Production Scale-Up Path |
| :--- | :--- | :--- | :--- |
| **LLM Rate Limits** | Gemini Free Tier RPM/TPM caps | SHA-256 deduplication + BullMQ worker limiter & retries | Multi-key rotation + Paid tier + SSE streaming |
| **MongoDB Connections** | Atlas M0 caps at 500 connections & 100 ops/sec | Connection pooling (`maxPoolSize`), `.lean()`, compound indexes, Redis read cache | Dedicated M10+ cluster, Read Replicas, Sharding by `userId` |
| **Single-Process Worker** | Free PaaS allows 1 web service | Embedded worker toggle (`RUN_EMBEDDED_WORKER`) with graceful shutdown | Separate horizontally scaled Worker pods (`npm run worker:notes`) |
| **Cold Starts** | Free Render instances sleep after 15m idle | Unthrottled `/healthz` endpoint for uptime cron pings | Always-on containers (AWS ECS / Kubernetes) with HPA |
| **Payment Race Conditions** | Duplicate verify calls or retries | Unique `razorpayOrderId` index + atomic `status: "created" -> "success"` transition | Razorpay Webhooks + Outbox Pattern |

---

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/healthz` | Health check (uptime + MongoDB state, exempt from rate limiter) |
| `POST` | `/auth/google` | Verifies Firebase `idToken`, upserts user, sets HTTP-only JWT cookie |
| `POST` | `/auth/logout` | Clears session cookie |
| `GET` | `/user/currentUser` | Returns authenticated user profile and credit balance |
| `POST` | `/notes/generate-notes` | Checks L1/L2 SHA-256 cache or enqueues BullMQ job (`Idempotency-Key` supported) |
| `GET` | `/notes/job/:jobId` | Polls BullMQ job state and progress |
| `GET` | `/notes/getnotes` | Paginated list of user's notes |
| `GET` | `/notes/:id` | Fetches single note (Redis Cache-Aside) |
| `GET` | `/history/my-notes` | Fetches user generation history |
| `DELETE` | `/history/delete/:id` | Deletes note from MongoDB and invalidates Redis cache |
| `POST` | `/pdf/generate-pdf` | Generates PDF (with Redis lock), uploads to Cloudinary, returns URL |
| `POST` | `/credit/order` | Creates Razorpay order and pending transaction |
| `POST` | `/credit/verify` | Verifies `HMAC-SHA256` signature and atomically adds credits |
| `GET` | `/credit/history` | Returns user's billing history |

---

## Tech Stack

- **Frontend:** React 19, Vite, Tailwind CSS, Redux Toolkit, Framer Motion, React Markdown, Mermaid.js, Recharts, Firebase Auth
- **Backend:** Node.js, Express 5, BullMQ, IORedis, PDFKit, Helmet, Express Rate Limit (`rate-limit-redis`)
- **Database & Storage:** MongoDB Atlas (Mongoose), Upstash Redis, Cloudinary
- **AI & Payments:** Google Gemini API (`@google/generative-ai`), Razorpay

---
 ### Load Testing & Performance Benchmarks
Tested locally using **Autocannon** (`npx autocannon -c 100 -d 10 http://localhost:8000/healthz`) with 100 concurrent connections over 10 seconds:

| Metric | Result |
| :--- | :--- |
| **Total Requests Handled** | `178,000` in 10.04s |
| **Average Throughput** | `17,751.6 req/sec` |
| **Average Latency** | `5.13 ms` |
| **P99 Latency (99th Percentile)** | `13 ms` |
| **Error Rate** | `0%` |
## Running Locally

### Prerequisites
- Node.js `v18+`
- MongoDB Atlas URI (or local MongoDB)
- Redis instance (Upstash or local Redis)
- API Keys: Google Gemini, Firebase (Client + Admin SDK), Cloudinary, Razorpay

### 1. Clone the repository
```bash
git clone https://github.com/sumanmehta2308/AI-Notes-Exam-Generator.git
cd AI-Notes-Exam-Generator
```

### 2. Backend Setup
```bash
cd Backend
npm install
```

Create a `.env` file inside `Backend/`:
```env
PORT=8000
NODE_ENV=development
CLIENT_ORIGIN=http://localhost:5173

MONGODB_URL=your_mongodb_connection_string
DB_NAME=examnotes

REDIS_URL=your_redis_url
REDIS_TLS=false

JWT_SECRET=your_jwt_secret

GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash

FIREBASE_PROJECT_ID=your_firebase_project_id
FIREBASE_CLIENT_EMAIL=your_firebase_client_email
FIREBASE_PRIVATE_KEY="your_firebase_private_key"

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

RAZORPAY_KEY_ID=your_razorpay_key_id
RAZORPAY_KEY_SECRET=your_razorpay_key_secret

RUN_EMBEDDED_WORKER=true
NOTES_WORKER_CONCURRENCY=5
GEMINI_JOBS_PER_MINUTE=60
```

Start the backend server:
```bash
npm run dev
```

*(Optional: To run the BullMQ worker as a separate process, set `RUN_EMBEDDED_WORKER=false` in `.env` and run `npm run worker:notes` in another terminal.)*

### 3. Frontend Setup
```bash
cd ../Frontend
npm install
```

Create a `.env` file inside `Frontend/`:
```env
VITE_BACKEND_URL=http://localhost:8000
VITE_FIREBASE_APIKEY=your_firebase_web_api_key
VITE_RAZORPAY_KEY_ID=your_razorpay_key_id
```

Start the frontend:
```bash
npm run dev
```

---

## Author

**Suman Mehta**  
MCA Student | Full-Stack & Backend Developer  
- LinkedIn: [linkedin.com/in/sumanmehta2308](https://www.linkedin.com/in/sumanmehta2308)
- GitHub: [github.com/sumanmehta2308](https://github.com/sumanmehta2308)