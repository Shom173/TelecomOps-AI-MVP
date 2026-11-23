
from pathlib import Path
import json

import joblib
import pandas as pd

from app.predictive_engine import analyse_cell, analyse_kpis
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field


router = APIRouter(prefix="/api/lte", tags=["Real LTE Analytics"])

BASE_DIR = Path(__file__).resolve().parents[2]
DATA_PATH = BASE_DIR / "datasets" / "lte_anomaly" / "train.csv"
ARTIFACT_DIR = Path(__file__).resolve().parent.parent / "artifacts"

FEATURES = [
    "PRBUsageUL",
    "PRBUsageDL",
    "meanThr_DL",
    "meanThr_UL",
    "maxThr_DL",
    "maxThr_UL",
    "meanUE_DL",
    "meanUE_UL",
    "maxUE_DL",
    "maxUE_UL",
    "maxUE_UL+DL"
]

# Load trained artifacts
model_path = ARTIFACT_DIR / "lte_best_model.joblib"
metrics_path = ARTIFACT_DIR / "model_metrics.json"

if not model_path.exists() or not metrics_path.exists():
    raise RuntimeError("Trained LTE model artifacts not found. Run train_lte_model.py first.")

model = joblib.load(model_path)

with open(metrics_path, "r") as file:
    model_metrics = json.load(file)

# Load historical dataset
if not DATA_PATH.exists():
    raise RuntimeError(f"LTE dataset not found: {DATA_PATH}")

df = pd.read_csv(DATA_PATH, sep=";")


class LTEPredictionRequest(BaseModel):
    PRBUsageUL: float = Field(ge=0)
    PRBUsageDL: float = Field(ge=0)
    meanThr_DL: float = Field(ge=0)
    meanThr_UL: float = Field(ge=0)
    maxThr_DL: float = Field(ge=0)
    maxThr_UL: float = Field(ge=0)
    meanUE_DL: float = Field(ge=0)
    meanUE_UL: float = Field(ge=0)
    maxUE_DL: float = Field(ge=0)
    maxUE_UL: float = Field(ge=0)
    maxUE_UL_DL: float = Field(ge=0)


@router.get("/overview")
def lte_overview():
    normal = int((df["Unusual"] == 0).sum())
    unusual = int((df["Unusual"] == 1).sum())

    return {
        "dataset": "Kaggle LTE Anomaly Detection",
        "data_type": "Historical labelled LTE measurements",
        "total_records": int(len(df)),
        "total_cells": int(df["CellName"].nunique()),
        "normal_records": normal,
        "unusual_records": unusual,
        "normal_percentage": round(normal / len(df) * 100, 2),
        "unusual_percentage": round(unusual / len(df) * 100, 2),
        "features": FEATURES
    }


@router.get("/models")
def lte_models():
    return {
        "best_model": model_metrics["best_supervised_model"],
        "best_f1_score": model_metrics["best_supervised_f1"],
        "results": model_metrics["models"]
    }


@router.get("/cells")
def lte_cells():
    result = (
        df.groupby("CellName")
        .agg(
            total_records=("Unusual", "size"),
            unusual_records=("Unusual", "sum")
        )
        .reset_index()
    )

    result["normal_records"] = (
        result["total_records"] - result["unusual_records"]
    )

    result["unusual_percentage"] = (
        result["unusual_records"] / result["total_records"] * 100
    ).round(2)

    return result.to_dict(orient="records")


@router.get("/incidents")
def lte_incident_intelligence():
    result = (
        df.groupby("CellName")
        .agg(
            total_records=("Unusual", "size"),
            unusual_records=("Unusual", "sum")
        )
        .reset_index()
    )

    result["normal_records"] = (
        result["total_records"] - result["unusual_records"]
    )

    result["unusual_percentage"] = (
        result["unusual_records"] / result["total_records"] * 100
    ).round(2)

    # Rank cells by historical unusual-event rate
    result = result.sort_values(
        "unusual_percentage",
        ascending=False
    ).reset_index(drop=True)

    incidents = []

    for index, row in result.iterrows():
        rate = float(row["unusual_percentage"])

        if rate >= 40:
            risk = "Critical"
            recommendation = (
                "Prioritise investigation of this cell's historical "
                "unusual-event patterns and associated KPIs."
            )
        elif rate >= 30:
            risk = "High"
            recommendation = (
                "Review resource utilisation and throughput patterns "
                "for recurring unusual events."
            )
        elif rate >= 20:
            risk = "Medium"
            recommendation = (
                "Monitor KPI trends and compare against the cell's "
                "normal operating baseline."
            )
        else:
            risk = "Low"
            recommendation = (
                "Continue routine monitoring and baseline comparison."
            )

        incidents.append({
            "rank": index + 1,
            "cell": row["CellName"],
            "risk_level": risk,
            "total_records": int(row["total_records"]),
            "unusual_records": int(row["unusual_records"]),
            "normal_records": int(row["normal_records"]),
            "unusual_percentage": rate,
            "recommendation": recommendation
        })

    return {
        "analysis_type": "Historical LTE incident intelligence",
        "total_cells": len(incidents),
        "total_unusual_events": int(df["Unusual"].sum()),
        "high_priority_cells": sum(
            1 for item in incidents
            if item["risk_level"] in ["Critical", "High"]
        ),
        "ranked_cells": incidents
    }


@router.post("/predict")
def predict_lte_activity(request: LTEPredictionRequest):
    values = request.model_dump()

    # Match the feature name used in the original dataset
    values["maxUE_UL+DL"] = values.pop("maxUE_UL_DL")

    input_df = pd.DataFrame([values], columns=FEATURES)

    prediction = int(model.predict(input_df)[0])

    probability = None
    if hasattr(model, "predict_proba"):
        probability = float(model.predict_proba(input_df)[0][1])

    return {
        "prediction": prediction,
        "classification": "Unusual" if prediction == 1 else "Normal",
        "unusual_probability": (
            round(probability, 4) if probability is not None else None
        ),
        "model": model_metrics["best_supervised_model"],
        "explanation": (
            "The model classified this LTE measurement as unusual."
            if prediction == 1
            else "The model classified this LTE measurement as normal."
        ),
        "disclaimer": "Prediction based on a model trained on historical labelled LTE data."
    }

@router.get("/predictive/cell/{cell_name}")
def predictive_cell_analysis(cell_name: str):
    result = analyse_cell(cell_name)

    if "error" in result:
        raise HTTPException(status_code=404, detail=result["error"])

    return result


@router.post("/predictive/analyse")
def predictive_kpi_analysis(payload: dict):
    try:
        return analyse_kpis(payload)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=str(exc))


