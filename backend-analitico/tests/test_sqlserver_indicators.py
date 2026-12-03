"""
Characterization tests for the SQL Server indicators of sales, purchases and deliveries.

query_to_list is replaced in the three SQL Server repositories by an in-memory fake that
answers each query by its SQL text (whitespace-normalised) and its exact parameters, and
records every call, so the tests pin both the responses and the queries sent to SQL Server.
Amounts are Decimal, as the driver returns them. No database connection is required.
"""
import unittest
from datetime import datetime
from decimal import Decimal
from unittest.mock import patch

from app.database.errors import DatabaseQueryError
from tests.support import production_client
from app.repositories.sqlserver import delivery_repository, purchase_repository, sale_repository

API = "/api/v1/analytics"
# The schema names the UBIGEO column departament; the queries answer it as department.
UBIGEO_DEPARTMENT = "u.departament AS department"

SALES_ALL = "SELECT * FROM SALES"
SALE_DETAILS = "SELECT d.* FROM SALE_DETAILS d JOIN SALES s ON s.id_sale = d.SALES_id_sale WHERE s.status <> %s"
SALES_SUMMARY = "SELECT status, total FROM SALES"
PURCHASES_ALL = "SELECT * FROM PURCHASES"
PURCHASE_DETAILS = """
    SELECT d.* FROM PURCHASE_DETAILS d
    JOIN PURCHASES p ON p.id_purchase = d.PURCHASES_id_purchase
    WHERE p.status <> %s AND p.deleted_at IS NULL
"""
PURCHASES_SUMMARY = "SELECT status, deleted_at, total FROM PURCHASES"
DELIVERIES_ALL = "SELECT * FROM DELIVERIES"
DELIVERIES_WITH_LOCATION = f"""
    SELECT d.id_delivery, d.delivery_type, d.status,
           d.scheduled_date, d.actual_date,
           d.UBIGEO_id_ubigeo, d.SALES_id_sale,
           {UBIGEO_DEPARTMENT}, u.province, u.district
    FROM DELIVERIES d
    JOIN UBIGEO u ON u.id_ubigeo = d.UBIGEO_id_ubigeo
"""
DELIVERIES_WITH_SALES = f"""
    SELECT d.id_delivery, d.status,
           d.scheduled_date, d.actual_date,
           d.UBIGEO_id_ubigeo, d.SALES_id_sale,
           s.invoice_number, s.total, s.status AS sale_status,
           {UBIGEO_DEPARTMENT}, u.province, u.district
    FROM DELIVERIES d
    JOIN SALES s    ON s.id_sale   = d.SALES_id_sale
    JOIN UBIGEO u   ON u.id_ubigeo = d.UBIGEO_id_ubigeo
"""
DELIVERED_DATES = """
    SELECT scheduled_date, actual_date
    FROM DELIVERIES
    WHERE status = %s
      AND actual_date IS NOT NULL
"""
DELIVERED_DATES_PARAMS = ("DELIVERED",)
LATE_DELIVERIES = f"""
    SELECT d.id_delivery,
           s.invoice_number,
           {UBIGEO_DEPARTMENT},
           u.district,
           d.status,
           d.scheduled_date,
           GETDATE() AS checked_at
    FROM DELIVERIES d
    JOIN SALES  s ON s.id_sale   = d.SALES_id_sale
    JOIN UBIGEO u ON u.id_ubigeo = d.UBIGEO_id_ubigeo
    WHERE d.status IN (%s, %s)
      AND d.scheduled_date < GETDATE()
    ORDER BY CAST(d.scheduled_date AS DATE)
"""
OPEN_STATUSES = ("PENDING", "ON_THE_WAY")

NO_SALE_FILTERS = {"date_from": None, "date_to": None, "channel": None, "payment_method": None}
NO_PURCHASE_FILTERS = {"status": None, "date_from": None, "date_to": None, "supplier_id": None}
SUMMARY_KEYS = ["paid_amount", "avg_amount", "paid", "pending", "void", "filters"]

