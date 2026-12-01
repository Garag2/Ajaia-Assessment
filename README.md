# Ajaia Docs

A deliberately small, full-stack document workspace built for the Ajaia assessment.

Create and edit rich-text documents, import `.txt`, `.md`, or `.docx` files, export to Markdown, and share documents with other users as an editor or a viewer. The app is seeded with three demo accounts so the sharing flow can be reviewed immediately.

> **Live demo:** [https://ajaia-assessment-rho.vercel.app](https://ajaia-assessment-rho.vercel.app)
>
> **Walkthrough video:** see [`VIDEO_URL.txt`](./VIDEO_URL.txt).

## What works

- **Documents:** create, rename inline, edit, autosave, manual save, reopen after refresh, and delete owned documents.
- **Rich text:** bold, italic, underline, H1–H3 headings, bulleted lists, numbered lists, and undo/redo.
- **File import:** upload a `.txt`, `.md`, or `.docx` file (up to 2 MB) and turn its text into a new editable document.
- **Markdown export:** download any accessible document as a `.md` file, including its title, headings, emphasis, lists, and links.
- **Sharing:** documents have an owner. The owner can grant another seeded user `editor` or `viewer` access, change access by re-sharing, and remove access. The dashboard separates **Owned by you** from **Shared with you** and labels each document with its access level.
- **Persistence:** local and Docker runs use a JSON file; Vercel uses shared Postgres so data is visible across serverless instances.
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
- `marked` for Markdown import, Mammoth for Word text extraction, and `turndown` for Markdown export
- `sanitize-html` for server-side HTML sanitization
- A JSON-file store for local and Docker use, with Neon/Postgres shared tables on Vercel (`@neondatabase/serverless`)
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

Local development needs no configuration: the store location defaults to `./data/store.json`. Set `DATA_DIR` to change the local or Docker JSON store path:

```bash
DATA_DIR=/tmp/ajaia-docs npm run dev
```

On Vercel, connect Neon Postgres and make sure a connection URL is available in Production. The app accepts standard names and the Neon integration’s `AJA_ASSES_`-prefixed URL variables. The app creates the `ajaia_users`, `ajaia_documents`, and `ajaia_shares` tables and seeds demo data on first request. To use the same Neon database locally, put `DATABASE_URL=...` in `.env.local`; `.env*` is already ignored by Git. Without it, local and Docker continue using JSON. For Docker, mount persistent storage and set `DATA_DIR` to its mount path.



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
- JSON persistence across a fresh store instance
- HTML sanitization
- Markdown export conversion and filename generation
- Markdown/plain-text import conversion and unsupported file rejection

## Data and persistence

Local and Docker use `data/store.json` by default (override with `DATA_DIR`). Writes use a temporary file and atomic rename; mutations are serialized in-process. Vercel uses Neon/Postgres when a standard or provider-prefixed connection URL is present. Users, documents, and shares are stored in separate tables. Reads reload current rows from Postgres; mutations rewrite the small workspace inside a transaction guarded by an advisory lock so separate functions see document edits, imports, and sharing changes. The automated suite covers the local JSON adapter; a live Postgres check needs a configured `DATABASE_URL`.

## Sharing model

- **Owner:** created the document. Can edit, delete, and manage sharing.
- **Editor:** can open and edit a shared document, but cannot manage sharing or delete it.
- **Viewer:** can open the document read-only.

Authorization is enforced in the server data layer and API routes, not just hidden in the UI.

The login flow is intentionally a demo: the session cookie stores a seeded user id and is not signed. This is called out in the architecture note and is not intended for production.

## File import

Supported formats: **`.txt`, `.md`, and `.docx`**, up to **2 MB**.

- `.txt` is escaped and converted into paragraphs.
- `.md` is rendered with `marked`, then sanitized before it is stored.
- `.docx` text is extracted with Mammoth and converted to editable paragraphs. Original layout and embedded media are not preserved.
- PDF and other formats are rejected with a clear error.

## Deployment

### Deployment with persistent storage

Vercel uses shared Postgres for serverless functions. In the Vercel project, install Neon Postgres from the Marketplace, connect it to the project, and ensure the Neon connection URL (including prefixed integration variables) is available in Production. The app creates the `ajaia_users`, `ajaia_documents`, and `ajaia_shares` tables and seeds demo data automatically. Redeploy after connecting the database. For local Neon use, add `DATABASE_URL` to `.env.local`; Git already ignores `.env.local`. Local and Docker can also continue using JSON file storage.

### Docker / persistent server

The JSON-file backend remains the default for local and container deployments. A `Dockerfile` and `docker-compose.yml` are included; the compose file mounts a named volume at `/data` and sets `DATA_DIR=/data`.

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

The routes and UI use the same store interface for JSON and Postgres backends.

## Project structure

```text
src/
  app/
    api/
      auth/                 login + logout route handlers
      documents/            list/create, get/update/delete, shares, import, export
    documents/[id]/         editor page + not-found state
    login/                  demo account picker
    page.tsx                dashboard (owned + shared)
  proxy.ts                  optimistic redirect to /login for protected pages
  components/
    editor/                 TipTap editor, toolbar, share dialog
    ...                     dashboard cards, header, buttons, icons
  lib/
    store.ts                JSON store, backend selection, access rules
    database-config.ts     standard and prefixed Neon URL detection
    db.ts                   Neon connection
    init-db.ts              create user/document/share tables and seed demo data
    postgres-store.ts       shared Postgres backend
    import-file.ts          .txt/.md/.docx import pipeline
    seed.ts                 seeded users, documents, shares
    auth.ts                 session cookie -> current user
    export-markdown.ts      HTML -> Markdown export
    format.ts               HTML/text/date helpers
    types.ts                shared data types
```

## Known limitations and next steps

Working: all core requirements above.

Intentionally deprioritized:

- Real-time collaboration and presence.
- Comments, suggestions, and version history.
- PDF and image import. `.docx` import extracts text only.
- Production authentication (OAuth, signed sessions, rate limiting).
- The shared Postgres backend uses separate users, documents, and shares tables. The JSON file remains available for local single-instance use.
- A committed browser E2E suite; the core logic has unit tests and the UI was smoke-tested in headless Chrome.

With another 2–4 hours I would:

1. Normalize workspace data into relational tables if the app grows beyond assessment scale.
2. Add a Playwright end-to-end test for the editor, export, and sharing flows.
3. Add per-document share links and copy-link access.
4. Add document search, sorting, and an explicit “last edited by” indicator.

## Submission materials

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — architecture note and tradeoffs
- [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) — AI tools, where they helped, what I changed, and how I verified
- [`SUBMISSION.md`](./SUBMISSION.md) — checklist of deliverables, credentials, and feature status
- [`VIDEO_URL.txt`](./VIDEO_URL.txt) — walkthrough video link
