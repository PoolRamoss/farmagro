"""
Characterization tests for the route handlers.

They pin how the routes answer a service result or a service failure, the validation of the
routes whose error handling moves to service_response, and the paths, parameters and response
codes that /apispec.json publishes. Services are mocked, so no database connection is required.
"""
import unittest
from unittest.mock import patch

from app.database.errors import DatabaseQueryError
from tests.support import production_client, client_in_testing_mode

PERSONS   = "app.routes.persons_routes"
PURCHASES = "app.routes.purchases_routes"
SUPPLIERS = "app.routes.suppliers_routes"

SERVICE_ROUTES = (
    ("/api/v1/analytics/persons/client-retention", f"{PERSONS}.client_retention_service", {}),
    ("/api/v1/analytics/persons/clients-by-ubigeo", f"{PERSONS}.client_ubigeo_distribution_service", {}),
    ("/api/v1/analytics/persons/role-distribution", f"{PERSONS}.role_distribution_service", {"status": "all"}),
    ("/api/v1/analytics/purchases/summary", f"{PURCHASES}.get_purchases_summary_service",
     {"status": None, "date_from": None, "date_to": None, "supplier_id": None}),
    ("/api/v1/analytics/purchases/by-status", f"{PURCHASES}.get_purchases_by_status_service", {}),
    ("/api/v1/analytics/suppliers/doc-type", f"{SUPPLIERS}.get_supplier_doc_type_distribution", {}),
    ("/api/v1/analytics/suppliers/retention", f"{SUPPLIERS}.get_supplier_retention", {}),
    ("/api/v1/analytics/suppliers/by-ubigeo", f"{SUPPLIERS}.get_supplier_ubigeo_distribution", {}),
)

PLAIN = ["200", "500"]
CHECKED = ["200", "400", "500"]
DATES = ["date_from", "date_to"]

EXPECTED_SPEC = {
    "/api/v1/analytics/persons/doc-type":              ([], PLAIN),
    "/api/v1/analytics/persons/client-retention":      ([], PLAIN),
    "/api/v1/analytics/persons/clients-by-ubigeo":     ([], PLAIN),
    "/api/v1/analytics/persons/role-distribution":     (["status"], CHECKED),
    "/api/v1/analytics/persons/recent-registrations":  (["days"], CHECKED),
    "/api/v1/analytics/products/toxicity":             ([], PLAIN),
    "/api/v1/analytics/products/license-kpi":          ([], PLAIN),
    "/api/v1/analytics/products/by-category":          ([], PLAIN),
    "/api/v1/analytics/products/critical-stock":       (["threshold", "category", "requires_license"], CHECKED),
    "/api/v1/analytics/products/expiring-lots":        (["days"], CHECKED),
    "/api/v1/analytics/products/stock-value":          ([], PLAIN),
    "/api/v1/analytics/suppliers/doc-type":            ([], PLAIN),
    "/api/v1/analytics/suppliers/retention":           ([], PLAIN),
    "/api/v1/analytics/suppliers/by-category":         (["status", "min_suppliers"], CHECKED),
    "/api/v1/analytics/suppliers/recent":              (["days"], CHECKED),
    "/api/v1/analytics/suppliers/by-ubigeo":           ([], PLAIN),
    "/api/v1/analytics/suppliers/top-variety":         (["top"], CHECKED),
    "/api/v1/analytics/sales/summary":                 (DATES + ["channel", "payment_method"], CHECKED),
    "/api/v1/analytics/sales/by-status":               ([], PLAIN),
    "/api/v1/analytics/sales/by-channel":              ([], PLAIN),
    "/api/v1/analytics/sales/by-payment-method":       ([], PLAIN),
    "/api/v1/analytics/sales/top-products":            (["top"], CHECKED),
    "/api/v1/analytics/purchases/summary":             (["status"] + DATES + ["supplier_id"], CHECKED),
    "/api/v1/analytics/purchases/by-status":           ([], PLAIN),
    "/api/v1/analytics/purchases/top-suppliers":       (["top"], CHECKED),
    "/api/v1/analytics/purchases/top-products":        (["top"], CHECKED),
    "/api/v1/analytics/deliveries/summary":            ([], PLAIN),
    "/api/v1/analytics/deliveries/by-status":          ([], PLAIN),
    "/api/v1/analytics/deliveries/by-type":            ([], PLAIN),
    "/api/v1/analytics/deliveries/by-department":      (["status"] + DATES, CHECKED),
    "/api/v1/analytics/deliveries/fulfillment":        ([], PLAIN),
    "/api/v1/analytics/deliveries/late":               ([], PLAIN),
    "/api/v1/analytics/deliveries/value-by-department": ([], PLAIN),
}



