import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase-admin";
import { verifyBearerToken } from "@/lib/server-auth";

export async function GET(req: NextRequest) {
  try {
    const decoded = await verifyBearerToken(req.headers.get("authorization"));
    const snapshot = await db
      .collection("predictions")
      .where("uid", "==", decoded.uid)
      .orderBy("createdAt", "desc")
      .limit(20)
      .get();

    const items = snapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate?.()?.toISOString?.() ?? new Date().toISOString()
      };
    });

    return NextResponse.json({ items });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