SALES = [
    {"id_sale": 1, "status": "PAID", "sales_channel": "Store", "payment_method": "Yape"},
    {"id_sale": 2, "status": "PAID", "sales_channel": "Store", "payment_method": "Yape"},
    {"id_sale": 3, "status": "PAID", "sales_channel": "Web", "payment_method": "Transfer"},
    {"id_sale": 4, "status": "PAID", "sales_channel": "WhatsApp", "payment_method": "Cash"},
    {"id_sale": 5, "status": "PENDING", "sales_channel": "Store", "payment_method": "Yape"},
    {"id_sale": 6, "status": "PENDING", "sales_channel": "Web", "payment_method": "Transfer"},
    {"id_sale": 7, "status": "CANCELLED", "sales_channel": "Phone", "payment_method": "Plin"},
]

SALE_DETAIL_ROWS = [
    {"mongo_id_product": "PRD1", "quantity": 5, "unit_price": Decimal("10.00"), "item_discount": None},
    {"mongo_id_product": "PRD1", "quantity": 3, "unit_price": Decimal("10.00"), "item_discount": Decimal("1.50")},
    {"mongo_id_product": "PRD2", "quantity": 6, "unit_price": Decimal("2.50"), "item_discount": Decimal("0.00")},
    {"mongo_id_product": "PRD3", "quantity": 2, "unit_price": Decimal("7.25"), "item_discount": None},
    {"mongo_id_product": "PRD4", "quantity": 1, "unit_price": Decimal("100.00"), "item_discount": Decimal("0.01")},
]

PURCHASES = [
    {"id_purchase": 1, "mongo_id_supplier": "SUP1", "status": "PAID", "total": Decimal("300.00"),
     "deleted_at": None},
    {"id_purchase": 2, "mongo_id_supplier": "SUP1", "status": "PENDING", "total": Decimal("120.00"),
     "deleted_at": None},
    {"id_purchase": 3, "mongo_id_supplier": "SUP2", "status": "PAID", "total": Decimal("500.00"),
     "deleted_at": None},
    {"id_purchase": 4, "mongo_id_supplier": "SUP3", "status": "PAID", "total": Decimal("90.00"),
     "deleted_at": None},
    {"id_purchase": 5, "mongo_id_supplier": "SUP3", "status": "CANCELLED", "total": Decimal("700.00"),
     "deleted_at": None},
    {"id_purchase": 6, "mongo_id_supplier": "SUP2", "status": "PAID", "total": Decimal("900.00"),
     "deleted_at": datetime(2026, 3, 1, 10, 0)},
]

PURCHASE_DETAIL_ROWS = [
    {"mongo_id_product": "PRD1", "quantity": 10, "subtotal": Decimal("100.00")},
    {"mongo_id_product": "PRD2", "quantity": 4, "subtotal": Decimal("48.00")},
    {"mongo_id_product": "PRD1", "quantity": 5, "subtotal": Decimal("50.00")},
    {"mongo_id_product": "PRD3", "quantity": 7, "subtotal": Decimal("21.00")},
]

DELIVERIES = [
    {"id_delivery": 1, "status": "DELIVERED", "delivery_type": "HOME"},
    {"id_delivery": 2, "status": "DELIVERED", "delivery_type": "HOME"},
    {"id_delivery": 3, "status": "DELIVERED", "delivery_type": "AGENCY"},
    {"id_delivery": 4, "status": "DELIVERED", "delivery_type": "HOME"},
    {"id_delivery": 5, "status": "PENDING", "delivery_type": "HOME"},
    {"id_delivery": 6, "status": "PENDING", "delivery_type": "AGENCY"},
    {"id_delivery": 7, "status": "PENDING", "delivery_type": "HOME"},
    {"id_delivery": 8, "status": "ON_THE_WAY", "delivery_type": "HOME"},
    {"id_delivery": 9, "status": "ON_THE_WAY", "delivery_type": "AGENCY"},
    {"id_delivery": 10, "status": "CANCELLED", "delivery_type": None},
]

