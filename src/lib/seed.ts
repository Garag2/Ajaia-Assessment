import type { DbData, DocumentRecord, Share, User } from "./types";

export const SEED_USERS: User[] = [
  {
    id: "user-alex",
    name: "Alex Rivera",
    email: "alex@ajaia.dev",
    color: "#4f46e5",
  },
  {
    id: "user-priya",
    name: "Priya Shah",
    email: "priya@ajaia.dev",
    color: "#0f766e",
  },
  {
    id: "user-sam",
    name: "Sam Okafor",
    email: "sam@ajaia.dev",
    color: "#b45309",
  },
];

const WELCOME_HTML = [
  "<h1>Welcome to Ajaia Docs</h1>",
  "<p>A small document workspace built for this assessment. Everything here is intentionally scoped: write, format, import, and share.</p>",
  "<h2>What you can do</h2>",
  "<ul>",
  "<li>Use <strong>bold</strong>, <em>italic</em>, and <u>underline</u> from the toolbar.</li>",
  "<li>Switch between <strong>headings</strong> and body text.</li>",
  "<li>Create bulleted and numbered lists.</li>",
  "<li>Rename the document inline and everything autosaves.</li>",
  "</ul>",
  "<h2>Sharing</h2>",
  "<p>This document is owned by Alex. Priya has view-only access and Sam can edit it. Open the Share dialog as Alex to change who has access.</p>",
  "<blockquote>Tip: log out and sign in as another demo user to see the difference between owned and shared documents.</blockquote>",
].join("");

const BRIEF_HTML = [
  "<h1>Q1 Product Brief</h1>",
  "<p><strong>Goal:</strong> Ship a focused document workspace that proves the core loop: create, edit, import, and share.</p>",
  "<h2>Scope</h2>",
  "<ol>",
  "<li>Rich-text editing with a compact toolbar.</li>",
  "<li>File import for <code>.txt</code> and <code>.docx</code>.</li>",
  "<li>Owner, editor, and viewer access.</li>",
  "</ol>",
  "<h2>Non-goals</h2>",
  "<ul>",
  "<li>Real-time collaboration.</li>",
  "<li>Full Google Docs parity.</li>",
  "<li>Enterprise-grade permissions.</li>",
  "</ul>",
  "<p>Read the architecture note for the tradeoffs behind these cuts.</p>",
].join("");

const NOTES_HTML = [
  "<h1>Design sync notes</h1>",
  "<p><em>Owner: Priya. Alex can edit this shared document.</em></p>",
  "<h2>Decisions</h2>",
  "<ul>",
  "<li>Keep the dashboard visual language calm and document-first.</li>",
  "<li>Show ownership and access level on every shared document card.</li>",
  "<li>Autosave with a visible save state instead of a modal confirm.</li>",
  "</ul>",
  "<h2>Follow-ups</h2>",
  "<ol>",
  "<li>Empty-state copy for new accounts.</li>",
  "<li>Decide whether import should land in a new doc or the current draft.</li>",
  "</ol>",
].join("");

const CHECKLIST_HTML = [
  "<h1>Launch checklist</h1>",
  "<p>Sam owns this document. It is not shared with anyone yet.</p>",
  "<ul>",
  "<li>Verify seeded accounts can sign in.</li>",
  "<li>Check that shared documents are visually distinct.</li>",
  "<li>Import a Markdown file and confirm formatting survives.</li>",
  "<li>Refresh the page and confirm the document persists.</li>",
  "</ul>",
].join("");

function minutesAgo(now: Date, minutes: number): string {
  return new Date(now.getTime() - minutes * 60_000).toISOString();
}

export function buildSeedData(now = new Date()): DbData {
  const documents: DocumentRecord[] = [
    {
      id: "doc-welcome",
      title: "Welcome to Ajaia Docs",
      contentHtml: WELCOME_HTML,
      ownerId: "user-alex",
      createdAt: minutesAgo(now, 60 * 24 * 5),
      updatedAt: minutesAgo(now, 32),
    },
    {
      id: "doc-product-brief",
      title: "Q1 Product Brief",
      contentHtml: BRIEF_HTML,
      ownerId: "user-alex",
      createdAt: minutesAgo(now, 60 * 24 * 3),
      updatedAt: minutesAgo(now, 60 * 5),
    },
    {
      id: "doc-design-notes",
      title: "Design sync notes",
      contentHtml: NOTES_HTML,
      ownerId: "user-priya",
      createdAt: minutesAgo(now, 60 * 24 * 2),
      updatedAt: minutesAgo(now, 60 * 2),
    },
    {
      id: "doc-launch-checklist",
      title: "Launch checklist",
      contentHtml: CHECKLIST_HTML,
      ownerId: "user-sam",
      createdAt: minutesAgo(now, 60 * 24),
      updatedAt: minutesAgo(now, 15),
    },
  ];

  const shares: Share[] = [
    {
      documentId: "doc-welcome",
      userId: "user-priya",
      role: "viewer",
      createdAt: minutesAgo(now, 60 * 24 * 4),
    },
    {
      documentId: "doc-welcome",
      userId: "user-sam",
      role: "editor",
      createdAt: minutesAgo(now, 60 * 24 * 4),
    },
    {
      documentId: "doc-product-brief",
      userId: "user-sam",
      role: "viewer",
      createdAt: minutesAgo(now, 60 * 12),
    },
    {
      documentId: "doc-design-notes",
      userId: "user-alex",
      role: "editor",
      createdAt: minutesAgo(now, 60 * 24),
    },
  ];

  return {
    version: 1,
    users: SEED_USERS,
    documents,
    shares,
  };
}
