"""
Unit tests for FarmAgro analytics backend.
Tests service logic with mocked repository results — no MongoDB or SQL Server connection required.
"""
import unittest
from unittest.mock import patch

from tests.support import client_in_testing_mode


class TestDocTypeDistribution(unittest.TestCase):
    """Document type percentages are taken over the total number of persons."""

    @patch("app.services.analytics.persons_service.get_total_persons", return_value=10)
    @patch("app.services.analytics.persons_service.get_doc_type_counts", return_value=[
        {"doc_type": "DNI", "total": 7},
        {"doc_type": "RUC", "total": 3},
    ])
    def test_returns_correct_structure(self, doc_type_counts_mock, total_persons_mock):
        from app.services.analytics.persons_service import get_doc_type_distribution
        doc_types = get_doc_type_distribution()
        self.assertEqual(doc_types["total_persons"], 10)
        self.assertEqual(len(doc_types["distribution"]), 2)
        self.assertEqual(doc_types["distribution"][0]["doc_type"], "DNI")
        self.assertAlmostEqual(doc_types["distribution"][0]["percentage"], 70.0)
        doc_type_counts_mock.assert_called_once()
        total_persons_mock.assert_called_once()

    @patch("app.services.analytics.persons_service.get_total_persons", return_value=0)
    @patch("app.services.analytics.persons_service.get_doc_type_counts", return_value=[])
    def test_zero_total_does_not_divide(self, doc_type_counts_mock, total_persons_mock):
        from app.services.analytics.persons_service import get_doc_type_distribution
        doc_types = get_doc_type_distribution()
        self.assertEqual(doc_types["total_persons"], 0)
        self.assertEqual(doc_types["distribution"], [])
        doc_type_counts_mock.assert_called_once()
        total_persons_mock.assert_called_once()


class TestClientRetention(unittest.TestCase):
    """Retention and churn rates come from the active and inactive client counts."""

    @patch("app.services.analytics.persons_service.get_client_active_counts",
           return_value={"active": 8, "inactive": 2})
    def test_calculates_rates_correctly(self, active_counts_mock):
        from app.services.analytics.persons_service import get_client_retention
        retention = get_client_retention()
        self.assertEqual(retention["total_clients"], 10)
        self.assertEqual(retention["active_clients"], 8)
        self.assertAlmostEqual(retention["retention_rate"], 80.0)
        self.assertAlmostEqual(retention["churn_rate"], 20.0)
        active_counts_mock.assert_called_once()

    @patch("app.services.analytics.persons_service.get_client_active_counts",
           return_value={"active": 0, "inactive": 0})
    def test_no_clients_does_not_divide(self, active_counts_mock):
        from app.services.analytics.persons_service import get_client_retention
        retention = get_client_retention()
        self.assertEqual(retention["total_clients"], 0)
        self.assertEqual(retention["retention_rate"], 0.0)
        active_counts_mock.assert_called_once()


class TestRoleDistribution(unittest.TestCase):
    """The role percentages add up to 100."""

    @patch("app.services.analytics.persons_service.get_total_persons", return_value=5)
    @patch("app.services.analytics.persons_service.get_role_counts", return_value=[
        {"role": "CLIENT", "total": 3},
        {"role": "VEND",   "total": 2},
    ])
    def test_percentages_sum_to_100(self, role_counts_mock, total_persons_mock):
        from app.services.analytics.persons_service import get_role_distribution
        roles = get_role_distribution()
        percentage_sum = sum(role_row["percentage"] for role_row in roles["distribution"])
        self.assertAlmostEqual(percentage_sum, 100.0)
        role_counts_mock.assert_called_once()
        total_persons_mock.assert_called_once()


class TestSalesSummary(unittest.TestCase):
    """The sales summary keeps the repository totals and adds the average amount."""

    @patch("app.services.analytics.sales_service.get_sales_summary", return_value={
        "total_sales": 18, "total_amount": 5000.0, "paid_amount": 4200.0,
        "paid": 15, "pending": 3, "void": 2,
        "filters": {"date_from": None, "date_to": None, "channel": None, "payment_method": None},
    })
    def test_summary_structure(self, sales_summary_mock):
        from app.services.analytics.sales_service import get_sales_summary_service
        sales_summary = get_sales_summary_service()
        self.assertIn("total_sales", sales_summary)
        self.assertIn("total_amount", sales_summary)
        self.assertEqual(sales_summary["total_sales"], 18)
        self.assertEqual(sales_summary["total_amount"], 5000.0)
        self.assertEqual(sales_summary["paid_amount"], 4200.0)
        self.assertEqual(sales_summary["avg_amount"], round(5000.0 / 18, 2))
        sales_summary_mock.assert_called_once()


class TestSalesByStatus(unittest.TestCase):
    """The sales by status indicator adds up the counts of every status."""

    @patch("app.services.analytics.sales_service.get_sales_by_status", return_value=[
        {"status": "PAGADO",    "total": 15},
        {"status": "PENDIENTE", "total": 3},
        {"status": "ANULADO",   "total": 2},
    ])
    def test_correct_total(self, sales_by_status_mock):
        from app.services.analytics.sales_service import get_sales_by_status_service
        by_status = get_sales_by_status_service()
        self.assertEqual(by_status["total_sales"], 20)
        self.assertEqual(len(by_status["distribution"]), 3)
        sales_by_status_mock.assert_called_once()


