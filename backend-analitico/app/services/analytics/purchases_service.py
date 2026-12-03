"""
Purchases analytics service — business logic for the purchases domain.
Source: SQL Server (tables: PURCHASES, PURCHASE_DETAILS).
PURCHASE_STATUSES lists the purchase statuses, in the order the status filter reports them.
"""
import pandas as pd

from app.config.defaults import MONEY_DECIMALS, RANKING_TOP_DEFAULT
from app.utils.counts import count_by_column, count_statuses
from app.utils.frames import has_columns, rows_to_frame
from app.utils.percentages import build_distribution
from app.utils.rankings import top_products_by_units
from app.utils.summaries import add_average_amount, empty_summary
from app.models.enums import STATUS_CANCELLED, STATUS_PAID, STATUS_PENDING
from app.repositories.sqlserver.purchase_repository import (
    find_active_purchase_details,
    find_all_purchases,
    find_purchases_for_summary,
)

PURCHASE_STATUSES = (STATUS_PAID, STATUS_PENDING, STATUS_CANCELLED)

_SUMMARY_STATUSES = {"paid": STATUS_PAID, "pending": STATUS_PENDING, "void": STATUS_CANCELLED}


def with_effective_status(purchases_frame: pd.DataFrame) -> pd.DataFrame:
    """Writes the effective status of each purchase in its 'status' column.

    A purchase with deleted_at counts as STATUS_CANCELLED whatever its status says: deleting it
    reverted its stock, so it is neither an order nor spending.

    Args:
        purchases_frame: Purchase rows with status and, when the query read it, deleted_at.

    Returns:
        A copy with the effective status; the frame itself when it is empty or has no deleted_at.
    """
    if not has_columns(purchases_frame, "deleted_at"):
        return purchases_frame
    effective_frame = purchases_frame.copy()
    effective_frame["status"] = effective_frame["status"].where(effective_frame["deleted_at"].isna(), STATUS_CANCELLED)
    return effective_frame


def _fetch_purchases() -> pd.DataFrame:
    """Loads every purchase, with its effective status in the 'status' column.

    Returns:
        DataFrame with all purchase records, empty if none found.
    """
    return with_effective_status(rows_to_frame(find_all_purchases()))


def _summarise_purchases(purchases_frame: pd.DataFrame, status: str | None, filters: dict) -> dict:
    """Counts the orders and adds up their amounts.

    Cancelled orders are reported in "void" but excluded from the order count and amounts,
    unless the caller explicitly asked for the CANCELLED status.

    Args:
        purchases_frame: Purchases DataFrame with 'status' and 'total' columns (may be empty).
        status: Status filter that the caller applied, or None.
        filters: Applied filters, returned as they are.

    Returns:
        Dict with total_orders, total_amount, paid_amount, filters and status counts.
    """
    if purchases_frame.empty:
        return empty_summary("total_orders", filters, _SUMMARY_STATUSES)
    counted = purchases_frame if status == STATUS_CANCELLED else purchases_frame[purchases_frame["status"] != STATUS_CANCELLED]
    return {
        "total_orders": int(counted.shape[0]),
        "total_amount": round(float(counted["total"].sum()), MONEY_DECIMALS),
        "paid_amount":  round(float(purchases_frame.loc[purchases_frame["status"] == STATUS_PAID, "total"].sum()), MONEY_DECIMALS),
        "filters":      filters,
        **count_statuses(purchases_frame, _SUMMARY_STATUSES),
    }


def get_purchases_summary(
    status: str = None,
    date_from: str = None,
    date_to: str = None,
    supplier_id: str = None,
) -> dict:
    """Summarises the purchases that match the optional filters.

    Args:
        status: Filter by status (PAID/PENDING/CANCELLED). None = all.
        date_from: ISO date lower bound (YYYY-MM-DD).
        date_to: ISO date upper bound (YYYY-MM-DD).
        supplier_id: MongoDB supplier _id (e.g. 'SUP001').

    Returns:
        Dict with total_orders and total_amount (cancelled excluded), paid_amount,
        status counts and applied filters.
    """
    filters = {
        "status": status, "date_from": date_from,
        "date_to": date_to, "supplier_id": supplier_id,
    }
    purchases_frame = with_effective_status(rows_to_frame(find_purchases_for_summary(date_from, date_to, supplier_id)))
    if status and not purchases_frame.empty:
        purchases_frame = purchases_frame[purchases_frame["status"] == status]
    return _summarise_purchases(purchases_frame, status, filters)


