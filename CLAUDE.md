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
- **ListToolbar**: pass `resultCount` and `resultLabel` props to show "N profiles" count aligned right.
- **Status colors**: `#52c41a` active/success, `#ff4d4f` error/failed, `#fa8c16` warning/pending, `#1890ff` info, `#722ed1` purple, `#13c2c2` cyan.
- **After mutations**: always `invalidateQueries` for both the affected resource list AND `["dashboard"]` so stats stay live.
- **Descriptions label width**: always set `labelStyle={{ width: 150 }}` on `<Descriptions bordered>` so label columns are consistent across sections regardless of content length.
- **Modal creation flows**: use `destroyOnClose` and `maskClosable={false}`. If the modal creates a backend record on step 1, the Cancel/X handler must DELETE that record before closing (see `ProfileNewModal.tsx`).
- **Job tables**: use `<JobsTableWithDrawer>` (from `components/ui/`) whenever displaying a list of jobs — it bundles the table, drawer detail view, and pagination in one component.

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
- After deploy: `bundle exec whenever --update-crontab production`
- To clear crontab: `bundle exec whenever --clear-crontab production`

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
| `app/javascript/components/ui/` | Generic primitives (ListToolbar, JobsTableWithDrawer, TableEmptyState, etc.) |
| `app/javascript/lib/` | Shared utilities (axios, queryClient, auth, skills) |
| `app/javascript/data/` | Static JSON data files (skills.json — single source of truth) |
| `app/services/` | Ruby service objects |
| `docs/AI_PROMPTS/` | Bedrock prompt markdown files |
