"""
Summaries: the sales and purchases totals (the empty answer of a query without rows and the
average amount) and the opening fields of the recent registrations indicators.
"""
import pandas as pd

from app.config.defaults import MONEY_DECIMALS
from app.utils.counts import count_statuses


def empty_summary(count_key: str, filters: dict, status_by_key: dict[str, str]) -> dict:
    """Builds the sales or purchases summary of a query that matched no rows.

    Args:
        count_key: Name of the record count (total_sales or total_orders).
        filters: Applied filters, returned as they are.
        status_by_key: Maps each status count key to its status value, as count_statuses takes it.

    Returns:
        Dict with count_key, total_amount and paid_amount at zero, filters and a zero count per status.
    """
    return {count_key: 0, "total_amount": 0.0, "paid_amount": 0.0, "filters": filters,
            **count_statuses(pd.DataFrame(), status_by_key)}


def add_average_amount(amount_summary: dict, count_key: str) -> dict:
    """Answers a sales or purchases summary with the average amount per counted record.

    Args:
        amount_summary: Summary with count_key, total_amount, paid_amount, paid, pending, void and filters.
        count_key: Name of the count of records that the amounts cover (total_sales or total_orders).

    Returns:
        Dict with count_key, total_amount, paid_amount, avg_amount, paid, pending, void and filters,
        in this order; avg_amount is 0.0 when nothing was counted.
    """
    record_count, total_amount = amount_summary[count_key], amount_summary["total_amount"]
    return {
        count_key:      record_count,
        "total_amount": total_amount,
        "paid_amount":  amount_summary["paid_amount"],
        "avg_amount":   round(total_amount / record_count, MONEY_DECIMALS) if record_count > 0 else 0.0,
        **{summary_key: amount_summary[summary_key] for summary_key in ("paid", "pending", "void", "filters")},
    }


def registration_summary(days: int, recent_rows: pd.DataFrame) -> dict:
    """Opens the answer of a recent registrations indicator with its window and its count.

    Args:
        days: Look-back window in days.
        recent_rows: Rows registered in that window, as registered_since returns them.

    Returns:
        Dict with days and total_registered, in this order.
    """
    return {"days": days, "total_registered": int(recent_rows.shape[0])}
