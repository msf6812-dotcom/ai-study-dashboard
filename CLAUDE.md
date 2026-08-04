# CLAUDE.md

Guidance for AI assistants working in this repository.

## What this project is

**AI Assignment Dashboard + Study Coach** — a single-student study app. It organizes
assignments, parses messy teacher instructions into structure, builds checklists from
rubrics, coaches the student through the work, reviews drafts, and charts progress.

**Product rule that constrains every AI feature:** the app *coaches and guides, never
does the work for the student*. Prompts explicitly say "never rewrite their work."
Do not add features that write or rewrite a student's assignment for them.

Two programs in one repo:

| | Stack | Port (dev) |
|---|---|---|
| `backend/` | Node + Express + TypeScript (ESM, run with `tsx`), Prisma + SQLite | 4000 |
| `frontend/` | React 19 + Vite + TypeScript + Tailwind v4 | 5173 |

Vite proxies `/api/*` → `http://localhost:4000` (`frontend/vite.config.ts`), so frontend
code always calls relative paths like `/api/health`.

## Commands

Run from the repo root:

```bash
npm run install:all          # install backend + frontend deps
npm run dev                  # both servers concurrently (backend blue, frontend magenta)
npm run dev:backend          # backend only
npm run dev:frontend         # frontend only
```

Backend (`cd backend`):

```bash
npm run dev                  # tsx watch src/index.ts
npm run build                # prisma generate && tsc  → dist/
npm start                    # prisma migrate deploy && node dist/index.js  (production)
npx prisma migrate dev       # apply a schema change + create a migration
npx prisma studio            # visual DB browser
npx prisma generate          # regenerate the typed client (also runs on postinstall)
```

Frontend (`cd frontend`):

```bash
npm run dev                  # vite
npm run build                # tsc -b && vite build   (type errors fail the build)
npm run lint                 # oxlint
npm run preview              # serve the built site
```

**There is no test suite.** Verify changes by running the app. The closest things to
automated checks are `frontend: npm run build` (type-checks) and `npm run lint`. The
backend has no lint script; use `npx tsc --noEmit` in `backend/` to type-check.

## Repository layout

```
backend/
  prisma/schema.prisma        # all tables; migrations/ is versioned, never hand-edit
  src/index.ts                # Express entry: middleware, mounts every router, starts cron
  src/db.ts                   # the single shared PrismaClient (singleton) — always import this
  src/ai/                     # the AI Service Layer
    types.ts                  #   AiProvider interface + GenerateInput
    mockProvider.ts           #   free offline provider
    anthropicProvider.ts      #   real Claude via @anthropic-ai/sdk
    index.ts                  #   getAiProvider() factory (reads AI_PROVIDER)
  src/modules/<feature>/      # one folder per feature: *.routes.ts (+ *.service.ts)
frontend/
  src/main.tsx                # QueryClientProvider + BrowserRouter
  src/App.tsx                 # shell: header, nav, dark-mode toggle, health dot, routes
  src/pages/                  # one file per route
  src/components/             # cards, modal, workspace tabs, notification bell
  src/lib/api.ts              # apiFetch/ApiError + ALL shared frontend types
  src/lib/dates.ts
```

Docs: `README.md` (product/architecture overview), `DEPLOY.md` (Netlify + Render),
`GOOGLE_SETUP.md` (Google Cloud OAuth for the Import page).

> Note: `README.md` still lists the Google/Classroom connectors under "Future". They are
> implemented (`backend/src/modules/connectors/`, `frontend/src/pages/ImportPage.tsx`,
> `GOOGLE_SETUP.md`). Fix that section if you touch the README.

## Backend conventions

**Module shape.** Each feature is a folder under `src/modules/`. `<name>.routes.ts`
exports a named router (`export const assignmentRouter = Router()`), and heavier logic
lives in a sibling `<name>.service.ts`. `src/index.ts` is the only file that knows a
module exists — add a mount line there and nothing else changes.

