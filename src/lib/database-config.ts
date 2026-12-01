const DATABASE_URL_SUFFIXES = [
  "DATABASE_URL",
  "POSTGRES_URL",
  "POSTGRES_PRISMA_URL",
  "POSTGRES_URL_NON_POOLING",
  "POSTGRES_URL_NO_SSL",
] as const;

/** Supports standard Vercel names and provider-prefixed integration names. */
export function getDatabaseConnectionString(
  environment: NodeJS.ProcessEnv = process.env,
): string | undefined {
  for (const suffix of DATABASE_URL_SUFFIXES) {
    const direct = environment[suffix];
    if (direct) return direct;

    const prefixed = Object.entries(environment).find(
      ([name, value]) => value && name.endsWith(`_${suffix}`),
    )?.[1];
    if (prefixed) return prefixed;
  }
  return undefined;
}
