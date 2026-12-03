"""
Characterization tests for the values of the product toxicity and stock value indicators.

The MongoDB client is replaced by an in-memory fake. The tests read each list item by its
role (the label next to "total" and "percentage", or the category followed by its value),
not by the name of its key, so they pass the same way before and after a key is renamed.
No database connection is required.
"""
import unittest
from unittest.mock import patch

from tests.support import production_client

TOXICITY = "/api/v1/analytics/products/toxicity"
STOCK_VALUE = "/api/v1/analytics/products/stock-value"

PRODUCTS = [
    {"_id": "P1", "status": True, "toxicity_level": "II", "categories": ["Herbicides", "Fungicides"],
     "presentations": [{"current_stock": 10, "sale_price": 2.5}, {"current_stock": 4, "sale_price": 0.125}]},
    {"_id": "P2", "status": True, "toxicity_level": "III", "categories": ["Herbicides"],
     "presentations": [{"current_stock": 3, "sale_price": 10}]},
    {"_id": "P3", "status": True, "categories": ["Insecticides"],
     "presentations": [{"current_stock": None, "sale_price": 7}, {"current_stock": 2}]},
    {"_id": "P4", "status": False, "toxicity_level": "I", "categories": ["Herbicides"],
     "presentations": [{"current_stock": 100, "sale_price": 100}]},
    {"_id": "P5", "status": True, "toxicity_level": "II", "categories": "not-a-list",
     "presentations": [{"current_stock": 1, "sale_price": 1}]},
]


class _FakeProducts:
    """In-memory stand-in for the products collection."""

    def __init__(self, documents):
        """Keeps the product documents."""
        self.documents = documents

    def find(self, query=None, projection=None):
        """Returns copies of the documents whose fields equal every value in the query.

        The projection is not applied: the services read only the fields they asked for.
        """
        query = query or {}
        return [dict(document) for document in self.documents
                if all(document.get(field) == expected for field, expected in query.items())]


class _FakeClient:
    """Answers client[database][collection] with the fake products collection."""

    def __init__(self, documents):
        """Builds the fake products collection from the documents."""
        self.products = _FakeProducts(documents)

    def __getitem__(self, database_name):
        """Returns the products collection by name, whatever the database name."""
        return {"products": self.products}


def _get_route(path, documents):
    """Calls the route with the fake MongoDB client and returns (status, body)."""
    with patch("app.database.mongodb.get_client", return_value=_FakeClient(documents)):
        response = production_client().get(path)
    return response.status_code, response.get_json()


def _label_key(distribution_row):
    """Returns the one key of a distribution item that is neither 'total' nor 'percentage'."""
    label_fields = [field_name for field_name in distribution_row if field_name not in ("total", "percentage")]
    assert len(label_fields) == 1, distribution_row
    return label_fields[0]


class TestToxicityValues(unittest.TestCase):
    """Products by toxicity level: active products only, missing level as UNKNOWN, percentages."""

    def test_counts_and_percentages_by_level(self):
        status, body = _get_route(TOXICITY, PRODUCTS)
        self.assertEqual(status, 200)
        self.assertEqual((body["indicator"], body["chart_type"]), ("Products by toxicity level", "pie"))
        distribution = body["distribution"]
        self.assertTrue(all(len(distribution_row) == 3 for distribution_row in distribution))
        self.assertEqual(len({_label_key(distribution_row) for distribution_row in distribution}), 1)
        self.assertEqual(
            [(distribution_row[_label_key(distribution_row)], distribution_row["total"], distribution_row["percentage"])
             for distribution_row in distribution],
            [("UNKNOWN", 1, 25.0), ("II", 2, 50.0), ("III", 1, 25.0)],
        )

    def test_no_active_products_gives_an_empty_distribution(self):
        status, body = _get_route(TOXICITY, [PRODUCTS[3]])
        self.assertEqual(status, 200)
        self.assertEqual(body["distribution"], [])


class TestStockValueValues(unittest.TestCase):
    """Stock value: current stock times sale price of active products, summed per category."""

    def test_totals_by_category(self):
        status, body = _get_route(STOCK_VALUE, PRODUCTS)
        self.assertEqual(status, 200)
        self.assertEqual((body["indicator"], body["chart_type"]), ("Stock value at sale price", "kpi_bar"))
        self.assertEqual(body["total_value"], 81.0)
        self.assertTrue(all(len(category_row) == 2 for category_row in body["by_category"]))
        self.assertEqual(
            [tuple(category_row.values()) for category_row in body["by_category"]],
            [("Herbicides", 55.5), ("Fungicides", 25.5), ("Insecticides", 0.0)],
        )

    def test_no_active_products_gives_zero(self):
        status, body = _get_route(STOCK_VALUE, [PRODUCTS[3]])
        self.assertEqual(status, 200)
        self.assertEqual(body, {"indicator": "Stock value at sale price", "chart_type": "kpi_bar",
                                "total_value": 0.0, "by_category": []})
