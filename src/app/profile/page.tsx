"use client";

import React from "react";
import { Header } from "@/components/Header";
import { UserProfile } from "@/components/UserProfile";

export default function ProfilePage() {
  return (
    <main>
      <Header title="User Profile" />
      <UserProfile userId="1" />
    </main>
  );
}
