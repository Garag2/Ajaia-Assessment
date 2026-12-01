import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";

import sanitizeHtml from "sanitize-html";

import { excerptFromHtml } from "./format";
import { buildSeedData } from "./seed";
import { getDatabaseConnectionString } from "./database-config";
import type {
  AccessRole,
  Collaborator,
  DbData,
  DocumentDetail,
  DocumentRecord,
  DocumentSummary,
  ShareRole,
  User,
} from "./types";

const MAX_TITLE_LENGTH = 200;
const MAX_CONTENT_LENGTH = 2_000_000;
const SHARE_ROLES: ShareRole[] = ["editor", "viewer"];
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: [
    "h1",
    "h2",
    "h3",
    "h4",
    "p",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "s",
    "ul",
    "ol",
    "li",
    "blockquote",
    "code",
    "pre",
    "br",
    "hr",
    "a",
  ],
  allowedAttributes: {
    a: ["href", "target", "rel"],
    code: ["class"],
    pre: ["class"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowProtocolRelative: false,
  transformTags: {
    a: (tagName, attribs) => ({
      tagName,
      attribs: { ...attribs, rel: "noopener noreferrer nofollow" },
    }),
  },
};

export class StoreError extends Error {
  readonly status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.name = "StoreError";
    this.status = status;
  }
}

function normalizeTitle(input: unknown): string {
  if (typeof input !== "string") {
    return "Untitled document";
  }
  const trimmed = input.trim().replace(/\s+/g, " ");
  return (trimmed || "Untitled document").slice(0, MAX_TITLE_LENGTH);
}

