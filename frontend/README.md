# Notes App — Frontend

Next.js (App Router, TypeScript, CSS Modules) frontend for the notes app.

## Setup

```bash
npm install
cp .env.local.example .env.local   # optional; defaults to http://localhost:8000
npm run dev                        # http://localhost:3000
```

`NEXT_PUBLIC_API_URL` points at the Django backend (no trailing slash).

- `npm test` — Vitest + Testing Library unit tests
- `npm run lint` — ESLint
- `npm run build` — production build