**ESM import extensions.** The backend is `"type": "module"`. Every relative import must
end in `.js` even though the file is `.ts`:

```ts
import { prisma } from "../../db.js";
import { getCoaching } from "./coach.service.js";
```

Omitting `.js` compiles but fails at runtime.

**Mount paths are inconsistent by design.** Some routers own a prefix
(`/api/assignments`, `/api/writing`, `/api/analytics`, `/api/notifications`,
`/api/connectors`, `/api/profile`, `/api/parser`, `/api/ai`); others are mounted bare at
`/api` because their paths span resources (`checklist`, `files`, `coach`, `review`,
`revision` — e.g. `POST /api/assignments/:id/coach`). Check `src/index.ts:78-92` before
adding a path, or you will shadow an existing route.

**Validation.** Zod on every request body. Define `CreateXSchema` / `UpdateXSchema` (the
update one is usually `.partial()`), and convert failures with the local `zodIssues()`
helper into `{ field, message }[]` so forms can show errors inline:

```ts
const parsed = CreateAssignmentSchema.safeParse(req.body);
if (!parsed.success) {
  return res.status(400).json({ error: "Invalid data", issues: zodIssues(parsed.error) });
}
```

**Response shaping.** Routes never return raw Prisma rows for the main entities — a
`toApiShape()` helper converts `Date` → ISO string / null. Keep it in sync with the
matching type in `frontend/src/lib/api.ts`.

**Error handling.** There is no central error middleware. Each handler wraps its body in
`try/catch`, `console.error`s with the route name, and returns
`res.status(500).json({ error: "<friendly message>" })`. 404s return
`{ error: "... not found" }`.

**Shared option lists** (`ASSIGNMENT_TYPES`, `DIFFICULTIES`, `STATUSES`) are declared in
`assignment.routes.ts` and **duplicated verbatim** in `frontend/src/lib/api.ts`. Change
both together.

## The AI Service Layer

Nothing calls Claude directly. Features call `getAiProvider()` and use the `AiProvider`
interface (`name`, `ready`, `generate({ system, prompt, maxTokens })`). The factory reads
`AI_PROVIDER`; if `anthropic` is selected but no key exists it logs a warning and falls
back to mock so the app never crashes.

**Engine-first escalation — follow this pattern for any new AI feature**
(`coach.service.ts`, `review.service.ts`, `revision.service.ts` all do it):

1. Compute a complete rule-based result locally (`engineX(...)`) — this is the fallback.
2. `if (ai.name !== "anthropic") return engine;` — mock mode uses the engine, no API call.
3. Otherwise prompt Claude with `system` ending in "Reply with ONLY valid JSON", pull the
   JSON out with the local `extractJson()` helper, and **coerce every field** against the
   engine result so a malformed field degrades instead of breaking.
4. Wrap in `try/catch`; on any error log and `return engine`.
5. Tag the result `source: "engine" | "claude"` — the UI shows which produced it.

Prompts are personalized via `getStyleInstruction()` from
`modules/writingProfile/writing.service.ts` (adapts tone to the student's analyzed
writing style) and, for coaching, the `StudentProfile` row.

Purely rule-based, no AI at all: `parser`, `rubric`, `writingProfile`, `analytics`.

The model comes from `ANTHROPIC_MODEL` (default `claude-sonnet-5`). Don't hardcode model
IDs in feature code.

## Database

SQLite via Prisma; the DB is one file at `backend/prisma/dev.db` (gitignored).

- **No enums.** SQLite doesn't support them, so status/type/difficulty are `String`
  columns whose allowed values are enforced by Zod. Add new values in *both* the Zod enum
  and the frontend list.
- **Singleton rows.** `StudentProfile`, `WritingProfile`, and `GoogleAuth` all use
  `@id @default("me")` — one row, looked up by `id: "me"`, usually via `upsert`.
- **No list columns.** `StudentProfile.explanationStyles` is a comma-separated string;
  split/join at the boundary.
- **Cascades.** `ChecklistItem`, `File`, and `Notification` are `onDelete: Cascade` from
  `Assignment`.
