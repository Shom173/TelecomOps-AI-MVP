
from collections import defaultdict


# Explainable rules for interpreting synthetic telecom events
EVENT_RULES = {
    "HIGH_CPU": {
        "title": "High CPU utilization",
        "cause": "Processing workload may be exceeding available compute capacity.",
        "checks": [
            "Inspect CPU utilization trends.",
            "Identify resource-intensive processes.",
            "Check whether workload volume has increased."
        ]
    },
    "HIGH_LATENCY": {
        "title": "Elevated response latency",
        "cause": "Service response time may be affected by processing delays or resource contention.",
        "checks": [
            "Compare current latency with the normal baseline.",
            "Inspect application response-time metrics.",
            "Check for dependency or resource bottlenecks."
        ]
    },
    "FILE_SPIKE": {
        "title": "Unusual file-generation rate",
        "cause": "A sudden increase in file generation may indicate abnormal workload behaviour.",
        "checks": [
            "Compare file-generation rate with its historical baseline.",
            "Check for repeated or duplicate processing.",
            "Inspect the workload generating the files."
        ]
    },
    "UNUSUAL_ACTIVITY": {
        "title": "Unusual operational activity",
        "cause": "The observed operational behaviour differs from the expected pattern.",
        "checks": [
            "Review recent application activity.",
            "Compare current metrics with normal operating patterns.",
            "Inspect related application events."
        ]
    }
}


def analyze_logs(logs):
    """
    Group synthetic logs into incidents and generate
    explainable investigation summaries.
    """

    grouped_events = defaultdict(list)

    # Step 1: Group events using their correlation ID
    for log in logs:
        correlation_id = log.get("correlation_id")

        # Use server ID if correlation ID is unavailable
        group_key = correlation_id or log.get("server_id", "UNKNOWN")

        grouped_events[group_key].append(log)

    incidents = []

    # Step 2: Analyze each group
    for correlation_id, events in grouped_events.items():

        event_codes = list({
            event.get("event_code", "UNKNOWN")
            for event in events
        })

        server_id = events[0].get("server_id", "UNKNOWN")
        application = events[0].get("application", "UNKNOWN")

        levels = [
            event.get("level", "INFO").upper()
            for event in events
        ]

        # Step 3: Determine severity
        if "ERROR" in levels:
            severity = "Critical"
        elif "WARN" in levels:
            severity = "Warning"
        else:
            severity = "Informational"

        # Step 4: Generate probable causes and checks
        probable_causes = []
        recommended_checks = []
        detected_patterns = []

        for code in event_codes:
            rule = EVENT_RULES.get(code)

            if rule:
                detected_patterns.append(rule["title"])
                probable_causes.append(rule["cause"])
                recommended_checks.extend(rule["checks"])

        # Remove duplicate recommendations
        recommended_checks = list(dict.fromkeys(recommended_checks))

        incidents.append({
            "incident_id": f"INC-{server_id}",
            "server_id": server_id,
            "application": application,
            "correlation_id": correlation_id,
            "severity": severity,
            "event_count": len(events),
            "detected_patterns": detected_patterns,
            "probable_causes": probable_causes,
            "recommended_checks": recommended_checks,
            "evidence": events
        })

    # Step 5: Show critical incidents first
    priority = {
        "Critical": 0,
        "Warning": 1,
        "Informational": 2
    }

    incidents.sort(
        key=lambda incident: priority[incident["severity"]]
    )

    return {
        "total_incidents": len(incidents),
        "critical": sum(
            i["severity"] == "Critical" for i in incidents
        ),
        "warnings": sum(
            i["severity"] == "Warning" for i in incidents
        ),
        "incidents": incidents
    }
