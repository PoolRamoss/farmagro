"""
Tests for the Prometheus metrics.
Services are mocked, so no database connection is required.
"""
import unittest

from tests.support import client_in_testing_mode
from app.utils.metrics import HTTP_REQUESTS_TOTAL


def _request_count(method: str, endpoint: str, status: int) -> float:
    """Returns the current value of the request counter for one method, route template and status."""
    return HTTP_REQUESTS_TOTAL.labels(method=method, endpoint=endpoint, status=str(status))._value.get()


class TestRequestCounter(unittest.TestCase):
    """The counter labels requests by route template and leaves out the scrapes of /metrics."""

    def test_counts_by_route_template_and_exposes_it_on_metrics(self):
        before = _request_count("GET", "/health", 200)
        client = client_in_testing_mode(propagate_exceptions=False)
        client.get("/health")
        self.assertEqual(_request_count("GET", "/health", 200), before + 1)

        body = client.get("/metrics").get_data(as_text=True)
        self.assertIn("http_requests_total", body)
        self.assertIn('endpoint="/health"', body)

    def test_unknown_paths_share_one_label_and_scrapes_are_not_counted(self):
        before = _request_count("GET", "unmatched", 404)
        client = client_in_testing_mode(propagate_exceptions=False)
        client.get("/no-such-path-1")
        client.get("/no-such-path-2")
        self.assertEqual(_request_count("GET", "unmatched", 404), before + 2)
        self.assertNotIn('endpoint="/metrics"', client.get("/metrics").get_data(as_text=True))

