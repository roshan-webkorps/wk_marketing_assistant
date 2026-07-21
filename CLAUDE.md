# CLAUDE.md — WK Marketing Assistant

Guidelines for Claude Code working in this repository.

## Running the App

Always use `mise exec ruby@3.4.8 --` to prefix Ruby/Rails commands:

```bash
mise exec ruby@3.4.8 -- bin/rails ...
mise exec ruby@3.4.8 -- bundle exec ...
```

Start dev server with `bin/dev` (runs Rails + esbuild + Tailwind in parallel).

## Stack Decisions (Do Not Change Without Discussion)

- **No Vite** — bundler is esbuild via `jsbundling-rails`. Entry point: `app/javascript/application.tsx`.
- **No importmap, no Turbo, no Stimulus** — pure React SPA mounted at `#react-app`.
- **No Sidekiq, no Redis, no Solid Queue/Cache/Cable** — Active Job uses `:async` adapter. `config/recurring.yml` is unused (it is Solid Queue-specific).
- **No JWT** — auth is Rails session-based (`session[:user_id]`). CSRF token sent via `X-CSRF-Token` header from `<meta name="csrf-token">`.
- **No yarn** — use `npm install` / `npm run ...`.
- **Propshaft** not Sprockets.

## Frontend Conventions

- **UI library**: Ant Design 6 (`antd`) + Tailwind CSS 4. Match design tokens: sidebar `#002b5e`, primary `#1890ff`.
- **HTTP**: single Axios instance at `app/javascript/lib/axios.ts`. Always import `api` from there — never create a second instance.
- **Server state**: TanStack React Query v5. Use `useQuery` / `useMutation`. QueryClient is at `app/javascript/lib/queryClient.ts`.
- **Routing**: React Router v7 (`react-router-dom`). All routes declared in `App.tsx`. Protected routes wrapped in `<ProtectedRoute>`.
- **TypeScript**: strict mode. No `any`. Run `npm run type-check` before declaring TS work done.
- **tsconfig**: `baseUrl` is removed in this TS version — do not add it back. `skipLibCheck: true` is required because `@rc-component` types (Ant Design internals) have internal inconsistencies. `resolveJsonModule: true` is set to allow importing `*.json` data files.
- **Icons**: `@ant-design/icons`. `BriefcaseOutlined` does NOT exist in this version — use `ProjectOutlined` for jobs.

## Skills List — Single Source of Truth

The canonical skill/keyword list lives in **`app/javascript/data/skills.json`** — one place, used by both sides:

- **Frontend** (`lib/skills.ts`): imports the JSON directly; exports `SKILLS`, `Skill` type, and `SKILL_OPTIONS` for Ant Design selects.
- **Backend** (`app/services/job_boards/config.rb`): `JSON.parse(File.read(Rails.root.join("app/javascript/data/skills.json")))`.

**To add or rename a skill: edit only `skills.json`.** Do not duplicate the list anywhere else.

## UI Design Patterns (inspired by wk_catalyst)

