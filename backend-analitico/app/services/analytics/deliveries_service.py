"""
Deliveries analytics service — business logic for the deliveries domain.
Source: SQL Server (tables: DELIVERIES, SALES, UBIGEO).
DELIVERY_STATUSES lists the delivery statuses, in the order the status filter reports them.
"""
import pandas as pd

from app.config.defaults import MONEY_DECIMALS
from app.utils.counts import count_rows_by_column, count_statuses
from app.utils.frames import has_columns, rows_to_frame
from app.services.analytics.delivery_rules import days_late, fulfillment_kpis
from app.utils.percentages import add_percentages, calc_percentage, rows_with_percentages
from app.models.enums import STATUS_CANCELLED, STATUS_DELIVERED, STATUS_ON_THE_WAY, STATUS_PENDING
from app.repositories.sqlserver.delivery_repository import (
    find_all_deliveries,
    find_deliveries_with_location,
    find_deliveries_with_sales,
    find_delivered_dates,
    find_late_deliveries,
)

DELIVERY_STATUSES = (STATUS_DELIVERED, STATUS_PENDING, STATUS_ON_THE_WAY, STATUS_CANCELLED)

_SUMMARY_STATUSES = {
    "delivered": STATUS_DELIVERED,
    "pending":   STATUS_PENDING,
    "on_route":  STATUS_ON_THE_WAY,
    "void":      STATUS_CANCELLED,
}


def get_deliveries_summary() -> dict:
    """Counts the deliveries in total and per status.

    Returns:
        Dict with total, delivered, pending, on_route, void counts.
    """
    deliveries_frame = rows_to_frame(find_all_deliveries())
    return {"total": int(deliveries_frame.shape[0]), **count_statuses(deliveries_frame, _SUMMARY_STATUSES)}


def get_deliveries_by_status() -> list[dict]:
    """Counts the deliveries by status, a missing status as UNKNOWN, largest group first.

    Returns:
        List of dicts with keys: status, total.
    """
    return count_rows_by_column(find_all_deliveries(), "status")


def get_deliveries_by_type() -> list[dict]:
    """Counts the deliveries by delivery type, a missing type as UNKNOWN, largest group first.

    Returns:
        List of dicts with keys: type, total.
    """
    return count_rows_by_column(find_all_deliveries(), "delivery_type", "type")


def get_deliveries_by_department(
    status: str = None,
    date_from: str = None,
    date_to: str = None,
) -> list[dict]:
    """Counts the deliveries by department (UBIGEO), with optional filters.

    Args:
        status: Filter by delivery status (DELIVERED/PENDING/ON_THE_WAY/CANCELLED). None = all.
        date_from: ISO date string (YYYY-MM-DD) — lower bound on scheduled_date.
        date_to: ISO date string (YYYY-MM-DD) — upper bound on scheduled_date.

    Returns:
        List of dicts with keys: department, total.
    """
    return count_rows_by_column(find_deliveries_with_location(status, date_from, date_to), "department")


def get_delivery_fulfillment() -> dict:
    """Returns the on-time delivery rate and average delay, calculated here from the delivered dates.

    Returns:
        Dict with total_delivered, pct_on_time, avg_delay_days (zeros when nothing was delivered).
    """
    return fulfillment_kpis(find_delivered_dates())


def get_late_deliveries() -> list[dict]:
    """Returns the open deliveries past their scheduled date, oldest scheduled day first.

    days_late is calculated here from scheduled_date and checked_at (the SQL Server clock of the
    query); checked_at itself is not part of the answer.

    Returns:
        List of dicts with scheduled_date as text and days_late as int.
    """
    late_rows = find_late_deliveries()
    if not late_rows:
        return []
    deliveries_frame = pd.DataFrame(late_rows)
    checked_at = deliveries_frame.pop("checked_at")
    deliveries_frame["days_late"] = days_late(deliveries_frame["scheduled_date"], checked_at).astype(int)
    deliveries_frame["scheduled_date"] = deliveries_frame["scheduled_date"].astype(str)
    return deliveries_frame.to_dict(orient="records")


def _delivered_sales(deliveries_frame: pd.DataFrame) -> pd.DataFrame:
    """Keeps the delivered rows of the sales that were not cancelled, one row per sale.

    Args:
        deliveries_frame: Deliveries joined with their sales.

    Returns:
        The filtered rows (deliveries_frame itself when it has no status column).
    """
    delivered = deliveries_frame[deliveries_frame["status"] == STATUS_DELIVERED].copy() if "status" in deliveries_frame.columns else deliveries_frame
    if "sale_status" in delivered.columns:
        delivered = delivered[delivered["sale_status"] != STATUS_CANCELLED]
    if "SALES_id_sale" in delivered.columns:
        delivered = delivered.drop_duplicates(subset="SALES_id_sale")
    return delivered


