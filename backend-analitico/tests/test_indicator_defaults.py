"""
Characterization tests for the default horizons and thresholds of the analytics indicators.

They pin the value each layer applies when the caller leaves the parameter out (route, service
and repository), and the bounds and error messages of those parameters. Services, repositories
and collections are mocked, so no database connection is required.
"""
import unittest
from unittest.mock import call, patch

from app.services.analytics import persons_service, products_service, suppliers_service
from tests.support import client_in_testing_mode

PERSONS_RECENT   = "/api/v1/analytics/persons/recent-registrations"
SUPPLIERS_RECENT = "/api/v1/analytics/suppliers/recent"
SUPPLIERS_BY_CAT = "/api/v1/analytics/suppliers/by-category"
CRITICAL_STOCK   = "/api/v1/analytics/products/critical-stock"
EXPIRING_LOTS    = "/api/v1/analytics/products/expiring-lots"



class TestRouteDefaults(unittest.TestCase):
    """A request without the parameter forwards the documented default to the service."""

    def test_recent_registrations_defaults_to_30_days(self):
        with patch("app.routes.persons_routes.recent_registrations_service", return_value={}) as service_mock:
            response = client_in_testing_mode().get(PERSONS_RECENT)
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(30)

    def test_recent_suppliers_defaults_to_90_days(self):
        with patch("app.routes.suppliers_routes.get_recent_supplier_registrations", return_value={}) as service_mock:
            response = client_in_testing_mode().get(SUPPLIERS_RECENT)
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(90)

    def test_suppliers_by_category_defaults_to_min_suppliers_1(self):
        with patch("app.routes.suppliers_routes.get_supplier_category_distribution", return_value={}) as service_mock:
            response = client_in_testing_mode().get(SUPPLIERS_BY_CAT)
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(status="active", min_suppliers=1)

    def test_critical_stock_defaults_to_threshold_70(self):
        with patch("app.routes.products_routes.critical_stock_service", return_value={}) as service_mock:
            response = client_in_testing_mode().get(CRITICAL_STOCK)
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(threshold=70, category=None, requires_license=None)

    def test_expiring_lots_defaults_to_180_days(self):
        with patch("app.routes.products_routes.expiring_lots_service", return_value={}) as service_mock:
            response = client_in_testing_mode().get(EXPIRING_LOTS)
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(180)


class TestRouteBounds(unittest.TestCase):
    """Out-of-range values return 400 with a fixed message; the limits themselves are accepted."""

    def _assert_rejected(self, service_path, url, expected_error):
        """Checks that url answers 400 with expected_error and never calls the service at service_path."""
        with patch(service_path) as service_mock:
            response = client_in_testing_mode().get(url)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.get_json(), {"error": expected_error})
        service_mock.assert_not_called()

    def test_recent_registrations_rejects_days_outside_1_to_365(self):
        for days in (0, 366):
            with self.subTest(days=days):
                self._assert_rejected("app.routes.persons_routes.recent_registrations_service",
                                      f"{PERSONS_RECENT}?days={days}", "'days' must be between 1 and 365")

    def test_recent_registrations_accepts_days_1_and_365(self):
        with patch("app.routes.persons_routes.recent_registrations_service", return_value={}) as service_mock:
            client = client_in_testing_mode()
            self.assertEqual(client.get(f"{PERSONS_RECENT}?days=1").status_code, 200)
            self.assertEqual(client.get(f"{PERSONS_RECENT}?days=365").status_code, 200)
        self.assertEqual(service_mock.call_args_list, [call(1), call(365)])

    def test_recent_suppliers_rejects_days_outside_1_to_365(self):
        for days in (0, 366):
            with self.subTest(days=days):
                self._assert_rejected("app.routes.suppliers_routes.get_recent_supplier_registrations",
                                      f"{SUPPLIERS_RECENT}?days={days}", "'days' must be between 1 and 365")

    def test_recent_suppliers_accepts_days_1_and_365(self):
        with patch("app.routes.suppliers_routes.get_recent_supplier_registrations", return_value={}) as service_mock:
            client = client_in_testing_mode()
            self.assertEqual(client.get(f"{SUPPLIERS_RECENT}?days=1").status_code, 200)
            self.assertEqual(client.get(f"{SUPPLIERS_RECENT}?days=365").status_code, 200)
        self.assertEqual(service_mock.call_args_list, [call(1), call(365)])

    def test_suppliers_by_category_rejects_min_suppliers_below_1(self):
        self._assert_rejected("app.routes.suppliers_routes.get_supplier_category_distribution",
                              f"{SUPPLIERS_BY_CAT}?min_suppliers=0", "'min_suppliers' must be >= 1")

    def test_suppliers_by_category_accepts_min_suppliers_1(self):
        with patch("app.routes.suppliers_routes.get_supplier_category_distribution", return_value={}) as service_mock:
            response = client_in_testing_mode().get(f"{SUPPLIERS_BY_CAT}?status=all&min_suppliers=1")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(status="all", min_suppliers=1)

    def test_critical_stock_rejects_threshold_below_1(self):
        self._assert_rejected("app.routes.products_routes.critical_stock_service",
                              f"{CRITICAL_STOCK}?threshold=0", "'threshold' must be >= 1")

    def test_critical_stock_accepts_threshold_1(self):
        with patch("app.routes.products_routes.critical_stock_service", return_value={}) as service_mock:
            response = client_in_testing_mode().get(f"{CRITICAL_STOCK}?threshold=1")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(threshold=1, category=None, requires_license=None)

    def test_expiring_lots_rejects_days_below_1(self):
        self._assert_rejected("app.routes.products_routes.expiring_lots_service",
                              f"{EXPIRING_LOTS}?days=0", "'days' must be >= 1")

    def test_expiring_lots_accepts_days_1(self):
        with patch("app.routes.products_routes.expiring_lots_service", return_value={}) as service_mock:
            response = client_in_testing_mode().get(f"{EXPIRING_LOTS}?days=1")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(1)

    def test_non_integer_threshold_names_the_parameter(self):
        self._assert_rejected("app.routes.products_routes.critical_stock_service",
                              f"{CRITICAL_STOCK}?threshold=abc", "'threshold' must be an integer")