- **KPI cards**: colored stat with `fontSize: 20+, fontWeight: 700`, small uppercase label above, tinted icon box using `${color}18` background. Use `hoverable` + `onClick` for navigation.
- **Section titles in KPI**: `fontSize: 12, fontWeight: 600, textTransform: uppercase, letterSpacing: 0.05em, color: #888`.
- **Standard spacing**: 8 / 12 / 16 / 24px. Never invent other values.
- **Two-column forms**: use `display: grid, gridTemplateColumns: 1fr 1fr, gap: 0 24px` inside a Form with `layout="vertical"`.
- **Detail pages**: split into named `<Card>` sections (Overview, Skills, Work History, etc.). Each card has its own Edit/Save/Cancel in the card `extra` prop — do not use a single "edit everything" toggle.
- **Tables**: always `size="small"`. Provide a `locale.emptyText` with `<TableEmptyState>` that includes a CTA button when the list is empty.
- **ListToolbar**: pass `resultCount` and `resultLabel` props to show "N profiles" count aligned right. Pass `actions` prop for buttons that should appear inline with the search bar (e.g. "New Profile").
- **Status colors**: `#52c41a` active/success, `#ff4d4f` error/failed, `#fa8c16` warning/pending, `#1890ff` info, `#722ed1` purple, `#13c2c2` cyan.
- **After mutations**: always `invalidateQueries` for both the affected resource list AND `["dashboard"]` so stats stay live.
- **Descriptions label width**: always set `labelStyle={{ width: 150 }}` on `<Descriptions bordered>` so label columns are consistent across sections regardless of content length.
- **Modal creation flows**: use `destroyOnClose` and `maskClosable={false}`. If the modal creates a backend record on step 1, the Cancel/X handler must DELETE that record before closing (see `ProfileNewModal.tsx`).
- **Job tables**: use `<JobsTableWithDrawer>` (from `components/ui/`) whenever displaying a list of jobs — it bundles the table, drawer detail view, and pagination in one component.
- **Application tables**: use `<ApplicationsTable>` (from `components/ui/`) whenever displaying a list of applications. Pass `hideProfileColumn` when the profile context is already known (e.g. on the profile detail page). Pass `fromPath` and `fromTab` so the Back button in `ApplicationDetail` returns to the correct page and tab.
- **Status change UX**: use `<Dropdown>` with a "Move to ▾" button showing valid transitions as menu items — not a `<Select>` field in the header. Keep `<StatusTag>` visible inline next to the record name at all times.
- **Tab state preservation**: when navigating from a tab to a detail page, pass `state={{ from: path, tab: tabKey }}` on the link. In `ApplicationDetail`, read both and pass them back via `navigate(backPath, { state: { tab: backTab } })` so the parent tab is restored on Back.

## Backend Conventions

- All controllers return JSON. No server-rendered HTML except `pages#index` (the React shell).
- `require_authentication` is on by default in `ApplicationController`. Skip explicitly with `skip_before_action`.
- `PagesController` always skips auth — it serves the React HTML shell.
- Keep controllers thin. Business logic goes in service objects under `app/services/`.

## AI / Bedrock

- All prompt text lives in `docs/AI_PROMPTS/*.md`. **Never hardcode prompts in Ruby.**
- Load prompts with `File.read(Rails.root.join("docs/AI_PROMPTS/filename.md"))`.
- Replace `{{placeholder}}` tokens before passing to `BedrockClient.call`.
- `BedrockClient` is a plain Ruby class — no ActiveRecord. Call with `BedrockClient.call(prompt:, system:, max_tokens:)`.

## Environment Variables

- `.env` is loaded by `dotenv-rails` in dev.
- **Never set `DATABASE_URL=` to an empty string** — Rails will fail with "Database URL cannot be empty". Comment it out or omit it entirely; dev uses `config/database.yml`.
- `SECRET_KEY_BASE` must be set even in dev (any non-empty string works).

## Scheduling

Cron scheduling uses the `whenever` gem — **not** `recurring.yml` (Solid Queue) and not Sidekiq.

- Schedule is defined in `config/schedule.rb`.
- Cron output goes to `log/cron.log`.

**After every deploy, SSH into the server and run:**
```bash
cd /home/server/SERVERS/wk_marketing_assistant
bundle exec whenever --update-crontab wk_marketing_assistant --set environment=development
```

**To verify the entries are registered:**
```bash
crontab -l
```

**To tail cron output:**
```bash
tail -f /home/server/SERVERS/wk_marketing_assistant/log/cron.log
```

**To clear the crontab:**
```bash
bundle exec whenever --clear-crontab wk_marketing_assistant
```

## Job Board Configuration

All shared settings for job imports live in **`app/services/job_boards/config.rb`** (`JobBoards::Config`):

