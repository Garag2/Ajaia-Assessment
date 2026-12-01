# Architecture note

## Product slice

The goal was a coherent document product slice, not a Google Docs clone. I prioritized four things:

1. A rich-text editing loop that feels finished: create → write → format → rename → autosave → reopen.
2. A file-import path that produces a real editable document, not a decorative upload.
3. A sharing model with clear ownership, roles, and server-enforced access.
4. Persistence and delivery discipline that make the app easy to run locally and deploy on a host with persistent storage.

One small stretch feature was added: export any accessible document to Markdown. Everything else was intentionally cut. There is no real-time collaboration, comments, or version history.

## System shape

Next.js App Router with three layers:

```text
Browser (client components)
  Login screen, dashboard actions, TipTap editor, share dialog
        │ fetch / form data
        ▼
Route Handlers (server)
  /api/auth/*, /api/documents/*, /api/documents/[id]/shares,
  /api/documents/import, /api/documents/[id]/export
        │ validated calls
        ▼
Data layer (server)
  src/lib/store.ts — JSON/Postgres store selection + access-control rules
        │
        ├── local/Docker ──▶ data/store.json (atomic writes, in-process queue)
        └── Vercel ────────▶ Postgres users/documents/shares tables (transaction + advisory lock)
```

Server Components render the dashboard and editor shell, reading the session cookie and the store directly. Client components handle interaction and send mutations to the route handlers. After a mutation, the dashboard is re-fetched on navigation; the editor keeps local state and autosaves.

## Data model

```ts
User        { id, name, email, color }
Document    { id, title, contentHtml, ownerId, createdAt, updatedAt }
Share       { documentId, userId, role: "editor" | "viewer", createdAt }
```

Access is derived, not duplicated:

- If `document.ownerId === userId` → `owner`.
- Else if a share exists → that share's role (`editor` or `viewer`).
- Else → no access.

This keeps authorization logic in one place and makes the seeded data easy to reason about.

## Access control

Rules enforced in `JsonStore`:

| Action | Owner | Editor | Viewer | Unrelated user |
| --- | --- | --- | --- | --- |
| Read document | yes | yes | yes | no |
| Edit title/content | yes | yes | no | no |
| Manage sharing | yes | no | no | no |
| Delete document | yes | no | no | no |

The UI reflects these rules (toolbar hidden for viewers, Share button only for owners), but the API and data layer re-check them on every request. Hiding UI is not treated as security.

The current user is resolved from the `ajaia_session` cookie on every server request. The cookie stores a seeded user id. This is explicitly a demo auth mechanism: it is not signed, has no password, no rate limiting, and no recovery flow. It is sufficient to demonstrate ownership and sharing, and it is called out in the README and submission notes.

A lightweight `proxy.ts` performs an optimistic redirect to `/login` when the cookie is absent for dashboard and document pages. It is only a UX optimization: every page and API route still validates the user against the store, so a stale or forged cookie cannot grant access.

## Editing experience

TipTap 3 was chosen over a hand-built `contentEditable` because it provides a reliable document schema, list/heading behavior, and selection-aware commands while staying small. The toolbar exposes only the supported feature set:

- bold, italic, underline
- H1, H2, H3
- bulleted and numbered lists
- undo and redo

Content is stored as HTML. That is simpler than serializing ProseMirror JSON and makes imported Markdown easy to feed into the editor. On load, TipTap parses the HTML into its schema. On save, the editor sends `getHTML()`.

The autosave flow:

1. An editor update or title change stores the pending patch in a ref and starts a 900 ms timer.
2. A save flushes the patch to `PATCH /api/documents/[id]`.
3. If another change arrives while a save is in flight, it is merged into the pending patch and saved immediately after the current request finishes.
4. Failures keep the patch pending and show a visible error plus a Save button to retry.
5. Navigation/unload attempts a best-effort save with `keepalive`, and `beforeunload` warns if a change is still unsaved.

Server-side content is sanitized with `sanitize-html` before storage. Allowed tags match the editor schema, links are limited to `http`, `https`, and `mailto`, and `rel="noopener noreferrer nofollow"` is enforced. This matters because content can arrive from Markdown import or directly through the API.

## File import

`POST /api/documents/import` accepts `multipart/form-data` with one `file` field.

Pipeline:

1. Validate extension (`.txt`, `.md`, `.docx`), size (≤ 2 MB), and non-empty content.
2. Convert Markdown with `marked`; extract text from Word files with Mammoth.
3. Escape plain text and extracted Word text, converting paragraphs/line breaks.
4. Create a new document owned by the current user.
5. Sanitize the HTML in the store before persisting.

Markdown imports preserve supported formatting. `.docx` imports extract text only; original page layout, images, and embedded media are not retained. PDF files are not accepted.

## Markdown export

`GET /api/documents/[id]/export` checks the session and document access, converts the stored HTML with `turndown`, and returns a `text/markdown` attachment named after the document title. Any role that can read the document can export it; the route re-checks access rather than trusting the editor UI.

The editor flushes any pending autosave before navigating to the export URL, so the download reflects the latest saved title and content. Headings, emphasis, lists, links, and underlines are preserved. The conversion is covered by a unit test.

## Persistence choice and tradeoff

Local and Docker use one JSON file at `data/store.json` by default (or `DATA_DIR/store.json` when configured). Atomic rename and an in-process queue serialize writes for a single instance. Vercel uses shared Postgres when a standard or provider-prefixed Postgres URL is configured. `init-db.ts` creates separate `ajaia_users`, `ajaia_documents`, and `ajaia_shares` tables and inserts demo seed data when the tables are empty. Reads reload current rows; each mutation takes a Postgres advisory transaction lock, reloads the tables, applies existing access and validation methods, then writes the resulting rows in the same transaction. Create, edit, import, and share operations therefore work across separate serverless functions.

## Validation and error handling

- The store validates titles, content type/size, email format, share role, and access.
- Route handlers return structured JSON errors with appropriate status codes (`400`, `401`, `403`, `404`, `413`, `415`, `500`).
- The client shows inline errors for create/import/share/save failures and keeps failed saves pending for retry.
- Missing or inaccessible documents render a dedicated not-found state.
- A route-level error boundary handles unexpected failures.

## Testing strategy

Automated tests target the risky logic rather than the rendering layer:

- seeded owned/shared visibility and roles
- viewer/editor enforcement
- owner-only sharing and deletion
- share removal revoking access
- persistence across fresh store instances
- HTML sanitization
- Markdown export conversion and safe filenames
- Markdown/plain-text/DOCX import and unsupported types

I also ran a manual API smoke test against a running server: login, list, create, patch, share, viewer 403, non-owner share 403, TXT/Markdown/DOCX import and Markdown export, unsupported-file 415, unauthenticated 401, and persistence across a server restart. Lint, typecheck, and the production build all pass.

Finally, I drove the production build in headless Chrome with an ad-hoc Puppeteer script: login, dashboard, create, rename, formatting, save, reload persistence, share dialog, viewer read-only mode, and viewer edit rejection, with no unexpected console or page errors (the intentional viewer `403` was the only console error). The script is not committed because it depends on a local Chrome install. A committed Playwright suite is the next testing layer.

## Cache Components decision

The create-next-app template enabled Next.js 16 Cache Components. This app's pages are user-specific and read the session cookie, which would require wrapping each authenticated page in `<Suspense>` boundaries and carefully opting data in/out of caching. For a small, stateful, auth-first product, I disabled Cache Components and used classic dynamic rendering. It keeps the auth/data flow easier to reason about and avoids accidental caching of user data. This is a deliberate tradeoff, not an oversight.
