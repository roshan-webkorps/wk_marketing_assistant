# WK Marketing Assistant

An AI-powered marketing assistant for Webkorps — manages consultant profiles, job listings, and application tracking with AI-generated resumes and cover letters via AWS Bedrock.

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Rails 8.1.2, Ruby 3.4.8 |
| Database | PostgreSQL 17 |
| Frontend | React 19 + TypeScript, Ant Design 6, Tailwind CSS 4 |
| Bundler | jsbundling-rails + esbuild |
| Asset pipeline | Propshaft |
| Auth | Session-based (bcrypt + `has_secure_password`) |
| AI | AWS Bedrock (Claude Sonnet) |
| Storage | Active Storage → AWS S3 (local disk in dev) |
| Background jobs | Active Job `:async` adapter |

## Prerequisites

- Ruby 3.4.8 (managed via `mise`)
- Node.js 20+ with `npm`
- PostgreSQL 17

## Setup

```bash
# Install Ruby dependencies
mise exec ruby@3.4.8 -- bundle install

# Install JS dependencies
npm install

# Copy env file and fill in values
cp .env.example .env

# Create and seed database
mise exec ruby@3.4.8 -- bin/rails db:create db:migrate db:seed

# Build assets
npm run build
npm run build:css
```

## Development

```bash
bin/dev
```

This runs three processes via `Procfile.dev`:
- `web` — Rails server on port 3000
- `js` — esbuild in watch mode
- `css` — Tailwind CSS in watch mode

## Seed Credentials

| Email | Password | Role |
|-------|----------|------|
| admin@webkorps.com | Password123! | admin |
| marketer@webkorps.com | Password123! | marketer |

## Environment Variables

See `.env.example` for all required variables. Key ones:

| Variable | Purpose |
|----------|---------|
| `AWS_ACCESS_KEY_ID` | AWS credentials for Bedrock + S3 |
| `AWS_SECRET_ACCESS_KEY` | AWS credentials |
| `AWS_REGION` | AWS region (default: `us-east-1`) |
| `AWS_S3_BUCKET` | S3 bucket for Active Storage (production) |
| `BEDROCK_MODEL_ID` | Bedrock model (default: `anthropic.claude-sonnet-4-5`) |

> **Note:** Do not set `DATABASE_URL` in development — the app uses `config/database.yml` instead.

## Project Structure

```
app/
  controllers/        # Rails API controllers
  javascript/
    components/       # Shared React components
      ui/             # Generic UI primitives (PageHeader, ListToolbar, etc.)
    lib/              # axios instance, queryClient, auth helpers
    pages/            # Route-level React components
  models/             # ActiveRecord models
  services/           # Service objects (BedrockClient, etc.)
  views/
    layouts/          # application.html.erb (single HTML shell)
    pages/            # index.html.erb (React mount point)
docs/
  AI_PROMPTS/         # Markdown prompt templates — never hardcode prompts in Ruby
```

## AI Prompts

All Bedrock prompt templates live in `docs/AI_PROMPTS/*.md` and are loaded at runtime. Use `{{placeholder}}` syntax for dynamic values. Never hardcode prompt text in Ruby files.

## Routes

| Method | Path | Description |
|--------|------|-------------|
| POST | `/login` | Create session |
| DELETE | `/logout` | Destroy session |
| GET | `/me` | Current user info |
| GET | `*` | React app (all other HTML routes) |

## TypeScript

```bash
npm run type-check   # Run tsc --noEmit
```
