const SUPPORTED_TYPES = new Set(["image/jpeg", "image/jpg", "image/png"]);
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

export function validateImage(file: File) {
  if (!SUPPORTED_TYPES.has(file.type)) {
    throw new Error("Unsupported image type. Use JPG or PNG.");
  }
  if (file.size > MAX_IMAGE_BYTES) {
    throw new Error("Image exceeds 8MB size limit.");
  }
}

export function isSupportedImage(type: string) {
  return SUPPORTED_TYPES.has(type);
}

export { MAX_IMAGE_BYTES };
