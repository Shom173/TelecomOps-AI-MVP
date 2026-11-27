"""Add-on analytics endpoints for TelecomOps AI: KPI correlations and SHAP explanations."""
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


@router.get("/shap")
def explain_training_row(row_index: int = Query(0, ge=0)):
    df = load_data()
    if row_index >= len(df):
        raise HTTPException(status_code=400, detail=f"row_index must be between 0 and {len(df)-1}")
    if not MODEL_PATH.exists():
        raise HTTPException(status_code=500, detail=f"Model artifact not found: {MODEL_PATH}")

    try:
        import shap
        model = joblib.load(MODEL_PATH)
        # The project artifact is expected to be the trained RandomForestClassifier.
        explainer = shap.TreeExplainer(model)
        sample = df.loc[[row_index], FEATURES].astype(float)
        raw_values = explainer.shap_values(sample)
        if isinstance(raw_values, list):
            values = np.asarray(raw_values[1 if len(raw_values) > 1 else 0]).reshape(-1)
        else:
            arr = np.asarray(raw_values)
            if arr.ndim == 3:
                # SHAP versions may return (rows, features, classes).
                values = arr[0, :, 1 if arr.shape[2] > 1 else 0]
            elif arr.ndim == 2:
                values = arr[0]
            else:
                raise ValueError(f"Unexpected SHAP output shape: {arr.shape}")

        probabilities = model.predict_proba(sample)[0]
        classes = list(model.classes_)
        unusual_index = classes.index(1) if 1 in classes else int(np.argmax(probabilities))
        probability = float(probabilities[unusual_index])
        prediction = int(model.predict(sample)[0])
        actual = int(df.iloc[row_index]["Unusual"]) if "Unusual" in df.columns else None

        contributions = [
            {"feature": feature, "value": float(sample.iloc[0][feature]), "shap_value": float(value)}
            for feature, value in zip(FEATURES, values)
        ]
        contributions.sort(key=lambda item: abs(item["shap_value"]), reverse=True)
        max_abs = max((abs(item["shap_value"]) for item in contributions), default=1.0) or 1.0
        return {
            "row_index": row_index,
            "prediction": prediction,
            "prediction_label": "Unusual" if prediction == 1 else "Normal",
            "unusual_probability": probability,
            "actual_label": actual,
            "contributions": contributions,
            "max_abs_shap": float(max_abs),
            "explanation": "Positive contributions push the model output towards the unusual class; negative contributions push it away."
        }
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Unable to calculate SHAP explanation: {exc}")



