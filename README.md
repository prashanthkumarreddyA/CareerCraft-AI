# CareerCraft AI

Build an editable master profile, compare it with job descriptions, tailor resumes against your saved evidence, export a standardized PDF, and track applications. Manual tailoring takes time, and generic AI rewrites can introduce unsupported skills or claims.

- **Live app:** <https://careercraft-ai-dash.netlify.app>
- **API health:** <https://careercraft-ai-pmk4.onrender.com/api/health>
- **Status:** Phases 1–6 implemented. Phase 7 (AI interview preparation) is planned and **not implemented**.

## Main features

- **Accounts** – register, sign in, sign out (revokes all sessions); JWT sessions.
- **Master profile** – build a profile manually or import a text-based PDF using pdf.js with Gemini fallback. Review and edit your information, including certifications. Attached PDFs support private preview, download and replacement with backups.

- **Job description analysis** – one Gemini call extracts requirements; deterministic rules classify
  each one against resume evidence (direct match, experience-supported, related, missing) and compute
  a transparent weighted match score; history with staleness detection when the profile changes.
- **Evidence-checked tailoring** – AI rewording of the summary and bullets plus rule-based reordering;
  a claim checker blocks unsupported technologies, numbers, seniority, ownership and identity
  changes; meaning changes need explicit review; every decision is audited; approval freezes the
  content; PDFs are generated with the measured Phase 1 layout engine and validated by reading them back.
- **Job application tracker** – controlled status pipeline with undo and permanent history, Kanban
  board, links to analyses and approved resumes, interview rounds (reschedule/cancel history),
  follow-ups, dashboard analytics, search/filters/sorting/pagination, CSV export.

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, React Router 7, Vite 8, Tailwind CSS 4, axios, lucide-react, react-hot-toast |
| Backend | Node.js ≥ 20.19, Express 5, Mongoose 9, zod 4, jsonwebtoken, bcryptjs, helmet, cors, express-rate-limit, multer, morgan |
| PDF | pdfjs-dist (extraction), pdf-lib + @pdf-lib/fontkit (generation), Carlito fonts (SIL OFL) |
| AI | Google Gemini via `@google/genai` (backend only) |
| Data & files | MongoDB Atlas, Cloudinary (private raw assets) |
| Hosting | Netlify (frontend), Render (backend) |
| Tests | node:test, supertest |

## Architecture overview

```mermaid
flowchart LR
    B["React SPA (Netlify)"] -- "HTTPS + Bearer JWT" --> A["Express API (Render)"]
    A --> R["Rules: matcher, scoring, claim checker"]
    A --> P["PDF import and classic-v1 output"]
    A --> U["Editable profile and profile hash"]
    U --> M
    P --> G
    A --> M[("MongoDB Atlas")]
    A --> C[("Cloudinary, private")]
    A --> G["Gemini API"]
```

Gemini can extract profile data and propose tailoring changes. JavaScript verifies source phrases on fallback import, matches profile evidence to job requirements, and validates tailoring and PDF export. Details in [docs/02-system-architecture.md](docs/02-system-architecture.md).

## Screenshots

The redesigned workspace includes a desktop sidebar and mobile navigation drawer, a structured
profile editor, evidence-led job analysis, a tailoring review and PDF export screen, and application
tracking in list and board views. The [UI QA report](docs/ui/phase-f-final-qa-report.md) links to
local screenshots captured with synthetic data. Git excludes generated screenshots.

## Documentation

| Document | Topic |
|---|---|
| [docs/README.md](docs/README.md) | index |
| [01 Project overview](docs/01-project-overview.md) | problem, users, features, journey, stack |
| [02 System architecture](docs/02-system-architecture.md) | components and data flows |
| [03 Phase-wise features](docs/03-phase-wise-features.md) | business logic per phase |
| [04 Database design](docs/04-database-design.md) | models, indexes, ownership, retention |
| [05 Backend API reference](docs/05-backend-api-reference.md) | every endpoint |
| [06 AI architecture](docs/06-ai-architecture.md) | prompts, structured output, retries, safeguards |
| [07 Frontend architecture](docs/07-frontend-architecture.md) | routes, state, UI flows |
| [08 Security and privacy](docs/08-security-and-privacy.md) | controls and known gaps |
| [09 Testing strategy](docs/09-testing-strategy.md) | test suite and results |
| [10 Deployment guide](docs/10-deployment-guide.md) | Netlify, Render, Atlas, Cloudinary, Gemini |
| [11 Local development setup](docs/11-local-development-setup.md) | run it locally |
| [12 Technical interview guide](docs/12-technical-interview-guide.md) | presenting the project, Q&A |
| [13 Future roadmap](docs/13-future-roadmap.md) | planned work |
| [Changelog](docs/CHANGELOG.md) | profile update and known limitations |
| [Universal profile QA plan](docs/qa/universal-profile-test-plan.md) | pending independent QA |

## Local setup (quick start)

Prerequisites: Node.js 20.19+ / 22.12+, npm, a local MongoDB (or Atlas).

```bash
git clone https://github.com/prashanthkumarreddyA/CareerCraft-AI.git
cd CareerCraft-AI
git config core.hooksPath .githooks          # privacy pre-commit hook

cd backend
npm install
cp .env.example .env                         # fill in MongoDB, JWT, Gemini, Cloudinary values
npm run dev                                  # http://localhost:5000/api/health

cd ../frontend                               # second terminal
npm install
cp .env.example .env.local                   # VITE_API_URL=http://localhost:5000/api
npm run dev                                  # http://localhost:5180
```

Tests: `cd backend && npm test` (needs local MongoDB; no external services are called).
Full guide: [docs/11-local-development-setup.md](docs/11-local-development-setup.md).

## Configuration and deployment

Set `MONGODB_URI`, `JWT_SECRET` and `CLIENT_URL` on the backend. Configure `GEMINI_API_KEY` and `GEMINI_MODEL` for AI import, analysis and tailoring, and the `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` variables for PDF storage. Set the frontend's public `VITE_API_URL` to the API base including `/api`. The repository uses a Netlify frontend and Render API backed by MongoDB Atlas. See the [deployment guide](docs/10-deployment-guide.md) for requirements and commands.

## Limitations and roadmap

PDF import needs selectable text. Reading order in columns and tables can affect extraction, so review the imported data before use. Generated PDFs use `classic-v1`, with a two-page limit and read-back validation. See the [stabilization report](docs/qa/universal-profile-fix-report.md) for verified fixes and remaining checks and the [roadmap](docs/13-future-roadmap.md) for interview preparation and additional templates.

## Privacy

Resumes, `.env` files and research outputs are git-ignored and blocked by `.githooks/pre-commit`.
Secrets live only in backend environment variables; `VITE_*` variables are public. See
[docs/08-security-and-privacy.md](docs/08-security-and-privacy.md).

## Fonts

PDFs use **Carlito** (SIL Open Font License, `backend/assets/fonts/OFL.txt`), metric-compatible with
Calibri for the measured `classic-v1` layout.
