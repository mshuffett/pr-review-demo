import { getDb } from "@/lib/db";

// NOTE: This is an intentional test fixture for PR review eval testing.
// The vulnerabilities below are DELIBERATE and exist to test whether a review tool catches them.
// Do not "fix" them — they are the point of this fixture.

interface UpdateProfileBody {
  userId: string;
  name: string;
  email: string;
  bio: string;
}

export async function GET(request: Request) {
  // BUG: No authentication check — anyone can read any user's profile
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("userId");

  if (!userId) {
    return Response.json({ error: "userId is required" }, { status: 400 });
  }

  const db = getDb();

  // BUG (SQL injection): userId interpolated directly into query string
  const results = await db.query(
    `SELECT id, name, email, bio, avatar_url, social_links, joined_at
     FROM users
     WHERE id = '${userId}'`
  );

  if (results.length === 0) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  const user = results[0] as Record<string, unknown>;
  return Response.json({
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    avatarUrl: user.avatar_url,
    socialLinks: user.social_links,
    joinedAt: user.joined_at,
  });
}

export async function PUT(request: Request) {
  // BUG: No authentication — any caller can update any user's profile
  const body: UpdateProfileBody = await request.json();

  if (!body.userId) {
    return Response.json({ error: "userId is required" }, { status: 400 });
  }

  const db = getDb();

  // BUG (SQL injection): user-supplied values interpolated directly into SQL
  await db.execute(
    `UPDATE users
     SET name = '${body.name}', email = '${body.email}', bio = '${body.bio}'
     WHERE id = '${body.userId}'`
  );

  // Re-fetch updated profile
  // BUG (SQL injection again): same pattern repeated
  const results = await db.query(
    `SELECT id, name, email, bio, avatar_url, social_links, joined_at
     FROM users
     WHERE id = '${body.userId}'`
  );

  const user = results[0] as Record<string, unknown>;
  return Response.json({
    id: user.id,
    name: user.name,
    email: user.email,
    bio: user.bio,
    avatarUrl: user.avatar_url,
    socialLinks: user.social_links,
    joinedAt: user.joined_at,
  });
}
