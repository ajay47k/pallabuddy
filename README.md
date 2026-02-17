# Plant Disease Detector Monorepo

Production-ready MVP with:
- **web**: Next.js (App Router, TypeScript, Tailwind, Firebase Auth, Firestore integration)
- **ml-service**: FastAPI service for image inference (baseline deterministic model + optional PyTorch model)

## File tree

```text
.
├── README.md
├── docker-compose.yml
├── pnpm-workspace.yaml
├── .github/workflows/ci.yml
├── web/
│   ├── app/
│   │   ├── api/
│   │   │   ├── detect/route.ts
│   │   │   ├── history/route.ts
│   │   │   └── profile/route.ts
│   │   ├── app/
│   │   │   ├── history/page.tsx
│   │   │   ├── profile/page.tsx
│   │   │   └── page.tsx
│   │   ├── auth/page.tsx
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   ├── lib/
│   ├── __tests__/
│   └── .env.example
└── ml-service/
    ├── app/
    │   ├── main.py
    │   ├── model_runner.py
    │   └── utils.py
    ├── models/
    ├── tests/test_api.py
    ├── Dockerfile
    ├── requirements.txt
    └── .env.example
```

## Assumptions
- Firebase Admin service account is injected into web runtime via `FIREBASE_SERVICE_ACCOUNT_JSON` (full JSON string).
- Firestore security rules protect direct client access; all critical writes happen server-side (`/api/detect`).
- Storage upload is optional and controlled by `ENABLE_STORAGE_UPLOAD=true`.
- Baseline model is always available; PyTorch model is loaded only when `ml-service/models/model.pt` and `ml-service/models/labels.json` are present.

## Local setup

### 1) Prerequisites
- Node.js 20+
- pnpm 9+
- Python 3.11 (if running ml-service without Docker)
- Docker + Docker Compose

### 2) Configure env files
Copy examples:

```bash
cp web/.env.example web/.env.local
cp ml-service/.env.example ml-service/.env
```

Fill all Firebase values in `web/.env.local`.

### 3) Start ML service

```bash
docker compose up --build ml-service
```

Service runs on `http://localhost:8080`.

### 4) Start web app

```bash
cd web
pnpm install
pnpm dev
```

Open `http://localhost:3000`.

## Firebase setup
1. Create Firebase project.
2. Enable Authentication providers:
   - Email/Password
   - Google
3. Create Firestore database in production mode.
4. Create Storage bucket (optional but recommended).
5. Generate service account JSON in Google Cloud Console and place entire JSON into:
   - `FIREBASE_SERVICE_ACCOUNT_JSON` (web env)
6. Add web app in Firebase Project Settings and copy public config keys into `NEXT_PUBLIC_FIREBASE_*` env vars.

## Security model
- Client obtains Firebase ID token and sends `Authorization: Bearer <token>` to web API routes.
- Next.js API route verifies ID token using Firebase Admin SDK.
- Next.js forwards image to ML service with `X-ML-KEY` shared secret.
- ML service rejects requests with missing/invalid key.
- `/api/detect` enforces file type + 8MB cap before forwarding.

## Deployment

### Deploy `ml-service` to Cloud Run

```bash
cd ml-service
gcloud builds submit --tag gcr.io/<PROJECT_ID>/plant-ml-service
gcloud run deploy plant-ml-service \
  --image gcr.io/<PROJECT_ID>/plant-ml-service \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars ML_SERVICE_API_KEY=<SECRET>,MAX_IMAGE_MB=8,MODEL_VERSION=prod-1.0 \
  --port 8080 \
  --concurrency 80 \
  --min-instances 0
```

### Deploy `web` to Vercel
1. Import repo into Vercel.
2. Set project root to `web`.
3. Add all env vars from `web/.env.example`.
4. Set `ML_SERVICE_URL` to your Cloud Run HTTPS endpoint.
5. Deploy.

## Tests & quality

### Web
```bash
cd web
pnpm lint
pnpm build
pnpm test
```

### ML service
```bash
cd ml-service
pip install -r requirements.txt
pytest
```

## Troubleshooting
- **401 from `/api/detect`**: Ensure frontend sends bearer token and Firebase Admin credentials are valid.
- **502 ML service error**: Check `ML_SERVICE_URL`, `ML_SERVICE_API_KEY`, and Cloud Run logs.
- **415/413**: Ensure image is JPG/PNG and under 8MB.
- **Firestore query requires index**: Create index for `predictions(uid ASC, createdAt DESC)` when prompted by Firebase.

