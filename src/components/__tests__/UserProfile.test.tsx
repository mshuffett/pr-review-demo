import React from "react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { UserProfile } from "../UserProfile";

// Mock fetch globally
const mockFetch = vi.fn();
global.fetch = mockFetch;

const mockProfile = {
  id: "1",
  name: "Alice Smith",
  email: "alice@example.com",
  bio: "Hello world",
  avatarUrl: "https://example.com/avatar.png",
  socialLinks: {
    twitter: "https://twitter.com/alice",
    github: "https://github.com/alice",
    website: "https://alice.dev",
  },
  joinedAt: "2024-01-01",
};

function mockFetchSuccess(data: unknown = mockProfile) {
  mockFetch.mockResolvedValueOnce({
    ok: true,
    json: () => Promise.resolve(data),
  });
}

function mockFetchError(status = 500) {
  mockFetch.mockResolvedValueOnce({
    ok: false,
    status,
    json: () => Promise.resolve({ error: "Server error" }),
  });
}

describe("UserProfile", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("shows loading state initially", () => {
    // Never resolve the fetch
    mockFetch.mockReturnValueOnce(new Promise(() => {}));
    render(<UserProfile userId="1" />);
    expect(screen.getByText("Loading profile...")).toBeDefined();
  });

  it("renders profile data after loading", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });
    expect(screen.getByText("alice@example.com")).toBeDefined();
  });

  it("renders avatar with fallback when avatarUrl is undefined", async () => {
    mockFetchSuccess({ ...mockProfile, avatarUrl: undefined });
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });
    const img = screen.getByAltText("Alice Smith's avatar") as HTMLImageElement;
    expect(img.src).toContain("default-avatar.png");
  });

  it("renders avatar with provided URL", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });
    const img = screen.getByAltText("Alice Smith's avatar") as HTMLImageElement;
    expect(img.src).toContain("example.com/avatar.png");
  });

  it("renders social links when present", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Twitter")).toBeDefined();
    });
    expect(screen.getByText("GitHub")).toBeDefined();
    expect(screen.getByText("Website")).toBeDefined();
  });

  it("does not crash when socialLinks is undefined", async () => {
    mockFetchSuccess({ ...mockProfile, socialLinks: undefined });
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });
    // No social links should be rendered
    expect(screen.queryByText("Twitter")).toBeNull();
    expect(screen.queryByText("GitHub")).toBeNull();
  });

  it("does not render bio as raw HTML (XSS prevention)", async () => {
    const xssBio = '<script>alert("xss")</script><b>bold</b>';
    mockFetchSuccess({ ...mockProfile, bio: xssBio });
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });
    // The bio should be escaped, not rendered as HTML
    const container = document.querySelector(".whitespace-pre-wrap");
    expect(container).not.toBeNull();
    // Should NOT contain actual script or bold elements
    expect(container!.querySelector("script")).toBeNull();
    expect(container!.querySelector("b")).toBeNull();
    // Should contain the escaped text
    expect(container!.textContent).toContain("&lt;script&gt;");
  });

  it("shows error when profile fetch fails", async () => {
    mockFetchError(500);
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Failed to load profile")).toBeDefined();
    });
  });

  it("enters edit mode when Edit button is clicked", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });

    await userEvent.click(screen.getByText("Edit Profile"));
    expect(screen.getByPlaceholderText("Name")).toBeDefined();
    expect(screen.getByPlaceholderText("Email")).toBeDefined();
    expect(screen.getByPlaceholderText("Bio")).toBeDefined();
  });

  it("cancels edit mode", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });

    await userEvent.click(screen.getByText("Edit Profile"));
    await userEvent.click(screen.getByText("Cancel"));
    // Should be back in view mode
    expect(screen.getByText("Alice Smith")).toBeDefined();
    expect(screen.queryByPlaceholderText("Name")).toBeNull();
  });

  it("shows validation error when name is empty on save", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });

    await userEvent.click(screen.getByText("Edit Profile"));
    const nameInput = screen.getByPlaceholderText("Name");
    await userEvent.clear(nameInput);
    await userEvent.click(screen.getByText("Save"));

    await waitFor(() => {
      expect(screen.getByText("Name is required")).toBeDefined();
    });
  });

  it("shows validation error when email is invalid on save", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });

    await userEvent.click(screen.getByText("Edit Profile"));
    const emailInput = screen.getByPlaceholderText("Email");
    await userEvent.clear(emailInput);
    await userEvent.type(emailInput, "not-an-email");
    await userEvent.click(screen.getByText("Save"));

    await waitFor(() => {
      expect(screen.getByText("A valid email is required")).toBeDefined();
    });
  });

  it("saves profile successfully", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });

    await userEvent.click(screen.getByText("Edit Profile"));

    const nameInput = screen.getByPlaceholderText("Name");
    await userEvent.clear(nameInput);
    await userEvent.type(nameInput, "Alice Updated");

    // Mock the PUT response
    mockFetchSuccess({ ...mockProfile, name: "Alice Updated" });

    await userEvent.click(screen.getByText("Save"));

    await waitFor(() => {
      expect(screen.getByText("Alice Updated")).toBeDefined();
    });
    // Should be back in view mode
    expect(screen.queryByPlaceholderText("Name")).toBeNull();
  });

  it("shows error when save fails", async () => {
    mockFetchSuccess();
    render(<UserProfile userId="1" />);
    await waitFor(() => {
      expect(screen.getByText("Alice Smith")).toBeDefined();
    });

    await userEvent.click(screen.getByText("Edit Profile"));

    // Mock the PUT response as failure
    mockFetchError(500);

    await userEvent.click(screen.getByText("Save"));

    await waitFor(() => {
      expect(screen.getByText("Failed to update profile")).toBeDefined();
    });
  });
});