DELIVERY_VALUE_ROWS = [
    {"id_delivery": 1, "status": "DELIVERED", "SALES_id_sale": 1, "total": Decimal("100.00"),
     "sale_status": "PAID", "department": "Lima"},
    {"id_delivery": 2, "status": "DELIVERED", "SALES_id_sale": 1, "total": Decimal("100.00"),
     "sale_status": "PAID", "department": "Lima"},
    {"id_delivery": 3, "status": "DELIVERED", "SALES_id_sale": 2, "total": Decimal("250.50"),
     "sale_status": "PAID", "department": "Cusco"},
    {"id_delivery": 4, "status": "DELIVERED", "SALES_id_sale": 3, "total": Decimal("40.25"),
     "sale_status": "PENDING", "department": "Lima"},
    {"id_delivery": 5, "status": "PENDING", "SALES_id_sale": 4, "total": Decimal("999.00"),
     "sale_status": "PAID", "department": "Piura"},
    {"id_delivery": 6, "status": "DELIVERED", "SALES_id_sale": 5, "total": Decimal("500.00"),
     "sale_status": "CANCELLED", "department": "Piura"},
]


def _normalized(sql):
    """Collapses runs of whitespace, so the comparison ignores indentation and line breaks."""
    return " ".join(sql.split())


def _query(sql, query_params=None):
    """Returns the (normalised SQL, parameters) key of one query_to_list call."""
    return _normalized(sql), query_params


class _FakeSqlServer:
    """Answers query_to_list from a {(sql, query_params): rows} map and records every call."""

    def __init__(self, answers, default_rows=None):
        """Keeps the answers by normalised query and the rows for unknown queries (None fails them)."""
        self.answers = {_query(sql, query_params): answer_rows for (sql, query_params), answer_rows in answers.items()}
        self.default_rows = default_rows
        self.calls = []

    def query_to_list(self, sql, query_params=None):
        """Returns copies of the rows of a known query; an unknown one fails, so the route answers 500.

        Raises:
            DatabaseQueryError: When the query is unknown and there are no default rows.
        """
        query_key = _query(sql, query_params)
        self.calls.append(query_key)
        if query_key in self.answers:
            return [dict(answer_row) for answer_row in self.answers[query_key]]
        if self.default_rows is not None:
            return list(self.default_rows)
        raise DatabaseQueryError(f"unexpected query: {query_key}")


def _get_route(path, answers, default_rows=None):
    """Calls the analytics route with the fake SQL Server and returns (status, body, fake_sql_server)."""
    fake_sql_server = _FakeSqlServer(answers, default_rows)
    with patch.object(sale_repository, "query_to_list", fake_sql_server.query_to_list), \
         patch.object(purchase_repository, "query_to_list", fake_sql_server.query_to_list), \
         patch.object(delivery_repository, "query_to_list", fake_sql_server.query_to_list):
        response = production_client().get(API + path)
    return response.status_code, response.get_json(), fake_sql_server


def _status_and_body(path, answers, default_rows=None):
    """Calls the analytics route like _get_route, for tests that do not inspect the fake SQL Server.

    Returns:
        Tuple (status, body).
    """
    return _get_route(path, answers, default_rows)[:2]


