"""
Tests for the FEFO traffic light of the expiring lots: the day limits of each color and of the
expiry horizon. No database connection is required.
"""
import unittest
from datetime import datetime, timedelta, timezone

import pandas as pd

from app.config.defaults import LOT_EXPIRY_DAYS_DEFAULT
from app.services.analytics.lot_rules import collect_lots

NOW = datetime(2026, 1, 1, tzinfo=timezone.utc)


def _traffic_lights(days_left_values):
    """Returns the traffic light of a lot expiring after each number of days, in the same order."""
    batches = [{"batch_number": f"L{days}", "batch_stock": 1, "expiration_date": NOW + timedelta(days=days)}
               for days in days_left_values]
    products_frame = pd.DataFrame([{"_id": "PRD1", "name": "Product 1", "presentations": [{"batches": batches}]}])
    return [lot["traffic_light"] for lot in collect_lots(products_frame, LOT_EXPIRY_DAYS_DEFAULT, NOW)]


class TestLotTrafficLight(unittest.TestCase):
    """A lot is red until the day it expires, orange for the next 90 days and yellow after that."""

    def test_expired_lots_and_lots_expiring_today_are_red(self):
        self.assertEqual(_traffic_lights([-30, -1, 0]), ["red", "red", "red"])

    def test_lots_expiring_within_ninety_days_are_orange(self):
        self.assertEqual(_traffic_lights([1, 45, 90]), ["orange", "orange", "orange"])

    def test_lots_expiring_later_within_the_horizon_are_yellow(self):
        self.assertEqual(_traffic_lights([91, LOT_EXPIRY_DAYS_DEFAULT]), ["yellow", "yellow"])

    def test_lots_past_the_horizon_are_left_out(self):
        self.assertEqual(_traffic_lights([LOT_EXPIRY_DAYS_DEFAULT + 1]), [])
