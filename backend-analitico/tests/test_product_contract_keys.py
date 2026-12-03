"""
Contract tests for the response keys of the product toxicity and stock value indicators.

They pin the English keys that the frontend reads: 'level' in the toxicity distribution and
'category' and 'stock_value', in this order, in the stock value breakdown. No database
connection is required.
"""
import unittest

from tests.test_product_indicator_values import PRODUCTS, STOCK_VALUE, TOXICITY, _get_route


class TestProductContractKeys(unittest.TestCase):
    """The product indicators answer with the agreed English keys."""

    def test_toxicity_items_use_level(self):
        status, body = _get_route(TOXICITY, PRODUCTS)
        self.assertEqual(status, 200)
        self.assertEqual([set(level_row) for level_row in body["distribution"]], [{"level", "total", "percentage"}] * 3)

    def test_stock_value_items_use_category_and_stock_value(self):
        status, body = _get_route(STOCK_VALUE, PRODUCTS)
        self.assertEqual(status, 200)
        self.assertEqual([list(category_row) for category_row in body["by_category"]], [["category", "stock_value"]] * 3)
