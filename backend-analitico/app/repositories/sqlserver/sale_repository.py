"""
Sale repository — SQL Server.
Tables: SALES, SALE_DETAILS.
Queries only: they return rows as dicts, and the sales service does the
calculations.
"""
from app.database.sqlserver import query_to_list
from app.models.enums import STATUS_CANCELLED
from app.repositories.sqlserver.sql_filters import filtered_select, select_all_columns


def find_all_sales() -> list[dict]:
    """Returns every row of the SALES table.

    Returns:
        List of row dicts, empty if the table has no rows.
    """
    return query_to_list(select_all_columns("SALES"))


def find_active_sale_details() -> list[dict]:
    """Returns the detail rows of the sales that were not cancelled.

    Returns:
        List of SALE_DETAILS row dicts, empty if none found.
    """
    return query_to_list(
        "SELECT d.* FROM SALE_DETAILS d JOIN SALES s ON s.id_sale = d.SALES_id_sale WHERE s.status <> %s",
        (STATUS_CANCELLED,),
    )


def find_sales_for_summary(
    date_from: str = None,
    date_to: str = None,
    channel: str = None,
    payment_method: str = None,
) -> list[dict]:
    """Returns the status and total of the sales that match the optional filters.

    Args:
        date_from: ISO date lower bound (YYYY-MM-DD).
        date_to: ISO date upper bound (YYYY-MM-DD).
        channel: Sales channel filter.
        payment_method: Payment method filter.

    Returns:
        List of row dicts with keys: status, total.
    """
    return query_to_list(*filtered_select("SELECT status, total FROM SALES", [
        ("CAST(sale_date AS DATE) >= %s", date_from),
        ("CAST(sale_date AS DATE) <= %s", date_to),
        ("sales_channel = %s", channel),
        ("payment_method = %s", payment_method),
    ]))