class TestSalesIndicators(unittest.TestCase):
    """Sales: summary with filters, distributions and top products."""

    def test_summary_without_filters_counts_cancelled_only_as_void(self):
        summary_rows = [{"status": "PAID", "total": Decimal("100.50")},
                        {"status": "PAID", "total": Decimal("200.25")},
                        {"status": "PENDING", "total": Decimal("50.10")},
                        {"status": "CANCELLED", "total": Decimal("999.99")}]
        status, body, fake_sql_server = _get_route("/sales/summary", {(SALES_SUMMARY, ()): summary_rows})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(SALES_SUMMARY, ())])
        self.assertEqual(list(body), ["total_sales", "total_amount", *SUMMARY_KEYS])
        self.assertEqual(body, {"total_sales": 3, "total_amount": 350.85, "paid_amount": 300.75, "avg_amount": 116.95,
                                "paid": 2, "pending": 1, "void": 1, "filters": NO_SALE_FILTERS})

    def test_summary_with_every_filter(self):
        sql = (SALES_SUMMARY + " WHERE CAST(sale_date AS DATE) >= %s AND CAST(sale_date AS DATE) <= %s"
               " AND sales_channel = %s AND payment_method = %s")
        query_params = ("2026-01-01", "2026-06-30", "Store", "Yape")
        answers = {(sql, query_params): [{"status": "PAID", "total": Decimal("80.00")}]}
        status, body, fake_sql_server = _get_route(
            "/sales/summary?date_from=2026-01-01&date_to=2026-06-30&channel=Store&payment_method=Yape", answers)
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(sql, query_params)])
        self.assertEqual(body, {"total_sales": 1, "total_amount": 80.0, "paid_amount": 80.0, "avg_amount": 80.0,
                                "paid": 1, "pending": 0, "void": 0,
                                "filters": {"date_from": "2026-01-01", "date_to": "2026-06-30", "channel": "Store",
                                            "payment_method": "Yape"}})

    def test_summary_with_one_filter_and_no_rows(self):
        sql = SALES_SUMMARY + " WHERE sales_channel = %s"
        status, body, fake_sql_server = _get_route("/sales/summary?channel=Web", {(sql, ("Web",)): []})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(sql, ("Web",))])
        self.assertEqual(body, {"total_sales": 0, "total_amount": 0.0, "paid_amount": 0.0, "avg_amount": 0.0,
                                "paid": 0, "pending": 0, "void": 0, "filters": {**NO_SALE_FILTERS, "channel": "Web"}})

    def test_by_status(self):
        status, body, fake_sql_server = _get_route("/sales/by-status", {(SALES_ALL, None): SALES})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(SALES_ALL)])
        self.assertEqual(body, {"total_sales": 7, "distribution": [
            {"status": "PAID", "total": 4, "percentage": 57.14},
            {"status": "PENDING", "total": 2, "percentage": 28.57},
            {"status": "CANCELLED", "total": 1, "percentage": 14.29},
        ]})

    def _assert_sales_distribution(self, path, distribution):
        """Checks a distribution route over the 6 sales that were not cancelled, read from SALES once."""
        status, body, fake_sql_server = _get_route(path, {(SALES_ALL, None): SALES})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(SALES_ALL)])
        self.assertEqual(body, {"total_sales": 6, "distribution": distribution})

    def test_by_channel_excludes_cancelled(self):
        self._assert_sales_distribution("/sales/by-channel", [
            {"channel": "Store", "total": 3, "percentage": 50.0},
            {"channel": "Web", "total": 2, "percentage": 33.33},
            {"channel": "WhatsApp", "total": 1, "percentage": 16.67},
        ])

    def test_by_payment_method_excludes_cancelled(self):
        self._assert_sales_distribution("/sales/by-payment-method", [
            {"payment_method": "Yape", "total": 3, "percentage": 50.0},
            {"payment_method": "Transfer", "total": 2, "percentage": 33.33},
            {"payment_method": "Cash", "total": 1, "percentage": 16.67},
        ])

    def test_top_products_default(self):
        status, body, fake_sql_server = _get_route("/sales/top-products",
                                                   {(SALE_DETAILS, ("CANCELLED",)): SALE_DETAIL_ROWS})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(SALE_DETAILS, ("CANCELLED",))])
        self.assertEqual(body, {"top": 10, "products": [
            {"product_id": "PRD1", "total_units": 8, "total_revenue": 78.5},
            {"product_id": "PRD2", "total_units": 6, "total_revenue": 15.0},
            {"product_id": "PRD3", "total_units": 2, "total_revenue": 14.5},
            {"product_id": "PRD4", "total_units": 1, "total_revenue": 99.99},
        ]})

    def test_top_products_top_2(self):
        status, body = _status_and_body("/sales/top-products?top=2", {(SALE_DETAILS, ("CANCELLED",)): SALE_DETAIL_ROWS})
        self.assertEqual(status, 200)
        self.assertEqual(body, {"top": 2, "products": [
            {"product_id": "PRD1", "total_units": 8, "total_revenue": 78.5},
            {"product_id": "PRD2", "total_units": 6, "total_revenue": 15.0},
        ]})


