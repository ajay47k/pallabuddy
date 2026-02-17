import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/firebase-admin";
import { verifyBearerToken } from "@/lib/server-auth";

export async function GET(req: NextRequest) {
  try {
    const decoded = await verifyBearerToken(req.headers.get("authorization"));
    const countSnap = await db.collection("predictions").where("uid", "==", decoded.uid).count().get();
    return NextResponse.json({ uid: decoded.uid, email: decoded.email, predictionCount: countSnap.data().count });
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
}
