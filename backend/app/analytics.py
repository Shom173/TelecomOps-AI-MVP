"""Add-on analytics endpoints for TelecomOps AI: KPI correlations."""
from pathlib import Path
import joblib
import numpy as np
import pandas as pd
from fastapi import APIRouter, HTTPException, Query

router = APIRouter(prefix="/api/lte/analytics", tags=["LTE Explainability"])

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_PATH = BASE_DIR / "datasets" / "lte_anomaly" / "train.csv"
MODEL_PATH = BASE_DIR / "backend" / "artifacts" / "lte_best_model.joblib"

FEATURES = [
    "PRBUsageUL", "PRBUsageDL", "meanThr_DL", "meanThr_UL",
    "maxThr_DL", "maxThr_UL", "meanUE_DL", "meanUE_UL",
    "maxUE_DL", "maxUE_UL", "maxUE_UL+DL",
]


def load_data():
    if not DATA_PATH.exists():
        raise HTTPException(status_code=500, detail=f"Training dataset not found: {DATA_PATH}")
    df = pd.read_csv(DATA_PATH, sep=";")
    missing = [name for name in FEATURES if name not in df.columns]
    if missing:
        raise HTTPException(status_code=500, detail=f"Dataset is missing KPI columns: {missing}")
    return df


@router.get("/correlations")
def get_kpi_correlations():
    df = load_data()
    matrix = df[FEATURES].corr(method="pearson").replace([np.inf, -np.inf], np.nan).fillna(0)
    return {
        "method": "pearson",
        "row_count": int(len(df)),
        "features": FEATURES,
        "matrix": [
            {"feature": feature, "values": [float(v) for v in matrix.loc[feature, FEATURES].tolist()]}
            for feature in FEATURES
        ],
        "disclaimer": "Correlation indicates linear association, not causation."
    }

