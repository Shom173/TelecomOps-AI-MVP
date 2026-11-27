# TelecomOps AI — Intelligent Telecom Operations Platform

An AI/ML-powered telecom operations monitoring and anomaly detection platform built to demonstrate infrastructure monitoring, LTE network analytics, incident intelligence, and operational investigation guidance.

**Project Status:** MVP — FastAPI backend successfully deployed on Render.

> **Disclaimer:** This is a public-safe simulation and portfolio project. It does not connect to any employer, carrier, production network, real server, or customer system. Infrastructure telemetry and incidents are synthetic. LTE analytics use a historical labelled dataset.

## 1. Project Overview

TelecomOps AI combines two analytical workflows:

- **Infrastructure Operations Monitoring:** Monitors synthetic server metrics and identifies unusual operational behaviour using machine learning.
- **LTE Network Analytics:** Analyses historical LTE KPI measurements, identifies unusual network activity, and provides cell-level risk intelligence.

The platform exposes REST APIs through FastAPI and provides a React-based dashboard.

## 2. Technology Stack

| Layer | Technologies |
|---|---|
| Frontend | React, JavaScript, Vite, Recharts |
| Backend | Python, FastAPI |
| API Server | Uvicorn |
| Data Validation | Pydantic |
| Machine Learning | Scikit-learn |
| Anomaly Detection | Isolation Forest |
| Data Processing | Pandas, NumPy |
| Model Persistence | Joblib |
| Dataset | CSV |
| Model Evaluation | JSON |
| Version Control | Git, GitHub |
| Backend Hosting | Render |

## 3. Key Features

### A. Infrastructure Monitoring

- Synthetic application and server inventory.
- CPU and memory utilisation monitoring.
- Latency and file-generation metrics.
- ML-based anomaly detection.
- Incident identification and severity classification.
- Operational investigation guidance.

### B. Machine Learning-Based Anomaly Detection

The infrastructure monitoring module uses the Isolation Forest algorithm.

Input features:
- CPU utilisation
- Memory utilisation
- Latency
- Files generated per hour

The model identifies unusual telemetry patterns and classifies results as:
- Normal
- Warning
- Critical

The model is fitted on synthetic telemetry when the backend starts.

### C. LTE Network Analytics

The LTE analytics module uses historical labelled LTE measurements.

Features include:
- LTE KPI analysis.
- Cell-level historical anomaly statistics.
- Normal versus unusual measurement classification.
- Cell-level incident ranking.
- Risk categorisation.
- KPI-based investigation recommendations.

### D. Predictive LTE Analysis

A trained supervised machine-learning model analyses 11 LTE KPI features to classify network measurements as Normal or Unusual.

The system also provides an estimated unusual-event probability and risk categorisation.

The predictive engine uses historical labelled data and should not be interpreted as a validated future fault forecast.

## 4. Machine Learning Models

### Infrastructure Anomaly Detection

**Algorithm:** Isolation Forest

Implemented in:
`backend/app/ml.py`

The model detects statistically unusual patterns in synthetic infrastructure telemetry.

### LTE Supervised Classification

**Model artifact:**
`backend/artifacts/lte_best_model.joblib`

The trained model is used for LTE KPI classification through the `/api/lte/predict` endpoint.

### LTE Unsupervised Model Artifact

`backend/artifacts/lte_isolation_forest.joblib`

This trained artifact is included in the repository. It is not currently loaded by the LTE router shown in the implementation.

### Model Evaluation

Model evaluation information is stored in:

`backend/artifacts/model_metrics.json`

## 5. Dataset

The LTE historical dataset is stored at:

`datasets/lte_anomaly/train.csv`

The dataset contains labelled LTE measurements and KPI features used by the supervised model and historical cell analysis.

The infrastructure monitoring workflow separately uses generated synthetic telemetry.

## 6. System Architecture

```text
                  React Frontend
                       |
                       |
                 REST API Calls
                       |
                       v
                FastAPI Backend
                       |
             ---------------------
             |                   |
             v                   v
     Infrastructure          LTE Analytics
       Monitoring                Module
             |                   |
             v                   v
       Isolation Forest     Trained ML Model
             |                   |
             v                   v
      Anomaly Scoring       LTE Classification
             |                   |
             ---------------------
                       |
                       v
              API Responses
                       |
                       v
                Dashboard
```

## 7. Backend API Endpoints

### Infrastructure APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Backend health check |
| GET | `/api/overview` | Infrastructure overview |
| GET | `/api/applications` | Application inventory |
| GET | `/api/servers` | Server inventory |
| GET | `/api/metrics` | Server telemetry |
| GET | `/api/incidents` | Infrastructure incidents |
| GET | `/api/assistant/{server_id}` | Server investigation guidance |