def get_purchases_by_status() -> list[dict]:
    """Counts the purchases by effective status, a missing status as UNKNOWN, largest group first.

    Returns:
        List of dicts with keys: status, total.
    """
    purchases_frame = _fetch_purchases()
    return count_by_column(purchases_frame, "status")


def get_top_suppliers(top: int = RANKING_TOP_DEFAULT) -> list[dict]:
    """Returns the top N suppliers by amount purchased; cancelled and deleted purchases are left out.

    Args:
        top: Number of suppliers to return.

    Returns:
        List of dicts with keys: supplier_id, total_orders, total_amount.
    """
    purchases_frame = _fetch_purchases()
    if not has_columns(purchases_frame, "mongo_id_supplier"):
        return []
    purchases_frame = purchases_frame[purchases_frame["status"] != STATUS_CANCELLED]
    if purchases_frame.empty:
        return []
    top_suppliers = (
        purchases_frame.groupby("mongo_id_supplier", dropna=False)
        .agg(total_orders=("mongo_id_supplier", "count"), total_amount=("total", "sum"))
        .reset_index()
        .sort_values("total_amount", ascending=False)
        .head(top)
        .rename(columns={"mongo_id_supplier": "supplier_id"})
    )
    top_suppliers["total_orders"] = top_suppliers["total_orders"].astype(int)
    top_suppliers["total_amount"] = top_suppliers["total_amount"].round(MONEY_DECIMALS)
    return top_suppliers.to_dict(orient="records")


def get_top_purchased_products(top: int = RANKING_TOP_DEFAULT) -> list[dict]:
    """Returns the top N products by units purchased; cancelled and deleted purchases are left out.

    Args:
        top: Number of products to return.

    Returns:
        List of dicts with keys: product_id, total_units, total_spent.
    """
    purchases_frame = rows_to_frame(find_active_purchase_details())
    if not has_columns(purchases_frame, "mongo_id_product"):
        return []
    top_products = top_products_by_units(purchases_frame, top, "subtotal", "total_spent")
    top_products["total_units"] = top_products["total_units"].astype(int)
    top_products["total_spent"] = top_products["total_spent"].round(MONEY_DECIMALS)
    return top_products.to_dict(orient="records")


def get_purchases_summary_service(status: str = None, date_from: str = None,
                                  date_to: str = None, supplier_id: str = None) -> dict:
    """General purchase summary with computed average amount and dynamic filters.

    Args:
        status: Filter by status (PAID/PENDING/CANCELLED). None = all.
        date_from: ISO date lower bound (YYYY-MM-DD).
        date_to: ISO date upper bound (YYYY-MM-DD).
        supplier_id: MongoDB supplier _id (e.g. 'SUP001').

    Returns:
        Dict with total_orders, total_amount and avg_amount (cancelled excluded), paid_amount, status counts and filters.
    """
    purchase_summary = get_purchases_summary(status=status, date_from=date_from,
                                             date_to=date_to, supplier_id=supplier_id)
    return add_average_amount(purchase_summary, "total_orders")


def get_purchases_by_status_service() -> dict:
    """Purchase orders distribution by status with percentages.

    Returns:
        Dict with total_orders and distribution list.
    """
    total_orders, distribution = build_distribution(get_purchases_by_status(), "status")
    return {"total_orders": total_orders, "distribution": distribution}


def get_top_suppliers_service(top: int = RANKING_TOP_DEFAULT) -> dict:
    """Top N suppliers by purchase volume.

    Args:
        top: Number of suppliers to return.

    Returns:
        Dict with top and suppliers list.
    """
    return {"top": top, "suppliers": get_top_suppliers(top)}


def get_top_purchased_products_service(top: int = RANKING_TOP_DEFAULT) -> dict:
    """Top N products purchased by units.

    Args:
        top: Number of products to return.

    Returns:
        Dict with top and products list.
    """
    return {"top": top, "products": get_top_purchased_products(top)}
