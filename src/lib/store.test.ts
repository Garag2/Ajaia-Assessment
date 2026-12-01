import { promises as fs } from "node:fs";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { JsonStore } from "./store";

let directory: string;
let storeFile: string;
let store: JsonStore;

beforeEach(async () => {
  directory = await fs.mkdtemp(path.join(os.tmpdir(), "ajaia-store-"));
  storeFile = path.join(directory, "store.json");
  store = new JsonStore(storeFile);
  await store.init();
});

afterEach(async () => {
  await fs.rm(directory, { recursive: true, force: true });
});

describe("seeded workspace", () => {
  it("distinguishes owned and shared documents and their access level", async () => {
    const alexDocuments = await store.listDocumentsForUser("user-alex");
    expect(alexDocuments.find((document) => document.id === "doc-welcome")?.access).toBe(
      "owner",
    );
    expect(
      alexDocuments.find((document) => document.id === "doc-design-notes")?.access,
    ).toBe("editor");

    const priyaDocuments = await store.listDocumentsForUser("user-priya");
    expect(priyaDocuments.find((document) => document.id === "doc-welcome")?.access).toBe(
      "viewer",
    );

    const samDocuments = await store.listDocumentsForUser("user-sam");
    expect(samDocuments.find((document) => document.id === "doc-welcome")?.access).toBe(
      "editor",
    );
    expect(
      samDocuments.find((document) => document.id === "doc-product-brief")?.access,
    ).toBe("viewer");
  });

  it("hides documents the user has no access to", async () => {
    const detail = await store.getDocumentForUser("doc-launch-checklist", "user-alex");
    expect(detail).toBeNull();
  });
});

describe("document lifecycle", () => {
  it("persists created documents across store instances", async () => {
    const created = await store.createDocument("user-priya", {
      title: "Persistence check",
      contentHtml: "<p>Hello <strong>world</strong></p>",
    });

    const reopened = new JsonStore(storeFile);
    await reopened.init();
    const detail = await reopened.getDocumentForUser(created.id, "user-priya");

    expect(detail?.document.title).toBe("Persistence check");
    expect(detail?.document.contentHtml).toContain("<strong>world</strong>");
    expect(detail?.access).toBe("owner");
  });

  it("prevents users without access from editing", async () => {
    const created = await store.createDocument("user-alex", { title: "Private notes" });

    await expect(
      store.updateDocument(created.id, "user-priya", { title: "Hijacked" }),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("lets an editor update a shared document", async () => {
    const created = await store.createDocument("user-alex", { title: "Shared draft" });
    const collaborators = await store.shareDocument(
      created.id,
      "user-alex",
      "PRIYA@ajaia.dev",
      "editor",
    );

    expect(
      collaborators.some(
        (person) => person.email === "priya@ajaia.dev" && person.role === "editor",
      ),
    ).toBe(true);

    const updated = await store.updateDocument(created.id, "user-priya", {
      contentHtml: "<p>Edited by Priya</p>",
    });
    expect(updated.contentHtml).toBe("<p>Edited by Priya</p>");
  });

  it("blocks viewers from editing and non-owners from sharing", async () => {
    const created = await store.createDocument("user-alex", { title: "Read only" });
    await store.shareDocument(created.id, "user-alex", "sam@ajaia.dev", "viewer");

    await expect(
      store.updateDocument(created.id, "user-sam", { title: "Nope" }),
    ).rejects.toMatchObject({ status: 403 });

    await expect(
      store.shareDocument(created.id, "user-sam", "priya@ajaia.dev", "editor"),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("revokes access when a share is removed", async () => {
    const created = await store.createDocument("user-alex", { title: "Temporary share" });
    await store.shareDocument(created.id, "user-alex", "priya@ajaia.dev", "editor");

    expect(await store.getDocumentForUser(created.id, "user-priya")).not.toBeNull();

    await store.removeShare(created.id, "user-alex", "user-priya");

    expect(await store.getDocumentForUser(created.id, "user-priya")).toBeNull();
    const priyaDocuments = await store.listDocumentsForUser("user-priya");
    expect(priyaDocuments.some((document) => document.id === created.id)).toBe(false);
  });

  it("strips unsafe HTML from saved content", async () => {
    const created = await store.createDocument("user-alex", {
      contentHtml:
        '<p>Safe</p><script>alert(1)</script><a href="javascript:alert(1)">link</a>',
    });
    const detail = await store.getDocumentForUser(created.id, "user-alex");
    const html = detail?.document.contentHtml ?? "";

    expect(html).toContain("<p>Safe</p>");
    expect(html).not.toContain("<script");
    expect(html).not.toContain("javascript:");
  });

  it("only allows the owner to delete a document", async () => {
    const created = await store.createDocument("user-alex", { title: "Delete me" });
    await store.shareDocument(created.id, "user-alex", "priya@ajaia.dev", "editor");

    await expect(store.deleteDocument(created.id, "user-priya")).rejects.toMatchObject({
      status: 403,
    });

    await store.deleteDocument(created.id, "user-alex");
    expect(await store.getDocumentForUser(created.id, "user-alex")).toBeNull();
  });
});

describe("share validation", () => {
  it("rejects unknown accounts and invalid roles", async () => {
    const created = await store.createDocument("user-alex", { title: "Validation" });

    await expect(
      store.shareDocument(created.id, "user-alex", "nobody@example.com", "editor"),
    ).rejects.toMatchObject({ status: 404 });

    await expect(
      store.shareDocument(created.id, "user-alex", "priya@ajaia.dev", "owner"),
    ).rejects.toMatchObject({ status: 400 });
  });
});
