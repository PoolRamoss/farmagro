"""
Tests for the delivery rules that the deliveries service applies to the rows of delivery_repository.

The repository only reads dates; the on-time share, the average delay and the days late are
calculated in app.services.analytics.delivery_rules. No database connection is required.
"""
import unittest
from datetime import datetime

import pandas as pd

from app.services.analytics.delivery_rules import (
    EMPTY_FULFILLMENT,
    calendar_days_between,
    days_late,
    delay_days,
    fulfillment_kpis,
)


def _delivered(scheduled_day: int, actual_day: int) -> dict:
    """Builds a delivered row of November 2026, scheduled at 09:00 and delivered at 18:00."""
    return {"scheduled_date": datetime(2026, 11, scheduled_day, 9, 0),
            "actual_date": datetime(2026, 11, actual_day, 18, 0)}


class TestDelayDays(unittest.TestCase):
    """A delivery is late only from the calendar day after its scheduled day."""

    def test_calendar_days_count_midnights_not_hours(self):
        self.assertEqual(calendar_days_between(datetime(2026, 11, 10, 23, 0), datetime(2026, 11, 11, 1, 0)), 1)
        self.assertEqual(calendar_days_between(datetime(2026, 11, 10, 1, 0), datetime(2026, 11, 10, 23, 0)), 0)

    def test_same_day_and_early_deliveries_have_no_delay(self):
        self.assertEqual(delay_days(datetime(2026, 11, 10, 9, 0), datetime(2026, 11, 10, 18, 0)), 0)
        self.assertEqual(delay_days(datetime(2026, 11, 12, 9, 0), datetime(2026, 11, 10, 9, 0)), 0)

    def test_late_delivery_counts_the_days_after_the_scheduled_day(self):
        self.assertEqual(delay_days(datetime(2026, 11, 10, 9, 0), datetime(2026, 11, 14, 8, 0)), 4)


class TestFulfillmentKpis(unittest.TestCase):
    """The on-time share is rounded half up to 2 decimals and the average delay is cut to 6 decimals."""

    def test_without_delivered_rows_every_kpi_is_zero(self):
        self.assertEqual(fulfillment_kpis([]), EMPTY_FULFILLMENT)

    def test_on_time_share_and_average_delay(self):
        self.assertEqual(fulfillment_kpis([_delivered(10, 10), _delivered(12, 11), _delivered(13, 17)]),
                         {"total_delivered": 3, "pct_on_time": 66.67, "avg_delay_days": 1.333333})

    def test_on_time_share_rounds_half_up(self):
        late_rows = [_delivered(10, 11)] * 799
        self.assertEqual(fulfillment_kpis([_delivered(10, 10)] + late_rows)["pct_on_time"], 0.13)

    def test_average_delay_is_cut_not_rounded(self):
        delays_of_1_1_and_3_days = [_delivered(10, 11), _delivered(10, 11), _delivered(10, 13)]
        self.assertEqual(fulfillment_kpis(delays_of_1_1_and_3_days)["avg_delay_days"], 1.666666)


class TestDaysLate(unittest.TestCase):
    """Days late are the calendar days from the scheduled date to the clock reading of the query."""

    def test_days_late_from_the_query_clock(self):
        scheduled_dates = pd.Series([datetime(2026, 11, 10, 0, 0), datetime(2026, 11, 15, 9, 30)])
        checked_at = pd.Series([datetime(2026, 11, 20, 8, 0)] * 2)
        self.assertEqual(days_late(scheduled_dates, checked_at).tolist(), [10, 5])


if __name__ == "__main__":
    unittest.main()
