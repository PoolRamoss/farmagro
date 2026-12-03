"""
Tests for the frame helpers shared by the analytics services. No database connection is required.
"""
import unittest

import pandas as pd

from app.utils.counts import count_by_column, count_rows_by_column
from app.utils.frames import has_columns
from app.utils.summaries import empty_summary


class TestFrameHelpers(unittest.TestCase):
    """Column checks, counts per value and the empty summary keep the shape the services answer."""

    def test_has_columns_needs_rows_and_every_column(self):
        sales_frame = pd.DataFrame({"status": ["PAID"], "total": [1]})
        self.assertTrue(has_columns(sales_frame, "status", "total"))
        self.assertFalse(has_columns(sales_frame, "status", "channel"))
        self.assertFalse(has_columns(pd.DataFrame(columns=["status"]), "status"))

    def test_count_by_column_renames_the_group_key(self):
        sales_frame = pd.DataFrame({"sales_channel": ["Web", "Web", None]})
        self.assertEqual(count_by_column(sales_frame, "sales_channel", "channel"),
                         [{"channel": "Web", "total": 2}, {"channel": "UNKNOWN", "total": 1}])
        self.assertEqual(count_by_column(sales_frame, "status"), [])

    def test_count_rows_by_column_counts_the_query_rows(self):
        delivery_rows = [{"status": "DELIVERED"}] * 3 + [{"status": "PENDING"}] * 2 + [{"status": None}]
        self.assertEqual(count_rows_by_column(delivery_rows, "status", "state"),
                         [{"state": "DELIVERED", "total": 3}, {"state": "PENDING", "total": 2},
                          {"state": "UNKNOWN", "total": 1}])

    def test_count_rows_by_column_without_rows_or_column_is_empty(self):
        self.assertEqual(count_rows_by_column([], "status"), [])
        self.assertEqual(count_rows_by_column([{"delivery_type": "HOME"}], "status"), [])

    def test_empty_summary_has_zero_amounts_and_counts(self):
        self.assertEqual(empty_summary("total_orders", {"status": None}, {"paid": "PAID", "void": "CANCELLED"}),
                         {"total_orders": 0, "total_amount": 0.0, "paid_amount": 0.0,
                          "filters": {"status": None}, "paid": 0, "void": 0})
