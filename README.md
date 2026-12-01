# Ajaia Docs

A deliberately small, full-stack document workspace built for the Ajaia assessment.

Create and edit rich-text documents, import `.txt` or `.md` files, and share documents with other users as an editor or a viewer. The app is seeded with three demo accounts so the sharing flow can be reviewed immediately.

> **Live demo:** add the deployed URL here after deployment.
>
> **Walkthrough video:** see [`VIDEO_URL.txt`](./VIDEO_URL.txt).

## What works

- **Documents:** create, rename inline, edit, autosave, manual save, reopen after refresh, and delete owned documents.
- **Rich text:** bold, italic, underline, H1–H3 headings, bulleted lists, numbered lists, and undo/redo.
- **File import:** upload a `.txt` or `.md` file (up to 2 MB) and turn it into a new editable document. Markdown is converted to formatted HTML. `.docx` is **not** supported.
- **Sharing:** documents have an owner. The owner can grant another seeded user `editor` or `viewer` access, change access by re-sharing, and remove access. The dashboard separates **Owned by you** from **Shared with you** and labels each document with its access level.
- **Persistence:** documents and shares are stored on disk and remain after a refresh or server restart.
- **Accounts:** a lightweight demo login with three seeded users and an HTTP-only session cookie. No password required.
- **Quality:** server-side validation, sanitized document HTML, visible save state, inline error handling, and automated tests for persistence and access control.

## Demo accounts

These accounts are seeded automatically on first run. There is no password; pick one on the login screen.

| User | Email | Seeded access |
| --- | --- | --- |
| Alex Rivera | `alex@ajaia.dev` | Owns **Welcome to Ajaia Docs** and **Q1 Product Brief**. Can edit Priya's **Design sync notes**. |
| Priya Shah | `priya@ajaia.dev` | Owns **Design sync notes**. Has view-only access to **Welcome to Ajaia Docs**. |
| Sam Okafor | `sam@ajaia.dev` | Owns **Launch checklist**. Can edit **Welcome to Ajaia Docs** and view **Q1 Product Brief**. |

To review the sharing flow, sign in as Alex, open **Welcome to Ajaia Docs**, open **Share**, and try granting or removing access. Then log out and sign in as Priya or Sam to see the result from their side.

## Stack

- Next.js 16 (App Router, Route Handlers) + React 19
- TypeScript
- Tailwind CSS v4
- TipTap 3 for rich-text editing
- `marked` for Markdown import
- `sanitize-html` for server-side HTML sanitization
- A small JSON-file data store (no database service required)
- Vitest for automated tests

## Run locally

Prerequisite: **Node.js 20.9 or newer** and npm.

```bash
npm install
npm run dev
```

Open <http://localhost:3000>. On first use, the app creates `data/store.json` and seeds the demo users and documents.

### Reset the demo data

Stop the server, delete the data file, and start again:

```bash
rm -rf data
npm run dev
```

### Configuration

The store location defaults to `./data/store.json`. Override it with `DATA_DIR`:

```bash
DATA_DIR=/tmp/ajaia-docs npm run dev
```

No other environment variables or paid services are required.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run `tsc --noEmit` |
| `npm test` | Run the Vitest suite |

## Tests

```bash
npm test
```

The suite focuses on the parts most likely to break and most important to the product:

- owned vs shared document listing and access levels
- editor and viewer write permissions
- non-owner share attempts
- share removal revoking access
- owner-only deletion
- persistence across a fresh store instance
- HTML sanitization
- Markdown/plain-text import conversion and unsupported file rejection

## Data and persistence

The app uses a deliberately simple JSON store at `data/store.json`:

- Writes are atomic (write to a temp file, then rename).
- Mutations are serialized in-process through a promise queue to avoid overlapping writes.
- The store format is `{ users, documents, shares }`.

This is appropriate for a single-instance assessment deployment. It is **not** designed for multiple app replicas or high write concurrency. See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for the tradeoff and what I would change next.

## Sharing model

- **Owner:** created the document. Can edit, delete, and manage sharing.
- **Editor:** can open and edit a shared document, but cannot manage sharing or delete it.
- **Viewer:** can open the document read-only.

Authorization is enforced in the server data layer and API routes, not just hidden in the UI.

The login flow is intentionally a demo: the session cookie stores a seeded user id and is not signed. This is called out in the architecture note and is not intended for production.

## File import

Supported formats: **`.txt` and `.md`**, up to **2 MB**. These limits are stated on the dashboard and in the Share/import UI.

- `.txt` is escaped and converted into paragraphs.
- `.md` is rendered with `marked`, then sanitized before it is stored.
- `.docx` and other formats are rejected with a clear error.

## Deployment

The app needs a **writable persistent disk** because it stores data in a JSON file. Serverless platforms without persistent storage (for example, a default Vercel deployment) will lose data on redeploy or cold start. Do not deploy this as-is to Vercel without swapping the storage layer.

### Docker (recommended)

A `Dockerfile` and `docker-compose.yml` are included. The compose file mounts a named volume at `/data` and sets `DATA_DIR=/data`.

```bash
docker compose up --build
```

Open <http://localhost:3000>.

To deploy on a container host with persistent volumes (Render, Railway, Fly.io, a VPS, etc.):

1. Build from the included `Dockerfile`.
2. Set `DATA_DIR=/data`.
3. Mount a persistent volume at `/data`.
4. Expose port `3000` (the standalone server respects `PORT`).
5. After the first request, the seeded users and documents are created automatically.

On a platform that requires a paid disk, the free alternative is to swap `src/lib/store.ts` for a hosted Postgres/Supabase adapter. The rest of the app talks to the store through a small set of methods, so the UI and routes do not need to change.

## Project structure

```text
src/
  app/
    api/
      auth/                 login + logout route handlers
      documents/            list/create, get/update/delete, shares, import
    documents/[id]/         editor page + not-found state
    login/                  demo account picker
    page.tsx                dashboard (owned + shared)
  proxy.ts                  optimistic redirect to /login for protected pages
  components/
    editor/                 TipTap editor, toolbar, share dialog
    ...                     dashboard cards, header, buttons, icons
  lib/
    store.ts                JSON store + access-control rules
    seed.ts                 seeded users, documents, shares
    auth.ts                 session cookie -> current user
    import-file.ts          .txt/.md import pipeline
    format.ts               HTML/text/date helpers
    types.ts                shared data types
```

## Known limitations and next steps

Working: all core requirements above.

Intentionally deprioritized:

- Real-time collaboration and presence.
- Comments, suggestions, and version history.
- `.docx`, PDF, or image import.
- Production authentication (OAuth, signed sessions, rate limiting).
- Multi-instance persistence.
- A committed browser E2E suite; the core logic has unit tests and the UI was smoke-tested in headless Chrome.

With another 2–4 hours I would:

1. Replace the JSON store with SQLite/Postgres behind the same store interface for safe multi-instance deployment.
2. Add a Playwright end-to-end test for the editor and sharing flow.
3. Add per-document share links and copy-link access.
4. Add document search, sorting, and an explicit “last edited by” indicator.

## Submission materials

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — architecture note and tradeoffs
- [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) — AI tools, where they helped, what I changed, and how I verified
- [`SUBMISSION.md`](./SUBMISSION.md) — checklist of deliverables, credentials, and feature status
- [`VIDEO_URL.txt`](./VIDEO_URL.txt) — place the walkthrough video URL here
