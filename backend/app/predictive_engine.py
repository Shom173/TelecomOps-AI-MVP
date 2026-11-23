import pandas as pd
import numpy as np
from pathlib import Path
import joblib

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_PATH = BASE_DIR.parent / "datasets" / "lte_anomaly" / "train.csv"
MODEL_PATH = BASE_DIR / "artifacts" / "lte_best_model.joblib"

FEATURES = [
    "PRBUsageUL", "PRBUsageDL",
    "meanThr_DL", "meanThr_UL",
    "maxThr_DL", "maxThr_UL",
    "meanUE_DL", "meanUE_UL",
    "maxUE_DL", "maxUE_UL",
    "maxUE_UL+DL"
]

data = pd.read_csv(DATA_PATH, sep=";")
model = joblib.load(MODEL_PATH)


def analyse_cell(cell_name):
    cell_data = data[data["CellName"] == cell_name]

    if cell_data.empty:
        return {"error": "Cell not found"}

    unusual_rate = (
        cell_data["Unusual"].mean() * 100
    )

    if unusual_rate >= 40:
        risk = "Critical"
    elif unusual_rate >= 30:
        risk = "High"
    elif unusual_rate >= 20:
        risk = "Medium"
    else:
        risk = "Low"

    return {
        "cell": cell_name,
        "historical_records": len(cell_data),
        "unusual_rate": round(unusual_rate, 2),
        "risk_level": risk
    }


def analyse_kpis(kpis):
    values = pd.DataFrame([kpis])[FEATURES]

    probability = float(model.predict_proba(values)[0][1])

    if probability >= 0.80:
        risk = "Critical"
    elif probability >= 0.60:
        risk = "High"
    elif probability >= 0.35:
        risk = "Medium"
    else:
        risk = "Low"

    recommendations = []

    if kpis["PRBUsageDL"] >= 70:
        recommendations.append(
            "Investigate downlink resource utilisation."
        )

    if kpis["PRBUsageUL"] >= 70:
        recommendations.append(
            "Investigate uplink resource utilisation."
        )

    if kpis["meanThr_DL"] < 1:
        recommendations.append(
            "Investigate low downlink throughput."
        )

    if not recommendations:
        recommendations.append(
            "Continue monitoring KPIs and compare against cell baselines."
        )

    return {
        "anomaly_probability": round(probability * 100, 2),
        "risk_level": risk,
        "recommendations": recommendations,
        "disclaimer": (
            "Historical-data-based anomaly estimate, "
            "not a validated future fault forecast."
        )
    }