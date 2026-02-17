from io import BytesIO

from fastapi import HTTPException, UploadFile
from PIL import Image

SUPPORTED_TYPES = {"image/jpeg", "image/jpg", "image/png"}


async def validate_and_load_image(upload: UploadFile, max_bytes: int) -> Image.Image:
    if upload.content_type not in SUPPORTED_TYPES:
        raise HTTPException(status_code=415, detail="Unsupported file type")

    payload = await upload.read()
    if len(payload) > max_bytes:
        raise HTTPException(status_code=413, detail="File too large")

    try:
        return Image.open(BytesIO(payload))
    except Exception as exc:  # noqa: BLE001
        raise HTTPException(status_code=400, detail="Invalid image content") from exc
