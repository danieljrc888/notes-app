# Design Spec — Notes App

This document is the source of truth for the UI: design tokens, screens, and
behaviors. When in doubt, match the values here exactly.

## Design tokens

- App background: `rgb(250,241,227)` (warm cream) — whole app, all screens.
- Heading brown: `rgb(136,100,42)` (auth title, empty-state text).
- Accent brown: `rgb(149,113,57)` (borders, links, icons, outlined buttons).
- Placeholder color: `rgba(136,100,42,0.55)` (inputs), `rgba(136,100,42,0.5)` (textarea).
- Hover tints: `rgba(239,156,102,0.15)` (buttons/dropdown rows), `rgba(239,156,102,0.1)` (sidebar rows).
- Fonts: **Inter** (body, weights 400/500/600/700), **Inria Serif** (display, 400/700).
  Load via `next/font/google`.
- Categories are **user-managed** (create / rename / recolor / delete). Every new
  account is seeded with these four so the app matches the design out of the box:
  - Random Thoughts: `rgb(239,156,102)` (the default category)
  - School: `rgb(252,220,148)`
  - Personal: `rgb(120,171,168)`
  - Drama: `rgb(200,207,160)`
  A category owns its color; the card/editor **fill is that color at 50% alpha**,
  computed on the client. New categories pick a color from a preset warm palette.
- Card appear animation: `@keyframes ntPop { from {opacity:0; transform:translateY(6px)} to {opacity:1} }`, `.35s ease both`.
- Text on cards/rows is `#000`.

## Screen 1 — Auth (`/`)

Centered column, gap 22px, padding 40px:
1. Illustration `assets/note-art.png`, height 132px (same image for login & signup).
2. Title, Inria Serif 700 48px, heading brown, centered:
   - login mode: “Yay, You're Back!”
   - signup mode: “Yay, New Friend!”
3. Email input: 384×39px, border-radius 6, inset 1px ring in accent brown
   (`box-shadow: inset 0 0 0 1px`), padding 7px 15px, font 13px, transparent bg.
4. Password input: same, right padding 40px, with eye icon (16×16 stroked svg,
   accent brown) absolutely positioned right:13px; click toggles visibility.
5. Submit button: 384×43px, pill (radius 46), transparent bg, inset 1px accent
   ring, accent brown bold 16px text: “Login” / “Sign Up”. Hover: orange tint.
6. Toggle link, 12px underlined accent brown:
   - login mode: “Oops! I've never been here before”
   - signup mode: “We're already friends!”

Show API errors (bad credentials, taken email, weak password) as small red-ish
text near the form — keep it subtle; the base design has no error state.

## Screen 2 — Notes grid (`/notes`)

Page padding `35px 34px 60px`.

Header row (space-between, margin-bottom 26px):
- Left: “Log out” link — 12px underlined accent brown.
- Right: “New Note” pill button — inline-flex, gap 6, padding 12px 20px,
  radius 46, inset 1px accent ring, plus icon (18×18, stroke accent,
  stroke-width 2) + bold 16px accent text. Hover orange tint.

Body: flex row, gap 32px.
- **Sidebar** 256px fixed, column, padding-top 24px — also the category
  management hub. Rows are `padding:10px 16px`, radius 8, cursor pointer, hover
  `rgba(239,156,102,0.1)`.
  - “All Categories” row (no dot). 12px text, weight 700 when active else 400.
  - One row per **user category** (all of them, including empty ones): 11px round
    dot in the category color, name (flex-grow), count. Active filter name is bold.
    On hover the count gives way to **edit** (pencil) and **delete** (trash) icon
    buttons; the default category has no delete button.
  - “+ New category” row at the bottom.
  - Edit / New open a small dialog (name field + preset color swatches).
  - Deleting a category reassigns its notes to the default category.
- **Grid**: CSS multi-columns — `columns: 303px auto; column-gap: 13px`.
  Cards must set `break-inside: avoid`, margin-bottom 16px.
  - Card: radius 11, padding 16, background = category fill,
    `box-shadow: inset 0 0 0 3px <categoryColor>, 1px 1px 2px 0 rgba(0,0,0,0.25)`,
    cursor pointer, column flex with gap 12, animation ntPop.
    Hover: `filter: brightness(1.03)`.
  - Card contents: row [date — bold 12px] [category name — 12px];
    title — Inria Serif 700 24px line-height 1.06;
    body — 14px line-height 1.5, rendered with the bullet rule below.
- **Empty state** (when filter yields no notes): centered column min-height 62vh
  gap 22px: `assets/note-art.png` at width 230px, then
  “I'm just here waiting for your charming notes...” — 24px heading brown.

### Body text rendering rule
Split body on `\n`. Consecutive lines starting with `- ` become a `<ul>`
(padding-left 18, item gap 3); other non-empty lines become plain divs.
Blocks stack with gap 6.

### Date labels
Cards show a friendly date for `created_at`: `today`, `yesterday`, else
`July 16` (Month D, no year). Card date bold, then category name.

## Screen 3 — Editor (`/notes/new` and `/notes/{id}`)

Page: min-height 100vh, padding `33px 22px 40px`.

Top bar (max-width 1199 centered, space-between, margin-bottom 12):
- Left: category dropdown, width 225.
  - Button: height 39, radius 6, inset 1px accent ring, row gap 8,
    padding 7px 15px: 11px dot in current category color, category name
    (12px, flex-grow), chevron-down svg (16×16 accent).
  - Open menu: absolute top 46, width 225, bg cream, radius 8,
    `box-shadow: inset 0 0 0 1px rgb(149,113,57), 0 8px 20px rgba(0,0,0,0.12)`,
    padding 4; one row per **user category** (dot + name 12px, padding 8px 12px,
    radius 6, hover tint), then a divider and a “New category” row that opens the
    category dialog and selects the new category on save.
- Right: circle icon buttons (36×36, radius 50%, inset 1px accent ring, hover
  orange tint): **trash** (only for an existing note) then **X** (close).

Editor card: max-width 1199 centered, min-height 72vh, radius 11,
background = category fill, `inset 0 0 0 3px <catColor>` ring + small drop
shadow, column flex gap 24, padding `39px 64px 64px`:
1. Meta line, right-aligned 12px: “New Note” before the first save, “Saving…”
   while a save is in flight, else “Last Edited: <friendly date> at <h:mma>”
   (e.g. “Last Edited: today at 8:39pm”). Save errors show here in muted red.
2. Title input: transparent, borderless, Inria Serif 700 34px,
   placeholder “Note Title”.
3. Body textarea: flex 1, min-height 340, transparent, borderless, resize none,
   Inter 15px line-height 1.6, placeholder “Pour your heart out...”.

### Editor behavior
- **Autosave, no save button.** Edits persist automatically, debounced ~700ms
  after typing (or a category change) settles.
- A new note is created on the first autosave that has real content (title or
  body non-blank); a category change alone never creates one. A blank title is
  stored as-is and rendered as “Untitled” in the grid. Once created, further
  edits update that same note.
- **X (close)** flushes any pending edit and returns to the grid; if that final
  save fails it stays open with the error shown, so edits are never lost.
- Trash deletes the note and returns to the grid.
- Picking a dropdown category recolors the editor card immediately.
- New notes land at the top of the grid (newest first).

## Assets
- `frontend/public/assets/note-art.png` — boba-cup illustration, used on auth
  screens (h 132px) and the empty state (w 230px).
