import io
import os

from fastapi.testclient import TestClient
from PIL import Image

os.environ.setdefault("ML_SERVICE_API_KEY", "dev-secret")

from app.main import app  # noqa: E402

client = TestClient(app)


def create_image_bytes() -> bytes:
    image = Image.new("RGB", (16, 16), color=(20, 180, 40))
    buff = io.BytesIO()
    image.save(buff, format="PNG")
    return buff.getvalue()


def test_health():
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"ok": True}


def test_predict():
    payload = create_image_bytes()
    response = client.post(
        "/predict",
        headers={"X-ML-KEY": "dev-secret"},
        files={"image": ("sample.png", payload, "image/png")},
    )
    assert response.status_code == 200
    body = response.json()
    assert "topLabel" in body
    assert len(body["topK"]) <= 5
