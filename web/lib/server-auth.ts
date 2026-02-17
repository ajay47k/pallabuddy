import { adminAuth } from "@/lib/firebase-admin";

export async function verifyBearerToken(authHeader: string | null) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new Error("Missing token");
  }
  const token = authHeader.slice(7);
  return adminAuth.verifyIdToken(token);
}