| Constant | Purpose |
|----------|---------|
| `KEYWORDS` | Loaded from `app/javascript/data/skills.json` at boot |
| `REMOTE_ONLY` | Filter to remote positions only |
| `PROVIDERS` | List of active provider class name strings |
| `DAYS_LOOKBACK`, `MAX_PAGES`, `RESULTS_PER_PAGE` | Pagination/fetch limits |
| `DEV_MAX_JOBS` | Hard cap per run in development (nil in production) |

**To add a new job board**: create `app/services/job_providers/your_provider.rb` (extend `BaseProvider`) and add the class name string to `JobBoards::Config::PROVIDERS`. No other file needs changing.

## How Job Import Works

**Fetch cadence:** Cron fires `rails jobs:import_all` every 4 hours → `ImportAllJobsJob` → iterates every provider in `PROVIDERS`.

**What is fetched:** Each provider searches for all 20 `KEYWORDS`, remote-only. Dice supports `posted_date: "SEVEN"` (last 7 days) as the closest option — there is no 14-day filter in the API. Rough upper bound: 20 keywords × 50 results = 1,000 raw records per provider per run (far fewer in practice due to overlap).

**Dice MCP:** Real endpoint is `https://mcp.dice.com/mcp` (not `/dice`). Responds with SSE (`text/event-stream`). Tool call returns `content[0].text` → JSON → `data[]` array. Parameters: `keyword`, `workplace_types: ["Remote"]`, `jobs_per_page`, `page_number`, `posted_date`.

**Deduplication / upsert:** `JobImporter` matches on `source + external_id`. Three outcomes:
- **New** → inserted, `last_synced_at` set to now
- **Changed** (title, company, location, description, apply_url, employment_type, remote_type differ) → updated, `last_synced_at` set to now
- **Unchanged** → only `last_synced_at` touched (cheap, no callbacks)

Running the import twice in a row is safe — no duplicates are created.

**Expiry:** A job's `status` flips from `active` → `expired` (never deleted) once daily at midnight via `CleanupExpiredJobsJob`, in two cases:
1. **Stale** — `last_synced_at` hasn't been updated in 30+ days (job was likely taken down on the source board)
2. **Explicit** — `expires_at` is set and is now in the past

## Job Matching

`JobMatching::JobMatcher` is a pure Ruby service (no Bedrock). It scores every active job against a profile by skill overlap:

- `match_score` = `(matched_skills / job_skills) * 100`, rounded to integer
- Jobs with zero skill overlap are excluded entirely
- Returns top 50 results sorted by score descending

Results are cached per profile for 1 hour via `Rails.cache`. The cache is invalidated on `profile.update`.

The `matched_jobs` endpoint (`GET /profiles/:id/matched_jobs`) supports `?q=`, `?search_field=`, `?employment_type=`, `?remote_type=`, and `?page=` filters applied post-scoring.

`<MatchScore score={n} reasons={[...]} />` renders a coloured badge (Strong ≥70%, Partial 40–69%, Low <40%) with a tooltip listing the matched skills.

## Job Enrichment (Full Description Fetching)

**Problem:** The Dice MCP `search_jobs` tool returns a `summary` field hard-truncated at 500 characters — a Dice API limitation. The MCP exposes only one tool (`search_jobs`); there is no `get_job_details` tool. 500 chars is not enough context to generate a tailored resume.

**Solution:** The Dice job detail page (`apply_url` — already stored for every job) embeds a `schema.org` `JobPosting` `application/ld+json` block containing the full HTML description. Confirmed working on all jobs tested: descriptions range from ~2,000 to 6,500 chars. URL pattern is always `https://www.dice.com/job-detail/{guid}?...`.

**`JobEnricher` service** (`app/services/job_enricher.rb`):
- Fetches the `apply_url` via plain Net::HTTP (no extra gems)
- Extracts the `<script type="application/ld+json">` block, parses JSON, reads `data["description"]`
- Strips HTML with `gsub(/<[^>]+>/, " ")` then `CGI.unescapeHTML` for entities, then collapses whitespace
- Saves result to `job.full_description` (a text column added in Phase 5 migration)
- No-ops if `full_description` is already set (the column acts as a permanent cache)
- Retries up to 3 times with exponential backoff (1s, 2s) on network errors
- **Never falls back to the truncated summary** — raises `JobEnricher::EnrichmentError` on all failures so the caller can surface a clear error to the UI

