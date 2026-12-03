"""
Regression tests for analytics route handling.

Covers the product routes that used to call themselves (name shadowing), impossible dates that
used to reach SQL Server as a 500, and service errors that used to be reported as bad parameters.
Services are mocked, so no database connection is required.
"""
import unittest
from unittest.mock import patch

from app.database.errors import DatabaseConnectionError
from tests.support import client_in_testing_mode



class TestProductRoutes(unittest.TestCase):
    """Each product indicator route must delegate to its service and return 200."""

    def test_license_kpi_returns_200(self):
        with patch("app.routes.products_routes.license_kpi_service", return_value={"total": 1}) as service_mock:
            response = client_in_testing_mode().get("/api/v1/analytics/products/license-kpi")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with()

    def test_critical_stock_forwards_filters(self):
        with patch("app.routes.products_routes.critical_stock_service", return_value={"items": []}) as service_mock:
            response = client_in_testing_mode().get(
                "/api/v1/analytics/products/critical-stock?threshold=20&category=Herbicides&requires_license=true")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(threshold=20, category="Herbicides", requires_license=True)

    def test_expiring_lots_forwards_days(self):
        with patch("app.routes.products_routes.expiring_lots_service", return_value={"lots": []}) as service_mock:
            response = client_in_testing_mode().get("/api/v1/analytics/products/expiring-lots?days=30")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(30)

    def test_stock_value_returns_200(self):
        with patch("app.routes.products_routes.stock_value_service", return_value={"total": 0}):
            response = client_in_testing_mode().get("/api/v1/analytics/products/stock-value")
        self.assertEqual(response.status_code, 200)

    def test_toxicity_and_category_return_200(self):
        with patch("app.routes.products_routes.toxicity_distribution_service", return_value={"distribution": []}), \
             patch("app.routes.products_routes.category_distribution_service", return_value={"distribution": []}):
            client = client_in_testing_mode()
            self.assertEqual(client.get("/api/v1/analytics/products/toxicity").status_code, 200)
            self.assertEqual(client.get("/api/v1/analytics/products/by-category").status_code, 200)

    def test_non_integer_threshold_returns_400(self):
        response = client_in_testing_mode().get("/api/v1/analytics/products/critical-stock?threshold=abc")
        self.assertEqual(response.status_code, 400)


class TestDateValidation(unittest.TestCase):
    """Impossible or inverted dates are rejected before any query runs."""

    ENDPOINTS = (
        "/api/v1/analytics/sales/summary",
        "/api/v1/analytics/purchases/summary",
        "/api/v1/analytics/deliveries/by-department",
    )

    def test_impossible_dates_return_400(self):
        client = client_in_testing_mode()
        for endpoint in self.ENDPOINTS:
            for impossible_date in ("2026-02-30", "2026-00-10", "2026-13-01", "26-01-01"):
                with self.subTest(endpoint=endpoint, date=impossible_date):
                    response = client.get(f"{endpoint}?date_from={impossible_date}")
                    self.assertEqual(response.status_code, 400)
                    self.assertIn("date_from", response.get_json()["error"])

    def test_inverted_range_returns_400(self):
        url = "/api/v1/analytics/sales/summary?date_from=2026-05-02&date_to=2026-05-01"
        response = client_in_testing_mode().get(url)
        self.assertEqual(response.status_code, 400)

    def test_valid_range_reaches_service(self):
        with patch("app.routes.sales_routes.get_sales_summary_service", return_value={"total_sales": 0}) as service_mock:
            url = "/api/v1/analytics/sales/summary?date_from=2026-02-28&date_to=2026-03-01"
            response = client_in_testing_mode().get(url)
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once()


class TestServiceErrors(unittest.TestCase):
    """Service failures surface as logged 500s, never as a misleading 400."""

    def test_database_connection_error_returns_500_and_is_logged(self):
        with patch("app.routes.sales_routes.get_top_products_sold", side_effect=DatabaseConnectionError("db down")):
            with self.assertLogs(level="ERROR") as logs:
                response = client_in_testing_mode().get("/api/v1/analytics/sales/top-products?top=5")
        self.assertEqual(response.status_code, 500)
        self.assertTrue(any("db down" in line for line in logs.output))

    def test_internal_value_error_is_not_reported_as_bad_param(self):
        with patch("app.routes.purchases_routes.get_top_suppliers_service", side_effect=ValueError("bad frame")):
            client = client_in_testing_mode(propagate_exceptions=False)
            response = client.get("/api/v1/analytics/purchases/top-suppliers?top=5")
        self.assertEqual(response.status_code, 500)


class TestProductServices(unittest.TestCase):
    """Product services must call the repository, not themselves (they share the repository names)."""

    def test_license_kpi_service_uses_repository(self):
        from app.services.analytics import products_service
        flags = [{"requires_license": True}, {"requires_license": False}, {}, {"requires_license": None}]
        with patch.object(products_service, "find_active_license_flags", return_value=flags):
            license_kpi = products_service.get_license_kpi()
        self.assertEqual(license_kpi["total"], 4)
        self.assertEqual(license_kpi["chart_type"], "kpi")

    def test_stock_value_service_uses_repository(self):
        from app.services.analytics import products_service
        with patch.object(products_service, "find_active_products", return_value=[]):
            stock_value = products_service.get_stock_value()
        self.assertEqual(stock_value["total_value"], 0.0)


if __name__ == "__main__":
    unittest.main()