### LTE Analytics APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/lte/overview` | LTE dataset overview |
| GET | `/api/lte/models` | Model performance metrics |
| GET | `/api/lte/cells` | Cell-level statistics |
| GET | `/api/lte/incidents` | Historical LTE incident intelligence |
| POST | `/api/lte/predict` | LTE anomaly classification |
| GET | `/api/lte/predictive/cell/{cell_name}` | Historical cell analysis |
| POST | `/api/lte/predictive/analyse` | KPI-based predictive analysis |

Interactive API documentation is available through FastAPI Swagger UI at `/docs`.

## 8. Project Structure

```text
TelecomOps-AI-MVP/
│
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── ml.py
│   │   ├── lte.py
│   │   ├── predictive_engine.py
│   │   ├── train_lte_model.py
│   │   ├── data.py
│   │   └── ...
│   │
│   ├── artifacts/
│   │   ├── lte_best_model.joblib
│   │   ├── lte_isolation_forest.joblib
│   │   └── model_metrics.json
│   │
│   └── requirements.txt
│
├── datasets/
│   └── lte_anomaly/
│       └── train.csv
│
├── frontend/
│
├── .gitignore
└── README.md
```

## 9. Local Setup and Execution

### Prerequisites

- Python 3
- Node.js and npm
- Git

### Clone the repository

```bash
git clone https://github.com/Shom173/TelecomOps-AI-MVP.git
cd TelecomOps-AI-MVP
```

### Backend Setup

Create a virtual environment:

```powershell
python -m venv .venv
```

Activate it:

```powershell
.\.venv\Scripts\Activate.ps1
```

Install dependencies:

```powershell
pip install -r backend/requirements.txt
```

Start the backend:

```powershell
python -m uvicorn app.main:app --reload --app-dir backend
```

Backend documentation:

`http://127.0.0.1:8000/docs`

### Frontend Setup

Open a separate terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local Vite URL displayed in the terminal.

## 10. Deployment — Render

The FastAPI backend is deployed as a Render Web Service.

**Deployment configuration:**

| Setting | Configuration |
|---|---|
| Repository | GitHub |
| Branch | main |
| Runtime | Python 3 |
| Root Directory | Repository root (blank) |
| Build Command | `pip install -r backend/requirements.txt` |
| Start Command | `uvicorn app.main:app --host 0.0.0.0 --port $PORT --app-dir backend` |
| Hosting | Render |

The repository root is used so that the backend can access both the `backend/` directory and the LTE dataset under `datasets/`.

### Live Backend

Backend health endpoint:

`https://YOUR-RENDER-SERVICE.onrender.com/health`

API documentation:

`https://YOUR-RENDER-SERVICE.onrender.com/docs`

Replace the placeholder with the actual Render service URL.

## 11. Version Control

Source code, dataset, and model artifacts are maintained in GitHub.

**GitHub Repository:**

https://github.com/Shom173/TelecomOps-AI-MVP

Git is used for version control, while GitHub provides source code hosting and integration with Render deployments.

## 12. Current Limitations

- Infrastructure telemetry is synthetic.
- LTE analysis is based on historical labelled measurements.
- Infrastructure investigation guidance is rule-based.
- Historical LTE risk analysis does not establish future fault occurrence.
- The saved LTE Isolation Forest artifact is not currently loaded by the LTE API module.
- Frontend production hosting and live frontend-to-backend integration are separate deployment tasks.

## 13. Future Enhancements

- Integration with live telecom network telemetry.
- Real-time anomaly detection and alerting.
- Log intelligence and root-cause analysis.
- LLM-powered operational investigation assistant.
- Agentic AI workflows for incident investigation.
- Automated incident correlation.
- Recommendation-driven remediation workflows.
- Authentication, authorisation, and production-grade security.

---

**TelecomOps AI | Telecom Operations | Machine Learning | Anomaly Detection | FastAPI | React | Python**
## Live Demo

**Frontend:** https://telecom-ops-ai-mvp.vercel.app

**Backend API:** https://telecomops-ai-mvp.onrender.com

**API Documentation:** https://telecomops-ai-mvp.onrender.com/docs

**Source Code:** https://github.com/Shom173/TelecomOps-AI-MVP

The application demonstrates historical LTE network analytics, anomaly detection, machine-learning model evaluation, cell-level investigation, KPI correlation, and dataset-grounded operational assistance.

> Note: This is a historical-data demonstration, not a live telecom network monitoring system.
