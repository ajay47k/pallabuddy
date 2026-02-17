import { describe, expect, it } from "vitest";
import { isSupportedImage } from "@/lib/validation";

describe("image validation", () => {
  it("accepts png and jpeg", () => {
    expect(isSupportedImage("image/png")).toBe(true);
    expect(isSupportedImage("image/jpeg")).toBe(true);
  });

  it("rejects unsupported types", () => {
    expect(isSupportedImage("application/pdf")).toBe(false);
  });
});
