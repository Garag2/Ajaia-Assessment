# Ajaia Docs

A deliberately small, full-stack document workspace built for the Ajaia assessment.

Create and edit rich-text documents, import `.txt`, `.md`, `.pdf`, or `.docx` files, export to Markdown, and share documents with other users as an editor or a viewer. The app is seeded with three demo accounts so the sharing flow can be reviewed immediately.

> **Live demo:** [https://ajaia-assessment-rho.vercel.app](https://ajaia-assessment-rho.vercel.app)
>
> **Walkthrough video:** see [`VIDEO_URL.txt`](./VIDEO_URL.txt).

## What works

- **Documents:** create, rename inline, edit, autosave, manual save, reopen after refresh, and delete owned documents.
- **Rich text:** bold, italic, underline, H1–H3 headings, bulleted lists, numbered lists, and undo/redo.
- **File import:** upload a `.txt`, `.md`, `.pdf`, or `.docx` file (up to 2 MB) and turn readable text into a new editable document. Markdown formatting is preserved; PDF and Word text is extracted.
- **Markdown export:** download any accessible document as a `.md` file, including its title, headings, emphasis, lists, and links.
- **Sharing:** documents have an owner. The owner can grant another seeded user `editor` or `viewer` access, change access by re-sharing, and remove access. The dashboard separates **Owned by you** from **Shared with you** and labels each document with its access level.
- **Persistence:** documents and shares survive refreshes and server restarts. Local and Docker runs use a JSON file at `data/store.json` (or `DATA_DIR/store.json`).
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
- `marked` for Markdown import, Mammoth for Word text extraction, `pdf-parse` for PDF text extraction, and `turndown` for Markdown export
- `sanitize-html` for server-side HTML sanitization
- A JSON-file store for local and Docker use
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

Local development needs no configuration: the store location defaults to `./data/store.json`. Vercel defaults to `/tmp/ajaia-docs/store.json`; set `DATA_DIR` to override either default:

```bash
DATA_DIR=/tmp/ajaia-docs npm run dev
```

The app uses the JSON file store in every environment. For a container, mount persistent storage and set `DATA_DIR` to its mount path.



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
- Markdown export conversion and filename generation
- Markdown/plain-text import conversion and unsupported file rejection

## Data and persistence

The app stores users, documents, and shares in `data/store.json` by default. Set `DATA_DIR` to choose another directory. Writes use a temporary file followed by an atomic rename, and mutations are serialized within the running process. For Docker or another host, mount a persistent volume and point `DATA_DIR` at it. This simple file store is intended for a single app instance; it is not shared across multiple replicas.

## Sharing model

- **Owner:** created the document. Can edit, delete, and manage sharing.
- **Editor:** can open and edit a shared document, but cannot manage sharing or delete it.
- **Viewer:** can open the document read-only.

Authorization is enforced in the server data layer and API routes, not just hidden in the UI.

The login flow is intentionally a demo: the session cookie stores a seeded user id and is not signed. This is called out in the architecture note and is not intended for production.

## File import

Supported formats: **`.txt`, `.md`, `.pdf`, and `.docx`**, up to **2 MB**.

- `.txt` is escaped and converted into paragraphs.
- `.md` is rendered with `marked`, then sanitized before it is stored.
- `.pdf` text is extracted with `pdf-parse`; `.docx` text is extracted with Mammoth. Extracted content is stored as editable paragraphs; original layout and embedded media are not preserved.
- Other formats are rejected with a clear error.

## Deployment

### Deployment with persistent storage

The JSON file store requires durable storage. Run the app on a host that provides a persistent disk or volume, and set `DATA_DIR` to its mount path. On Vercel, the app uses `/tmp/ajaia-docs/store.json` so routes can write to a writable directory. Vercel's `/tmp` storage is ephemeral and isolated to an instance, so data may reset and is not shared reliably across serverless instances.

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

The deployment and storage adapters are isolated behind the store interface, so a future normalized Postgres/Supabase store would not require changes to the routes or UI.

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
    store.ts                store interface, file backend, access rules
    import-file.ts          .txt/.md/.pdf/.docx import pipeline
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
- Image import. PDF and `.docx` imports extract text only.
- Production authentication (OAuth, signed sessions, rate limiting).
- A database backend for multi-instance deployments; JSON storage is for a single instance.
- A committed browser E2E suite; the core logic has unit tests and the UI was smoke-tested in headless Chrome.

With another 2–4 hours I would:

1. Add a database backend if multi-instance deployment or higher concurrency is needed.
2. Add a Playwright end-to-end test for the editor, export, and sharing flows.
3. Add per-document share links and copy-link access.
4. Add document search, sorting, and an explicit “last edited by” indicator.

## Submission materials

- [`ARCHITECTURE.md`](./ARCHITECTURE.md) — architecture note and tradeoffs
- [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) — AI tools, where they helped, what I changed, and how I verified
- [`SUBMISSION.md`](./SUBMISSION.md) — checklist of deliverables, credentials, and feature status
- [`VIDEO_URL.txt`](./VIDEO_URL.txt) — place the walkthrough video URL here
