import { neon, Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

import { getDatabaseConnectionString } from "./database-config";

const databaseUrl = getDatabaseConnectionString();

if (!databaseUrl) {
  throw new Error("A Postgres connection URL is not configured");
}

neonConfig.webSocketConstructor = ws;

export const sql = neon(databaseUrl);

export function createDatabasePool(): Pool {
  return new Pool({ connectionString: databaseUrl, max: 1 });
}

export async function query<Row = Record<string, unknown>>(
  statement: string,
  parameters: unknown[] = [],
): Promise<Row[]> {
  return (await sql.query(statement, parameters)) as Row[];
}
