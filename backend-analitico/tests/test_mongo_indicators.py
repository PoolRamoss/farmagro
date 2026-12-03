"""
Characterization tests for the MongoDB indicators of persons, suppliers and products.

The MongoDB client is replaced by an in-memory fake that only answers find(), as the repositories
only find documents: every count, distribution and rate is calculated by the services from the
fixed documents below, and the tests also pin the find queries (filter and projection) sent.
Dates are relative to now with a half-day margin. No database connection is required.
"""
import unittest
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

from tests.support import production_client

API = "/api/v1/analytics"
NOW = datetime.now(timezone.utc).replace(tzinfo=None)


def _days_ago(days):
    """Returns a naive UTC datetime, as pymongo returns dates, 'days' days and half a day ago."""
    return NOW - timedelta(days=days, hours=12)


def _in_days(days):
    """Returns a naive UTC datetime 'days' days and half a day ahead, so days_remaining is 'days'."""
    return NOW + timedelta(days=days, hours=12)


PERSONS = [
    {"_id": "PER1", "doc_type": "DNI", "role": "CLIENT", "status": True, "created_at": _days_ago(5),
     "customer": {"ubigeo_id": 3}},
    {"_id": "PER2", "doc_type": "CE", "role": "CLIENT", "status": False, "created_at": _days_ago(60),
     "customer": {"ubigeo_id": 3}},
    {"_id": "PER3", "role": "CLIENT", "created_at": _days_ago(5)},
    {"_id": "PER4", "doc_type": "RUC", "role": "CLIENT", "status": False, "created_at": _days_ago(10),
     "customer": {"ubigeo_id": 8}},
    {"_id": "PER5", "doc_type": "DNI", "role": "VEND", "status": True, "created_at": _days_ago(7)},
    {"_id": "PER6", "doc_type": "CE", "role": "VEND", "status": True, "created_at": _days_ago(20)},
    {"_id": "PER7", "role": "VEND", "status": True, "created_at": None},
    {"_id": "PER8", "doc_type": "DNI", "status": False, "created_at": _days_ago(3)},
    {"_id": "PER9", "doc_type": "CE", "status": False, "created_at": _days_ago(200)},
    {"_id": "PER10", "doc_type": "DNI", "role": "DELIV", "status": False, "created_at": _days_ago(100)},
]

SUPPLIERS = [
    {"_id": "SUP1", "doc_type": "RUC", "doc_number": "201", "company_name": "Supplier 1", "status": True,
     "created_at": _days_ago(10), "ubigeo_id": 5, "product_categories": ["A", "B", "C", "D", "E"]},
    {"_id": "SUP2", "doc_type": "RUC", "doc_number": "202", "company_name": "Supplier 2", "status": False,
     "created_at": _days_ago(10), "ubigeo_id": 5, "product_categories": ["A", "B", "C"]},
    {"_id": "SUP3", "doc_type": "RUC", "doc_number": "203", "company_name": "Supplier 3", "status": True,
     "created_at": _days_ago(200), "ubigeo_id": 6, "product_categories": ["A"]},
    {"_id": "SUP4", "doc_number": "204", "company_name": "Supplier 4", "status": True,
     "created_at": _days_ago(12), "product_categories": "A"},
    {"_id": "SUP5", "doc_type": "DNI", "doc_number": "205", "company_name": "Supplier 5", "status": False,
     "ubigeo_id": 6, "product_categories": ["E", "D"]},
    {"_id": "SUP6", "doc_type": "RUC", "doc_number": "206", "company_name": "Supplier 6", "status": True,
     "created_at": _days_ago(40), "ubigeo_id": 7, "product_categories": ["A", "B"]},
    {"_id": "SUP7", "doc_type": "RUC", "doc_number": "207", "company_name": "Supplier 7",
     "created_at": _days_ago(30), "ubigeo_id": 7, "product_categories": ["A", "B", "C", "D"]},
]

