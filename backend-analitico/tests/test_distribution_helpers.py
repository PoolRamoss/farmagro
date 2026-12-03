"""
Tests for the shared distribution and query-filter helpers. No database connection is required.
"""
import unittest

import pandas as pd

from app.main import create_app
from app.utils.counts import count_statuses
from app.utils.percentages import add_percentages, build_distribution, rows_with_percentages
from app.utils.query_args import choice_filter, merge_query_args, text_filter


class TestDistributionHelpers(unittest.TestCase):
    """Percentages, distributions and status counts keep the shape the services answer."""

    def test_add_percentages_keeps_row_keys(self):
        level_total, level_rows = add_percentages([{"level": "high", "total": 3}, {"level": "low", "total": 1}])
        self.assertEqual(level_total, 4)
        self.assertEqual(level_rows[0], {"level": "high", "total": 3, "percentage": 75.0})

    def test_rows_with_percentages_uses_the_summed_or_the_given_total(self):
        count_rows = [{"level": "high", "total": 3}, {"level": "low", "total": 1}]
        self.assertEqual(rows_with_percentages(count_rows),
                         [{"level": "high", "total": 3, "percentage": 75.0}, {"level": "low", "total": 1, "percentage": 25.0}])
        self.assertEqual(rows_with_percentages(count_rows, reference_total=8)[0]["percentage"], 37.5)
        self.assertEqual(rows_with_percentages([]), [])

    def test_build_distribution_uses_the_given_total(self):
        role_total, role_rows = build_distribution([{"role": "CLIENT", "total": 2, "extra": 1}], "role",
                                                   reference_total=8)
        self.assertEqual((role_total, role_rows), (8, [{"role": "CLIENT", "total": 2, "percentage": 25.0}]))

    def test_count_statuses_without_status_column_is_zero(self):
        status_by_key = {"paid": "PAID", "void": "CANCELLED"}
        self.assertEqual(count_statuses(pd.DataFrame(), status_by_key), {"paid": 0, "void": 0})
        purchases_frame = pd.DataFrame({"status": ["PAID", "PAID", "CANCELLED"]})
        self.assertEqual(count_statuses(purchases_frame, status_by_key), {"paid": 2, "void": 1})


class TestMergeQueryArgs(unittest.TestCase):
    """Readers are merged in order and the first invalid parameter stops the merge."""

    def _merge(self, query: str):
        """Merges a channel choice and a free-text note read from the query string.

        Returns:
            Tuple (filters, error), with error as (status code, JSON body) or None.
        """
        with create_app().test_request_context(f"/{query}"):
            filters, error = merge_query_args(choice_filter("channel", ("Web",)), text_filter("note"))
            return filters, (error[1], error[0].get_json()) if error else None

    def test_values_are_merged_in_order(self):
        self.assertEqual(self._merge("?channel=Web&note=x"), ({"channel": "Web", "note": "x"}, None))

    def test_first_error_stops_the_merge(self):
        self.assertEqual(self._merge("?channel=Fax"), (None, (400, {"error": "'channel' must be one of ('Web',)"})))
