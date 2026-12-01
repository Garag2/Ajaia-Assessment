import { neon, Pool, neonConfig } from "@neondatabase/serverless";
import ws from "ws";

const databaseUrl =
  process.env.DATABASE_URL ??
  process.env.POSTGRES_URL ??
  process.env.POSTGRES_PRISMA_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured");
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
