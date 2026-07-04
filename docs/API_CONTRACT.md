# API Contract

Base URL (dev): `http://localhost:8000/api`

Authentication: DRF TokenAuthentication. Authenticated requests send
`Authorization: Token <token>`.

All request/response bodies are JSON.

## Auth

### POST /api/auth/signup/
Create an account and log in.
- Request: `{"email": "a@b.com", "password": "secret123"}`
- 201: `{"token": "<40-char-token>", "user": {"id": 1, "email": "a@b.com"}}`
- 400: `{"email": ["user with this email already exists."]}` or password validation errors.
  Passwords are validated with Django's built-in validators (min length 8, etc.).

### POST /api/auth/login/
- Request: `{"email": "a@b.com", "password": "secret123"}`
- 200: `{"token": "<token>", "user": {"id": 1, "email": "a@b.com"}}`
- 400: `{"non_field_errors": ["Unable to log in with provided credentials."]}`

### POST /api/auth/logout/
Auth required. Deletes the server-side token.
- 204 No Content.

### GET /api/auth/me/
Auth required.
- 200: `{"id": 1, "email": "a@b.com"}`

## Notes

All endpoints require auth. Users only ever see/affect their own notes.
A request for another user's note returns 404 (not 403).

Note object:
```json
{
  "id": 7,
  "title": "Grocery List",
  "body": "- Milk\n- Eggs",
  "category": 1,
  "category_name": "Random Thoughts",
  "category_color": "rgb(239,156,102)",
  "position": 0,
  "created_at": "2026-07-02T10:00:00Z",
  "updated_at": "2026-07-02T10:05:00Z"
}
```

- `title`: string, may be blank, max 255.
- `body`: string, may be blank.
- `category`: id of one of the current user's categories (writable). A category
  id that isn't yours → 400. Defaults to the user's default category if omitted.
- `category_name`, `category_color`: read-only, denormalized from the linked
  category so the client can render without a second lookup.
- `position`: read-only integer, the manual drag order (lower comes first).
  Set via the reorder endpoint; new notes are placed on top.

### GET /api/notes/
List the current user's notes in manual order (`position`, then `-created_at`).
New notes appear first until reordered. No pagination. Optional filter:
`?category=<id>`.
- 200: `[Note, ...]`

### POST /api/notes/
- Request: `{"title": "...", "body": "...", "category": <id>}` (all optional;
  category falls back to the user's default category if omitted)
- 201: Note

### GET /api/notes/{id}/ → 200: Note
### PATCH /api/notes/{id}/ → 200: Note (partial update)
Also used to move a note to another category: `{"category": <id>}`.
### DELETE /api/notes/{id}/ → 204

### POST /api/notes/reorder/
Persist a new manual order. Send the full list of note ids in the desired order;
positions are reassigned `0..n`. Ids that aren't yours are ignored; owned ids the
client omits are appended after the listed ones.
- Request: `{"order": [7, 3, 1, ...]}`
- 204 No Content. 400 if `order` is not a list.

## Categories

All endpoints require auth and are owner-scoped (another user's category → 404).
Every new account is seeded with four categories — **Random Thoughts** (the
default), **School**, **Personal**, **Drama** — matching the design.

Category object:
```json
{ "id": 1, "name": "Random Thoughts", "color": "rgb(239,156,102)", "is_default": true }
```

- `name`: 1–50 chars, unique per user (case-insensitive).
- `color`: `#rrggbb` or `rgb(r,g,b)`.
- `is_default`: read-only. Exactly one category per user is the default.

### GET /api/categories/ → 200: `[Category, ...]` (oldest first)
### POST /api/categories/
- Request: `{"name": "Work", "color": "rgb(130,160,200)"}`
- 201: Category. 400 on duplicate name, blank name, or malformed color.
### PATCH /api/categories/{id}/ → 200: Category (rename / recolor)
### DELETE /api/categories/{id}/
- 204. The category's notes are reassigned to the user's default category.
- 400 if it is the default category (`{"detail": "You can't delete your default category."}`).

## CORS
`http://localhost:3000` is allowed (django-cors-headers).