class TestPurchasesIndicators(unittest.TestCase):
    """Purchases: summary with filters, effective status, top suppliers and top products."""

    def test_summary_without_filters_excludes_cancelled_orders(self):
        summary_rows = [{"status": "PAID", "deleted_at": None, "total": Decimal("300.00")},
                        {"status": "PENDING", "deleted_at": None, "total": Decimal("200.00")},
                        {"status": "CANCELLED", "deleted_at": None, "total": Decimal("777.00")}]
        status, body, fake_sql_server = _get_route("/purchases/summary", {(PURCHASES_SUMMARY, ()): summary_rows})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(PURCHASES_SUMMARY, ())])
        self.assertEqual(list(body), ["total_orders", "total_amount", *SUMMARY_KEYS])
        self.assertEqual(body, {"total_orders": 2, "total_amount": 500.0, "paid_amount": 300.0, "avg_amount": 250.0,
                                "paid": 1, "pending": 1, "void": 1, "filters": NO_PURCHASE_FILTERS})

    def test_summary_asking_for_cancelled_counts_cancelled_and_deleted_orders(self):
        summary_rows = [{"status": "CANCELLED", "deleted_at": None, "total": Decimal("777.00")},
                        {"status": "PAID", "deleted_at": datetime(2026, 3, 1, 10, 0), "total": Decimal("900.00")},
                        {"status": "PAID", "deleted_at": None, "total": Decimal("300.00")}]
        status, body, fake_sql_server = _get_route("/purchases/summary?status=CANCELLED",
                                                   {(PURCHASES_SUMMARY, ()): summary_rows})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(PURCHASES_SUMMARY, ())])
        self.assertEqual(body, {"total_orders": 2, "total_amount": 1677.0, "paid_amount": 0.0, "avg_amount": 838.5,
                                "paid": 0, "pending": 0, "void": 2,
                                "filters": {**NO_PURCHASE_FILTERS, "status": "CANCELLED"}})

    def test_summary_with_every_filter(self):
        sql = (PURCHASES_SUMMARY + " WHERE CAST(purchase_date AS DATE) >= %s"
               " AND CAST(purchase_date AS DATE) <= %s AND mongo_id_supplier = %s")
        query_params = ("2026-01-01", "2026-03-31", "SUP1")
        answers = {(sql, query_params): [{"status": "PAID", "deleted_at": None, "total": Decimal("300.00")},
                                         {"status": "PENDING", "deleted_at": None, "total": Decimal("50.00")}]}
        status, body, fake_sql_server = _get_route(
            "/purchases/summary?status=PAID&date_from=2026-01-01&date_to=2026-03-31&supplier_id=SUP1", answers)
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(sql, query_params)])
        self.assertEqual(body, {"total_orders": 1, "total_amount": 300.0, "paid_amount": 300.0, "avg_amount": 300.0,
                                "paid": 1, "pending": 0, "void": 0,
                                "filters": {"status": "PAID", "date_from": "2026-01-01", "date_to": "2026-03-31",
                                            "supplier_id": "SUP1"}})

    def test_by_status_uses_the_effective_status(self):
        status, body, fake_sql_server = _get_route("/purchases/by-status", {(PURCHASES_ALL, None): PURCHASES})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(PURCHASES_ALL)])
        self.assertEqual(body, {"total_orders": 6, "distribution": [
            {"status": "PAID", "total": 3, "percentage": 50.0},
            {"status": "CANCELLED", "total": 2, "percentage": 33.33},
            {"status": "PENDING", "total": 1, "percentage": 16.67},
        ]})

    def test_top_suppliers_skip_cancelled_and_deleted_purchases(self):
        status, body, fake_sql_server = _get_route("/purchases/top-suppliers", {(PURCHASES_ALL, None): PURCHASES})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(PURCHASES_ALL)])
        self.assertEqual(body, {"top": 10, "suppliers": [
            {"supplier_id": "SUP2", "total_orders": 1, "total_amount": 500.0},
            {"supplier_id": "SUP1", "total_orders": 2, "total_amount": 420.0},
            {"supplier_id": "SUP3", "total_orders": 1, "total_amount": 90.0},
        ]})

    def test_top_products(self):
        status, body, fake_sql_server = _get_route("/purchases/top-products?top=2",
                                                   {(PURCHASE_DETAILS, ("CANCELLED",)): PURCHASE_DETAIL_ROWS})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(PURCHASE_DETAILS, ("CANCELLED",))])
        self.assertEqual(body, {"top": 2, "products": [
            {"product_id": "PRD1", "total_units": 15, "total_spent": 150.0},
            {"product_id": "PRD3", "total_units": 7, "total_spent": 21.0},
        ]})