**When enrichment runs:**
1. **Job drawer open** — `GET /jobs/:id.json` triggers enrichment if `full_description` is nil (inline, fast enough at ~300ms)
2. **Document generation** — `GenerateResumeJob` and `GenerateCoverLetterJob` call `JobEnricher.new(job).call` before invoking Bedrock; generation fails fast with a clear error if enrichment fails

**HTML entity decoding:** Use `CGI.unescapeHTML` (stdlib, no gem needed) — handles `&amp;`, `&lt;`, `&#8226;`, etc. cleanly. The broken one-liner from the exploration script used a raw regex block and should not be used in production code.

**Is the full description enough to tailor a resume?** Yes. The schema.org block contains structured sections (Key Responsibilities, Required Qualifications, Preferred Qualifications, tech stack mentions) which — combined with the profile's `skills`, `work_history`, `experience_years`, and `certifications` — gives Bedrock all the signal it needs to produce a tailored, ATS-optimised document.

## Document Generation (Phase 5 — Complete)

Gems: `caracal` (.docx) + `prawn` + `prawn-table` (.pdf).

**Services:**
- `ResumeGeneration::ResumeGenerator` — loads `docs/AI_PROMPTS/generate_resume.md`, interpolates profile + job data, calls `BedrockClient`, parses structured JSON response, builds `.docx` with `caracal`, converts to `.pdf` with `prawn`. Returns `{ docx: StringIO, pdf: StringIO }`.
- `CoverLetterGeneration::CoverLetterGenerator` — same pattern; returns `{ docx:, pdf: }`.

**Jobs:** `GenerateResumeJob` and `GenerateCoverLetterJob` — both call `JobEnricher` first (fail fast if enrichment fails), then call the generator, attach files to `JobApplication` via Active Storage, set `resume_generation_status` / `cover_letter_generation_status` to `completed` or `failed`. On resume `completed`: auto-advances application status `saved → resume_generated` via `advance_status_if_ready` (only if `cover_letter` is not pending this check).

**Endpoints:** Separate `POST /applications/:id/generate_resume` and `POST /applications/:id/generate_cover_letter` (not a combined endpoint — allows independent status tracking and individual retries). Download: `GET /applications/:id/download/:doc` where `:doc` is `resume_docx`, `resume_pdf`, `cover_letter_docx`, or `cover_letter_pdf`.

**UI:** `ApplicationDetail` shows Resume and Cover Letter as two independent rows in the Documents card — each has its own Generate/Retry button, `<Spin>` while processing, and DOCX + PDF download buttons when complete. Polls every 3 seconds while any status is `processing`.

## Application Tracking (Phase 6 — Complete)

> All phases 1–7 are complete. The app is deployed on an on-prem server (see Deployment section).

`JobApplication` model (`table: applications`):
- Status machine: `saved → resume_generated → applied → interview → offer/rejected → closed`
- `transition_to!(new_status, changed_by:, note: nil)` — validates against `VALID_TRANSITIONS`, creates `ApplicationStatusLog`, updates status in a single transaction
- `unique index on (profile_id, job_id)` — one application per profile+job pair
- Separate `resume_generation_status` / `cover_letter_generation_status` columns (nil / processing / completed / failed)
- `as_json` includes: profile summary, job summary (with `source`), documents hash (signed download URLs), status_logs array

**Key pages:**
- `pages/ApplicationsList.tsx` — uses `<ApplicationsTable>` shared component
- `pages/ApplicationDetail.tsx` — status tag inline next to profile name; "Move to ▾" `<Dropdown>` for transitions; Delete with `<Popconfirm>`; Documents card; Notes card with edit/delete; Status History `<Timeline>`
- `pages/ProfileDetail.tsx` — "Job Applications" tab uses `<ApplicationsTable hideProfileColumn fromPath=... fromTab="applications">` so Back correctly restores the tab

