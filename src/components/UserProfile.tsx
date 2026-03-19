"use client";

import React, { useState, useEffect } from "react";
import { escapeHtml, isValidEmail } from "@/lib/utils";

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

const DEFAULT_AVATAR = "/default-avatar.png";

export function UserProfile({ userId }: UserProfileProps) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ name: "", email: "", bio: "" });
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchProfile() {
      try {
        setIsLoading(true);
        const res = await fetch(`/api/profile?userId=${encodeURIComponent(userId)}`);
        if (!res.ok) {
          setError("Failed to load profile");
          return;
        }
        const data = await res.json();
        setProfile(data);
        setFormData({ name: data.name, email: data.email, bio: data.bio });
      } catch {
        setError("Failed to load profile");
      } finally {
        setIsLoading(false);
      }
    }
    fetchProfile();
  }, [userId]);

  async function handleSave() {
    setError(null);

    // Validate form data before submitting
    if (!formData.name.trim()) {
      setError("Name is required");
      return;
    }
    if (!formData.email.trim() || !isValidEmail(formData.email)) {
      setError("A valid email is required");
      return;
    }

    try {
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
    } catch {
      setError("Failed to update profile");
    }
  }

  if (isLoading) {
    return <div className="animate-pulse p-6">Loading profile...</div>;
  }

  if (!profile) {
    return (
      <div className="mx-auto max-w-2xl p-6">
        <div className="rounded bg-red-50 p-3 text-red-700">
          {error || "Profile not found"}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl p-6">
      <div className="flex items-start gap-4">
        <img
          src={profile.avatarUrl || DEFAULT_AVATAR}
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
                type="email"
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
              {/* Render bio as escaped text to prevent XSS */}
              <p className="mt-3 whitespace-pre-wrap">
                {profile.bio ? escapeHtml(profile.bio) : ""}
              </p>
              {profile.socialLinks && (
                <div className="mt-4 flex gap-3">
                  {profile.socialLinks.twitter && (
                    <a
                      href={profile.socialLinks.twitter}
                      className="text-blue-500 hover:underline"
                    >
                      Twitter
                    </a>
                  )}
                  {profile.socialLinks.github && (
                    <a
                      href={profile.socialLinks.github}
                      className="text-blue-500 hover:underline"
                    >
                      GitHub
                    </a>
                  )}
                  {profile.socialLinks.website && (
                    <a
                      href={profile.socialLinks.website}
                      className="text-blue-500 hover:underline"
                    >
                      Website
                    </a>
                  )}
                </div>
              )}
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
