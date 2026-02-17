from __future__ import annotations

import json
from abc import ABC, abstractmethod
from pathlib import Path
from time import perf_counter

import numpy as np
from PIL import Image


class ModelRunner(ABC):
    @abstractmethod
    def predict(self, image: Image.Image) -> dict:
        raise NotImplementedError


class BaselineRunner(ModelRunner):
    LABELS = [
        "healthy_leaf",
        "powdery_mildew",
        "leaf_spot",
        "rust",
        "blight",
        "mosaic_virus",
    ]

    def predict(self, image: Image.Image) -> dict:
        start = perf_counter()
        arr = np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0
        means = arr.mean(axis=(0, 1))
        vari = arr.var(axis=(0, 1)).mean()

        scores = np.array(
            [
                means[1] * 1.4,
                means[0] * 1.1 + vari,
                means[2] + vari * 1.5,
                (means[0] + means[1]) / 2,
                (1 - means[1]) + vari,
                (means.mean()) * 0.9,
            ]
        )
        probs = np.exp(scores) / np.exp(scores).sum()
        top_idx = int(np.argmax(probs))
        topk_idx = probs.argsort()[::-1][:5]
        latency = (perf_counter() - start) * 1000

        return {
            "topLabel": self.LABELS[top_idx],
            "topConfidence": float(probs[top_idx]),
            "topK": [
                {"label": self.LABELS[i], "prob": float(probs[i])}
                for i in topk_idx
            ],
            "allProbs": {self.LABELS[i]: float(probs[i]) for i in range(len(self.LABELS))},
            "latencyMs": round(latency, 2),
        }


class TorchRunner(ModelRunner):
    def __init__(self, model_path: Path, labels_path: Path):
        import torch

        self.torch = torch
        self.model = torch.jit.load(str(model_path), map_location="cpu")
        self.model.eval()
        self.labels = json.loads(labels_path.read_text())

    def predict(self, image: Image.Image) -> dict:
        start = perf_counter()
        img = image.convert("RGB").resize((224, 224))
        arr = np.asarray(img, dtype=np.float32) / 255.0
        arr = np.transpose(arr, (2, 0, 1))[None, :, :, :]
        tensor = self.torch.from_numpy(arr)

        with self.torch.no_grad():
            logits = self.model(tensor)
            probs = self.torch.softmax(logits, dim=1).numpy()[0]

        top_idx = int(np.argmax(probs))
        topk_idx = probs.argsort()[::-1][:5]
        latency = (perf_counter() - start) * 1000
        return {
            "topLabel": self.labels[top_idx],
            "topConfidence": float(probs[top_idx]),
            "topK": [
                {"label": self.labels[i], "prob": float(probs[i])}
                for i in topk_idx
            ],
            "allProbs": {self.labels[i]: float(probs[i]) for i in range(len(self.labels))},
            "latencyMs": round(latency, 2),
        }


def load_runner(models_dir: Path) -> ModelRunner:
    model_path = models_dir / "model.pt"
    labels_path = models_dir / "labels.json"
    if model_path.exists() and labels_path.exists():
        try:
            return TorchRunner(model_path, labels_path)
        except Exception:
            return BaselineRunner()
    return BaselineRunner()
