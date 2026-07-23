# 🎓 AI Assignment Dashboard + Study Coach

An AI-powered study dashboard that helps a student **organize assignments,
understand messy teacher instructions, plan their work, review drafts against a
rubric, track progress, and get coaching** — while always **coaching and guiding,
never doing the work for them.**

> **A full-stack AI-engineering portfolio project** demonstrating AI engineering,
> full-stack development, NLP, databases, a swappable AI service layer, analytics,
> scheduling, and clean modular architecture.

---

## ✨ What it can do

| Area | Feature |
|------|---------|
| 📋 **Organize** | Add assignments manually, see them as sortable/filterable cards, open each into its own workspace |
| 🔎 **Understand (NLP)** | Paste messy teacher instructions → auto-extract type, due date, deliverables, grading criteria, difficulty, time |
| ✅ **Plan** | Turn a rubric into a checkable checklist (or auto-generate one), tick items off with a progress bar |
| 🧠 **Coach** | "Coach Me" explains the task simply, breaks it into timed tasks, builds a day-by-day study schedule, and suggests brainstorming, an outline, research topics, and practice questions |
| 📝 **Review** | Paste a draft → predicted grade, what's covered vs. missing, and suggestions |
| 🎯 **Revision Coach** | Detailed, prioritized guidance to reach your target grade — **you** make the changes |
| 📈 **Grade Planner** | Set a target, see predicted vs. target, likelihood, and what to improve |
| 📄 **Files** | Drag-and-drop PDF / Word / text files → the app reads the text out of them |
| ✍️ **Writing Profile** | Analyze your own writing (sentence length, vocabulary, reading level, tone) using real linguistics math |
| 📊 **Analytics** | Charts of predicted vs. actual grades, time per subject, hardest subjects, and weekly trends |
| 🔔 **Notifications** | Automatic in-app reminders 3 days / 1 day / 6 hours before an assignment is due (via a scheduled job) |

---

## 🧰 Tech Stack

**Frontend:** React 19 · TypeScript · Vite · Tailwind CSS v4 · React Router ·
React Query · Recharts · Framer Motion

**Backend:** Node.js · Express · TypeScript (ESM, run with `tsx`)

**Database:** SQLite · Prisma ORM

**Validation:** Zod &nbsp; · &nbsp; **Scheduling:** node-cron &nbsp; · &nbsp;
**File parsing:** multer · mammoth (DOCX) · pdf-parse (PDF)

**AI:** A swappable **AI Service Layer** — Mock (free) ⇄ Anthropic Claude
(`@anthropic-ai/sdk`)

---

## 🏗️ Architecture

The app is two programs — a **React frontend** and an **Express backend** — that
talk over `/api`. The backend is split into independent **feature modules**, and
all AI goes through one **AI Service Layer** so the "brain" can be swapped with a
single setting.

```mermaid
flowchart TB
  subgraph Browser["🖥️  Frontend — React + TypeScript + Vite + Tailwind"]
    Dash["Dashboard<br/>(cards, search, sort, filter)"]
    WS["Assignment Workspace<br/>Overview · Coach · Checklist · Draft Review<br/>Revision · Grade Planner · Rubric · Files"]
    Pages["Parser · Writing · Analytics · Profile · AI"]
    Bell["🔔 Notification bell"]
  end

  subgraph Server["⚙️  Backend — Node + Express + TypeScript"]
    Routes["API routes (/api/...)"]
    subgraph Modules["Feature modules"]
      direction LR
      A["assignment"]
      P["parser (NLP)"]
      R["rubric + checklist"]
      C["coach"]
      V["review + revision"]
      W["writingProfile"]
      N["analytics"]
      F["files"]
      T["notifications ⏰ cron"]
    end
    AI["🧠 AI Service Layer<br/>MockProvider ⇄ AnthropicProvider"]
  end

  DB[("🗄️ SQLite database<br/>via Prisma ORM")]
  Claude["Claude API"]

  Browser -->|"fetch /api"| Routes
  Routes --> Modules
  Modules --> DB
  C --> AI
  V --> AI
  AI -.->|"@anthropic-ai/sdk"| Claude
```

### The AI Service Layer (the key design idea)

Nothing in the app talks to Claude directly. Every AI feature calls one
**interface** (`AiProvider`), and a factory chooses which implementation to use
based on the `AI_PROVIDER` setting:

```mermaid
flowchart LR
  Feature["Coach / Review / Revision"] --> Iface["AiProvider interface<br/>generate(prompt)"]
  Iface --> Mock["MockProvider<br/>(free, offline)"]
  Iface --> Anthropic["AnthropicProvider<br/>(real Claude)"]
  Factory["AI_PROVIDER in .env"] -. selects .-> Iface
```

Because both providers share the same shape, the whole app runs **for free in
Mock mode**, and flipping one setting turns on **real Claude** — no other code
changes. (Several features also run a rule-based engine locally, so they work and
stay useful even without any AI key.)

---

## 📁 Folder Structure

