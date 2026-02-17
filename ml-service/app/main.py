import logging
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, Header, HTTPException, UploadFile
from pydantic import BaseModel

from app.model_runner import load_runner
from app.utils import validate_and_load_image

load_dotenv()
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("ml-service")

app = FastAPI(title="Plant Disease ML Service")
runner = load_runner(Path(__file__).resolve().parents[1] / "models")
MAX_IMAGE_MB = float(os.getenv("MAX_IMAGE_MB", "8"))
MAX_IMAGE_BYTES = int(MAX_IMAGE_MB * 1024 * 1024)
MODEL_VERSION = os.getenv("MODEL_VERSION", "dev-0.1")
API_KEY = os.getenv("ML_SERVICE_API_KEY", "dev-secret")


class PredictResponse(BaseModel):
    topLabel: str
    topConfidence: float
    topK: list[dict]
    modelVersion: str
    latencyMs: float


@app.get("/health")
def health() -> dict:
    return {"ok": True}


@app.post("/predict", response_model=PredictResponse)
async def predict(image: UploadFile, x_ml_key: str | None = Header(default=None)) -> dict:
    if x_ml_key != API_KEY:
        raise HTTPException(status_code=401, detail="Unauthorized")

    img = await validate_and_load_image(image, MAX_IMAGE_BYTES)
    inference = runner.predict(img)

    logger.info("Prediction top=%s confidence=%.4f", inference["topLabel"], inference["topConfidence"])
    return {
        "topLabel": inference["topLabel"],
        "topConfidence": inference["topConfidence"],
        "topK": inference["topK"],
        "modelVersion": MODEL_VERSION,
        "latencyMs": inference["latencyMs"],
    }