## Polish & Hardening (Phase 7 — Complete)

**Global error handling** (`app/controllers/application_controller.rb`):
- `ActiveRecord::RecordNotFound` → 404 JSON
- `ActiveRecord::RecordInvalid` → 422 with `errors` array
- `StandardError` → 500 with backtrace logged to Rails logger, generic message to client

**BedrockClient** (`app/services/bedrock_client.rb`):
- HTTP timeouts: `http_read_timeout: 60`, `http_open_timeout: 10`
- SDK retries disabled (`max_attempts: 1`); instead wraps `invoke` in a begin/rescue/retry
- Retries once on `Seahorse::Client::NetworkingError`, raises `BedrockClient::TimeoutError` on second failure
- `invoke` is a `private_class_method` — call only via `BedrockClient.call(...)`

**Frontend resilience:**
- `<ErrorBoundary>` (class component) wraps the entire app in `App.tsx` — catches uncaught JS errors, shows a "Something went wrong" screen with a dashboard link
- Loading `<Skeleton active paragraph={{ rows: 8 }}>` shown on first load of `ProfilesList`, `JobsList`, `ApplicationsList` (when `isLoading && !data`)
- `document.title` set via `useEffect` on every page

**Performance indexes** (`db/migrate/20260717100000_add_performance_indexes.rb`):
- `applications(status)` — dashboard badge query runs every 60s
- `applications(created_at)` — default list sort
- `jobs(status, posted_at)` — composite: main list filter + sort in one index scan
- `jobs(status, source)` — dashboard `group(:source).count` + source filter
- `jobs(last_synced_at)` — cleanup job stale-detection query
- `jobs(expires_at)` partial (WHERE NOT NULL) — cleanup job expiry query

## Deployment

**No Docker/Kamal** — the server is bare-metal (on-prem). `RAILS_ENV` is kept as `development` on the server.

**Server path:** `/home/server/SERVERS/wk_marketing_assistant`

**Deploy steps (done manually over SSH):**
1. `ssh` into the server
2. `cd /home/server/SERVERS/wk_marketing_assistant && git pull`
3. Run `./STARTSERVER.sh` (located in the server home directory, not in the repo)

**What STARTSERVER.sh does:**
- Kills the existing `screen` session named `wk_marketing_assistant`
- Deletes the stale PID file at `tmp/pids/server.pid`
- Runs `bundle install`, `rails db:migrate`, `rails assets:precompile`
- Starts Rails in a detached `screen` session: `rails s -b 0.0.0.0 -p 9006`

**Note:** `mise` is a local dev tool — the server has Ruby in `PATH` directly. Do not prefix commands with `mise exec ruby@3.4.8 --` when writing instructions intended for the server.

**After deploying, re-activate the cron** (see Scheduling section below).

## Build Commands

```bash
npm run build          # one-shot JS build
npm run build:css      # one-shot CSS build
npm run type-check     # TypeScript check (no emit)
```

## Database

```bash
mise exec ruby@3.4.8 -- bin/rails db:create
mise exec ruby@3.4.8 -- bin/rails db:migrate
mise exec ruby@3.4.8 -- bin/rails db:seed
```

Seeds create `admin@webkorps.com` and `marketer@webkorps.com`, both with password `Password123!`.

## What Belongs Where

| Where | What |
|-------|------|
| `app/javascript/pages/` | Route-level components |
| `app/javascript/components/` | Reusable React components |
| `app/javascript/components/ui/` | Generic primitives (ListToolbar, JobsTableWithDrawer, ApplicationsTable, TableEmptyState, etc.) |
| `app/javascript/lib/` | Shared utilities (axios, queryClient, auth, skills) |
| `app/javascript/data/` | Static JSON data files (skills.json — single source of truth) |
| `app/services/` | Ruby service objects |
| `docs/AI_PROMPTS/` | Bedrock prompt markdown files |