```
ai-study-dashboard/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma        # database blueprint (all tables)
│   │   └── migrations/          # versioned database changes
│   ├── src/
│   │   ├── index.ts             # Express server entry point
│   │   ├── db.ts                # shared Prisma client
│   │   ├── ai/                  # ★ the AI Service Layer
│   │   │   ├── types.ts         #   the AiProvider interface
│   │   │   ├── mockProvider.ts  #   free offline provider
│   │   │   ├── anthropicProvider.ts # real Claude provider
│   │   │   └── index.ts         #   factory (picks the provider)
│   │   └── modules/             # ★ one folder per feature
│   │       ├── profile/         #   student profile
│   │       ├── assignment/      #   assignment CRUD
│   │       ├── parser/          #   NLP instruction parser
│   │       ├── rubric/          #   rubric → checklist engine
│   │       ├── checklist/       #   checklist storage
│   │       ├── files/           #   uploads + text extraction
│   │       ├── coach/           #   AI study coach
│   │       ├── review/          #   draft review
│   │       ├── revision/        #   revision coach
│   │       ├── writingProfile/  #   writing-style analysis
│   │       ├── analytics/       #   chart data pipeline
│   │       └── notifications/   #   reminders + cron scheduler
│   └── .env                     # private settings (NOT committed)
├── frontend/
│   └── src/
│       ├── App.tsx              # app shell: header, nav, routes
│       ├── pages/               # Dashboard, Workspace, Parser, Writing, Analytics, Profile, AI
│       ├── components/          # cards, modal, tabs, notification bell
│       └── lib/                 # api helper, date helpers, shared types
├── package.json                # root scripts (run both servers at once)
└── README.md
```

---

## ▶️ Installation & Running

**Requirements:** Node.js 18+ and npm.

```bash
# 1. Install everything (first time only)
npm run install:all

# 2. Set up the database (first time only)
cd backend && npx prisma migrate dev && cd ..

# 3. Start both servers at once
npm run dev
```

Then open:
- Frontend: <http://localhost:5173>
- Backend health check: <http://localhost:4000/api/health>

> Prefer two terminals? Run `cd backend && npm run dev` and
> `cd frontend && npm run dev` separately.

**Keyboard shortcuts on the dashboard:** `n` = new assignment · `/` = focus
search · `Esc` = close a popup.

---

## 🔐 Environment Variables

Copy `backend/.env.example` to `backend/.env` and adjust as needed.

| Variable | Meaning |
|----------|---------|
| `PORT` | Backend port (default 4000) |
| `DATABASE_URL` | SQLite file location (`file:./dev.db`) |
| `AI_PROVIDER` | `mock` (free, no key) or `anthropic` (real Claude) |
| `ANTHROPIC_API_KEY` | Your Claude API key (only needed for `anthropic`) |
| `ANTHROPIC_MODEL` | Which Claude model to use (e.g. `claude-sonnet-5`) |

### Turning on real Claude AI

1. Get an API key from <https://console.anthropic.com> (needs a paid account).
2. In `backend/.env` set `AI_PROVIDER=anthropic` and paste your key into
   `ANTHROPIC_API_KEY`.
3. Restart the backend. Everything AI-powered now uses real Claude — **no other
   changes needed**, thanks to the AI Service Layer.

---

## 🗄️ Database (Prisma + SQLite)

The database is a single file (`backend/prisma/dev.db`). Tables:

| Table | What it stores |
|-------|----------------|
| `StudentProfile` | The student's name, age, grade, learning level, explanation styles |
| `Assignment` | The central table — title, subject, teacher, type, due date, grades, status, etc. |
| `ChecklistItem` | To-do / rubric items for an assignment (one-to-many) |
| `File` | Uploaded files + their extracted text (one-to-many) |
| `Notification` | Due-date reminders (one-to-many) |
| `WritingSample` / `WritingProfile` | The student's writing samples + computed style |

Handy commands (run in `backend/`):

```bash
npx prisma studio        # open a visual database browser
npx prisma migrate dev   # apply schema changes
```

---

## 🔌 Optional Import Connectors (Future)

The app is designed to work **100% without** any external service. A future phase
can add optional connectors to import assignments from **Google Classroom, Gmail,
Canvas, or Schoology** using their official APIs. Google API setup (creating a
project, enabling the Classroom API, and configuring OAuth credentials in the
Google Cloud Console) would be documented here as a step-by-step guide.

---

## 🚀 Future Improvements

- Optional import connectors (Google Classroom, Gmail, Canvas, Schoology)
- OCR so text can be read from **images** of assignments
- User accounts / authentication for multiple students
- Actual time tracking (vs. estimated) for richer analytics
- Push / email notifications in addition to in-app reminders

---

## 🧭 Design Principles

- **Modular architecture** — every feature is its own folder; the AI is behind
  one swappable interface.
- **Works for free** — rule-based engines (parser, rubric, coach, review, writing
  analysis) run offline; real Claude is an upgrade, not a requirement.
- **Coaches, never cheats** — the app reviews and guides the student's work. It
  never writes or rewrites assignments for them.
- **Clean code** — TypeScript everywhere, Zod validation on every input,
  reusable components, and heavy comments explaining each part.

---

*Built one feature at a time, testing each step before moving on.*
