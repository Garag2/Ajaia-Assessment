# Submission

## Deliverables

| Item | Location | Status |
| --- | --- | --- |
| Source code | this repository | Ready |
| Setup and run instructions | [`README.md`](./README.md) | Ready |
| Architecture note | [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Ready |
| AI workflow note | [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) | Ready |
| Automated tests | `src/lib/store.test.ts`, `src/lib/import-file.test.ts` | Ready (13 passing) |
| Live product URL | **add below after deployment** | To do |
| Walkthrough video URL | [`VIDEO_URL.txt`](./VIDEO_URL.txt) | To do |
| Deployment setup | `Dockerfile`, `docker-compose.yml` | Ready |

## Live product URL

```text
ADD_DEPLOYED_URL_HERE
```

The app stores data in a JSON file and therefore needs a writable persistent disk. Deploy the included Docker image with a volume mounted at `/data` and `DATA_DIR=/data` (Render, Railway, Fly.io, or a VPS). See the deployment section in the README. A default Vercel deployment is not suitable without replacing the storage layer.

## Walkthrough video URL

See [`VIDEO_URL.txt`](./VIDEO_URL.txt).

## Demo accounts

No password is required. Pick an account on the login screen.

| User | Email | Useful for |
| --- | --- | --- |
| Alex Rivera | `alex@ajaia.dev` | Owner of two documents; can also edit Priya's notes |
| Priya Shah | `priya@ajaia.dev` | Owner of a shared document; viewer on Alex's |
| Sam Okafor | `sam@ajaia.dev` | Has mixed editor/viewer access to Alex's documents |

## Quick reviewer path

1. Open the app and sign in as **Alex Rivera**.
2. Notice **Owned by you** vs **Shared with you**, with access badges.
3. Create a document, add a title, apply bold/italic/underline, a heading, and a list. Wait for **Saved**.
4. Rename the document, refresh the page, and confirm the title and formatting persist.
5. Import a `.md` file from the dashboard and confirm it opens as an editable document.
6. Open **Welcome to Ajaia Docs**, choose **Share**, and grant Sam **Viewer** access.
7. Sign out and sign in as **Sam Okafor**; open the shared document and confirm it is read-only. Sign in as Alex again and remove Sam's access.
8. Sign in as **Priya Shah** and open **Welcome to Ajaia Docs** to see the seeded view-only state.

## Feature status

| Requirement | Status | Notes |
| --- | --- | --- |
| Create documents | Done | Dashboard action creates and opens a document. |
| Rich-text editing | Done | Bold, italic, underline, H1–H3, bulleted/numbered lists, undo/redo. |
| Save and reopen | Done | 900 ms autosave, manual save (button + Cmd/Ctrl+S), reopen after refresh. |
| Rename documents | Done | Inline title editing; persists with autosave. |
| Upload `.txt` / `.md` | Done | Up to 2 MB; Markdown formatted; plain text preserved. |
| `.docx` upload | Not supported | Explicitly rejected and documented; outside chosen scope. |
| Sharing: owner | Done | Owner-only share management and deletion. |
| Sharing: editor | Done | Can read and edit; cannot share or delete. |
| Sharing: viewer | Done | Read-only; edit attempts rejected by the server. |
| Seeded accounts / mocked auth | Done | Three accounts, HTTP-only session cookie, no password. |
| Persistence | Done | JSON store with atomic writes; survives refresh and restart. |
| Change sharing | Done | Re-share updates the role; the dialog can remove access. |
| Validation and error handling | Done | Server-side validation, structured API errors, inline UI errors. |
| Automated tests | Done | Access control, persistence, sanitization, and import tests. |
| Live deployment | Pending | Requires a persistent volume; setup files included. |
| Walkthrough video | Pending | Record after deployment and paste URL into `VIDEO_URL.txt`. |

## Verification performed

```bash
npm test        # 13 tests passing
npm run lint    # clean
npm run typecheck
npm run build   # successful production build
```

Manual API smoke test against a running server covered login, document listing, create, save, share, viewer 403, non-owner share 403, Markdown import, unsupported type 415, unauthenticated 401, and persistence across a restart. An ad-hoc headless Chrome test also exercised the real UI end to end: login, create, rename, bold/heading/list formatting, save, reload persistence, sharing, viewer read-only mode, and viewer edit rejection with no unexpected browser errors (the intentional viewer `403` was the only console error).

## Known limitations

- Single-instance JSON storage; not designed for multiple replicas.
- Demo authentication (unsigned cookie, no passwords, no rate limiting).
- No real-time collaboration, comments, version history, or presence.
- No `.docx`, PDF, or image import.
- The committed suite is unit/integration level; the UI was smoke-tested in headless Chrome, but a committed Playwright suite is still a next step.

## Before submitting

- [ ] Deploy the Docker image with a persistent `/data` volume and HTTPS.
- [ ] Put the live URL in this file and in the README.
- [ ] Record a 3–5 minute walkthrough (outline below) and put the URL in `VIDEO_URL.txt`.
- [ ] Optionally take a dashboard screenshot and an editor screenshot for the submission form.
- [ ] Reset `data/` before packaging if a clean first-run demo is preferred.

## Suggested walkthrough outline (3–5 minutes)

1. **Sign in** as Alex and point out the three seeded accounts.
2. **Dashboard:** owned vs shared documents and role badges.
3. **Create and edit:** title, bold/italic/underline, heading, list, autosave status, manual save.
4. **Refresh:** show the document reopened with content and title intact.
5. **Import:** upload a small `.md` file and show the formatted result.
6. **Share:** grant Sam viewer access, then switch to Sam and show the read-only editor.
7. **Manage access:** return to Alex, change or remove access, show the effect.
8. **Close:** mention the JSON persistence choice and the tests (`npm test`), and note the deployment disk requirement.