PRODUCTS = [
    {"_id": "PRD1", "name": "Product 1", "status": True, "requires_license": True, "categories": ["Herbicides"],
     "presentations": [
         {"label": "1 L", "current_stock": 10, "batches": [
             {"batch_number": "L1", "batch_stock": 5, "expiration_date": _in_days(-11), "status": True},
             {"batch_number": "L2", "batch_stock": 6, "expiration_date": _in_days(33)},
             {"batch_number": "L3", "batch_stock": 7, "expiration_date": _in_days(127), "status": True},
             {"batch_number": "L4", "batch_stock": 8, "expiration_date": _in_days(400), "status": True},
         ]},
         {"label": "5 L", "current_stock": 70, "batches": [
             {"batch_number": "L5", "batch_stock": 9, "expiration_date": _in_days(61), "status": False},
             {"batch_number": "L6", "batch_stock": 0, "expiration_date": _in_days(47), "status": True},
         ]},
     ]},
    {"_id": "PRD2", "name": "Product 2", "status": True, "requires_license": False, "categories": ["Fungicides"],
     "presentations": [
         {"label": "250 mL", "current_stock": None, "batches": [
             {"batch_number": "L7", "batch_stock": 3, "expiration_date": _in_days(151).isoformat(), "status": True},
             {"batch_number": "L8", "batch_stock": 2, "expiration_date": "not-a-date", "status": True},
         ]},
         "not-a-presentation",
     ]},
    {"_id": "PRD3", "name": "Product 3", "status": True, "categories": ["Herbicides", "Insecticides"],
     "presentations": [{"label": "1 kg", "current_stock": 41, "batches": [
         {"batch_number": "L9", "batch_stock": 4, "expiration_date": _in_days(20), "status": True},
     ]}]},
    {"_id": "PRD4", "name": "Product 4", "status": True, "requires_license": None, "categories": ["Insecticides"],
     "presentations": [{"label": "20 L", "current_stock": 200, "batches": []}]},
    {"_id": "PRD5", "name": "Product 5", "status": True, "requires_license": "", "categories": [],
     "presentations": []},
    {"_id": "PRD6", "name": "Product 6", "status": True, "requires_license": 0, "categories": [],
     "presentations": []},
    {"_id": "PRD7", "name": "Product 7", "status": False, "requires_license": True, "categories": ["Herbicides"],
     "presentations": [{"label": "1 L", "current_stock": 5, "batches": [
         {"batch_number": "L10", "batch_stock": 5, "expiration_date": _in_days(21), "status": True},
     ]}]},
]

def _project(documents, projection):
    """Keeps in each document only the fields that the projection asks for."""
    fields = [field for field, wanted in projection.items() if wanted]
    return [{field: document[field] for field in fields if field in document} for document in documents]


class _FakeCollection:
    """In-memory stand-in for one MongoDB collection."""

    def __init__(self, documents):
        """Keeps the collection documents and starts the record of find queries."""
        self.documents = documents
        self.queries = []

    def find(self, query=None, projection=None):
        """Records the query and returns copies of the matching documents, only the projected fields if asked."""
        self.queries.append((query, projection))
        query = query or {}
        matching_documents = [dict(document) for document in self.documents
                              if all(document.get(field) == expected for field, expected in query.items())]
        return matching_documents if projection is None else _project(matching_documents, projection)


class _FakeClient:
    """Answers client[database][collection] with the three fake collections."""

    def __init__(self, persons, suppliers, products):
        """Builds the persons, suppliers and products collections."""
        self.collections = {
            "person": _FakeCollection(persons),
            "suppliers": _FakeCollection(suppliers),
            "products": _FakeCollection(products),
        }

    def __getitem__(self, database_name):
        """Returns the collections by name, whatever the database name."""
        return self.collections


def _get_route(path, persons=PERSONS, suppliers=SUPPLIERS, products=PRODUCTS):
    """Calls the analytics route with the fake client and returns (status, body, client)."""
    client = _FakeClient(list(persons), list(suppliers), list(products))
    with patch("app.database.mongodb.get_client", return_value=client):
        response = production_client().get(API + path)
    return response.status_code, response.get_json(), client


