"""
Sales analytics service — business logic for the sales domain.
Source: SQL Server (tables: SALES, SALE_DETAILS).
"""
import pandas as pd

from app.config.defaults import MONEY_DECIMALS, RANKING_TOP_DEFAULT
from app.utils.counts import count_by_column, count_rows_by_column, count_statuses
from app.utils.frames import has_columns, rows_to_frame
from app.utils.percentages import add_percentages, build_distribution
from app.utils.rankings import top_products_by_units
from app.utils.summaries import add_average_amount, empty_summary
from app.models.enums import STATUS_CANCELLED, STATUS_PAID, STATUS_PENDING
from app.repositories.sqlserver.sale_repository import (
    find_active_sale_details,
    find_all_sales,
    find_sales_for_summary,
)

_SUMMARY_STATUSES = {"paid": STATUS_PAID, "pending": STATUS_PENDING, "void": STATUS_CANCELLED}


def _fetch_active_sales() -> pd.DataFrame:
    """Loads the sales that were not cancelled (they count in channel and payment indicators).

    Returns:
        DataFrame with non-cancelled sales, empty if none found.
    """
    sales_frame = rows_to_frame(find_all_sales())
    if not has_columns(sales_frame, "status"):
        return sales_frame
    return sales_frame[sales_frame["status"] != STATUS_CANCELLED]


def _summarise_sales(sales_frame: pd.DataFrame, filters: dict) -> dict:
    """Counts the sales and adds up their amounts; cancelled sales count only in 'void'.

    Args:
        sales_frame: Sales DataFrame with 'status' and 'total' columns (may be empty).
        filters: Applied filters, returned as they are.

    Returns:
        Dict with total_sales, total_amount, paid_amount, filters and status counts.
    """
    if sales_frame.empty:
        return empty_summary("total_sales", filters, _SUMMARY_STATUSES)
    # Cancelled sales are reported in "void" but never count as sales or revenue.
    registered = sales_frame[sales_frame["status"] != STATUS_CANCELLED]
    return {
        "total_sales":  int(registered.shape[0]),
        "total_amount": round(float(registered["total"].sum()), MONEY_DECIMALS),
        "paid_amount":  round(float(sales_frame.loc[sales_frame["status"] == STATUS_PAID, "total"].sum()), MONEY_DECIMALS),
        "filters":      filters,
        **count_statuses(sales_frame, _SUMMARY_STATUSES),
    }


def get_sales_summary(
    date_from: str = None,
    date_to: str = None,
    channel: str = None,
    payment_method: str = None,
) -> dict:
    """Summarises the sales that match the optional filters.

    Args:
        date_from: ISO date lower bound (YYYY-MM-DD).
        date_to: ISO date upper bound (YYYY-MM-DD).
        channel: Sales channel filter.
        payment_method: Payment method filter.

    Returns:
        Dict with total_sales, total_amount, paid_amount, filters and status counts.
    """
    filters = {
        "date_from": date_from, "date_to": date_to,
        "channel": channel, "payment_method": payment_method,
    }
    sale_rows = find_sales_for_summary(date_from, date_to, channel, payment_method)
    return _summarise_sales(rows_to_frame(sale_rows), filters)


def get_sales_by_status() -> list[dict]:
    """Counts the sales by status, a missing status as UNKNOWN, largest group first.

    Returns:
        List of dicts with keys: status, total.
    """
    return count_rows_by_column(find_all_sales(), "status")


def get_sales_by_channel() -> list[dict]:
    """Counts the sales that were not cancelled by sales channel, largest group first.

    Returns:
        List of dicts with keys: channel, total.
    """
    sales_frame = _fetch_active_sales()
    return count_by_column(sales_frame, "sales_channel", "channel")


def get_sales_by_payment_method() -> list[dict]:
    """Counts the sales that were not cancelled by payment method, largest group first.

    Returns:
        List of dicts with keys: payment_method, total.
    """
    sales_frame = _fetch_active_sales()
    return count_by_column(sales_frame, "payment_method")


def _rank_by_units(details: pd.DataFrame, top: int) -> pd.DataFrame:
    """Adds up units and revenue per product and keeps the top N by units sold.

    Args:
        details: Sale details with mongo_id_product, quantity and _revenue.
        top: Number of products to keep.

    Returns:
        DataFrame with product_id, total_units and total_revenue, most units first.
    """
    return top_products_by_units(details, top, "_revenue", "total_revenue")


def get_top_sold_products(top: int = RANKING_TOP_DEFAULT) -> list[dict]:
    """Returns the top N products by units sold; cancelled sales are excluded.

    Revenue is computed as quantity * unit_price - item_discount because
    SALE_DETAILS.subtotal was removed in schema v12.

    Args:
        top: Number of products to return.

    Returns:
        List of dicts with keys: product_id, total_units, total_revenue.
    """
    sales_frame = rows_to_frame(find_active_sale_details())
    if not has_columns(sales_frame, "mongo_id_product"):
        return []
    item_discount = sales_frame["item_discount"].fillna(0) if "item_discount" in sales_frame.columns else 0
    sales_frame["_revenue"] = sales_frame["quantity"] * sales_frame["unit_price"] - item_discount
    top_products = _rank_by_units(sales_frame, top)
    top_products["total_units"]   = top_products["total_units"].astype(int)
    top_products["total_revenue"] = top_products["total_revenue"].round(MONEY_DECIMALS)
    return top_products.to_dict(orient="records")


def get_sales_summary_service(date_from: str = None, date_to: str = None,
                              channel: str = None, payment_method: str = None) -> dict:
    """General sales summary with computed average amount and dynamic filters.

    Args:
        date_from: ISO date lower bound (YYYY-MM-DD).
        date_to: ISO date upper bound (YYYY-MM-DD).
        channel: Sales channel (Store/WhatsApp/Web/Phone/Other).
        payment_method: Payment method (Cash/Transfer/Yape/Plin).

    Returns:
        Dict with total_sales, total_amount and avg_amount (cancelled excluded), paid_amount, status counts and filters.
    """
    sale_summary = get_sales_summary(date_from=date_from, date_to=date_to,
                                     channel=channel, payment_method=payment_method)
    return add_average_amount(sale_summary, "total_sales")


def get_sales_by_status_service() -> dict:
    """Sales distribution by status with percentages.

    Returns:
        Dict with total_sales and distribution list.
    """
    total_sales, distribution = build_distribution(get_sales_by_status(), "status")
    return {"total_sales": total_sales, "distribution": distribution}


def get_sales_by_channel_service() -> dict:
    """Sales distribution by sales channel with percentages.

    Returns:
        Dict with total_sales and distribution list.
    """
    total_sales, distribution = add_percentages(get_sales_by_channel())
    return {"total_sales": total_sales, "distribution": distribution}


def get_sales_by_payment_method_service() -> dict:
    """Sales distribution by payment method with percentages.

    Returns:
        Dict with total_sales and distribution list.
    """
    total_sales, distribution = add_percentages(get_sales_by_payment_method())
    return {"total_sales": total_sales, "distribution": distribution}


def get_top_products_sold(top: int = RANKING_TOP_DEFAULT) -> dict:
    """Top N products sold by units.

    Args:
        top: Number of products to return.

    Returns:
        Dict with top and products list.
    """
    return {"top": top, "products": get_top_sold_products(top)}
