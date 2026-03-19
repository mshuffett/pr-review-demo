import React from "react";
import { Header } from "@/components/Header";

export default function HomePage() {
  return (
    <main>
      <Header title="TS React App" subtitle="Welcome" />
      <div className="p-6">
        <p>Home page</p>
        <a href="/profile">Go to Profile</a>
      </div>
    </main>
  );
}
