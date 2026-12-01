import type { PoolClient } from "@neondatabase/serverless";

import { createDatabasePool, query } from "./db";
import { initializeDatabase, insertDocument, insertShare, insertUser } from "./init-db";
import { JsonStore } from "./store";
import type {
  Collaborator,
  DocumentDetail,
  DocumentRecord,
  DocumentSummary,
  Share,
  User,
} from "./types";

const WORKSPACE_LOCK_ID = 73492015;

type StoredDocument = DocumentRecord & {
  contentHtml: string;
  ownerId: string;
  createdAt: string | Date;
  updatedAt: string | Date;
};

type StoredShare = Share & { createdAt: string | Date };

function iso(value: string | Date): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** Postgres-backed workspace store for serverless deployments. */
export class PostgresStore extends JsonStore {
  private transactionClient: PoolClient | undefined;

  constructor() {
    super("/tmp/ajaia-postgres-store-unused.json");
  }

  override async init(): Promise<this> {
    if (this.ready) return this;
    await initializeDatabase();
    await this.refresh();
    this.ready = true;
    return this;
  }

  private async refresh(client?: PoolClient): Promise<void> {
    let users: User[];
    let documents: StoredDocument[];
    let shares: StoredShare[];

    if (client) {
      const userRows = await client.query<User>("SELECT id, name, email, color FROM ajaia_users ORDER BY id");
      const documentRows = await client.query<StoredDocument>(`SELECT id, title, content_html AS "contentHtml", owner_id AS "ownerId",
        created_at AS "createdAt", updated_at AS "updatedAt" FROM ajaia_documents ORDER BY id`);
      const shareRows = await client.query<StoredShare>(`SELECT document_id AS "documentId", user_id AS "userId", role,
        created_at AS "createdAt" FROM ajaia_shares ORDER BY document_id, user_id`);
      users = userRows.rows;
      documents = documentRows.rows;
      shares = shareRows.rows;
    } else {
      [users, documents, shares] = await Promise.all([
        query<User>("SELECT id, name, email, color FROM ajaia_users ORDER BY id"),
        query<StoredDocument>(`SELECT id, title, content_html AS "contentHtml", owner_id AS "ownerId",
          created_at AS "createdAt", updated_at AS "updatedAt" FROM ajaia_documents ORDER BY id`),
        query<StoredShare>(`SELECT document_id AS "documentId", user_id AS "userId", role,
          created_at AS "createdAt" FROM ajaia_shares ORDER BY document_id, user_id`),
      ]);
    }

    this.data = {
      version: 1,
      users,
      documents: documents.map((document) => ({
        ...document,
        createdAt: iso(document.createdAt),
        updatedAt: iso(document.updatedAt),
      })),
      shares: shares.map((share) => ({ ...share, createdAt: iso(share.createdAt) })),
    };
  }

  protected override async write(): Promise<void> {
    const client = this.transactionClient;
    if (!client) throw new Error("Workspace writes must run inside a database transaction.");

    await client.query("DELETE FROM ajaia_shares");
    await client.query("DELETE FROM ajaia_documents");
    await client.query("DELETE FROM ajaia_users");
    for (const user of this.data.users) await insertUser(client, user);
    for (const document of this.data.documents) await insertDocument(client, document);
    for (const share of this.data.shares) await insertShare(client, share);
  }

  private async mutateShared<T>(operation: () => Promise<T>): Promise<T> {
    if (!this.ready) await this.init();
    const pool = createDatabasePool();
    let client: PoolClient | undefined;
    try {
      client = await pool.connect();
      await client.query("BEGIN");
      await client.query("SELECT pg_advisory_xact_lock($1::bigint)", [WORKSPACE_LOCK_ID]);
      await this.refresh(client);
      this.transactionClient = client;
      const result = await operation();
      await client.query("COMMIT");
      return result;
    } catch (error) {
      if (client) await client.query("ROLLBACK");
      throw error;
    } finally {
      this.transactionClient = undefined;
      client?.release();
      await pool.end();
    }
  }

  private async beforeRead(): Promise<void> {
    if (!this.ready) await this.init();
    await this.refresh();
  }

  override async getUsers(): Promise<User[]> {
    await this.beforeRead();
    return super.getUsers();
  }

  override async getUserById(userId: string): Promise<User | undefined> {
    await this.beforeRead();
    return super.getUserById(userId);
  }

  override async getUserByEmail(email: string): Promise<User | undefined> {
    await this.beforeRead();
    return super.getUserByEmail(email);
  }

  override async listDocumentsForUser(userId: string): Promise<DocumentSummary[]> {
    await this.beforeRead();
    return super.listDocumentsForUser(userId);
  }

  override async getDocumentForUser(documentId: string, userId: string): Promise<DocumentDetail | null> {
    await this.beforeRead();
    return super.getDocumentForUser(documentId, userId);
  }

  override createDocument(
    ownerId: string,
    input: { title?: unknown; contentHtml?: unknown } = {},
  ): Promise<DocumentRecord> {
    return this.mutateShared(() => super.createDocument(ownerId, input));
  }

  override updateDocument(
    documentId: string,
    userId: string,
    patch: { title?: unknown; contentHtml?: unknown },
  ): Promise<DocumentRecord> {
    return this.mutateShared(() => super.updateDocument(documentId, userId, patch));
  }

  override deleteDocument(documentId: string, userId: string): Promise<void> {
    return this.mutateShared(() => super.deleteDocument(documentId, userId));
  }

  override shareDocument(
    documentId: string,
    actorId: string,
    email: unknown,
    role: unknown,
  ): Promise<Collaborator[]> {
    return this.mutateShared(() => super.shareDocument(documentId, actorId, email, role));
  }

  override removeShare(documentId: string, actorId: string, targetUserId: string): Promise<Collaborator[]> {
    return this.mutateShared(() => super.removeShare(documentId, actorId, targetUserId));
  }
}
