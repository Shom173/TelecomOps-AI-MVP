
from datetime import datetime, timedelta, timezone

def generate_synthetic_logs():
    """Generate safe, fictional telecom application logs."""

    now = datetime.now(timezone.utc)

    events = [
        {
            "server_id": "IUM-004",
            "application": "IUM",
            "level": "ERROR",
            "event_code": "HIGH_CPU",
            "message": "Processing workload exceeded expected CPU threshold",
            "correlation_id": "CORR-IUM-004"
        },
        {
            "server_id": "IUM-004",
            "application": "IUM",
            "level": "WARN",
            "event_code": "HIGH_LATENCY",
            "message": "Service response time exceeded normal baseline",
            "correlation_id": "CORR-IUM-004"
        },
        {
            "server_id": "IUM-009",
            "application": "IUM",
            "level": "ERROR",
            "event_code": "FILE_SPIKE",
            "message": "File generation rate exceeded expected threshold",
            "correlation_id": "CORR-IUM-009"
        },
        {
            "server_id": "SCP-003",
            "application": "SCP",
            "level": "ERROR",
            "event_code": "HIGH_CPU",
            "message": "Elevated processing utilization detected",
            "correlation_id": "CORR-SCP-003"
        },
        {
            "server_id": "SCP-003",
            "application": "SCP",
            "level": "WARN",
            "event_code": "HIGH_LATENCY",
            "message": "Response latency increased above baseline",
            "correlation_id": "CORR-SCP-003"
        },
        {
            "server_id": "CAMP-005",
            "application": "CAMP",
            "level": "WARN",
            "event_code": "UNUSUAL_ACTIVITY",
            "message": "Unusual operational activity detected",
            "correlation_id": "CORR-CAMP-005"
        },
    ]

    logs = []

    for index, event in enumerate(events):
        logs.append({
            **event,
            "timestamp": (
                now - timedelta(minutes=index * 3)
            ).isoformat(),
            "environment": "Production",
            "source": "synthetic-monitor"
        })

    # Add normal informational events
    for index in range(5):
        logs.append({
            "server_id": "LDAP-001",
            "application": "LDAP",
            "level": "INFO",
            "event_code": "SERVICE_HEALTHY",
            "message": "Service health check completed successfully",
            "correlation_id": f"CORR-LDAP-{index}",
            "timestamp": (
                now - timedelta(minutes=index * 5 + 2)
            ).isoformat(),
            "environment": "Production",
            "source": "synthetic-monitor"
        })

    return sorted(
        logs,
        key=lambda item: item["timestamp"],
        reverse=True
    )
