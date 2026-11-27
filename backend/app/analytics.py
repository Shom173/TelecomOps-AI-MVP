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
    import gc

    if not MODEL_PATH.exists():
        raise HTTPException(status_code=500, detail="Model artifact not found.")

    try:
        # Read only the requested record instead of loading all 36,904 rows.
        sample_df = pd.read_csv(
            DATA_PATH,
            sep=";",
            usecols=FEATURES + ["Unusual"],
            skiprows=range(1, row_index + 1),
            nrows=1
        )

        if sample_df.empty:
            raise HTTPException(status_code=400, detail="Invalid row index.")

        sample = sample_df[FEATURES].astype(float)

        import shap
        model = joblib.load(MODEL_PATH)

        # Explain one record without creating a large background dataset.
        explainer = shap.TreeExplainer(model)
        raw_values = explainer.shap_values(
            sample,
            approximate=True,
            check_additivity=False
        )

        if isinstance(raw_values, list):
            values = np.asarray(
                raw_values[1 if len(raw_values) > 1 else 0]
            ).reshape(-1)
        else:
            arr = np.asarray(raw_values)
            if arr.ndim == 3:
                values = arr[0, :, 1 if arr.shape[2] > 1 else 0]
            elif arr.ndim == 2:
                values = arr[0]
            else:
                raise ValueError(f"Unexpected SHAP output shape: {arr.shape}")

        probabilities = model.predict_proba(sample)[0]
        classes = list(model.classes_)
        unusual_index = classes.index(1) if 1 in classes else int(np.argmax(probabilities))

        prediction = int(model.predict(sample)[0])

        contributions = [
            {
                "feature": feature,
                "value": float(sample.iloc[0][feature]),
                "shap_value": float(value)
            }
            for feature, value in zip(FEATURES, values)
        ]

        contributions.sort(
            key=lambda item: abs(item["shap_value"]),
            reverse=True
        )

        max_abs = max(
            (abs(item["shap_value"]) for item in contributions),
            default=1.0
        ) or 1.0

        result = {
            "row_index": row_index,
            "prediction": prediction,
            "prediction_label": "Unusual" if prediction == 1 else "Normal",
            "unusual_probability": float(probabilities[unusual_index]),
            "actual_label": int(sample_df.iloc[0]["Unusual"]),
            "contributions": contributions,
            "max_abs_shap": float(max_abs),
            "explanation": (
                "Approximate SHAP contributions for one historical LTE record. "
                "Positive values push towards the unusual class; negative values "
                "push away from it."
            )
        }

        del explainer, model, sample, sample_df
        gc.collect()
        return result

    except HTTPException:
        raise
    except Exception as exc:
        gc.collect()
        raise HTTPException(
            status_code=500,
            detail=f"Unable to calculate SHAP explanation: {exc}"
        )


