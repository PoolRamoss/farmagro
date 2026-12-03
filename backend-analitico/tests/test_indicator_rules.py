"""
Indicator rules defined for the project: cancelled sales and cancelled or
logically deleted purchases never count as sales, revenue or spending; paid revenue
counts only PAID rows. SQL Server is mocked at the query_to_list boundary.
"""
import unittest
from unittest.mock import patch

from app.repositories.sqlserver import delivery_repository, purchase_repository, sale_repository
from app.services.analytics import deliveries_service, purchases_service, sales_service


class TestSalesSummaryRules(unittest.TestCase):
    """Cancelled sales count only as void, never as sales or revenue."""

    @patch.object(sale_repository, "query_to_list", return_value=[
        {"status": "PAID", "total": 100.0},
        {"status": "PENDING", "total": 50.0},
        {"status": "CANCELLED", "total": 999.0},
    ])
    def test_cancelled_sales_are_counted_as_void_only(self, query):
        sales_summary = sales_service.get_sales_summary()
        self.assertEqual(sales_summary["total_sales"], 2)
        self.assertEqual(sales_summary["total_amount"], 150.0)
        self.assertEqual(sales_summary["paid_amount"], 100.0)
        self.assertEqual((sales_summary["paid"], sales_summary["pending"], sales_summary["void"]), (1, 1, 1))
        query.assert_called_once()

    @patch.object(sale_repository, "query_to_list", return_value=[
        {"status": "PAID", "sales_channel": "Store"},
        {"status": "CANCELLED", "sales_channel": "Web"},
    ])
    def test_channel_distribution_ignores_cancelled_sales(self, query):
        channels = sales_service.get_sales_by_channel()
        self.assertEqual([channel_row["channel"] for channel_row in channels], ["Store"])
        query.assert_called_once()


class TestPurchaseRules(unittest.TestCase):
    """Cancelled and logically deleted purchases never count as orders or spending."""

    @patch.object(purchase_repository, "query_to_list", return_value=[
        {"status": "PAID", "deleted_at": None, "total": 300.0},
        {"status": "PENDING", "deleted_at": None, "total": 200.0},
        {"status": "CANCELLED", "deleted_at": None, "total": 777.0},
        {"status": "PAID", "deleted_at": "2026-03-01", "total": 900.0},
    ])
    def test_summary_counts_deleted_orders_as_cancelled_in_the_service(self, query):
        purchases_summary = purchases_service.get_purchases_summary()
        self.assertEqual(purchases_summary["total_orders"], 2)
        self.assertEqual(purchases_summary["total_amount"], 500.0)
        self.assertEqual(purchases_summary["paid_amount"], 300.0)
        self.assertEqual(purchases_summary["void"], 2)
        self.assertNotIn("CASE", query.call_args[0][0])

    @patch.object(purchase_repository, "query_to_list", return_value=[
        {"mongo_id_supplier": "SUP001", "total": 100.0, "status": "PAID", "deleted_at": None},
        {"mongo_id_supplier": "SUP002", "total": 900.0, "status": "PAID", "deleted_at": "2026-03-01"},
    ])
    def test_top_suppliers_skip_deleted_purchases(self, query):
        top = purchases_service.get_top_suppliers(10)
        self.assertEqual([supplier_row["supplier_id"] for supplier_row in top], ["SUP001"])
        query.assert_called_once()


class TestDeliveryValueRules(unittest.TestCase):
    """The delivered value counts each sale once and leaves out cancelled sales."""

    @patch.object(delivery_repository, "query_to_list", return_value=[
        {"status": "DELIVERED", "SALES_id_sale": 1, "total": 100.0, "sale_status": "PAID", "department": "Lima"},
        {"status": "DELIVERED", "SALES_id_sale": 1, "total": 100.0, "sale_status": "PAID", "department": "Lima"},
        {"status": "DELIVERED", "SALES_id_sale": 2, "total": 500.0, "sale_status": "CANCELLED", "department": "Lima"},
    ])
    def test_each_sale_counts_once_and_cancelled_sales_are_left_out(self, query):
        department_amounts = deliveries_service.get_sales_value_by_department()
        self.assertEqual(department_amounts, [{"department": "Lima", "amount_delivered": 100.0}])
        query.assert_called_once()


if __name__ == "__main__":
    unittest.main()