def _status_and_body(path, **collections):
    """Calls the analytics route like _get_route, for tests that do not inspect the fake client.

    Returns:
        Tuple (status, body).
    """
    return _get_route(path, **collections)[:2]


def _category_counts(body):
    """Returns (category, suppliers) for each row of a suppliers-by-category answer."""
    return [(category_row["category"], category_row["suppliers"]) for category_row in body["distribution"]]


def _ranked(supplier_number, doc_type, categories):
    """Returns the expected top-variety row of supplier SUP<supplier_number>."""
    return {"id": f"SUP{supplier_number}", "company_name": f"Supplier {supplier_number}", "doc_type": doc_type,
            "doc_number": f"20{supplier_number}", "category_count": len(categories), "categories": categories,
            "active": True}


def _lot(product, batch, stock, days, light):
    """Returns the expected expiring-lot row of product PRD<product>."""
    return {"product_id": f"PRD{product}", "product": f"Product {product}", "batch": batch, "stock": stock,
            "expires": _in_days(days).strftime("%Y-%m-%d"), "days_remaining": days, "traffic_light": light}


def _critical(product, presentation, stock, threshold):
    """Returns the expected critical-stock row of product PRD<product>."""
    return {"product_id": f"PRD{product}", "product": f"Product {product}", "presentation": presentation,
            "stock": stock, "threshold": threshold}


class TestPersonsIndicators(unittest.TestCase):
    """Persons: document types, clients, geography, roles and recent registrations."""

    def test_doc_type_distribution(self):
        status, body = _status_and_body("/persons/doc-type")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"total_persons": 10, "distribution": [
            {"doc_type": "DNI", "total": 4, "percentage": 40.0},
            {"doc_type": "CE", "total": 3, "percentage": 30.0},
            {"doc_type": "UNKNOWN", "total": 2, "percentage": 20.0},
            {"doc_type": "RUC", "total": 1, "percentage": 10.0},
        ]})

    def test_client_retention_counts_missing_status_as_inactive(self):
        status, body = _status_and_body("/persons/client-retention")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"total_clients": 4, "active_clients": 1, "inactive_clients": 3,
                                "retention_rate": 25.0, "churn_rate": 75.0})

    def test_clients_by_ubigeo_counts_missing_ubigeo_as_located(self):
        status, body = _status_and_body("/persons/clients-by-ubigeo")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"clients_with_ubigeo": 4, "clients_without_ubigeo": 0, "distribution": [
            {"ubigeo_id": 3.0, "total_clients": 2, "percentage": 50.0},
            {"ubigeo_id": 8.0, "total_clients": 1, "percentage": 25.0},
            {"ubigeo_id": None, "total_clients": 1, "percentage": 25.0},
        ]})
        self.assertEqual([type(distribution_row["ubigeo_id"]) for distribution_row in body["distribution"]],
                         [float, float, type(None)])

    def test_role_distribution_all(self):
        status, body = _status_and_body("/persons/role-distribution")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"total_persons": 10, "filtered_total": 10, "filters": {"status": "all"},
                                "distribution": [
                                    {"role": "CLIENT", "total": 4, "percentage": 40.0},
                                    {"role": "VEND", "total": 3, "percentage": 30.0},
                                    {"role": "UNKNOWN", "total": 2, "percentage": 20.0},
                                    {"role": "DELIV", "total": 1, "percentage": 10.0},
                                ]})

    def test_role_distribution_active(self):
        status, body = _status_and_body("/persons/role-distribution?status=ACTIVE")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"total_persons": 10, "filtered_total": 4, "filters": {"status": "active"},
                                "distribution": [
                                    {"role": "VEND", "total": 3, "percentage": 75.0},
                                    {"role": "CLIENT", "total": 1, "percentage": 25.0},
                                ]})

    def test_role_distribution_inactive_includes_missing_status(self):
        status, body = _status_and_body("/persons/role-distribution?status=inactive")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"total_persons": 10, "filtered_total": 6, "filters": {"status": "inactive"},
                                "distribution": [
                                    {"role": "CLIENT", "total": 3, "percentage": 50.0},
                                    {"role": "UNKNOWN", "total": 2, "percentage": 33.33},
                                    {"role": "DELIV", "total": 1, "percentage": 16.67},
                                ]})

    def test_recent_registrations_default_window(self):
        status, body = _status_and_body("/persons/recent-registrations")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"days": 30, "total_registered": 6, "by_role": [
            {"role": "CLIENT", "total": 3}, {"role": "VEND", "total": 2}, {"role": "UNKNOWN", "total": 1},
        ]})

    def test_recent_registrations_90_days(self):
        status, body = _status_and_body("/persons/recent-registrations?days=90")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"days": 90, "total_registered": 7, "by_role": [
            {"role": "CLIENT", "total": 4}, {"role": "VEND", "total": 2}, {"role": "UNKNOWN", "total": 1},
        ]})