def get_sales_value_by_department() -> list[dict]:
    """Adds up the delivered sales amount by department.

    A sale counts once even if it has several delivered rows, and sales that were
    cancelled after delivery are left out.

    Returns:
        List of dicts with keys: department, amount_delivered.
    """
    deliveries_frame = rows_to_frame(find_deliveries_with_sales())
    if deliveries_frame.empty:
        return []
    delivered = _delivered_sales(deliveries_frame)
    if not has_columns(delivered, "department", "total"):
        return []
    delivered["total"] = pd.to_numeric(delivered["total"], errors="coerce").fillna(0)
    amounts = (
        delivered.groupby("department")["total"]
        .sum()
        .reset_index()
        .rename(columns={"total": "amount_delivered"})
        .sort_values("amount_delivered", ascending=False)
    )
    amounts["amount_delivered"] = amounts["amount_delivered"].round(MONEY_DECIMALS)
    return amounts.to_dict(orient="records")


def get_deliveries_summary_service() -> dict:
    """General delivery summary with computed delivery rate.

    Returns:
        Dict with total_deliveries, counts per status and delivery_rate.
    """
    delivery_summary = get_deliveries_summary()
    total_deliveries = delivery_summary["total"]
    return {
        "total_deliveries": total_deliveries,
        "delivered":        delivery_summary["delivered"],
        "pending":          delivery_summary["pending"],
        "on_route":         delivery_summary["on_route"],
        "void":             delivery_summary["void"],
        "delivery_rate":    calc_percentage(delivery_summary["delivered"], total_deliveries),
    }


def get_deliveries_by_status_service() -> dict:
    """Indicator 1 — Deliveries by status with percentages.

    Returns:
        Dict with indicator, chart_type, distribution list.
    """
    distribution = rows_with_percentages(get_deliveries_by_status())
    return {
        "indicator":    "Deliveries by status",
        "chart_type":   "bar_pie",
        "distribution": distribution,
    }


def get_deliveries_by_type_service() -> dict:
    """Indicator 2 — Deliveries by type with percentages.

    Returns:
        Dict with indicator, chart_type, distribution list.
    """
    distribution = rows_with_percentages(get_deliveries_by_type())
    return {
        "indicator":    "Deliveries by type",
        "chart_type":   "pie",
        "distribution": distribution,
    }


def get_deliveries_by_department_service(
    status: str = None,
    date_from: str = None,
    date_to: str = None,
) -> dict:
    """Indicator 3 — Deliveries by department with optional filters and percentages.

    Args:
        status: Filter by delivery status (DELIVERED/PENDING/ON_THE_WAY/CANCELLED).
        date_from: ISO date lower bound (YYYY-MM-DD).
        date_to: ISO date upper bound (YYYY-MM-DD).

    Returns:
        Dict with indicator, chart_type, filters and distribution list.
    """
    total_deliveries, distribution = add_percentages(
        get_deliveries_by_department(status=status, date_from=date_from, date_to=date_to)
    )
    return {
        "indicator":    "Deliveries by department",
        "chart_type":   "horizontal_bar",
        "filters":      {"status": status, "date_from": date_from, "date_to": date_to},
        "total":        total_deliveries,
        "distribution": distribution,
    }


def get_fulfillment_kpi() -> dict:
    """Indicator 4 — On-time delivery rate and average delay.

    Returns:
        Dict with indicator, chart_type and fulfillment KPIs.
    """
    return {"indicator": "Scheduled date fulfillment", "chart_type": "kpi",
            **get_delivery_fulfillment()}


def get_late_deliveries_service() -> dict:
    """Indicator 5 — Open deliveries past their scheduled date.

    Returns:
        Dict with indicator, chart_type, total, deliveries list.
    """
    late_deliveries = get_late_deliveries()
    return {
        "indicator":   "Pending or late deliveries",
        "chart_type":  "alert_table",
        "total":       len(late_deliveries),
        "deliveries":  late_deliveries,
    }


def get_sales_value_by_department_service() -> dict:
    """Indicator 6 — Value of delivered sales by department.

    Returns:
        Dict with indicator, chart_type, total_delivered_amount, by_department.
    """
    department_amounts = get_sales_value_by_department()
    total_delivered_amount = sum(department_row.get("amount_delivered", 0) for department_row in department_amounts)
    return {
        "indicator":             "Delivered sales value by department",
        "chart_type":            "bar",
        "total_delivered_amount": round(total_delivered_amount, MONEY_DECIMALS),
        "by_department":         department_amounts,
    }