function normalizeContent(input: unknown): string {
  if (typeof input !== "string") {
    throw new StoreError("Document content must be text.");
  }
  if (input.length > MAX_CONTENT_LENGTH) {
    throw new StoreError("Document is too large. The limit is 2 MB of content.", 413);
  }
  return sanitizeHtml(input, SANITIZE_OPTIONS);
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

export function parseStoredData(raw: string): DbData {
  const parsed = JSON.parse(raw) as DbData;
  if (
    !parsed ||
    !Array.isArray(parsed.users) ||
    !Array.isArray(parsed.documents) ||
    !Array.isArray(parsed.shares)
  ) {
    throw new StoreError("The data store is malformed.", 500);
  }
  return parsed;
}

export class JsonStore {
  protected data: DbData = { version: 1, users: [], documents: [], shares: [] };
  protected ready = false;
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly filePath: string) {}

  async init(): Promise<this> {
    if (this.ready) {
      return this;
    }

    await fs.mkdir(path.dirname(this.filePath), { recursive: true });

    try {
      const raw = await fs.readFile(this.filePath, "utf8");
      this.data = parseStoredData(raw);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT") {
        this.data = buildSeedData();
        await this.write();
      } else if (error instanceof SyntaxError) {
        throw new StoreError(
          `The data store at ${this.filePath} is not valid JSON. Delete it to reseed.`,
          500,
        );
      } else {
        throw error;
      }
    }

    this.ready = true;
    return this;
  }

  private async ensureReady(): Promise<void> {
    if (!this.ready) {
      await this.init();
    }
  }

  protected async write(): Promise<void> {
    const tempPath = `${this.filePath}.${process.pid}.${randomUUID()}.tmp`;
    const payload = JSON.stringify(this.data, null, 2);
    await fs.writeFile(tempPath, payload, "utf8");
    await fs.rename(tempPath, this.filePath);
  }

  private enqueue<T>(task: () => Promise<T>): Promise<T> {
    const run = this.queue.then(task, task);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private async mutate<T>(change: (data: DbData) => T): Promise<T> {
    await this.ensureReady();
    return this.enqueue(async () => {
      const result = change(this.data);
      await this.write();
      return clone(result);
    });
  }

  async getUsers(): Promise<User[]> {
    await this.ensureReady();
    return clone(this.data.users);
  }

  async getUserById(userId: string): Promise<User | undefined> {
    await this.ensureReady();
    const user = this.data.users.find((candidate) => candidate.id === userId);
    return user ? clone(user) : undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    await this.ensureReady();
    const normalized = email.trim().toLowerCase();
    const user = this.data.users.find(
      (candidate) => candidate.email.toLowerCase() === normalized,
    );
    return user ? clone(user) : undefined;
  }

  async listDocumentsForUser(userId: string): Promise<DocumentSummary[]> {
    await this.ensureReady();

    const owned = this.data.documents
      .filter((document) => document.ownerId === userId)
      .map((document) => this.toSummary(document, "owner"));

    const shared = this.data.shares
      .filter((share) => share.userId === userId)
      .flatMap((share) => {
        const document = this.data.documents.find(
          (candidate) => candidate.id === share.documentId,
        );
        if (!document || document.ownerId === userId) {
          return [];
        }
        return [this.toSummary(document, share.role)];
      });

    return clone(
      [...owned, ...shared].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    );
  }

  async getDocumentForUser(
    documentId: string,
    userId: string,
  ): Promise<DocumentDetail | null> {
    await this.ensureReady();
    const document = this.data.documents.find(
      (candidate) => candidate.id === documentId,
    );
    if (!document) {
      return null;
    }

    const access = this.accessFor(document, userId);
    if (!access) {
      return null;
    }

    const owner = this.data.users.find((user) => user.id === document.ownerId);
    if (!owner) {
      return null;
    }

    return clone({
      document,
      access,
      owner,
      collaborators: this.collaboratorsFor(document),
    });
  }

  async createDocument(
    ownerId: string,
    input: { title?: unknown; contentHtml?: unknown } = {},
  ): Promise<DocumentRecord> {
    await this.ensureReady();
    const owner = this.data.users.find((user) => user.id === ownerId);
    if (!owner) {
      throw new StoreError("Your session is no longer valid. Sign in again.", 401);
    }

    const now = new Date().toISOString();
    const document: DocumentRecord = {
      id: randomUUID(),
      title: normalizeTitle(input.title),
      contentHtml: input.contentHtml === undefined ? "<p></p>" : normalizeContent(input.contentHtml),
      ownerId,
      createdAt: now,
      updatedAt: now,
    };

    return this.mutate((data) => {
      data.documents.push(document);
      return document;
    });
  }

  async updateDocument(
    documentId: string,
    userId: string,
    patch: { title?: unknown; contentHtml?: unknown },
  ): Promise<DocumentRecord> {
    await this.ensureReady();
    const document = this.data.documents.find(
      (candidate) => candidate.id === documentId,
    );
    if (!document) {
      throw new StoreError("Document not found.", 404);
    }

    const access = this.accessFor(document, userId);
    if (!access) {
      throw new StoreError("You do not have access to this document.", 403);
    }
    if (access === "viewer") {
      throw new StoreError("Viewers cannot edit this document.", 403);
    }
    if (patch.title === undefined && patch.contentHtml === undefined) {
      throw new StoreError("Nothing to update.");
    }

    const nextTitle =
      patch.title === undefined ? document.title : normalizeTitle(patch.title);
    const nextContent =
      patch.contentHtml === undefined
        ? document.contentHtml
        : normalizeContent(patch.contentHtml);

    return this.mutate((data) => {
      const target = data.documents.find((candidate) => candidate.id === documentId);
      if (!target) {
        throw new StoreError("Document not found.", 404);
      }
      target.title = nextTitle;
      target.contentHtml = nextContent;
      target.updatedAt = new Date().toISOString();
      return target;
    });
  }

  async deleteDocument(documentId: string, userId: string): Promise<void> {
    await this.ensureReady();
    const document = this.data.documents.find(
      (candidate) => candidate.id === documentId,
    );
    if (!document) {
      throw new StoreError("Document not found.", 404);
    }
    if (document.ownerId !== userId) {
      throw new StoreError("Only the owner can delete this document.", 403);
    }

    await this.mutate((data) => {
      data.documents = data.documents.filter(
        (candidate) => candidate.id !== documentId,
      );
      data.shares = data.shares.filter((share) => share.documentId !== documentId);
    });
  }

  async shareDocument(
    documentId: string,
    actorId: string,
    email: unknown,
    role: unknown,
  ): Promise<Collaborator[]> {
    await this.ensureReady();
    const document = this.data.documents.find(
      (candidate) => candidate.id === documentId,
    );
    if (!document) {
      throw new StoreError("Document not found.", 404);
    }
    if (document.ownerId !== actorId) {
      throw new StoreError("Only the owner can manage sharing.", 403);
    }
    if (typeof email !== "string" || !EMAIL_PATTERN.test(email.trim())) {
      throw new StoreError("Enter a valid email address.");
    }
    if (typeof role !== "string" || !SHARE_ROLES.includes(role as ShareRole)) {
      throw new StoreError("Choose either editor or viewer access.");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const target = this.data.users.find(
      (user) => user.email.toLowerCase() === normalizedEmail,
    );
    if (!target) {
      throw new StoreError(
        `No demo account matches ${normalizedEmail}. Use one of the seeded accounts.`,
        404,
      );
    }
    if (target.id === actorId) {
      throw new StoreError("You already own this document.");
    }

    const result = await this.mutate((data) => {
      const existing = data.shares.find(
        (share) => share.documentId === documentId && share.userId === target.id,
      );
      if (existing) {
        existing.role = role as ShareRole;
      } else {
        data.shares.push({
          documentId,
          userId: target.id,
          role: role as ShareRole,
          createdAt: new Date().toISOString(),
        });
      }
      return this.collaboratorsFor(data.documents.find((candidate) => candidate.id === documentId)!);
    });

    return result;
  }

  async removeShare(
    documentId: string,
    actorId: string,
    targetUserId: string,
  ): Promise<Collaborator[]> {
    await this.ensureReady();
    const document = this.data.documents.find(
      (candidate) => candidate.id === documentId,
    );
    if (!document) {
      throw new StoreError("Document not found.", 404);
    }
    if (document.ownerId !== actorId) {
      throw new StoreError("Only the owner can manage sharing.", 403);
    }

    const exists = this.data.shares.some(
      (share) => share.documentId === documentId && share.userId === targetUserId,
    );
    if (!exists) {
      throw new StoreError("That person does not have access.", 404);
    }

    return this.mutate((data) => {
      data.shares = data.shares.filter(
        (share) => !(share.documentId === documentId && share.userId === targetUserId),
      );
      return this.collaboratorsFor(data.documents.find((candidate) => candidate.id === documentId)!);
    });
  }

  private accessFor(document: DocumentRecord, userId: string): AccessRole | null {
    if (document.ownerId === userId) {
      return "owner";
    }
    const share = this.data.shares.find(
      (candidate) => candidate.documentId === document.id && candidate.userId === userId,
    );
    return share ? share.role : null;
  }

  private toSummary(document: DocumentRecord, access: AccessRole): DocumentSummary {
    const owner = this.data.users.find((user) => user.id === document.ownerId);
    return {
      id: document.id,
      title: document.title,
      excerpt: excerptFromHtml(document.contentHtml),
      ownerId: document.ownerId,
      ownerName: owner?.name ?? "Unknown owner",
      access,
      createdAt: document.createdAt,
      updatedAt: document.updatedAt,
      collaboratorCount: this.data.shares.filter(
        (share) => share.documentId === document.id,
      ).length,
    };
  }

  private collaboratorsFor(document: DocumentRecord): Collaborator[] {
    const owner = this.data.users.find((user) => user.id === document.ownerId);
    const people: Collaborator[] = [];

    if (owner) {
      people.push({
        userId: owner.id,
        name: owner.name,
        email: owner.email,
        color: owner.color,
        role: "owner",
        isOwner: true,
      });
    }

    for (const share of this.data.shares.filter(
      (candidate) => candidate.documentId === document.id,
    )) {
      const user = this.data.users.find((candidate) => candidate.id === share.userId);
      if (!user) {
        continue;
      }
      people.push({
        userId: user.id,
        name: user.name,
        email: user.email,
        color: user.color,
        role: share.role,
        isOwner: false,
      });
    }

    return people.sort((a, b) => Number(b.isOwner) - Number(a.isOwner));
  }
}

const DEFAULT_DATA_DIR = process.env.DATA_DIR ?? path.join(process.cwd(), "data");
const DEFAULT_STORE_PATH = path.join(DEFAULT_DATA_DIR, "store.json");

type StoreGlobal = typeof globalThis & {
  __ajaiaStorePromise?: Promise<JsonStore>;
};

export async function getStore(): Promise<JsonStore> {
  const connectionString = getDatabaseConnectionString();
  if (connectionString) {
    const { PostgresStore } = await import("./postgres-store");
    return new PostgresStore().init();
  }
  if (process.env.VERCEL) {
    throw new StoreError(
      "Shared Postgres storage is required on Vercel. Connect Postgres and ensure its connection URL is available to Production, then redeploy.",
      500,
    );
  }

  const globalStore = globalThis as StoreGlobal;
  if (!globalStore.__ajaiaStorePromise) {
    globalStore.__ajaiaStorePromise = new JsonStore(DEFAULT_STORE_PATH).init().catch((error) => {
      globalStore.__ajaiaStorePromise = undefined;
      throw error;
    });
  }
  return globalStore.__ajaiaStorePromise;
}
