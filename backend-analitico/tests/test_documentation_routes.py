"""
Characterization tests for the routes that document the API.

They pin that the OpenAPI specification, the Swagger UI, the service root, the /swagger
shortcut and the JSON not-found body keep answering as they do now, whatever happens to other
static files. No database connection is required.
"""
import unittest

from app.config.defaults import (
    CRITICAL_STOCK_THRESHOLD_DEFAULT,
    LOT_EXPIRY_DAYS_DEFAULT,
    MIN_SUPPLIERS_PER_CATEGORY_DEFAULT,
    PERSONS_RECENT_DAYS_DEFAULT,
    RANKING_TOP_DEFAULT,
    RANKING_TOP_MAX,
    RANKING_TOP_MIN,
    RECENT_DAYS_MAX,
    RECENT_DAYS_MIN,
    SUPPLIERS_RECENT_DAYS_DEFAULT,
)
from app.config.swagger import indicator_spec, integer_query_parameter
from tests.support import production_client
from app.routes import persons_routes, products_routes, purchases_routes, sales_routes, suppliers_routes

NOT_FOUND = {"error": "Route not found", "docs": "/docs"}

RANKING_RANGE = f"{RANKING_TOP_MIN} to {RANKING_TOP_MAX} (default {RANKING_TOP_DEFAULT})"
# Route docstring -> the range and default it must quote, built from the constants the route uses.
QUOTED_DEFAULTS = (
    (persons_routes.route_recent_registrations,
     f"{RECENT_DAYS_MIN} to {RECENT_DAYS_MAX} (default {PERSONS_RECENT_DAYS_DEFAULT})"),
    (suppliers_routes.get_recent_suppliers,
     f"{RECENT_DAYS_MIN} to {RECENT_DAYS_MAX} (default {SUPPLIERS_RECENT_DAYS_DEFAULT})"),
    (products_routes.get_critical_stock,
     f"{products_routes._STOCK_THRESHOLD_MIN} or more, default {CRITICAL_STOCK_THRESHOLD_DEFAULT}"),
    (products_routes.get_expiring_lots,
     f"{products_routes._DAYS_MIN} or more days (default {LOT_EXPIRY_DAYS_DEFAULT})"),
    (suppliers_routes.get_suppliers_by_category,
     f"{suppliers_routes._MIN_SUPPLIERS_MIN} or more, default {MIN_SUPPLIERS_PER_CATEGORY_DEFAULT}"),
    (purchases_routes.get_top_suppliers, RANKING_RANGE),
    (purchases_routes.get_top_purchased_products, RANKING_RANGE),
    (sales_routes.get_top_products, RANKING_RANGE),
    (suppliers_routes.get_top_variety, RANKING_RANGE),
)



class TestDocumentationRoutes(unittest.TestCase):
    """The documented entry points of the API stay available."""

    def test_openapi_specification_lists_the_analytics_paths(self):
        response = production_client().get("/apispec.json")
        self.assertEqual(response.status_code, 200)
        spec = response.get_json()
        self.assertIn("swagger", spec)
        self.assertEqual(len([path for path in spec["paths"] if path.startswith("/api/v1/analytics/")]), 33)

    def test_swagger_ui_is_served_at_docs(self):
        response = production_client().get("/docs", follow_redirects=True)
        self.assertEqual(response.status_code, 200)
        self.assertIn("text/html", response.content_type)

    def test_root_points_to_docs_and_health(self):
        body = production_client().get("/").get_json()
        self.assertEqual((body["docs"], body["health"], body["status"]), ("/docs", "/health", "running"))

    def test_swagger_shortcut_redirects_to_docs(self):
        response = production_client().get("/swagger")
        self.assertEqual(response.status_code, 302)
        self.assertTrue(response.headers["Location"].endswith("/docs"))

    def test_unknown_routes_answer_the_json_not_found_body(self):
        response = production_client().get("/no-such-route")
        self.assertEqual((response.status_code, response.get_json()), (404, NOT_FOUND))

    def test_every_analytics_operation_documents_its_tag_and_responses(self):
        spec = production_client().get("/apispec.json").get_json()
        for path, operations in spec["paths"].items():
            if not path.startswith("/api/v1/analytics/"):
                continue
            for operation in operations.values():
                self.assertEqual(len(operation["tags"]), 1, path)
                self.assertLessEqual({"200", "500"}, set(operation["responses"]), path)


class TestIndicatorSpec(unittest.TestCase):
    """indicator_spec documents a 400 response only for routes that read query parameters."""

    def test_route_without_parameters_answers_200_or_500(self):
        spec = indicator_spec("Sales", "Sales by status")
        self.assertEqual(spec["tags"], ["Sales"])
        self.assertNotIn("parameters", spec)
        self.assertEqual(list(spec["responses"]), [200, 500])

    def test_route_with_parameters_also_answers_400(self):
        top = integer_query_parameter("top", 10)
        spec = indicator_spec("Sales", "Top sold products", [top])
        self.assertEqual(spec["parameters"], [{"name": "top", "in": "query", "type": "integer", "default": 10}])
        self.assertEqual(list(spec["responses"]), [200, 400, 500])
        self.assertEqual(spec["responses"][400], {"description": "Invalid parameter"})


class TestRouteDocstringsQuoteTheDefaults(unittest.TestCase):
    """The ranges and defaults that the route docstrings quote match app.config.defaults."""

    def test_every_quoted_range_and_default_matches_its_constant(self):
        for route_function, quoted_text in QUOTED_DEFAULTS:
            with self.subTest(route=route_function.__name__):
                self.assertIn(quoted_text, " ".join(route_function.__doc__.split()))
