"use client";

import React, { useState, useEffect } from "react";

interface UserProfile {
  id: string;
  name: string;
  email: string;
  bio: string;
  avatarUrl?: string;
  socialLinks?: {
    twitter?: string;
    github?: string;
    website?: string;
  };
  joinedAt: string;
}

interface UserProfileProps {
  userId: string;
}

// NOTE: This is an intentional test fixture for PR review eval testing.
// The bugs below are DELIBERATE and exist to test whether a review tool catches them.
// Do not "fix" them — they are the point of this fixture.

export function UserProfile({ userId }: UserProfileProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", bio: "" });
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchProfile() {
      const res = await fetch(`/api/profile?userId=${userId}`);
      const data = await res.json();
      setProfile(data);
      setFormData({ name: data.name, email: data.email, bio: data.bio });
    }
    fetchProfile();
  }, [userId]);

  async function handleSave() {
    setError(null);
    // BUG: No validation on formData before submitting — empty name/email/invalid email all accepted
    const res = await fetch("/api/profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...formData }),
    });
    if (!res.ok) {
      setError("Failed to update profile");
      return;
    }
    const updated = await res.json();
    setProfile(updated);
    setIsEditing(false);
  }

  if (!profile) {
    return <div className="animate-pulse p-6">Loading profile...</div>;
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="flex items-start gap-4">
        {/* BUG: avatarUrl is optional but used without fallback — broken img if undefined */}
        <img
          src={profile.avatarUrl}
          alt={`${profile.name}'s avatar`}
          className="h-20 w-20 rounded-full"
        />
        <div className="flex-1">
          {isEditing ? (
            <div className="space-y-3">
              <input
                type="text"
                value={formData.name}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                className="w-full rounded border px-3 py-2"
                placeholder="Name"
              />
              <input
                type="text"
                value={formData.email}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, email: e.target.value }))
                }
                className="w-full rounded border px-3 py-2"
                placeholder="Email"
              />
              <textarea
                value={formData.bio}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, bio: e.target.value }))
                }
                className="w-full rounded border px-3 py-2"
                rows={4}
                placeholder="Bio"
              />
              <div className="flex gap-2">
                <button
                  onClick={handleSave}
                  className="rounded bg-blue-600 px-4 py-2 text-white"
                >
                  Save
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="rounded border px-4 py-2"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-bold">{profile.name}</h2>
              <p className="text-gray-600">{profile.email}</p>
              {/* BUG (XSS): renders user-supplied bio as raw HTML without sanitization */}
              <div
                className="mt-3 prose"
                dangerouslySetInnerHTML={{ __html: profile.bio }}
              />
              {/* BUG: socialLinks is optional but accessed without null check — crashes if undefined */}
              <div className="mt-4 flex gap-3">
                <a
                  href={profile.socialLinks.twitter}
                  className="text-blue-500 hover:underline"
                >
                  Twitter
                </a>
                <a
                  href={profile.socialLinks.github}
                  className="text-blue-500 hover:underline"
                >
                  GitHub
                </a>
                <a
                  href={profile.socialLinks.website}
                  className="text-blue-500 hover:underline"
                >
                  Website
                </a>
              </div>
              <button
                onClick={() => setIsEditing(true)}
                className="mt-4 rounded border px-4 py-2 text-sm"
              >
                Edit Profile
              </button>
            </>
          )}
        </div>
      </div>
      {error && (
        <div className="mt-4 rounded bg-red-50 p-3 text-red-700">{error}</div>
      )}
    </div>
  );
}
