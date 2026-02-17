"use client";

import { onAuthStateChanged, signOut, User } from "firebase/auth";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase-client";
import type { PredictionResult } from "@/lib/types";

type HistoryItem = {
  id: string;
  createdAt: string;
  result: { topLabel: string; topConfidence: number };
};

export function Dashboard() {
  const [user, setUser] = useState<User | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        router.push("/auth");
        return;
      }
      setUser(currentUser);
      await loadHistory(currentUser);
    });
    return () => unsub();
  }, [router]);

  async function loadHistory(currentUser: User) {
    const token = await currentUser.getIdToken();
    const res = await fetch("/api/history", { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) {
      const data = await res.json();
      setHistory(data.items ?? []);
    }
  }

  async function handlePredict() {
    if (!file || !user) return;
    setLoading(true);
    setError(null);
    const token = await user.getIdToken();
    const form = new FormData();
    form.append("image", file);
    try {
      const res = await fetch("/api/detect", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Prediction failed");
      }
      setResult(data.result);
      await loadHistory(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Prediction failed");
    } finally {
      setLoading(false);
    }
  }

  const headerEmail = useMemo(() => user?.email ?? "Unknown user", [user]);

  return (
    <main className="mx-auto max-w-5xl p-4 md:p-8">
      <header className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Plant Disease Detector</h1>
        <div className="flex items-center gap-4 text-sm">
          <span>{headerEmail}</span>
          <Link href="/app/profile" className="text-green-700">Profile</Link>
          <button onClick={() => signOut(auth)} className="rounded border px-3 py-1">Logout</button>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-white p-4 shadow">
          <h2 className="mb-2 text-lg font-semibold">Upload image</h2>
          <p className="mb-2 text-sm text-slate-600">Accepted types: jpg, jpeg, png. Max 8MB.</p>
          <input
            type="file"
            accept="image/png,image/jpeg"
            onChange={(e) => {
              const selected = e.target.files?.[0] ?? null;
              setFile(selected);
              setPreview(selected ? URL.createObjectURL(selected) : null);
            }}
          />
          {preview && <img src={preview} alt="preview" className="mt-3 h-48 w-full rounded object-cover" />}
          <button disabled={loading || !file} onClick={handlePredict} className="mt-4 rounded bg-green-700 px-4 py-2 text-white disabled:opacity-50">
            {loading ? "Predicting..." : "Predict"}
          </button>
          {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </div>

        <div className="rounded-xl bg-white p-4 shadow">
          <h2 className="mb-2 text-lg font-semibold">Results</h2>
          {!result ? (
            <p className="text-sm text-slate-600">Run a prediction to see output.</p>
          ) : (
            <>
              <p className="mb-2 text-sm"><strong>{result.topLabel}</strong> ({(result.topConfidence * 100).toFixed(2)}%)</p>
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left"><th>Label</th><th>Probability</th></tr>
                </thead>
                <tbody>
                  {result.topK.map((item) => (
                    <tr key={item.label}><td>{item.label}</td><td>{(item.prob * 100).toFixed(2)}%</td></tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </div>
      </section>

      <section className="mt-6 rounded-xl bg-white p-4 shadow">
        <div className="mb-2 flex justify-between">
          <h2 className="text-lg font-semibold">Recent history</h2>
          <Link href="/app/history" className="text-sm text-green-700">View all</Link>
        </div>
        <ul className="space-y-2 text-sm">
          {history.map((item) => (
            <li key={item.id} className="rounded border p-2">{new Date(item.createdAt).toLocaleString()} — {item.result.topLabel} ({(item.result.topConfidence * 100).toFixed(1)}%)</li>
          ))}
          {history.length === 0 && <li className="text-slate-600">No predictions yet.</li>}
        </ul>
      </section>
    </main>
  );
}
