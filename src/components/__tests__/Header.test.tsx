import React from "react";
import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Header } from "../Header";

describe("Header", () => {
  it("renders the title", () => {
    render(<Header title="My App" />);
    expect(screen.getByText("My App")).toBeDefined();
  });

  it("renders the subtitle when provided", () => {
    render(<Header title="My App" subtitle="Welcome back" />);
    expect(screen.getByText("Welcome back")).toBeDefined();
  });

  it("does not render subtitle when not provided", () => {
    render(<Header title="My App" />);
    expect(screen.queryByText("Welcome back")).toBeNull();
  });

  it("renders navigation links by default", () => {
    render(<Header title="My App" />);
    expect(screen.getByText("Home")).toBeDefined();
    expect(screen.getByText("Profile")).toBeDefined();
    expect(screen.getByText("Settings")).toBeDefined();
  });

  it("hides navigation when showNav is false", () => {
    render(<Header title="My App" showNav={false} />);
    expect(screen.queryByText("Home")).toBeNull();
    expect(screen.queryByText("Profile")).toBeNull();
  });

  it("renders nav links with correct hrefs", () => {
    render(<Header title="My App" />);
    const homeLink = screen.getByText("Home").closest("a");
    expect(homeLink?.getAttribute("href")).toBe("/");
    const profileLink = screen.getByText("Profile").closest("a");
    expect(profileLink?.getAttribute("href")).toBe("/profile");
  });
});
