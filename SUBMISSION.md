# Submission

## Deliverables

| Item | Location | Status |
| --- | --- | --- |
| Source code | this repository | Ready |
| Setup and run instructions | [`README.md`](./README.md) | Ready |
| Architecture note | [`ARCHITECTURE.md`](./ARCHITECTURE.md) | Ready |
| AI workflow note | [`AI_WORKFLOW.md`](./AI_WORKFLOW.md) | Ready |
| Automated tests | `src/lib/store.test.ts`, `src/lib/import-file.test.ts`, `src/lib/export-markdown.test.ts` | Ready |
| Live product URL | See URL below | Provided; production login returned HTTP 200 after the Neon variable detection fix |
| Walkthrough video URL | [`VIDEO_URL.txt`](./VIDEO_URL.txt) | Ready |
| Deployment setup | `.env.example`, `Dockerfile`, `docker-compose.yml` | Ready |

## Live product URL

```text
https://ajaia-assessment-rho.vercel.app
```

Vercel uses shared Neon Postgres. The Neon integration is connected to the Vercel project, and the app recognizes its `AJA_ASSES_`-prefixed connection URL variables. The app creates the users, documents, and shares tables and seeds demo data automatically. Local/Docker uses JSON storage at `data/store.json` or `DATA_DIR/store.json`; Docker mounts `/data`.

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
6. Click **Export .md** and confirm the downloaded file includes the title, heading, emphasis, and list formatting.
7. Open **Welcome to Ajaia Docs**, choose **Share**, and grant Sam **Viewer** access.
8. Sign out and sign in as **Sam Okafor**; open the shared document and confirm it is read-only. Sign in as Alex again and remove Sam's access.
9. Sign in as **Priya Shah** and open **Welcome to Ajaia Docs** to see the seeded view-only state.

## Feature status

| Requirement | Status | Notes |
| --- | --- | --- |
| Create documents | Done | Dashboard action creates and opens a document. |
| Rich-text editing | Done | Bold, italic, underline, H1–H3, bulleted/numbered lists, undo/redo. |
| Save and reopen | Done | 900 ms autosave, manual save (button + Cmd/Ctrl+S), reopen after refresh. |
| Rename documents | Done | Inline title editing; persists with autosave. |
| Upload `.txt` / `.md` / `.docx` | Done | Up to 2 MB; Word text is extracted into editable paragraphs. |
| Export to Markdown | Done | Stretch feature; downloads the current title and formatted content as `.md`. |

| Sharing: owner | Done | Owner-only share management and deletion. |
| Sharing: editor | Done | Can read and edit; cannot share or delete. |
| Sharing: viewer | Done | Read-only; edit attempts rejected by the server. |
| Seeded accounts / mocked auth | Done | Three accounts, HTTP-only session cookie, no password. |
| Persistence | Implemented | JSON locally/Docker; shared Postgres users/documents/shares tables on Vercel when configured. |
| Change sharing | Done | Re-share updates the role; the dialog can remove access. |
| Validation and error handling | Done | Server-side validation, structured API errors, inline UI errors. |
| Automated tests | Done | Access control, JSON persistence, sanitization, import, and export. |
| Live deployment | Deployed | Neon is connected and production login was verified (HTTP 200). Create/edit/import/share persistence should be checked in the live UI before submission. |
| Walkthrough video | Done | Loom walkthrough link is in `VIDEO_URL.txt`. |

## Verification performed

```bash
npm test        # 16 tests passing
npm run lint    # clean
npm run typecheck
npm run build   # successful production build
```


## Known limitations

- Local JSON file storage is intended for one app instance; Vercel uses the shared Postgres backend.
- Demo authentication (unsigned cookie, no passwords, no rate limiting).
- No real-time collaboration, comments, version history, or presence.
- Markdown import preserves formatting; `.docx` import extracts text only. PDF import is not supported.
- The committed suite is unit/integration level; the UI was smoke-tested in headless Chrome, but a committed Playwright suite is still a next step.

## Before submitting

- [x] Connect Neon Postgres to Vercel and redeploy; production login returns HTTP 200.
- [ ] Verify document creation, refresh persistence, import, and cross-account sharing in the live UI.
- [x] Put the live URL in this file and in the README.
- [x] Record the walkthrough and add its Loom URL to `VIDEO_URL.txt`.
- [ ] Optionally take a dashboard screenshot and an editor screenshot for the submission form.
- [ ] Reset `data/` before packaging if a clean first-run demo is preferred.

## Suggested walkthrough outline (3–5 minutes)

1. **Sign in** as Alex and point out the three seeded accounts.
2. **Dashboard:** owned vs shared documents and role badges.
3. **Create and edit:** title, bold/italic/underline, heading, list, autosave status, manual save.
4. **Refresh:** show the document reopened with content and title intact.
5. **Import:** upload a small `.md` file and show the formatted result.
6. **Export:** click **Export .md** and show the downloaded Markdown file.
7. **Share:** grant Sam viewer access, then switch to Sam and show the read-only editor.
8. **Manage access:** return to Alex, change or remove access, show the effect.
9. **Close:**
