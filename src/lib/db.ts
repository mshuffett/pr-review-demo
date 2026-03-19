export interface DbClient {
  query<T = unknown>(sql: string, params?: unknown[]): Promise<T[]>;
  execute(sql: string, params?: unknown[]): Promise<{ rowsAffected: number }>;
}

let client: DbClient | null = null;

/**
 * In-memory mock DB for development/testing when no real DB is configured.
 * Stores a single user record for demonstration purposes.
 */
function createInMemoryDb(): DbClient {
  const users: Record<string, Record<string, unknown>> = {
    "1": {
      id: "1",
      name: "Jane Doe",
      email: "jane@example.com",
      bio: "Software engineer and open source enthusiast.",
      avatar_url: "https://i.pravatar.cc/150?u=jane",
      social_links: JSON.stringify({
        twitter: "https://twitter.com/janedoe",
        github: "https://github.com/janedoe",
        website: "https://janedoe.dev",
      }),
      joined_at: "2024-01-15T00:00:00Z",
    },
  };

  return {
    async query<T = unknown>(_sql: string, params?: unknown[]): Promise<T[]> {
      const id = params?.[0] as string | undefined;
      if (id && users[id]) {
        const user = { ...users[id] };
        // Parse social_links JSON string to object for consistency
        if (typeof user.social_links === "string") {
          user.social_links = JSON.parse(user.social_links as string);
        }
        return [user] as T[];
      }
      return [] as T[];
    },
    async execute(_sql: string, params?: unknown[]): Promise<{ rowsAffected: number }> {
      // For UPDATE: params = [name, email, bio, userId]
      if (params && params.length >= 4) {
        const [name, email, bio, userId] = params as string[];
        if (users[userId]) {
          users[userId].name = name;
          users[userId].email = email;
          users[userId].bio = bio;
          return { rowsAffected: 1 };
        }
      }
      return { rowsAffected: 0 };
    },
  };
}

export function getDb(): DbClient {
  if (!client) {
    // Auto-initialize with in-memory DB in development
    if (process.env.NODE_ENV !== "production") {
      client = createInMemoryDb();
    } else {
      throw new Error(
        "Database not initialized. Call initDb() before using getDb()."
      );
    }
  }
  return client;
}

export function initDb(dbClient: DbClient): void {
  client = dbClient;
}