class TestServiceDefaults(unittest.TestCase):
    """A service called without arguments forwards the same default to its repository."""

    def test_recent_registrations_defaults_to_30_days(self):
        repository_result = {"days": 30, "total_registered": 0, "by_role": []}
        with patch.object(persons_service, "get_recent_persons", return_value=repository_result) as repository_mock:
            registrations = persons_service.get_recent_registrations()
        repository_mock.assert_called_once_with(30)
        self.assertEqual(registrations, repository_result)

    def test_recent_supplier_registrations_defaults_to_90_days(self):
        repository_result = {"days": 90, "total_registered": 0, "active": 0, "inactive": 0}
        with patch.object(suppliers_service, "get_recent_suppliers", return_value=repository_result) as repository_mock:
            registrations = suppliers_service.get_recent_supplier_registrations()
        repository_mock.assert_called_once_with(90)
        self.assertEqual(registrations, {"indicator": "Recently registered suppliers", "chart_type": "line", **repository_result})

    def test_supplier_category_distribution_defaults_to_min_suppliers_1(self):
        with patch.object(suppliers_service, "get_suppliers_by_category", return_value=[]) as repository_mock:
            distribution = suppliers_service.get_supplier_category_distribution()
        repository_mock.assert_called_once_with(status="active", min_suppliers=1)
        self.assertEqual(distribution["filters"], {"status": "active", "min_suppliers": 1})

    def test_critical_stock_defaults_to_threshold_70(self):
        with patch.object(products_service, "get_critical_stock_presentations", return_value=[]) as repository_mock:
            critical_stock = products_service.get_critical_stock()
        repository_mock.assert_called_once_with(threshold=70, category=None, requires_license=None)
        self.assertEqual(critical_stock["threshold"], 70)

    def test_expiring_lots_defaults_to_180_days(self):
        with patch.object(products_service, "get_expiring_lots_raw", return_value=[]) as repository_mock:
            expiring_lots = products_service.get_expiring_lots()
        repository_mock.assert_called_once_with(180)
        self.assertEqual(expiring_lots["days_limit"], 180)


class TestRepositoryDefaults(unittest.TestCase):
    """A repository query or service calculation called without arguments applies the same default."""

    def test_recent_persons_defaults_to_30_days(self):
        with patch.object(persons_service, "find_all_persons", return_value=[]):
            recent_persons = persons_service.get_recent_persons()
        self.assertEqual(recent_persons, {"days": 30, "total_registered": 0, "by_role": []})

    def test_recent_suppliers_defaults_to_90_days(self):
        with patch.object(suppliers_service, "find_all_suppliers", return_value=[]):
            recent_suppliers = suppliers_service.get_recent_suppliers()
        self.assertEqual(recent_suppliers, {"days": 90, "total_registered": 0, "active": 0, "inactive": 0})

    def test_suppliers_by_category_default_minimum_is_1(self):
        one_supplier = [{"product_categories": ["Herbicides"]}]
        with patch.object(suppliers_service, "find_supplier_categories", return_value=one_supplier) as find_mock:
            categories = suppliers_service.get_suppliers_by_category()
        find_mock.assert_called_once_with("active")
        self.assertEqual(categories, [{"category": "Herbicides", "suppliers": 1}])

    def test_critical_stock_presentations_default_threshold_is_70(self):
        products = [{
            "_id": "p1",
            "name": "Product",
            "presentations": [{"label": "A", "current_stock": 69}, {"label": "B", "current_stock": 70}],
        }]
        with patch.object(products_service, "find_active_products", return_value=products):
            presentations = products_service.get_critical_stock_presentations()
        self.assertEqual(presentations, [{"product_id": "p1", "product": "Product", "presentation": "A",
                                   "stock": 69, "threshold": 70}])

    def test_expiring_lots_raw_default_horizon_is_180_days(self):
        products = [{"presentations": []}]
        with patch.object(products_service, "find_active_products", return_value=products), \
             patch.object(products_service, "collect_lots", return_value=[]) as collect_lots_mock:
            expiring_lots = products_service.get_expiring_lots_raw()
        self.assertEqual(expiring_lots, [])
        self.assertEqual(collect_lots_mock.call_args.args[1], 180)


if __name__ == "__main__":
    unittest.main()
