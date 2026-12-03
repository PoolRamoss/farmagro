"""
Delivery rules — on-time share, average delay and days late of the deliveries.

Pure calculations over the rows that delivery_repository returns; the deliveries service turns
them into the fulfillment and late-delivery indicators, so the repository only reads dates.
A delivery is on time when it arrives on or before its scheduled calendar day, and its delay is
the number of calendar days after that day, never negative. Days are counted between calendar
dates, as SQL Server DATEDIFF(DAY, ...) counts them.
"""
from decimal import ROUND_DOWN, ROUND_HALF_UP, Decimal

import pandas as pd

from app.config.defaults import AVERAGE_DELAY_DECIMALS, PERCENT_SCALE, PERCENTAGE_DECIMALS

NO_DELAY_DAYS = 0
EMPTY_FULFILLMENT = {"total_delivered": 0, "pct_on_time": 0.0, "avg_delay_days": 0.0}


def calendar_days_between(earlier_date, later_date) -> int:
    """Counts the calendar days from earlier_date to later_date, as DATEDIFF(DAY, earlier, later) does.

    Args:
        earlier_date: Start datetime.
        later_date: End datetime.

    Returns:
        Number of midnights crossed; negative when later_date falls on an earlier day.
    """
    return (later_date.date() - earlier_date.date()).days


def delay_days(scheduled_date, actual_date) -> int:
    """Days that a delivery arrived after its scheduled day; an early or same-day delivery has no delay.

    Args:
        scheduled_date: Datetime the delivery was scheduled for.
        actual_date: Datetime the delivery arrived.

    Returns:
        Calendar days of delay, NO_DELAY_DAYS when the delivery was on time.
    """
    return max(calendar_days_between(scheduled_date, actual_date), NO_DELAY_DAYS)


def _decimal_to_float(amount: Decimal, decimals: int, rounding: str) -> float:
    """Rounds amount to the given decimals with the given rounding mode and returns it as a float.

    Args:
        amount: Exact value to round.
        decimals: Number of decimals to keep.
        rounding: decimal rounding mode, e.g. ROUND_HALF_UP or ROUND_DOWN.

    Returns:
        The rounded value as a float.
    """
    return float(amount.quantize(Decimal(1).scaleb(-decimals), rounding=rounding))


def fulfillment_kpis(delivered_rows: list[dict]) -> dict:
    """Calculates the on-time share and the average delay of the delivered deliveries.

    pct_on_time is rounded half up to PERCENTAGE_DECIMALS and avg_delay_days is cut to
    AVERAGE_DELAY_DECIMALS: the precision of the SQL Server aggregation that these rules replace.

    Args:
        delivered_rows: One row per delivered delivery, with scheduled_date and actual_date.

    Returns:
        Dict with total_delivered, pct_on_time and avg_delay_days; EMPTY_FULFILLMENT without rows.
    """
    total_delivered = len(delivered_rows)
    if total_delivered == 0:
        return dict(EMPTY_FULFILLMENT)
    delays = [delay_days(delivered_row["scheduled_date"], delivered_row["actual_date"])
              for delivered_row in delivered_rows]
    on_time_share = Decimal(PERCENT_SCALE * delays.count(NO_DELAY_DAYS)) / total_delivered
    average_delay = Decimal(sum(delays)) / total_delivered
    return {
        "total_delivered": total_delivered,
        "pct_on_time":     _decimal_to_float(on_time_share, PERCENTAGE_DECIMALS, ROUND_HALF_UP),
        "avg_delay_days":  _decimal_to_float(average_delay, AVERAGE_DELAY_DECIMALS, ROUND_DOWN),
    }


def days_late(scheduled_dates: pd.Series, checked_at: pd.Series) -> pd.Series:
    """Counts, for each open delivery, the calendar days from its scheduled date to checked_at.

    Args:
        scheduled_dates: Scheduled datetime of each delivery.
        checked_at: Clock reading of the query for each row (the same value in every row).

    Returns:
        Integer series of days late, aligned with scheduled_dates.
    """
    return (pd.to_datetime(checked_at).dt.normalize() - pd.to_datetime(scheduled_dates).dt.normalize()).dt.days
