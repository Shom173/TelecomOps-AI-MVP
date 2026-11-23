
import json
from pathlib import Path

import joblib
import pandas as pd

from sklearn.ensemble import RandomForestClassifier, IsolationForest
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    confusion_matrix,
    classification_report
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler


# 1. Paths
BASE_DIR = Path(__file__).resolve().parents[2]
DATA_PATH = BASE_DIR / "datasets" / "lte_anomaly" / "train.csv"
ARTIFACT_DIR = Path(__file__).resolve().parents[1] / "artifacts"
ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)


# 2. Load dataset
print("\nLoading LTE dataset...")

df = pd.read_csv(DATA_PATH, sep=";")

print("Dataset shape:", df.shape)


# 3. Select numerical LTE features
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

X = df[FEATURES].apply(pd.to_numeric, errors="coerce")
y = pd.to_numeric(df["Unusual"], errors="coerce")

# Remove invalid records
valid = X.notna().all(axis=1) & y.notna()
X = X.loc[valid]
y = y.loc[valid].astype(int)

print("\nClass distribution:")
print(y.value_counts())


# 4. Stratified train-test split
X_train, X_test, y_train, y_test = train_test_split(
    X,
    y,
    test_size=0.20,
    random_state=42,
    stratify=y
)

print("\nTraining records:", len(X_train))
print("Testing records:", len(X_test))


# 5. Define models
models = {
    "Logistic Regression": Pipeline([
        ("scaler", StandardScaler()),
        ("classifier", LogisticRegression(
            max_iter=1000,
            class_weight="balanced",
            random_state=42
        ))
    ]),

    "Random Forest": RandomForestClassifier(
        n_estimators=300,
        max_depth=None,
        min_samples_leaf=2,
        class_weight="balanced_subsample",
        random_state=42,
        n_jobs=-1
    )
}


# 6. Train and evaluate supervised models
results = {}
best_model = None
best_model_name = None
best_f1 = -1

print("\n========== SUPERVISED MODEL RESULTS ==========")

for name, model in models.items():

    print(f"\nTraining {name}...")

    model.fit(X_train, y_train)
    predictions = model.predict(X_test)

    metrics = {
        "accuracy": float(accuracy_score(y_test, predictions)),
        "precision": float(
            precision_score(y_test, predictions, zero_division=0)
        ),
        "recall": float(
            recall_score(y_test, predictions, zero_division=0)
        ),
        "f1_score": float(
            f1_score(y_test, predictions, zero_division=0)
        ),
        "confusion_matrix": confusion_matrix(
            y_test, predictions
        ).tolist()
    }

    results[name] = metrics

    print(json.dumps(metrics, indent=2))

    if metrics["f1_score"] > best_f1:
        best_f1 = metrics["f1_score"]
        best_model = model
        best_model_name = name


# 7. Unsupervised Isolation Forest
print("\n========== ISOLATION FOREST RESULTS ==========")

iso_model = Pipeline([
    ("scaler", StandardScaler()),
    ("model", IsolationForest(
        n_estimators=200,
        contamination=float(y_train.mean()),
        random_state=42
    ))
])

iso_model.fit(X_train)

iso_predictions = iso_model.predict(X_test)
iso_predictions = (iso_predictions == -1).astype(int)

iso_metrics = {
    "accuracy": float(accuracy_score(y_test, iso_predictions)),
    "precision": float(
        precision_score(y_test, iso_predictions, zero_division=0)
    ),
    "recall": float(
        recall_score(y_test, iso_predictions, zero_division=0)
    ),
    "f1_score": float(
        f1_score(y_test, iso_predictions, zero_division=0)
    ),
    "confusion_matrix": confusion_matrix(
        y_test, iso_predictions
    ).tolist()
}

results["Isolation Forest"] = iso_metrics

print(json.dumps(iso_metrics, indent=2))


# 8. Save best supervised model
model_path = ARTIFACT_DIR / "lte_best_model.joblib"

joblib.dump(best_model, model_path)

joblib.dump(
    iso_model,
    ARTIFACT_DIR / "lte_isolation_forest.joblib"
)


# 9. Save evaluation results
summary = {
    "dataset": "Kaggle LTE Anomaly Detection",
    "total_records": int(len(X)),
    "training_records": int(len(X_train)),
    "testing_records": int(len(X_test)),
    "features": FEATURES,
    "models": results,
    "best_supervised_model": best_model_name,
    "best_supervised_f1": best_f1
}

with open(ARTIFACT_DIR / "model_metrics.json", "w") as file:
    json.dump(summary, file, indent=4)


# 10. Final summary
print("\n========== FINAL MODEL COMPARISON ==========")

for name, metrics in results.items():
    print(
        f"{name}: "
        f"F1={metrics['f1_score']:.4f}, "
        f"Precision={metrics['precision']:.4f}, "
        f"Recall={metrics['recall']:.4f}"
    )

print("\nBest supervised model:", best_model_name)
print("Best supervised F1-score:", round(best_f1, 4))
print("\nModels and metrics saved successfully!")
