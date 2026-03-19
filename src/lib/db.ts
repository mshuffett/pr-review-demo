export interface DbClient {
  query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<{ rowsAffected: number }>;
}

let client: DbClient | null = null;

export function getDb(): DbClient {
  if (!client) {
    throw new Error(
      "Database not initialized. Call initDb() before using getDb()."
    );
  }
  return client;
}

export function initDb(dbClient: DbClient): void {
  client = dbClient;
}