class TestSuppliersIndicators(unittest.TestCase):
    """Suppliers: recent registrations, category variety and the aggregations kept in the database."""

    def test_recent_default_window(self):
        status, body = _status_and_body("/suppliers/recent")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"indicator": "Recently registered suppliers", "chart_type": "line", "days": 90,
                                "total_registered": 5, "active": 3, "inactive": 2})

    def test_recent_20_days(self):
        status, body = _status_and_body("/suppliers/recent?days=20")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"indicator": "Recently registered suppliers", "chart_type": "line", "days": 20,
                                "total_registered": 3, "active": 2, "inactive": 1})

    def test_top_variety_default(self):
        status, body = _status_and_body("/suppliers/top-variety")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"indicator": "Top suppliers by category variety", "chart_type": "bar_table",
                                "top": 10, "suppliers": [
                                    _ranked(1, "RUC", ["A", "B", "C", "D", "E"]),
                                    _ranked(7, "RUC", ["A", "B", "C", "D"]),
                                    _ranked(6, "RUC", ["A", "B"]),
                                    _ranked(3, "RUC", ["A"]),
                                    _ranked(4, None, []),
                                ]})

    def test_top_variety_top_2(self):
        status, body = _status_and_body("/suppliers/top-variety?top=2")
        self.assertEqual(status, 200)
        self.assertEqual(body["top"], 2)
        self.assertEqual(body["suppliers"], [_ranked(1, "RUC", ["A", "B", "C", "D", "E"]),
                                             _ranked(7, "RUC", ["A", "B", "C", "D"])])

    def test_doc_type_counted_by_the_service_with_unknown_and_percentages(self):
        status, body, client = _get_route("/suppliers/doc-type")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["suppliers"].queries, [({}, {"_id": 0, "doc_type": 1})])
        self.assertEqual(body, {"indicator": "Suppliers by document type", "chart_type": "pie", "distribution": [
            {"doc_type": "RUC", "total": 5, "percentage": 71.43},
            {"doc_type": "UNKNOWN", "total": 1, "percentage": 14.29},
            {"doc_type": "DNI", "total": 1, "percentage": 14.29},
        ]})

    def test_retention_counts_a_missing_status_as_inactive(self):
        status, body, client = _get_route("/suppliers/retention")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["suppliers"].queries, [({}, {"_id": 0, "status": 1})])
        self.assertEqual(body, {"indicator": "Supplier retention rate", "chart_type": "kpi", "total": 7,
                                "active": 4, "inactive": 3, "retention_rate": 57.14, "churn_rate": 42.86})

    def test_by_category_of_active_suppliers_unwinds_lists_and_single_values(self):
        status, body, client = _get_route("/suppliers/by-category")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["suppliers"].queries,
                         [({"status": True}, {"_id": 0, "product_categories": 1})])
        self.assertEqual(body, {"indicator": "Suppliers by product category", "chart_type": "horizontal_bar",
                                "filters": {"status": "active", "min_suppliers": 1}, "total": 9,
                                "distribution": [{"category": "A", "suppliers": 4, "percentage": 44.44},
                                                 {"category": "B", "suppliers": 2, "percentage": 22.22},
                                                 {"category": "C", "suppliers": 1, "percentage": 11.11},
                                                 {"category": "D", "suppliers": 1, "percentage": 11.11},
                                                 {"category": "E", "suppliers": 1, "percentage": 11.11}]})

    def test_by_category_all_statuses_keeps_categories_with_at_least_2_suppliers(self):
        status, body, client = _get_route("/suppliers/by-category?status=all&min_suppliers=2")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["suppliers"].queries, [({}, {"_id": 0, "product_categories": 1})])
        self.assertEqual(body["filters"], {"status": "all", "min_suppliers": 2})
        self.assertEqual(body["total"], 18)
        self.assertEqual(_category_counts(body),
                         [("A", 6), ("B", 4), ("C", 3), ("D", 3), ("E", 2)])

    def test_by_category_inactive_suppliers_only(self):
        status, body, client = _get_route("/suppliers/by-category?status=inactive")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["suppliers"].queries,
                         [({"status": False}, {"_id": 0, "product_categories": 1})])
        self.assertEqual(_category_counts(body),
                         [("A", 1), ("B", 1), ("C", 1), ("E", 1), ("D", 1)])

    def test_by_ubigeo_of_active_suppliers_keeps_a_missing_code_as_none(self):
        status, body, client = _get_route("/suppliers/by-ubigeo")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["suppliers"].queries, [({"status": True}, {"_id": 0, "ubigeo_id": 1})])
        self.assertEqual(body, {"indicator": "Supplier geographic concentration", "chart_type": "bar",
                                "distribution": [{"ubigeo_id": 5, "suppliers": 1, "percentage": 25.0},
                                                 {"ubigeo_id": 6, "suppliers": 1, "percentage": 25.0},
                                                 {"ubigeo_id": None, "suppliers": 1, "percentage": 25.0},
                                                 {"ubigeo_id": 7, "suppliers": 1, "percentage": 25.0}]})