class TestDeliveriesIndicators(unittest.TestCase):
    """Deliveries: counts, departments, fulfillment, late deliveries and delivered value."""

    def test_summary(self):
        status, body, fake_sql_server = _get_route("/deliveries/summary", {(DELIVERIES_ALL, None): DELIVERIES})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(DELIVERIES_ALL)])
        self.assertEqual(body, {"total_deliveries": 10, "delivered": 4, "pending": 3, "on_route": 2, "void": 1,
                                "delivery_rate": 40.0})

    def test_by_status(self):
        status, body, fake_sql_server = _get_route("/deliveries/by-status", {(DELIVERIES_ALL, None): DELIVERIES})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(DELIVERIES_ALL)])
        self.assertEqual(body, {"indicator": "Deliveries by status", "chart_type": "bar_pie", "distribution": [
            {"status": "DELIVERED", "total": 4, "percentage": 40.0},
            {"status": "PENDING", "total": 3, "percentage": 30.0},
            {"status": "ON_THE_WAY", "total": 2, "percentage": 20.0},
            {"status": "CANCELLED", "total": 1, "percentage": 10.0},
        ]})

    def test_by_type_counts_missing_type_as_unknown(self):
        status, body, fake_sql_server = _get_route("/deliveries/by-type", {(DELIVERIES_ALL, None): DELIVERIES})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(DELIVERIES_ALL)])
        self.assertEqual(body, {"indicator": "Deliveries by type", "chart_type": "pie", "distribution": [
            {"type": "HOME", "total": 6, "percentage": 60.0},
            {"type": "AGENCY", "total": 3, "percentage": 30.0},
            {"type": "UNKNOWN", "total": 1, "percentage": 10.0},
        ]})

    def test_by_department_without_filters(self):
        location_rows = [{"department": "Lima"}, {"department": "Cusco"}, {"department": "Lima"},
                         {"department": "Piura"}, {"department": "Cusco"}, {"department": "Lima"}]
        status, body, fake_sql_server = _get_route("/deliveries/by-department",
                                                   {(DELIVERIES_WITH_LOCATION, ()): location_rows})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(DELIVERIES_WITH_LOCATION, ())])
        self.assertEqual(body, {"indicator": "Deliveries by department", "chart_type": "horizontal_bar",
                                "filters": {"status": None, "date_from": None, "date_to": None}, "total": 6,
                                "distribution": [
                                    {"department": "Lima", "total": 3, "percentage": 50.0},
                                    {"department": "Cusco", "total": 2, "percentage": 33.33},
                                    {"department": "Piura", "total": 1, "percentage": 16.67},
                                ]})

    def test_by_department_with_every_filter(self):
        sql = (DELIVERIES_WITH_LOCATION + " WHERE d.status = %s AND CAST(d.scheduled_date AS DATE) >= %s"
               " AND CAST(d.scheduled_date AS DATE) <= %s")
        query_params = ("DELIVERED", "2026-01-01", "2026-12-31")
        location_rows = [{"department": "Lima"}, {"department": "Arequipa"}, {"department": "Lima"}]
        status, body, fake_sql_server = _get_route(
            "/deliveries/by-department?status=DELIVERED&date_from=2026-01-01&date_to=2026-12-31",
            {(sql, query_params): location_rows})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(sql, query_params)])
        self.assertEqual(body["filters"], {"status": "DELIVERED", "date_from": "2026-01-01", "date_to": "2026-12-31"})
        self.assertEqual((body["total"], body["distribution"]), (3, [
            {"department": "Lima", "total": 2, "percentage": 66.67},
            {"department": "Arequipa", "total": 1, "percentage": 33.33},
        ]))

    def test_fulfillment_is_calculated_by_the_service_from_the_delivered_dates(self):
        delivered_rows = [
            {"scheduled_date": datetime(2026, 11, 10, 9, 0), "actual_date": datetime(2026, 11, 10, 18, 0)},
            {"scheduled_date": datetime(2026, 11, 12, 9, 0), "actual_date": datetime(2026, 11, 11, 9, 0)},
            {"scheduled_date": datetime(2026, 11, 13, 23, 0), "actual_date": datetime(2026, 11, 17, 1, 0)},
        ]
        answers = {(DELIVERED_DATES, DELIVERED_DATES_PARAMS): delivered_rows}
        status, body, fake_sql_server = _get_route("/deliveries/fulfillment", answers)
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(DELIVERED_DATES, DELIVERED_DATES_PARAMS)])
        self.assertEqual(list(body), ["indicator", "chart_type", "total_delivered", "pct_on_time", "avg_delay_days"])
        self.assertEqual(body, {"indicator": "Scheduled date fulfillment", "chart_type": "kpi", "total_delivered": 3,
                                "pct_on_time": 66.67, "avg_delay_days": 1.333333})

    def test_late_deliveries_keep_sql_order_and_count_days_from_the_sql_server_clock(self):
        checked_at = datetime(2026, 11, 20, 8, 0)
        late_rows = [
            {"id_delivery": 5, "invoice_number": "F-005", "department": "Lima", "district": "Miraflores",
             "status": "PENDING", "scheduled_date": datetime(2026, 11, 10, 0, 0), "checked_at": checked_at},
            {"id_delivery": 8, "invoice_number": "F-008", "department": "Cusco", "district": "Wanchaq",
             "status": "ON_THE_WAY", "scheduled_date": datetime(2026, 11, 15, 9, 30), "checked_at": checked_at},
        ]
        status, body, fake_sql_server = _get_route("/deliveries/late", {(LATE_DELIVERIES, OPEN_STATUSES): late_rows})
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(LATE_DELIVERIES, OPEN_STATUSES)])
        self.assertEqual(body, {"indicator": "Pending or late deliveries", "chart_type": "alert_table", "total": 2,
                                "deliveries": [
                                    {"id_delivery": 5, "invoice_number": "F-005", "department": "Lima",
                                     "district": "Miraflores", "status": "PENDING",
                                     "scheduled_date": "2026-11-10 00:00:00", "days_late": 10},
                                    {"id_delivery": 8, "invoice_number": "F-008", "department": "Cusco",
                                     "district": "Wanchaq", "status": "ON_THE_WAY",
                                     "scheduled_date": "2026-11-15 09:30:00", "days_late": 5},
                                ]})
        self.assertEqual(list(body["deliveries"][0]), ["id_delivery", "invoice_number", "department", "district",
                                                       "status", "scheduled_date", "days_late"])

    def test_late_deliveries_at_midnight_show_the_date_only(self):
        late_rows = [
            {"id_delivery": 5, "invoice_number": "F-005", "department": "Lima", "district": "Miraflores",
             "status": "PENDING", "scheduled_date": datetime(2026, 11, 10, 0, 0),
             "checked_at": datetime(2026, 11, 20, 8, 0)},
            {"id_delivery": 6, "invoice_number": "F-006", "department": "Lima", "district": "Surco",
             "status": "PENDING", "scheduled_date": datetime(2026, 11, 12, 0, 0),
             "checked_at": datetime(2026, 11, 20, 8, 0)},
        ]
        status, body = _status_and_body("/deliveries/late", {(LATE_DELIVERIES, OPEN_STATUSES): late_rows})
        self.assertEqual(status, 200)
        self.assertEqual([late_row["scheduled_date"] for late_row in body["deliveries"]], ["2026-11-10", "2026-11-12"])

    def test_value_by_department_counts_each_sale_once_and_skips_cancelled_sales(self):
        answers = {(DELIVERIES_WITH_SALES, None): DELIVERY_VALUE_ROWS}
        status, body, fake_sql_server = _get_route("/deliveries/value-by-department", answers)
        self.assertEqual(status, 200)
        self.assertEqual(fake_sql_server.calls, [_query(DELIVERIES_WITH_SALES)])
        self.assertEqual(body, {"indicator": "Delivered sales value by department", "chart_type": "bar",
                                "total_delivered_amount": 390.75, "by_department": [
                                    {"department": "Cusco", "amount_delivered": 250.5},
                                    {"department": "Lima", "amount_delivered": 140.25},
                                ]})


