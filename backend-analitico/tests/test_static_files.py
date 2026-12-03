"""
Tests the static copy of the API description served from app/static/.

app/static/swagger.json is a snapshot of /apispec.json. These tests fail when a route is added or
removed, or changes its HTTP methods, without regenerating the snapshot. No database connection is required.
"""
import json
import unittest
from pathlib import Path

from tests.support import production_client

STATIC_SPEC = Path(__file__).resolve().parent.parent / "app" / "static" / "swagger.json"
NOT_FOUND = {"error": "Route not found", "docs": "/docs"}


def _operations(spec: dict) -> dict:
    """Maps each documented path to the sorted list of its HTTP methods."""
    return {path: sorted(methods) for path, methods in spec["paths"].items()}



class TestStaticFiles(unittest.TestCase):
    """app/static/swagger.json is served and lists the same operations as /apispec.json."""

    def test_static_spec_is_served(self):
        with production_client().get("/static/swagger.json") as response:
            self.assertEqual(response.status_code, 200)
            self.assertEqual(response.get_json()["swagger"], "2.0")

    def test_static_spec_matches_the_live_spec(self):
        static_spec = json.loads(STATIC_SPEC.read_text(encoding="utf-8"))
        live_spec = production_client().get("/apispec.json").get_json()
        self.assertEqual(_operations(static_spec), _operations(live_spec))

    def test_old_static_page_is_not_served(self):
        response = production_client().get("/static/index.html")
        self.assertEqual((response.status_code, response.get_json()), (404, NOT_FOUND))
