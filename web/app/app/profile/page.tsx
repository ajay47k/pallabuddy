"use client";

import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import Link from "next/link";
import { auth } from "@/lib/firebase-client";

export default function ProfilePage() {
  const [profile, setProfile] = useState<{ uid: string; email: string; predictionCount: number } | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch("/api/profile", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setProfile(data);
    });
    return () => unsub();
  }, []);

  return (
    <main className="mx-auto max-w-xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Profile</h1>
        <Link href="/app" className="text-green-700">Back</Link>
      </div>
      <div className="rounded bg-white p-4 shadow">
        <p><strong>Email:</strong> {profile?.email}</p>
        <p><strong>UID:</strong> {profile?.uid}</p>
        <p><strong>Predictions:</strong> {profile?.predictionCount ?? 0}</p>
      </div>
    </main>
  );
}
