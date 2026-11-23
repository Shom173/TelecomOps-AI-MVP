# TelecomOps AI — Intelligent Network Operations MVP

A public-safe portfolio project demonstrating synthetic telecom infrastructure monitoring,
machine-learning anomaly detection, incident triage and AI-assisted investigation guidance.

**This is a simulation.** It does not connect to any employer, carrier, production network,
real server, monitoring platform or customer system. All names, telemetry and incidents are
synthetic and generated locally by the application.

## Features
- Synthetic multi-application infrastructure inventory.
- Synthetic CPU, memory, latency and file-generation telemetry.
- Isolation Forest anomaly detection.
- Incident queue with severity and evidence.
- Investigation guidance generated from observed synthetic metrics.
- React dashboard with performance chart, inventory, incidents and log intelligence.

## Architecture
- Frontend: React + Vite + Recharts.
- Backend: FastAPI.
- ML: scikit-learn Isolation Forest.
- Data: deterministic synthetic generator; no confidential datasets.

## Run locally

### Backend
```bash
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```
Backend docs: http://127.0.0.1:8000/docs

### Frontend (new terminal)
```bash
cd frontend
npm install
npm run dev
```
Open the Vite URL printed in the terminal (usually http://localhost:5173).

## Deploy for free
- Frontend: Vercel (root directory `frontend`, build command `npm run build`, output directory `dist`).
- Backend: Render free web service (root directory `backend`, build command `pip install -r requirements.txt`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
- Set frontend environment variable `VITE_API_URL` to the deployed backend URL, then redeploy.
Free-tier availability, sleep behaviour and limits may change; check provider terms before deployment.

## ML note
Isolation Forest is trained on the generated telemetry snapshot at backend startup. The demo intentionally injects a few abnormal patterns so the feature is visible. An anomaly flag is a statistical signal, not a confirmed incident or root cause.

## Public repository hygiene
Do not add company logs, screenshots, hostnames, IP addresses, credentials, internal directory paths,
customer identifiers, proprietary runbooks or internal system names. Keep this repository synthetic.
