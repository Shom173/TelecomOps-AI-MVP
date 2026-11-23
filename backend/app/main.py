from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.lte import router as lte_router
from app.analyzer import analyze_logs
from app.logs import generate_synthetic_logs
from app.data import APPLICATIONS, build_inventory, build_metrics
from app.analytics import router as analytics_router
from app.ml import score_metrics

app = FastAPI(
    title="TelecomOps AI",
    version="2.0.0",
    description="LTE network anomaly detection and incident intelligence using machine learning."
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(lte_router)
app.include_router(analytics_router)

INVENTORY = build_inventory()
SCORED = score_metrics(build_metrics())

@app.get("/health")
def health():
    return {"status": "ok", "environment": "synthetic-demo"}

@app.get("/api/overview")
def overview():
    anomalies = [x for x in SCORED if x["anomaly"]]
    latest_by_server = {}
    for row in SCORED:
        latest_by_server[row["server_id"]] = row
    latest = list(latest_by_server.values())
    return {
        "applications": len(APPLICATIONS),
        "servers": len(INVENTORY),
        "healthy": sum(1 for x in INVENTORY if x["status"] == "Healthy") - len({x["server_id"] for x in anomalies}),
        "anomalies": len(anomalies),
        "critical": sum(1 for x in anomalies if x["severity"] == "Critical"),
        "latest_metrics": latest,
        "application_list": APPLICATIONS,
    }

@app.get("/api/applications")
def applications():
    return APPLICATIONS

@app.get("/api/servers")
def servers(application: str | None = None):
    if application:
        return [x for x in INVENTORY if x["application"] == application.upper()]
    return INVENTORY

@app.get("/api/metrics")
def metrics(application: str | None = None, limit: int = 100):
    rows = SCORED
    if application:
        rows = [x for x in rows if x["application"] == application.upper()]
    return rows[-max(1, min(limit, 500)):]

@app.get("/api/incidents")
def incidents():
    latest = {}
    for row in SCORED:
        latest[row["server_id"]] = row
    incidents = []
    for row in latest.values():
        if row["anomaly"]:
            cause = []
            if row["cpu"] > 85: cause.append("CPU utilization elevated")
            if row["latency_ms"] > 180: cause.append("response latency elevated")
            if row["files_per_hour"] > 80: cause.append("file-generation rate unusually high")
            incidents.append({
                "id": f'INC-{row["server_id"]}',
                "server_id": row["server_id"],
                "application": row["application"],
                "severity": row["severity"],
                "title": "Unusual operational behaviour detected",
                "detected_at": row["timestamp"],
                "evidence": cause,
                "metrics": {k: row[k] for k in ("cpu", "memory", "latency_ms", "files_per_hour")},
                "status": "Open",
                "recommendation": "Review recent application logs, compare against the normal baseline, and verify upstream/downstream dependencies."
            })
    return sorted(incidents, key=lambda x: (x["severity"] != "Critical", x["server_id"]))

@app.get("/api/assistant/{server_id}")
def assistant(server_id: str):
    rows = [x for x in SCORED if x["server_id"] == server_id]
    if not rows:
        return {"server_id": server_id, "summary": "No synthetic telemetry found for this server.", "checks": []}
    latest = rows[-1]
    checks = []
    if latest["cpu"] > 80: checks.append("Inspect CPU-intensive processes and recent workload changes.")
    if latest["latency_ms"] > 180: checks.append("Check service response times and dependency latency.")
    if latest["files_per_hour"] > 80: checks.append("Compare file creation and processing rates over the last few hours.")
    if not checks: checks.append("No current threshold-based concern. Continue monitoring the baseline.")
    return {
        "server_id": server_id,
        "summary": f'{server_id} has CPU {latest["cpu"]}%, memory {latest["memory"]}%, latency {latest["latency_ms"]} ms and {latest["files_per_hour"]} files/hour. ML classification: {latest["severity"]}.',
        "checks": checks,
        "disclaimer": "Rule-based demo guidance based on synthetic telemetry; not a verified root cause."
    }


@app.get("/api/logs")
def get_logs(
    server_id: str | None = None,
    level: str | None = None
):
    logs = generate_synthetic_logs()

    if server_id:
        logs = [
            log for log in logs
            if log["server_id"] == server_id.upper()
        ]

    if level:
        logs = [
            log for log in logs
            if log["level"] == level.upper()
        ]

    return {
        "total": len(logs),
        "logs": logs
    }


@app.get("/api/analyze")
def get_incident_analysis(server_id: str | None = None):
    logs = generate_synthetic_logs()

    if server_id:
        logs = [
            log for log in logs
            if log["server_id"] == server_id.upper()
        ]

    analysis = analyze_logs(logs)

    return analysis