class TestProductsIndicators(unittest.TestCase):
    """Products: license KPI, critical stock, expiring lots and the category aggregation."""

    def test_license_kpi_counts_and_key_order(self):
        status, body = _status_and_body("/products/license-kpi")
        self.assertEqual(status, 200)
        self.assertEqual(list(body), ["indicator", "chart_type", "total", "licensed_count", "unlicensed_count",
                                      "licensed_percentage"])
        self.assertEqual(body, {"indicator": "Products requiring license (%)", "chart_type": "kpi", "total": 6,
                                "licensed_count": 2, "unlicensed_count": 4, "licensed_percentage": 33.3})

    def test_license_kpi_all_licensed(self):
        products = [{"_id": "A", "status": True, "requires_license": True},
                    {"_id": "B", "status": True, "requires_license": True}]
        status, body = _status_and_body("/products/license-kpi", products=products)
        self.assertEqual(status, 200)
        self.assertEqual((body["total"], body["licensed_count"], body["unlicensed_count"],
                          body["licensed_percentage"]), (2, 2, 0, 100.0))

    def test_critical_stock_default(self):
        status, body = _status_and_body("/products/critical-stock")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"indicator": "Presentations with critical stock", "chart_type": "table",
                                "threshold": 70, "filters": {"category": None, "requires_license": None},
                                "total_critical": 2,
                                "presentations": [_critical(1, "1 L", 10, 70), _critical(3, "1 kg", 41, 70)]})

    def test_critical_stock_threshold_and_category(self):
        status, body = _status_and_body("/products/critical-stock?threshold=100&category=Herbicides")
        self.assertEqual(status, 200)
        self.assertEqual(body["filters"], {"category": "Herbicides", "requires_license": None})
        self.assertEqual(body["presentations"], [_critical(1, "1 L", 10, 100), _critical(3, "1 kg", 41, 100),
                                                 _critical(1, "5 L", 70, 100)])

    def test_critical_stock_licensed_only(self):
        status, body = _status_and_body("/products/critical-stock?requires_license=true")
        self.assertEqual(status, 200)
        self.assertEqual(body["filters"], {"category": None, "requires_license": True})
        self.assertEqual(body["presentations"], [_critical(1, "1 L", 10, 70)])

    def test_expiring_lots_default_horizon(self):
        status, body = _status_and_body("/products/expiring-lots")
        self.assertEqual(status, 200)
        self.assertEqual(body, {"indicator": "Expiring or expired lots", "chart_type": "traffic_light_table",
                                "days_limit": 180, "summary": {"red": 1, "orange": 2, "yellow": 2},
                                "lots": [_lot(1, "L1", 5, -11, "red"), _lot(3, "L9", 4, 20, "orange"),
                                         _lot(1, "L2", 6, 33, "orange"), _lot(1, "L3", 7, 127, "yellow"),
                                         _lot(2, "L7", 3, 151, "yellow")]})

    def test_expiring_lots_30_days(self):
        status, body = _status_and_body("/products/expiring-lots?days=30")
        self.assertEqual(status, 200)
        self.assertEqual(body["summary"], {"red": 1, "orange": 1, "yellow": 0})
        self.assertEqual(body["lots"], [_lot(1, "L1", 5, -11, "red"), _lot(3, "L9", 4, 20, "orange")])

    def test_by_category_counts_each_category_of_the_active_products(self):
        status, body, client = _get_route("/products/by-category")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["products"].queries, [({"status": True}, {"_id": 0, "categories": 1})])
        self.assertEqual(body, {"indicator": "Products by category", "chart_type": "bar", "distribution": [
            {"category": "Herbicides", "products": 2},
            {"category": "Insecticides", "products": 2},
            {"category": "Fungicides", "products": 1},
        ]})

    def test_toxicity_counts_every_active_product_without_a_level_as_unknown(self):
        status, body, client = _get_route("/products/toxicity")
        self.assertEqual(status, 200)
        self.assertEqual(client.collections["products"].queries,
                         [({"status": True}, {"_id": 0, "toxicity_level": 1})])
        self.assertEqual(body["distribution"], [{"level": "UNKNOWN", "total": 6, "percentage": 100.0}])


