"use client";

import { onAuthStateChanged } from "firebase/auth";
import { useEffect, useState } from "react";
import Link from "next/link";
import { auth } from "@/lib/firebase-client";

export default function HistoryPage() {
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (user) => {
      if (!user) return;
      const token = await user.getIdToken();
      const res = await fetch("/api/history", { headers: { Authorization: `Bearer ${token}` } });
      const data = await res.json();
      setItems(data.items ?? []);
    });
    return () => unsub();
  }, []);

  return (
    <main className="mx-auto max-w-3xl p-4">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Prediction History</h1>
        <Link href="/app" className="text-green-700">Back</Link>
      </div>
      <ul className="space-y-2">
        {items.map((item) => (
          <li key={item.id} className="rounded bg-white p-3 shadow">{new Date(item.createdAt).toLocaleString()} — {item.result.topLabel} ({(item.result.topConfidence * 100).toFixed(1)}%)</li>
        ))}
      </ul>
    </main>
  );
}
