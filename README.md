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

Tests: `uv run python manage.py test` (backend) and `npm test` (frontend,
Vitest). Also `npm run lint` and `npm run build`.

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
- **CSS Modules + design-token custom properties**, no UI library: the look
  (inset ring borders, category fills, multi-column masonry) is specific enough
  that a component library would fight it.

## Repo layout

```
backend/    Django + DRF API (accounts, notes)
frontend/   Next.js 15 app (App Router, TypeScript, CSS Modules)
docs/       API contract and design spec
```