class TestServiceResponses(unittest.TestCase):
    """Each route returns the service result with 200 and turns a database error into a 500."""

    def test_service_result_is_returned_with_200(self):
        client = client_in_testing_mode()
        for url, target, service_kwargs in SERVICE_ROUTES:
            with self.subTest(url=url), patch(target, return_value={"ok": True}) as service_mock:
                response = client.get(url)
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.get_json(), {"ok": True})
                service_mock.assert_called_once_with(**service_kwargs)

    def test_database_error_becomes_500_with_its_message(self):
        client = client_in_testing_mode()
        for url, target, service_kwargs in SERVICE_ROUTES:
            with self.subTest(url=url), patch(target, side_effect=DatabaseQueryError("boom")) as service_mock:
                response = client.get(url)
                self.assertEqual(response.status_code, 500)
                self.assertEqual(response.get_json(), {"error": "Service error: boom"})
                service_mock.assert_called_once_with(**service_kwargs)

    def test_other_exceptions_are_not_caught_as_database_errors(self):
        url, target = SERVICE_ROUTES[0][:2]
        with patch(target, side_effect=ValueError("bug")), self.assertLogs(level="ERROR"):
            response = production_client().get(url)
        self.assertEqual(response.status_code, 500)
        self.assertEqual(response.get_json(), {"error": "Internal server error"})


class TestRouteValidation(unittest.TestCase):
    """Validation of the routes whose error handling is reorganised keeps its messages."""

    def test_role_distribution_forwards_the_lowercased_status(self):
        with patch(f"{PERSONS}.role_distribution_service", return_value={}) as service_mock:
            response = client_in_testing_mode().get("/api/v1/analytics/persons/role-distribution?status=ACTIVE")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(status="active")

    def test_role_distribution_rejects_an_unknown_status(self):
        with patch(f"{PERSONS}.role_distribution_service") as service_mock:
            response = client_in_testing_mode().get("/api/v1/analytics/persons/role-distribution?status=archived")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.get_json(), {"error": "'status' must be 'active', 'inactive', or 'all'"})
        service_mock.assert_not_called()

    def test_purchases_summary_forwards_its_filters(self):
        with patch(f"{PURCHASES}.get_purchases_summary_service", return_value={}) as service_mock:
            response = client_in_testing_mode().get("/api/v1/analytics/purchases/summary"
                                 "?status=PAID&date_from=2026-01-01&date_to=2026-01-31&supplier_id=SUP001")
        self.assertEqual(response.status_code, 200)
        service_mock.assert_called_once_with(status="PAID", date_from="2026-01-01",
                                    date_to="2026-01-31", supplier_id="SUP001")

    def test_purchases_summary_rejects_an_unknown_status(self):
        with patch(f"{PURCHASES}.get_purchases_summary_service") as service_mock:
            response = client_in_testing_mode().get("/api/v1/analytics/purchases/summary?status=paid")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.get_json(), {"error": "'status' must be one of ('PAID', 'PENDING', 'CANCELLED')"})
        service_mock.assert_not_called()


class TestApiSpec(unittest.TestCase):
    """/apispec.json keeps every analytics path with the same parameters and response codes."""

    def test_paths_parameters_and_response_codes(self):
        spec = client_in_testing_mode().get("/apispec.json").get_json()
        analytics = {path: operations for path, operations in spec["paths"].items()
                     if path.startswith("/api/v1/analytics/")}
        self.assertEqual(set(analytics), set(EXPECTED_SPEC))
        for path, (parameters, codes) in EXPECTED_SPEC.items():
            with self.subTest(path=path):
                operation = analytics[path]["get"]
                self.assertEqual([parameter["name"] for parameter in operation.get("parameters", [])], parameters)
                self.assertEqual(sorted(operation["responses"]), codes)


if __name__ == "__main__":
    unittest.main()