class TestDeliveriesSummary(unittest.TestCase):
    """The deliveries summary adds the delivery rate."""

    @patch("app.services.analytics.deliveries_service.get_deliveries_summary", return_value={
        "total": 10, "delivered": 7, "pending": 2, "on_route": 1, "void": 0,
    })
    def test_delivery_rate_calculated(self, deliveries_summary_mock):
        from app.services.analytics.deliveries_service import get_deliveries_summary_service
        deliveries_summary = get_deliveries_summary_service()
        self.assertIn("delivery_rate", deliveries_summary)
        self.assertAlmostEqual(deliveries_summary["delivery_rate"], 70.0)
        deliveries_summary_mock.assert_called_once()


class TestFlaskRoutes(unittest.TestCase):
    """The system routes answer and invalid analytics parameters return 400."""

    def set_up(self):
        """Creates a test Flask client before each test."""
        self.client = client_in_testing_mode()

    def test_root_returns_200(self):
        self.set_up()
        response = self.client.get("/")
        self.assertEqual(response.status_code, 200)
        root_body = response.get_json()
        self.assertIn("app", root_body)
        self.assertIn("stack", root_body)

    def test_health_returns_ok(self):
        self.set_up()
        response = self.client.get("/health")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()["status"], "ok")

    def test_unknown_route_returns_404(self):
        self.set_up()
        response = self.client.get("/api/v1/does-not-exist")
        self.assertEqual(response.status_code, 404)

    def test_recent_registrations_invalid_param(self):
        self.set_up()
        response = self.client.get("/api/v1/analytics/persons/recent-registrations?days=999")
        self.assertEqual(response.status_code, 400)

    def test_top_products_invalid_param(self):
        self.set_up()
        response = self.client.get("/api/v1/analytics/sales/top-products?top=100")
        self.assertEqual(response.status_code, 400)


if __name__ == "__main__":
    unittest.main()


class TestAnalyticRoutesValid(unittest.TestCase):
    """Verifies that analytic routes return 200 with expected structure.

    MongoDB and SQL Server calls are mocked so no real DB connection is needed.
    """

    @patch("app.routes.persons_routes.role_distribution_service",
           return_value={"distribution": [{"role": "CLIENT", "total": 3, "percentage": 100.0}],
                         "total_persons": 3, "filtered_total": 3, "filters": {"status": "all"}})
    def test_role_distribution_returns_200(self, role_distribution_mock):
        """Valid role-distribution request returns 200 with distribution list."""
        client = client_in_testing_mode()
        response = client.get("/api/v1/analytics/persons/role-distribution")
        self.assertEqual(response.status_code, 200)
        role_distribution = response.get_json()
        self.assertIn("distribution", role_distribution)
        self.assertIsInstance(role_distribution["distribution"], list)
        role_distribution_mock.assert_called_once()

    @patch("app.routes.persons_routes.doc_type_distribution_service",
           return_value={"total_persons": 10, "distribution": [{"doc_type": "DNI", "total": 10, "percentage": 100.0}]})
    def test_doc_type_distribution_returns_200(self, doc_type_distribution_mock):
        """Valid doc-type distribution request returns 200 with total_persons."""
        client = client_in_testing_mode()
        response = client.get("/api/v1/analytics/persons/doc-type")
        self.assertEqual(response.status_code, 200)
        doc_type_distribution = response.get_json()
        self.assertIn("total_persons", doc_type_distribution)
        doc_type_distribution_mock.assert_called_once()

    @patch("app.routes.sales_routes.get_sales_summary_service",
           return_value={"total_sales": 5, "total_amount": 1000.0, "avg_amount": 200.0,
                         "paid": 4, "pending": 1, "void": 0,
                         "filters": {"date_from": None, "date_to": None, "channel": None, "payment_method": None}})
    def test_sales_summary_returns_200(self, sales_summary_mock):
        """Valid sales summary request returns 200 with total_sales."""
        client = client_in_testing_mode()
        response = client.get("/api/v1/analytics/sales/summary")
        self.assertEqual(response.status_code, 200)
        sales_summary = response.get_json()
        self.assertIn("total_sales", sales_summary)
        self.assertIn("filters", sales_summary)
        sales_summary_mock.assert_called_once()

    @patch("app.routes.purchases_routes.get_purchases_summary_service",
           return_value={"total_orders": 3, "total_amount": 500.0, "avg_amount": 166.67,
                         "paid": 2, "pending": 1, "void": 0,
                         "filters": {"status": None, "date_from": None, "date_to": None, "supplier_id": None}})
    def test_purchases_summary_returns_200(self, purchases_summary_mock):
        """Valid purchases summary request returns 200 with total_orders."""
        client = client_in_testing_mode()
        response = client.get("/api/v1/analytics/purchases/summary")
        self.assertEqual(response.status_code, 200)
        purchases_summary = response.get_json()
        self.assertIn("total_orders", purchases_summary)
        purchases_summary_mock.assert_called_once()

    @patch("app.routes.deliveries_routes.get_deliveries_by_department_service",
           return_value={"indicator": "Deliveries by department", "chart_type": "horizontal_bar",
                         "filters": {}, "total": 3,
                         "distribution": [{"department": "Lima", "total": 3, "percentage": 100.0}]})
    def test_deliveries_by_department_returns_200(self, department_distribution_mock):
        """Valid deliveries/by-department request returns 200 with distribution."""
        client = client_in_testing_mode()
        response = client.get("/api/v1/analytics/deliveries/by-department")
        self.assertEqual(response.status_code, 200)
        department_distribution = response.get_json()
        self.assertIn("distribution", department_distribution)
        department_distribution_mock.assert_called_once()
