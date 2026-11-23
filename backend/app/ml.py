import numpy as np
from sklearn.ensemble import IsolationForest

FEATURES = ["cpu", "memory", "latency_ms", "files_per_hour"]

def score_metrics(rows):
    if not rows:
        return []
    X = np.array([[r[k] for k in FEATURES] for r in rows], dtype=float)
    model = IsolationForest(n_estimators=160, contamination=0.035, random_state=42)
    model.fit(X)
    scores = model.decision_function(X)
    predictions = model.predict(X)
    output = []
    for row, score, pred in zip(rows, scores, predictions):
        item = dict(row)
        item["anomaly"] = bool(pred == -1)
        item["anomaly_score"] = round(float(-score), 4)
        item["severity"] = (
            "Critical" if item["anomaly"] and (item["cpu"] > 90 or item["latency_ms"] > 250 or item["files_per_hour"] > 100)
            else "Warning" if item["anomaly"] else "Normal"
        )
        output.append(item)
    return output
