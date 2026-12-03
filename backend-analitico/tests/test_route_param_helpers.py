"""
Tests the query parameter helpers shared by the route handlers.

Each helper runs inside a Flask request context built from a query string; the services are
stand-in functions, so no database connection is required.
"""
import unittest

from flask import Flask

from app.utils.route_helpers import bounded_int_response, filtered_service_response, top_ranking_response
from app.utils.query_args import (
    active_status_arg,
    bounded_int_arg,
    choice_arg,
    date_range_args,
    status_date_filters,
)

_app = Flask(__name__)


def _error_of(error):
    """Returns (status code, JSON body) of the (response, 400) error that a helper returned."""
    response, status_code = error
    return status_code, response.get_json()


class TestBoundedIntArg(unittest.TestCase):
    """bounded_int_arg applies the default, the integer check and the range with the routes' messages."""

    def test_absent_value_uses_the_default(self):
        with _app.test_request_context("/"):
            self.assertEqual(bounded_int_arg("days", 30, 1, 365), (30, None))

    def test_value_out_of_a_closed_range(self):
        with _app.test_request_context("/?days=366"):
            days, error = bounded_int_arg("days", 30, 1, 365)
            self.assertIsNone(days)
            self.assertEqual(_error_of(error), (400, {"error": "'days' must be between 1 and 365"}))

    def test_value_below_an_open_minimum(self):
        with _app.test_request_context("/?threshold=0"):
            threshold, error = bounded_int_arg("threshold", 70, 1)
            self.assertIsNone(threshold)
            self.assertEqual(_error_of(error), (400, {"error": "'threshold' must be >= 1"}))

    def test_value_that_is_not_an_integer(self):
        with _app.test_request_context("/?days=abc"):
            days, error = bounded_int_arg("days", 30, 1, 365)
            self.assertIsNone(days)
            self.assertEqual(_error_of(error), (400, {"error": "'days' must be an integer"}))


class TestChoiceArg(unittest.TestCase):
    """choice_arg accepts an allowed, absent or empty value and lists the allowed tuple otherwise."""

    def test_allowed_absent_and_empty_values_pass(self):
        for query, expected in (("/?status=PAID", "PAID"), ("/", None), ("/?status=", "")):
            with self.subTest(query=query), _app.test_request_context(query):
                self.assertEqual(choice_arg("status", ("PAID", "PENDING")), (expected, None))

    def test_other_value_is_rejected_with_the_tuple(self):
        with _app.test_request_context("/?status=paid"):
            status, error = choice_arg("status", ("PAID", "PENDING"))
            self.assertIsNone(status)
            self.assertEqual(_error_of(error), (400, {"error": "'status' must be one of ('PAID', 'PENDING')"}))


class TestActiveStatusArg(unittest.TestCase):
    """active_status_arg lower-cases the filter and rejects values other than active, inactive and all."""

    def test_default_and_case_insensitive_value(self):
        with _app.test_request_context("/"):
            self.assertEqual(active_status_arg("all"), ("all", None))
        with _app.test_request_context("/?status=ACTIVE"):
            self.assertEqual(active_status_arg("all"), ("active", None))

    def test_other_value_is_rejected(self):
        with _app.test_request_context("/?status=archived"):
            status, error = active_status_arg("all")
            self.assertIsNone(status)
            self.assertEqual(_error_of(error), (400, {"error": "'status' must be 'active', 'inactive', or 'all'"}))


class TestDateRangeArgs(unittest.TestCase):
    """date_range_args returns both bounds or the first date error."""

    def test_valid_and_absent_bounds(self):
        with _app.test_request_context("/?date_from=2026-01-01"):
            self.assertEqual(date_range_args(), ({"date_from": "2026-01-01", "date_to": None}, None))

    def test_impossible_date_is_rejected(self):
        with _app.test_request_context("/?date_from=2026-02-30"):
            date_range, error = date_range_args()
            self.assertIsNone(date_range)
            self.assertEqual(_error_of(error),
                             (400, {"error": "'date_from' must be a valid date in YYYY-MM-DD format"}))


class TestStatusDateFilters(unittest.TestCase):
    """status_date_filters checks the status before the dates."""

    def test_status_is_checked_before_the_dates(self):
        with _app.test_request_context("/?status=LOST&date_from=bad"):
            filters, error = status_date_filters(("PAID",))
            self.assertIsNone(filters)
            self.assertEqual(_error_of(error), (400, {"error": "'status' must be one of ('PAID',)"}))

    def test_valid_filters(self):
        with _app.test_request_context("/?status=PAID&date_to=2026-01-31"):
            self.assertEqual(status_date_filters(("PAID",)),
                             ({"status": "PAID", "date_from": None, "date_to": "2026-01-31"}, None))


class TestServiceResponseHelpers(unittest.TestCase):
    """The response helpers call the service only with valid parameters."""

    def test_top_ranking_response_passes_the_default_top(self):
        with _app.test_request_context("/"):
            response, status_code = top_ranking_response(lambda top: {"top": top})
            self.assertEqual((status_code, response.get_json()), (200, {"top": 10}))

    def test_top_ranking_response_rejects_a_top_above_the_maximum(self):
        with _app.test_request_context("/?top=51"):
            self.assertEqual(_error_of(top_ranking_response(lambda top: {"top": top})),
                             (400, {"error": "'top' must be between 1 and 50"}))

    def test_bounded_int_response_passes_the_value(self):
        with _app.test_request_context("/?days=7"):
            response, status_code = bounded_int_response(lambda days: {"days": days}, "days", 30, 1, 365)
            self.assertEqual((status_code, response.get_json()), (200, {"days": 7}))

    def test_filtered_service_response_passes_the_filters_as_keywords(self):
        with _app.test_request_context("/"):
            response, status_code = filtered_service_response(
                lambda **filters: filters, lambda: ({"status": "PAID", "date_from": None}, None))
            self.assertEqual((status_code, response.get_json()), (200, {"status": "PAID", "date_from": None}))

    def test_filtered_service_response_returns_the_filter_error(self):
        error = ("bad request", 400)
        with _app.test_request_context("/"):
            self.assertEqual(filtered_service_response(lambda **filters: filters, lambda: (None, error)), error)
