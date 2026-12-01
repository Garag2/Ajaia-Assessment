import type { PoolClient } from "@neondatabase/serverless";

import { createDatabasePool, query } from "./db";
import { buildSeedData } from "./seed";
import type { DbData, DocumentRecord, Share, User } from "./types";

const WORKSPACE_LOCK_ID = 73492015;
let initialization: Promise<void> | undefined;

async function initialize(): Promise<void> {
  await query(`
    CREATE TABLE IF NOT EXISTS ajaia_users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL
    )
  `);
  await query(`
    CREATE TABLE IF NOT EXISTS ajaia_documents (
      id TEXT PRIMARY KEY,
      title VARCHAR(200) NOT NULL,
      content_html TEXT NOT NULL,
      owner_id TEXT NOT NULL REFERENCES ajaia_users(id),
      created_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL
    )
  `);
  await query(`
    CREATE TABLE IF NOT EXISTS ajaia_shares (
      document_id TEXT NOT NULL REFERENCES ajaia_documents(id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES ajaia_users(id) ON DELETE CASCADE,
      role TEXT NOT NULL CHECK (role IN ('editor', 'viewer')),
      created_at TIMESTAMPTZ NOT NULL,
      PRIMARY KEY (document_id, user_id)
    )
  `);

  const pool = createDatabasePool();
  let client: PoolClient | undefined;
  try {
    client = await pool.connect();
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1::bigint)", [WORKSPACE_LOCK_ID]);
    const result = await client.query<{ count: string }>("SELECT COUNT(*)::text AS count FROM ajaia_users");

    if (result.rows[0]?.count === "0") {
      const seed: DbData = buildSeedData();
      for (const user of seed.users) await insertUser(client, user);
      for (const document of seed.documents) await insertDocument(client, document);
      for (const share of seed.shares) await insertShare(client, share);
    }

    await client.query("COMMIT");
  } catch (error) {
    if (client) await client.query("ROLLBACK");
    throw error;
  } finally {
    client?.release();
    await pool.end();
  }
}

export async function initializeDatabase(): Promise<void> {
  initialization ??= initialize().catch((error) => {
    initialization = undefined;
    throw error;
  });
  await initialization;
}

export async function insertUser(
  client: PoolClient,
  user: User,
): Promise<void> {
  await client.query(
    "INSERT INTO ajaia_users (id, name, email, color) VALUES ($1, $2, $3, $4)",
    [user.id, user.name, user.email, user.color],
  );
}

export async function insertDocument(
  client: PoolClient,
  document: DocumentRecord,
): Promise<void> {
  await client.query(
    `INSERT INTO ajaia_documents (id, title, content_html, owner_id, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [document.id, document.title, document.contentHtml, document.ownerId, document.createdAt, document.updatedAt],
  );
}

export async function insertShare(
  client: PoolClient,
  share: Share,
): Promise<void> {
  await client.query(
    "INSERT INTO ajaia_shares (document_id, user_id, role, created_at) VALUES ($1, $2, $3, $4)",
    [share.documentId, share.userId, share.role, share.createdAt],
  );
}
