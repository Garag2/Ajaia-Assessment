# AI workflow note

## Tooling

I built this with **opencode**, an agentic CLI coding assistant, using a large language model (`big-pickle`). I used it for scaffolding, implementation, tests, debugging, and the first drafts of this documentation.

Because the project uses Next.js 16, I directed the agent to read the version-specific guides bundled at `node_modules/next/dist/docs/` before writing framework code. That mattered: some App Router and caching conventions differ from older Next.js material the model might otherwise assume.

## Where AI helped most

- **Scaffolding and boilerplate:** creating the Next.js app, Tailwind setup, TypeScript config, and the initial route/component skeleton.
- **Data-layer implementation:** the JSON store, atomic writes, mutation queue, seeding, derived access roles.
- **API surface:** authenticated route handlers for documents, sharing, import, and Markdown export, including status codes and validation.
- **UI breadth:** the dashboard, editor shell, TipTap toolbar, share dialog, export action, save indicator, and error states.
- **Tests:** the Vitest suite covering access control, persistence, sanitization, import, and export.
- **Documentation:** first drafts of the README, architecture note, and this note.

This was a real speedup on breadth. I could spend more of the session on the product model, authorization rules, persistence semantics, and review instead of typing boilerplate.

## Where AI needed correction or judgment

These are the meaningful changes I made after reviewing the generated work:

1. **Project setup.** The target folder has a space and capitals in its name, which breaks `create-next-app` conventions. I scaffolded into a temporary directory and moved the app into place rather than fighting the generator.
2. **Caching model.** The template enabled Next.js 16 Cache Components. For a small app where every page is user-specific and reads a session cookie, that adds Suspense/opt-in complexity and risks caching user data. I disabled Cache Components and used classic dynamic rendering. The tradeoff is documented in `ARCHITECTURE.md`.
3. **Persistence choice.** JSON remains the simple local/Docker backend. Vercel exposed that instance-local files cannot share creates, edits, imports, and shares across serverless functions, so I added Neon/Postgres as the shared deployment backend. Users, documents, and shares use separate Postgres tables, with mutations serialized by a transaction lock.
5. **Import coverage.** `.txt`, `.md`, and `.docx` files are accepted up to 2 MB. Markdown formatting is preserved. Word imports extract text into editable paragraphs.
6. **Security review of imported content.** Markdown can contain raw HTML, and the API accepts HTML content directly. I added server-side `sanitize-html` in the store, restricted tags/attributes/schemes, forced safe `rel` attributes on links, and added a test proving scripts and `javascript:` URLs are removed.
7. **Save-state correctness.** The editor needed careful handling when a save is in flight and another edit arrives. The final flow keeps pending patches in a ref, merges changes, saves serially, preserves failed patches for retry, and warns on unload. I reviewed this flow specifically because autosave bugs are easy to miss in a demo.
8. **Copy and error states.** I updated import messaging to list the supported file formats and checked that import errors are visible inline rather than only in alerts.
9. **Stretch feature choice.** I chose Markdown export over comments, suggestions, or version history. It is genuinely useful, builds on the existing HTML sanitization and import pipeline, and can be delivered with a clear access check and a small dependency (`turndown`). The route re-checks document access and the editor flushes pending autosave before downloading.
10. **Deployment behavior.** Vercel needs shared storage; local and Docker use the JSON file store. The Vercel project is connected to Neon, and the app accepts the Neon integration's `AJA_ASSES_`-prefixed Postgres URL variables as well as standard URL names. Production login was verified after this variable detection fix.

## How I verified the work

- `npm test` — 16 tests passing in the previously verified suite; the Postgres backend requires configured credentials for a live integration check.
- `npm run lint` — clean.
- `npm run typecheck` — clean.
- `npm run build` — successful production build.
- API smoke test against a running server:
  - login and session cookie
  - document list, create, rename/save
  - grant viewer access; viewer edit rejected with `403`
  - non-owner share attempt rejected
  - TXT, Markdown, and DOCX imports and Markdown export succeed
  - unauthenticated API request rejected with `401`
  - created data still present after a server restart
- Manual code review of the JSON store, route handlers, and editor save flow.
- An ad-hoc headless Chrome smoke test (Puppeteer driving the locally installed Chrome) against the production build: sign in, dashboard, create, rename, bold/heading/list formatting, save, reload and confirm persistence, open the share dialog and share with a viewer, then confirm the viewer sees a read-only editor and receives `403` from an edit request. No unexpected browser console or page errors occurred (the only console error was the intentional `403` from the viewer edit check). That script is not committed because it depends on a local Chrome path.

The local JSON store is covered by persistence tests using temporary files. The Postgres adapter requires a configured database for a live integration check.

The committed automated tests are unit/integration tests, not a browser E2E suite. A committed Playwright test is the most obvious next testing step. Neon is connected on Vercel and production login has been verified; a full live UI check of create, edit, import, and cross-account sharing remains useful before submission. The walkthrough video is linked in `VIDEO_URL.txt`.

## Working style

I used AI as a fast implementer and reviewer, not as an authority. The pattern that worked best was:

1. Define the product and access rules first.
2. Ask for the smallest implementation that satisfies them.
3. Read the generated code against the requirements, not just the happy path.
4. Verify with tests, typecheck, build, and live API calls.
5. Document tradeoffs and limitations instead of claiming production readiness.

The main risk with AI-generated full-stack code is plausible-looking but incorrect behavior at boundaries: permissions, persistence, autosave races, and XSS. Those are exactly the areas I spent the most review time on.
