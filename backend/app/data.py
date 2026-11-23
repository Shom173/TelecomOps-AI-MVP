from datetime import datetime, timedelta, timezone
import random
import numpy as np

APPLICATIONS = [
    {"code": "IUM", "name": "Internet & Usage Management", "servers": 20, "category": "Core"},
    {"code": "LDAP", "name": "Directory Services", "servers": 8, "category": "Identity"},
    {"code": "SCP", "name": "Session Control", "servers": 7, "category": "Network"},
    {"code": "RADIUS", "name": "Authentication Services", "servers": 6, "category": "Identity"},
    {"code": "CAMP", "name": "API Management", "servers": 5, "category": "Integration"},
]

def build_inventory():
    random.seed(21)
    result = []
    roles = ["processing", "database", "gateway", "directory", "mediation"]
    for app in APPLICATIONS:
        for i in range(1, app["servers"] + 1):
            result.append({
                "id": f'{app["code"]}-{i:03d}',
                "application": app["code"],
                "role": roles[(i - 1) % len(roles)],
                "environment": "Production" if i % 5 else "DR",
                "region": ["North", "West", "South"][i % 3],
                "status": "Healthy"
            })
    return result

def build_metrics():
    rng = np.random.default_rng(23)
    now = datetime.now(timezone.utc)
    rows = []
    inventory = build_inventory()
    for idx, server in enumerate(inventory):
        baseline_cpu = rng.uniform(22, 66)
        baseline_latency = rng.uniform(35, 110)
        for t in range(24):
            ts = now - timedelta(hours=23-t)
            cpu = float(np.clip(rng.normal(baseline_cpu, 5), 2, 95))
            latency = float(np.clip(rng.normal(baseline_latency, 9), 5, 300))
            memory = float(np.clip(rng.normal(58, 7), 15, 95))
            files = int(max(0, rng.normal(32, 6)))
            # Inject a small, deterministic set of anomalies for the demo.
            if server["id"] in ("IUM-004", "SCP-003") and t >= 19:
                cpu = float(rng.uniform(88, 99))
                latency = float(rng.uniform(220, 390))
            if server["id"] == "IUM-009" and t >= 17:
                files = int(rng.uniform(105, 165))
            rows.append({
                "timestamp": ts.isoformat(),
                "server_id": server["id"],
                "application": server["application"],
                "cpu": round(cpu, 1),
                "memory": round(memory, 1),
                "latency_ms": round(latency, 1),
                "files_per_hour": files,
            })
    return rows
