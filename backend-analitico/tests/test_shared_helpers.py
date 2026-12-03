"""
Characterization tests for the shared helpers: JSON sanitising, percentages, grouping and
query-parameter parsing.

Every helper is called with positional arguments only, so the tests pass the same way before
and after a parameter is renamed. No database connection is required.
"""
import math
import unittest
from decimal import Decimal

import numpy as np
import pandas as pd

from app.main import create_app
from app.utils.counts import fillna_default, group_and_count
from app.utils.json_provider import _sanitize
from app.utils.percentages import calc_percentage
from app.utils.query_args import int_arg, validate_date_range

DATE_FORMAT_ERROR = "'{}' must be a valid date in YYYY-MM-DD format"


def _date_error(date_from, date_to):
    """Returns (status, body) of the validation error, or None when the range is accepted."""
    with create_app().test_request_context("/"):
        range_error = validate_date_range(date_from, date_to)
        if range_error is None:
            return None
        response, status = range_error
        return status, response.get_json()


def _days_arg(query_string, default_days):
    """Returns (days, error) from int_arg for 'days', with the error as (status, body)."""
    with create_app().test_request_context(f"/{query_string}"):
        days, error = int_arg("days", default_days)
        if error is None:
            return days, None
        response, status = error
        return days, (status, response.get_json())


class TestSanitize(unittest.TestCase):
    """_sanitize turns every value of a response body into something json.dumps accepts."""

    def test_non_finite_floats_become_none(self):
        self.assertEqual(_sanitize([math.nan, math.inf, -math.inf, 1.5]), [None, None, None, 1.5])

    def test_decimals_become_floats_and_non_finite_decimals_become_none(self):
        sanitized = _sanitize([Decimal("10.25"), Decimal("NaN"), Decimal("Infinity")])
        self.assertEqual(sanitized, [10.25, None, None])
        self.assertIs(type(sanitized[0]), float)

    def test_numpy_scalars_become_python_values(self):
        sanitized = _sanitize([np.int64(7), np.float64(2.5), np.float64("nan"), np.bool_(True)])
        self.assertEqual(sanitized, [7, 2.5, None, True])
        self.assertIs(type(sanitized[0]), int)
        self.assertIs(type(sanitized[3]), bool)

    def test_nested_structures_keep_their_shape_and_key_order(self):
        body = {"b": [1, {"x": math.nan}], "a": {"y": Decimal("1.5")}, "c": "text", "d": None}
        sanitized = _sanitize(body)
        self.assertEqual(sanitized, {"b": [1, {"x": None}], "a": {"y": 1.5}, "c": "text", "d": None})
        self.assertEqual(list(sanitized), ["b", "a", "c", "d"])

    def test_tuples_and_other_objects_are_returned_unchanged(self):
        marker = object()
        self.assertIs(_sanitize(marker), marker)
        sanitized = _sanitize((math.nan,))
        self.assertIsInstance(sanitized, tuple)
        self.assertTrue(math.isnan(sanitized[0]))


class TestJsonProvider(unittest.TestCase):
    """The app's JSON provider writes null for non-finite numbers and keeps the key order."""

    def test_dumps_writes_null_and_keeps_key_order(self):
        provider = create_app().json
        self.assertEqual(provider.dumps({"b": math.nan, "a": Decimal("2.50")}), '{"b": null, "a": 2.5}')


class TestCalcPercentage(unittest.TestCase):
    """calc_percentage rounds to two decimals and gives 0.0 for a non-positive total."""

    def test_rounds_to_two_decimals(self):
        self.assertEqual(calc_percentage(1, 3), 33.33)
        self.assertEqual(calc_percentage(2, 3), 66.67)
        self.assertEqual(calc_percentage(3, 7), 42.86)

    def test_whole_and_zero_parts(self):
        self.assertEqual(calc_percentage(5, 5), 100.0)
        self.assertEqual(calc_percentage(0, 5), 0.0)

    def test_non_positive_total_gives_zero(self):
        self.assertEqual(calc_percentage(3, 0), 0.0)
        self.assertEqual(calc_percentage(3, -1), 0.0)


class TestFrameHelpers(unittest.TestCase):
    """fillna_default and group_and_count label missing values and sort the counts."""

    def test_fillna_default_replaces_only_missing_values(self):
        doc_types = pd.Series(["DNI", None, float("nan"), "RUC"])
        self.assertEqual(fillna_default(doc_types, "UNKNOWN").tolist(), ["DNI", "UNKNOWN", "UNKNOWN", "RUC"])

    def test_group_and_count_sorts_descending_and_labels_missing_values(self):
        sales_frame = pd.DataFrame({"status": ["PAID", "PENDING", "PAID", None, "PAID", None]})
        status_counts = group_and_count(sales_frame, "status", "NONE")
        self.assertEqual(list(status_counts.columns), ["status", "total"])
        self.assertEqual(
            status_counts.to_dict(orient="records"),
            [{"status": "PAID", "total": 3}, {"status": "NONE", "total": 2}, {"status": "PENDING", "total": 1}],
        )

    def test_group_and_count_default_label_is_unknown(self):
        channel_frame = pd.DataFrame({"channel": [None, None, "Web"]})
        self.assertEqual(
            group_and_count(channel_frame, "channel").to_dict(orient="records"),
            [{"channel": "UNKNOWN", "total": 2}, {"channel": "Web", "total": 1}],
        )


class TestValidateDateRange(unittest.TestCase):
    """validate_date_range accepts real YYYY-MM-DD bounds and reports the first problem."""

    def test_valid_and_missing_bounds_are_accepted(self):
        self.assertIsNone(_date_error(None, None))
        self.assertIsNone(_date_error("2026-01-01", None))
        self.assertIsNone(_date_error(None, "2026-12-31"))
        self.assertIsNone(_date_error("2026-01-01", "2026-01-01"))
        self.assertIsNone(_date_error("", ""))

    def test_malformed_or_impossible_dates_name_the_parameter(self):
        self.assertEqual(_date_error("2026-02-30", None), (400, {"error": DATE_FORMAT_ERROR.format("date_from")}))
        self.assertEqual(_date_error(None, "2026-1-05"), (400, {"error": DATE_FORMAT_ERROR.format("date_to")}))
        self.assertEqual(_date_error("20260105", None), (400, {"error": DATE_FORMAT_ERROR.format("date_from")}))

    def test_date_from_is_checked_before_date_to(self):
        self.assertEqual(_date_error("bad", "also-bad"), (400, {"error": DATE_FORMAT_ERROR.format("date_from")}))

    def test_inverted_range_is_rejected(self):
        self.assertEqual(_date_error("2026-02-01", "2026-01-31"), (400, {"error": "'date_from' must be <= 'date_to'"}))


class TestIntArg(unittest.TestCase):
    """int_arg returns the default, the parsed integer, or a 400 error naming the parameter."""

    def test_missing_parameter_returns_the_default(self):
        self.assertEqual(_days_arg("", 30), (30, None))

    def test_integer_text_is_converted(self):
        self.assertEqual(_days_arg("?days=45", 30), (45, None))
        self.assertEqual(_days_arg("?days=-3", 30), (-3, None))

    def test_non_integer_text_is_an_error(self):
        self.assertEqual(_days_arg("?days=abc", 30), (None, (400, {"error": "'days' must be an integer"})))
        self.assertEqual(_days_arg("?days=", 30), (None, (400, {"error": "'days' must be an integer"})))
