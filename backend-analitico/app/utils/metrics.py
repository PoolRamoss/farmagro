"""
Prometheus metrics — request counter and the /metrics exposition route.

With Gunicorn each worker is its own process, so the counter is stored in files under
PROMETHEUS_MULTIPROC_DIR and /metrics aggregates them. Without that variable (local runs, tests)
the default in-process registry is used.
"""
import os

from flask import Flask, Response, request
from prometheus_client import (
    CONTENT_TYPE_LATEST,
    CollectorRegistry,
    Counter,
    generate_latest,
    multiprocess,
)

METRICS_PATH = "/metrics"
UNMATCHED_ENDPOINT = "unmatched"

HTTP_REQUESTS_TOTAL = Counter(
    "http_requests_total",
    "HTTP requests handled, by method, route template and status code.",
    ["method", "endpoint", "status"],
)


def _endpoint_label() -> str:
    """Returns the route template (e.g. /api/v1/analytics/sales/summary), never the raw path.

    Using the template keeps the label cardinality bounded; unknown paths share one label.

    Returns:
        The rule of the matched route, or UNMATCHED_ENDPOINT when no route matched.
    """
    rule = request.url_rule
    return rule.rule if rule is not None else UNMATCHED_ENDPOINT


def _count_request(response: Response) -> Response:
    """after_request hook: increments the counter for every response except the scrape itself.

    Args:
        response: Response that Flask is about to send.

    Returns:
        The same response, unchanged.
    """
    if request.path != METRICS_PATH:
        HTTP_REQUESTS_TOTAL.labels(
            method=request.method,
            endpoint=_endpoint_label(),
            status=str(response.status_code),
        ).inc()
    return response


def _render_metrics() -> Response:
    """Serialises the metrics, aggregating every Gunicorn worker when multiprocess mode is on.

    Returns:
        Response with the Prometheus text exposition format.
    """
    if os.getenv("PROMETHEUS_MULTIPROC_DIR"):
        registry = CollectorRegistry()
        multiprocess.MultiProcessCollector(registry)
    else:
        from prometheus_client import REGISTRY as registry
    return Response(generate_latest(registry), mimetype=CONTENT_TYPE_LATEST)


def register_metrics(app: Flask) -> None:
    """Counts every request and exposes GET /metrics.

    Args:
        app: Flask application instance to configure.
    """
    app.after_request(_count_request)
    app.add_url_rule(METRICS_PATH, endpoint="metrics", view_func=_render_metrics, methods=["GET"])