- Schema changes go through `npx prisma migrate dev`; commit the generated migration.

## Frontend conventions

- **All server calls go through `apiFetch<T>()`** in `src/lib/api.ts` (JSON in/out,
  throws `ApiError` carrying `issues[]`). File uploads use `uploadFile()` with
  `FormData` — never set `Content-Type` there.
- **`src/lib/api.ts` is the single home for shared types** (`Assignment`, `Coaching`,
  `DraftReview`, `RevisionPlan`, `Analytics`, …). They mirror the backend's
  `toApiShape()` output by hand; update both sides in one change.
- **React Query** for server state (`staleTime: 10_000`, `retry: 1`, set in `main.tsx`).
  Invalidate the relevant query key after mutations rather than refetching manually.
- **Routing** is React Router; pages live in `src/pages/`. Adding a page = a file there +
  a `<Route>` and `<NavLink>` in `App.tsx`. `netlify.toml` already rewrites all paths to
  `index.html` for deep links.
- **Tailwind v4** via `@tailwindcss/vite` (no `tailwind.config.js`). Dark mode is the
  `.dark` class toggled on `<html>` in `App.tsx` and persisted to `localStorage`; every
  new styled element needs its `dark:` variants.
- `tsconfig.app.json` sets `noUnusedLocals` / `noUnusedParameters` — an unused import
  fails `npm run build`.
- `API_BASE` is `import.meta.env.VITE_API_URL ?? ""`; empty in dev (proxy handles it),
  set to the deployed backend URL in production.

## Environment

Copy `backend/.env.example` → `backend/.env`. `.env` files are gitignored (`.env.example`
is not) — never commit real keys.

| Variable | Notes |
|---|---|
| `PORT` | backend port, default 4000 |
| `DATABASE_URL` | `file:./dev.db`, relative to `prisma/` |
| `AI_PROVIDER` | `mock` (default, free, offline) or `anthropic` |
| `ANTHROPIC_API_KEY` | only needed for `anthropic`; missing ⇒ auto-fallback to mock |
| `ANTHROPIC_MODEL` | e.g. `claude-sonnet-5` |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_REDIRECT_URI` | optional, Import page |
| `FRONTEND_URL` | OAuth redirect target; also locks down CORS when it isn't localhost |

The frontend reads `VITE_API_URL` (Netlify env var) in production only.

## Adding a feature — the checklist

1. `backend/prisma/schema.prisma` → `npx prisma migrate dev --name add_x` if data is involved.
2. `backend/src/modules/x/x.routes.ts` (+ `x.service.ts` for logic), following the Zod /
   `toApiShape` / try-catch conventions above.
3. Mount it in `backend/src/index.ts` — watch for path collisions with the bare `/api`
   routers.
4. Add the response type + any option lists to `frontend/src/lib/api.ts`.
5. Build the page or workspace tab; wire it with React Query through `apiFetch`.
6. If it's AI-powered, use the engine-first escalation pattern and set `source`.
7. Run both servers and click through it; run `npm run build` + `npm run lint` in
   `frontend/`.

## Gotchas

- Uploads land in `backend/uploads/` (gitignored), 15 MB cap, field name `file`. PDFs use
  `pdf-parse`, DOCX uses `mammoth`; images/PPTX are stored but not text-extracted (no OCR).
- The reminder cron (`node-cron`) starts inside `app.listen()` in `index.ts` via
  `startScheduler()`. It creates at most one notification per `kind` per assignment
  (`due_3d` / `due_1d` / `due_6h` / `overdue`). `POST /api/notifications/check` triggers a
  run manually for testing.
- On Render's free tier the SQLite file and `uploads/` are ephemeral and reset on redeploy
  — see `DEPLOY.md`.
- Source files carry long banner comments explaining concepts for a beginner audience.
  Match that style: heavy, plain-language comments, no jargon dumps.

## Git

Work happens on feature branches; push with `git push -u origin <branch>`. Do not open a
pull request unless asked.
