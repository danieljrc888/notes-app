# Notes App

A cozy little notes app — Django REST backend, Next.js frontend.

## Features

- Email + password signup/login (token auth), with playful copy
  ("Yay, You're Back!" / "Yay, New Friend!").
- Notes CRUD scoped to the logged-in user.
- User-managed categories: create, rename, recolor (from a warm preset palette),
  and delete them from the sidebar. Every account starts with four seeded
  defaults; deleting a category reassigns its notes to the default one. The
  sidebar lists categories with live counts and filtering happens client-side.
- Masonry grid (CSS multi-columns), friendly dates ("today", "yesterday",
  "July 16"), and `- ` lines rendered as bullet lists.
- Drag-and-drop: reorder notes on the grid — the other cards reflow live to
  preview where the note will land (persisted) — or drop a note onto a sidebar
  category to move it there. A custom drag preview follows the cursor and shrinks
  as it nears the categories.
- Autosaving editor: no save button — edits persist automatically (debounced),
  with a "Saving…" → "Last Edited: …" meta line; new notes are only created once
  you actually write something; closing flushes any pending save; the card
  recolors instantly when you switch category.
- Keyboard-accessible controls (real buttons, focusable cards).

## Running it

Backend (Python 3.13, [uv](https://docs.astral.sh/uv/)):

```bash
cd backend
uv sync
uv run python manage.py migrate
uv run python manage.py seed_demo   # optional: demo@example.com / notes-demo-123 with sample notes
uv run python manage.py runserver 8000
```

Frontend (Node 22):

```bash
cd frontend
npm install
npm run dev   # http://localhost:3000, expects the API at http://localhost:8000
```

Or with Docker (Postgres + gunicorn + a standalone Next build):

```bash
docker compose up --build   # frontend on :3000, API on :8000
```

Tests: `uv run python manage.py test` (backend) and `npm test` (frontend,
Vitest). Also `npm run lint` and `npm run build`.

End-to-end: `npm run test:e2e` (Playwright; starts both dev servers itself and
runs against your local dev database). One-time setup:
`npx playwright install chromium`. Covers the full journey — signup, autosaved
note creation and editing, login round-trip — and drag-and-drop reordering with
persistence across reloads.

## Configuration

The backend reads its settings from environment variables, all optional with
dev-friendly defaults (SQLite, `DEBUG` on, localhost CORS) — see
`backend/.env.example`. Setting `DATABASE_URL` switches to Postgres;
`docker-compose.yml` wires that up, runs migrations on boot, and serves static
files through WhiteNoise with `DEBUG` off.

## Key decisions

- **DRF TokenAuthentication** over JWT: one moving part, server-side revocation
  on logout, and no refresh-token ceremony. The token lives in `localStorage`;
  httpOnly-cookie sessions would be the production hardening.
- **Custom user model with email login** (`USERNAME_FIELD = "email"`, no
  username) — set before the first migration, since retrofitting it later is
  painful.
- **Ownership by queryset**: notes are filtered to `request.user` at the
  queryset level, so foreign notes are indistinguishable from missing ones
  (404, never 403).
- **Categories as an owned model**, seeded per user: a new account gets the four
  design categories (one flagged the default) via a `post_save` signal. Notes FK
  to a category and the API denormalizes `category_name`/`category_color` onto the
  note payload so the grid renders without a second lookup. Deleting a category
  reassigns its notes to the default (the default itself can't be deleted).
- **Client-side filtering** (fetch once, filter in memory) for an instant feel
  at this data size; the API still supports `?category=` for completeness.
- **Manual order via a `position` field**, persisted through a single
  `POST /notes/reorder/` that takes the full id order. All drag-and-drop is
  native HTML5 (no DnD library): the live reorder preview reflows with a
  hand-rolled FLIP transition, and the shrinking drag chip replaces the native
  drag image. Drops onto a category reuse the existing `PATCH`; both apply
  optimistically and reconcile with the server on failure.
- **CSS Modules + design-token custom properties**, no UI library: the look
  (inset ring borders, category fills, multi-column masonry) is specific enough
  that a component library would fight it.

## How it was built

Design-first: the `docs/` folder holds the design spec and API contract, pulled
out of the reference before any code — they kept the backend and frontend honest
with each other. From there:

1. **Backend first** — custom email user model and token auth, then the notes API
   with ownership enforced at the queryset level, then the tests around it.
2. **Frontend against the contract** — Next.js App Router with CSS Modules, built
   to the agreed API shape so the two halves met in the middle.
3. **Then the extras** — user-managed categories (a data migration reshaped the
   old fixed set into an owned model without losing existing notes) and the
   autosaving editor (save-on-close became a debounced, single-flight save loop).

Tests, lint, and a production build gated every step. The suites (33 backend,
37 frontend) sit mostly around the domain logic that's easy to get subtly wrong:
per-user seeding, ownership, delete-reassign, filtering, and the autosave loop.

## AI tooling

Two Anthropic tools did the heavy lifting:

- **Claude Design** turned the provided Figma into a first high-fidelity HTML
  pass — the starting point for the real UI.
- **Claude Code** (Anthropic's CLI) was the pair-programmer for the build itself.

Concretely, Claude Code drove:

- **Scaffolding** the Django/DRF backend and the Next.js frontend from the design
  spec and API contract.
- **Porting the first HTML** into CSS Modules and design tokens — the multi-column
  masonry, inset-ring borders, and category fills.
- **Writing the test suites** and iterating until green.
- **The category migration** — reshaping fixed categories into a per-user owned
  model while preserving existing notes.
- **The autosave rework** — turning save-on-close into the debounced,
  single-flight loop.
- **Review passes** on error handling, auth, and the ownership model.

The loop was tight: propose a change, run tests + lint + build, keep only what
passed.

## Repo layout

```
backend/    Django + DRF API (accounts, notes)
frontend/   Next.js 15 app (App Router, TypeScript, CSS Modules)
docs/       API contract and design spec
```
