import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { db, storage } from "@/lib/firebase-admin";
import { isSupportedImage, MAX_IMAGE_BYTES } from "@/lib/validation";
import { verifyBearerToken } from "@/lib/server-auth";

export async function POST(req: NextRequest) {
  try {
    const decoded = await verifyBearerToken(req.headers.get("authorization"));
    const form = await req.formData();
    const image = form.get("image");

    if (!(image instanceof File)) {
      return NextResponse.json({ error: "Missing image field" }, { status: 400 });
    }
    if (!isSupportedImage(image.type)) {
      return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
    }
    if (image.size > MAX_IMAGE_BYTES) {
      return NextResponse.json({ error: "File too large" }, { status: 413 });
    }

    const fileBuffer = Buffer.from(await image.arrayBuffer());
    const mlForm = new FormData();
    mlForm.append("image", new Blob([fileBuffer], { type: image.type }), image.name);

    const mlResp = await fetch(`${process.env.ML_SERVICE_URL}/predict`, {
      method: "POST",
      headers: { "X-ML-KEY": process.env.ML_SERVICE_API_KEY ?? "" },
      body: mlForm
    });

    if (!mlResp.ok) {
      const errBody = await mlResp.text();
      return NextResponse.json({ error: `ML service error: ${errBody}` }, { status: 502 });
    }

    const result = await mlResp.json();

    let storagePath: string | undefined;
    let downloadUrl: string | undefined;
    if (process.env.ENABLE_STORAGE_UPLOAD === "true") {
      storagePath = `uploads/${decoded.uid}/${Date.now()}-${image.name}`;
      const bucket = storage.bucket();
      const file = bucket.file(storagePath);
      await file.save(fileBuffer, { contentType: image.type });
      const [url] = await file.getSignedUrl({ action: "read", expires: Date.now() + 24 * 60 * 60 * 1000 });
      downloadUrl = url;
    }

    const predictionDoc = {
      uid: decoded.uid,
      createdAt: FieldValue.serverTimestamp(),
      image: {
        storagePath,
        downloadUrl,
        originalFilename: image.name,
        contentType: image.type,
        sizeBytes: image.size
      },
      result: {
        topLabel: result.topLabel,
        topConfidence: result.topConfidence,
        topK: result.topK
      },
      model: {
        version: result.modelVersion,
        runtime: "fastapi",
        latencyMs: result.latencyMs
      }
    };

    await db.collection("users").doc(decoded.uid).set(
      {
        email: decoded.email ?? null,
        createdAt: FieldValue.serverTimestamp()
      },
      { merge: true }
    );

    await db.collection("predictions").add(predictionDoc);

    return NextResponse.json({ result });
  } catch (error) {
    if (error instanceof Error && error.message === "Missing token") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    console.error("/api/detect error", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
