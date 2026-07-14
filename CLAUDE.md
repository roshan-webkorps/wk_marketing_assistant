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
- **No Sidekiq, no Redis, no Solid Queue/Cache/Cable** — Active Job uses `:async` adapter.
- **No JWT** — auth is Rails session-based (`session[:user_id]`). CSRF token sent via `X-CSRF-Token` header from `<meta name="csrf-token">`.
- **No yarn** — use `npm install` / `npm run ...`.
- **Propshaft** not Sprockets.

## Frontend Conventions

- **UI library**: Ant Design 6 (`antd`) + Tailwind CSS 4. Match design tokens: sidebar `#002b5e`, primary `#1890ff`.
- **HTTP**: single Axios instance at `app/javascript/lib/axios.ts`. Always import `api` from there — never create a second instance.
- **Server state**: TanStack React Query v5. Use `useQuery` / `useMutation`. QueryClient is at `app/javascript/lib/queryClient.ts`.
- **Routing**: React Router v7 (`react-router-dom`). All routes declared in `App.tsx`. Protected routes wrapped in `<ProtectedRoute>`.
- **TypeScript**: strict mode. No `any`. Run `npm run type-check` before declaring TS work done.
- **tsconfig**: `baseUrl` is removed in this TS version — do not add it back. `skipLibCheck: true` is required because `@rc-component` types (Ant Design internals) have internal inconsistencies.
- **Icons**: `@ant-design/icons`. `BriefcaseOutlined` does NOT exist in this version — use `ProjectOutlined` for jobs.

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
| `app/javascript/components/ui/` | Generic primitives (PageHeader, ListToolbar, etc.) |
| `app/javascript/lib/` | Shared utilities (axios, queryClient, auth) |
| `app/services/` | Ruby service objects |
| `docs/AI_PROMPTS/` | Bedrock prompt markdown files |
