import { describe, it, expect, vi, beforeEach } from "vitest";
import { GET, PUT } from "../route";

// Mock the db module
const mockQuery = vi.fn();
const mockExecute = vi.fn();

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    query: mockQuery,
    execute: mockExecute,
  }),
}));

function makeRequest(url: string, init?: RequestInit): Request {
  return new Request(url, init);
}

describe("GET /api/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 when userId is missing", async () => {
    const req = makeRequest("http://localhost/api/profile");
    const res = await GET(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("userId is required");
  });

  it("returns 404 when user not found", async () => {
    mockQuery.mockResolvedValue([]);
    const req = makeRequest("http://localhost/api/profile?userId=999");
    const res = await GET(req);
    expect(res.status).toBe(404);
    const body = await res.json();
    expect(body.error).toBe("User not found");
  });

  it("returns user profile when found", async () => {
    mockQuery.mockResolvedValue([
      {
        id: "1",
        name: "Alice",
        email: "alice@example.com",
        bio: "Hello",
        avatar_url: "https://example.com/avatar.png",
        social_links: { twitter: "https://twitter.com/alice" },
        joined_at: "2024-01-01",
      },
    ]);
    const req = makeRequest("http://localhost/api/profile?userId=1");
    const res = await GET(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.id).toBe("1");
    expect(body.name).toBe("Alice");
    expect(body.email).toBe("alice@example.com");
    expect(body.avatarUrl).toBe("https://example.com/avatar.png");
  });

  it("uses parameterized query (no SQL injection)", async () => {
    mockQuery.mockResolvedValue([]);
    const maliciousId = "1'; DROP TABLE users; --";
    const req = makeRequest(
      `http://localhost/api/profile?userId=${encodeURIComponent(maliciousId)}`
    );
    await GET(req);
    // The query should use parameterized form, not string interpolation
    expect(mockQuery).toHaveBeenCalledWith(
      expect.stringContaining("$1"),
      [maliciousId]
    );
    // Should NOT contain the raw malicious string in the SQL
    const sqlArg = mockQuery.mock.calls[0][0];
    expect(sqlArg).not.toContain(maliciousId);
  });
});

describe("PUT /api/profile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns 400 when body is not valid JSON", async () => {
    const req = makeRequest("http://localhost/api/profile", {
      method: "PUT",
      body: "not-json",
    });
    const res = await PUT(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("Invalid JSON body");
  });

  it("returns 400 when userId is missing", async () => {
    const req = makeRequest("http://localhost/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Alice", email: "a@b.com", bio: "hi" }),
    });
    const res = await PUT(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("userId is required");
  });

  it("returns 400 when name is empty", async () => {
    const req = makeRequest("http://localhost/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: "1",
        name: "",
        email: "a@b.com",
        bio: "hi",
      }),
    });
    const res = await PUT(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("name is required");
  });

  it("returns 400 when email is invalid", async () => {
    const req = makeRequest("http://localhost/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: "1",
        name: "Alice",
        email: "not-an-email",
        bio: "hi",
      }),
    });
    const res = await PUT(req);
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe("A valid email is required");
  });

  it("updates and returns user profile on valid input", async () => {
    mockExecute.mockResolvedValue({ rowsAffected: 1 });
    mockQuery.mockResolvedValue([
      {
        id: "1",
        name: "Alice Updated",
        email: "alice2@example.com",
        bio: "Updated bio",
        avatar_url: null,
        social_links: null,
        joined_at: "2024-01-01",
      },
    ]);

    const req = makeRequest("http://localhost/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: "1",
        name: "Alice Updated",
        email: "alice2@example.com",
        bio: "Updated bio",
      }),
    });
    const res = await PUT(req);
    expect(res.status).toBe(200);
    const body = await res.json();
    expect(body.name).toBe("Alice Updated");
    expect(body.email).toBe("alice2@example.com");
  });

  it("uses parameterized queries in UPDATE (no SQL injection)", async () => {
    mockExecute.mockResolvedValue({ rowsAffected: 1 });
    mockQuery.mockResolvedValue([
      {
        id: "1",
        name: "Bob",
        email: "bob@test.com",
        bio: "'; DROP TABLE users;--",
        avatar_url: null,
        social_links: null,
        joined_at: "2024-01-01",
      },
    ]);

    const req = makeRequest("http://localhost/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userId: "1",
        name: "Bob",
        email: "bob@test.com",
        bio: "'; DROP TABLE users;--",
      }),
    });
    await PUT(req);

    // execute should use parameterized form
    expect(mockExecute).toHaveBeenCalledWith(
      expect.stringContaining("$1"),
      expect.arrayContaining(["Bob", "bob@test.com"])
    );
    const sqlArg = mockExecute.mock.calls[0][0];
    expect(sqlArg).not.toContain("DROP TABLE");
  });
});
