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
  "category": "Random Thoughts",
  "created_at": "2026-07-02T10:00:00Z",
  "updated_at": "2026-07-02T10:05:00Z"
}
```

- `title`: string, may be blank, max 255.
- `body`: string, may be blank.
- `category`: one of exactly `"Random Thoughts" | "School" | "Personal" | "Drama"`.
  Invalid values → 400.

### GET /api/notes/
List the current user's notes, newest first (`-created_at`). No pagination.
Optional filter: `?category=School` (exact match).
- 200: `[Note, ...]`

### POST /api/notes/
- Request: `{"title": "...", "body": "...", "category": "School"}` (all optional
  except category defaults to "Random Thoughts" if omitted)
- 201: Note

### GET /api/notes/{id}/ → 200: Note
### PATCH /api/notes/{id}/ → 200: Note (partial update)
### DELETE /api/notes/{id}/ → 204

## CORS
`http://localhost:3000` is allowed (django-cors-headers).