class TestEmptyCollections(unittest.TestCase):
    """With empty collections every indicator computed from documents answers zeros or empty lists."""

    def test_indicators_with_empty_collections(self):
        no_critical = {"category": None, "requires_license": None}
        expected = {
            "/persons/doc-type": {"total_persons": 0, "distribution": []},
            "/persons/client-retention": {"total_clients": 0, "active_clients": 0, "inactive_clients": 0,
                                          "retention_rate": 0.0, "churn_rate": 0.0},
            "/persons/clients-by-ubigeo": {"clients_with_ubigeo": 0, "clients_without_ubigeo": 0,
                                           "distribution": []},
            "/persons/role-distribution": {"total_persons": 0, "filtered_total": 0, "filters": {"status": "all"},
                                           "distribution": []},
            "/persons/recent-registrations": {"days": 30, "total_registered": 0, "by_role": []},
            "/suppliers/recent": {"indicator": "Recently registered suppliers", "chart_type": "line", "days": 90,
                                  "total_registered": 0, "active": 0, "inactive": 0},
            "/suppliers/top-variety": {"indicator": "Top suppliers by category variety",
                                       "chart_type": "bar_table", "top": 10, "suppliers": []},
            "/products/critical-stock": {"indicator": "Presentations with critical stock", "chart_type": "table",
                                         "threshold": 70, "filters": no_critical, "total_critical": 0,
                                         "presentations": []},
            "/products/expiring-lots": {"indicator": "Expiring or expired lots",
                                        "chart_type": "traffic_light_table", "days_limit": 180,
                                        "summary": {"red": 0, "orange": 0, "yellow": 0}, "lots": []},
            "/products/license-kpi": {"indicator": "Products requiring license (%)", "chart_type": "kpi",
                                      "total": 0, "licensed_count": 0, "unlicensed_count": 0,
                                      "licensed_percentage": 0.0},
        }
        for path, expected_body in expected.items():
            with self.subTest(path=path):
                status, body = _status_and_body(path, persons=[], suppliers=[], products=[])
                self.assertEqual((status, body), (200, expected_body))
