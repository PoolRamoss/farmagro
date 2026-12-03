"""
Purchase repository — SQL Server.
Tables: PURCHASES, PURCHASE_DETAILS.
Queries only: they return rows as dicts, and the purchases service does the
calculations.
"""
from app.database.sqlserver import query_to_list
from app.models.enums import STATUS_CANCELLED
from app.repositories.sqlserver.sql_filters import filtered_select, select_all_columns


def find_all_purchases() -> list[dict]:
    """Returns every row of the PURCHASES table, deleted_at included.

    Returns:
        List of row dicts with every PURCHASES column; the purchases service derives the effective status.
    """
    return query_to_list(select_all_columns("PURCHASES"))


def find_active_purchase_details() -> list[dict]:
    """Returns the detail rows of the purchases that are not cancelled (nor logically deleted).

    Returns:
        List of PURCHASE_DETAILS row dicts, empty if none found.
    """
    return query_to_list(
        "SELECT d.* FROM PURCHASE_DETAILS d "
        "JOIN PURCHASES p ON p.id_purchase = d.PURCHASES_id_purchase "
        "WHERE p.status <> %s AND p.deleted_at IS NULL",
        (STATUS_CANCELLED,),
    )


def find_purchases_for_summary(
    date_from: str = None,
    date_to: str = None,
    supplier_id: str = None,
) -> list[dict]:
    """Returns the status, deletion date and total of the purchases in the optional range and supplier.

    The status filter is applied by the purchases service, after it derives the effective status.

    Args:
        date_from: ISO date lower bound (YYYY-MM-DD).
        date_to: ISO date upper bound (YYYY-MM-DD).
        supplier_id: MongoDB supplier _id (e.g. 'SUP001').

    Returns:
        List of row dicts with keys: status, deleted_at, total.
    """
    return query_to_list(*filtered_select("SELECT status, deleted_at, total FROM PURCHASES", [
        ("CAST(purchase_date AS DATE) >= %s", date_from),
        ("CAST(purchase_date AS DATE) <= %s", date_to),
        ("mongo_id_supplier = %s", supplier_id),
    ]))