EMPTY_SALES = {"total_sales": 0, "distribution": []}
EMPTY_RESPONSES = {
    "/sales/summary": {"total_sales": 0, "total_amount": 0.0, "paid_amount": 0.0, "avg_amount": 0.0,
                       "paid": 0, "pending": 0, "void": 0, "filters": NO_SALE_FILTERS},
    "/sales/by-status": EMPTY_SALES,
    "/sales/by-channel": EMPTY_SALES,
    "/sales/by-payment-method": EMPTY_SALES,
    "/sales/top-products": {"top": 10, "products": []},
    "/purchases/summary": {"total_orders": 0, "total_amount": 0.0, "paid_amount": 0.0, "avg_amount": 0.0,
                           "paid": 0, "pending": 0, "void": 0, "filters": NO_PURCHASE_FILTERS},
    "/purchases/by-status": {"total_orders": 0, "distribution": []},
    "/purchases/top-suppliers": {"top": 10, "suppliers": []},
    "/purchases/top-products": {"top": 10, "products": []},
    "/deliveries/summary": {"total_deliveries": 0, "delivered": 0, "pending": 0, "on_route": 0, "void": 0,
                            "delivery_rate": 0.0},
    "/deliveries/by-status": {"indicator": "Deliveries by status", "chart_type": "bar_pie", "distribution": []},
    "/deliveries/by-type": {"indicator": "Deliveries by type", "chart_type": "pie", "distribution": []},
    "/deliveries/by-department": {"indicator": "Deliveries by department", "chart_type": "horizontal_bar",
                                  "filters": {"status": None, "date_from": None, "date_to": None},
                                  "total": 0, "distribution": []},
    "/deliveries/fulfillment": {"indicator": "Scheduled date fulfillment", "chart_type": "kpi",
                                "total_delivered": 0, "pct_on_time": 0.0, "avg_delay_days": 0.0},
    "/deliveries/late": {"indicator": "Pending or late deliveries", "chart_type": "alert_table", "total": 0,
                         "deliveries": []},
    "/deliveries/value-by-department": {"indicator": "Delivered sales value by department", "chart_type": "bar",
                                        "total_delivered_amount": 0, "by_department": []},
}


class TestEmptyTables(unittest.TestCase):
    """With empty tables every SQL Server indicator answers zeros or empty lists."""

    def test_indicators_with_empty_tables(self):
        for path, expected_body in EMPTY_RESPONSES.items():
            with self.subTest(path=path):
                status, body = _status_and_body(path, {}, default_rows=[])
                self.assertEqual((status, body), (200, expected_body))
