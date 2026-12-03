"""
Delivery repository — SQL Server.
Tables: DELIVERIES, UBIGEO, SALES.
Queries only: they return rows as dicts, and the deliveries service does every
calculation. The fulfillment query reads the scheduled and actual dates of the delivered
rows and the late-delivery query reads the SQL Server clock as checked_at; delivery_rules
turns them into the on-time share, the average delay and the days late.

The shared SQL Server schema names the department column of UBIGEO "departament"; the
queries read it once, through UBIGEO_DEPARTMENT, under the English key department.
"""
from app.database.sqlserver import query_to_list
from app.models.enums import STATUS_DELIVERED, STATUS_ON_THE_WAY, STATUS_PENDING
from app.repositories.sqlserver.sql_filters import filtered_select, select_all_columns

OPEN_STATUSES = (STATUS_PENDING, STATUS_ON_THE_WAY)

UBIGEO_DEPARTMENT = "u.departament AS department"


def find_all_deliveries() -> list[dict]:
    """Returns every row of the DELIVERIES table.

    Returns:
        List of row dicts, empty if the table has no rows.
    """
    return query_to_list(select_all_columns("DELIVERIES"))


def find_deliveries_with_location(status: str = None, date_from: str = None,
                                  date_to: str = None) -> list[dict]:
    """Returns the deliveries joined with UBIGEO, with optional filters.

    Args:
        status: Filter by delivery status (DELIVERED/PENDING/ON_THE_WAY/CANCELLED). None = all.
        date_from: ISO date string (YYYY-MM-DD) — lower bound on scheduled_date.
        date_to: ISO date string (YYYY-MM-DD) — upper bound on scheduled_date.

    Returns:
        List of row dicts with the delivery and location columns.
    """
    select_sql = f"""
        SELECT d.id_delivery, d.delivery_type, d.status,
               d.scheduled_date, d.actual_date,
               d.UBIGEO_id_ubigeo, d.SALES_id_sale,
               {UBIGEO_DEPARTMENT}, u.province, u.district
        FROM DELIVERIES d
        JOIN UBIGEO u ON u.id_ubigeo = d.UBIGEO_id_ubigeo
    """
    return query_to_list(*filtered_select(select_sql, [
        ("d.status = %s", status),
        ("CAST(d.scheduled_date AS DATE) >= %s", date_from),
        ("CAST(d.scheduled_date AS DATE) <= %s", date_to),
    ]))


def find_deliveries_with_sales() -> list[dict]:
    """Returns the deliveries joined with SALES and UBIGEO, for the value indicators.

    Returns:
        List of row dicts with the delivery, sale amount and location columns.
    """
    return query_to_list(f"""
        SELECT d.id_delivery, d.status,
               d.scheduled_date, d.actual_date,
               d.UBIGEO_id_ubigeo, d.SALES_id_sale,
               s.invoice_number, s.total, s.status AS sale_status,
               {UBIGEO_DEPARTMENT}, u.province, u.district
        FROM DELIVERIES d
        JOIN SALES s    ON s.id_sale   = d.SALES_id_sale
        JOIN UBIGEO u   ON u.id_ubigeo = d.UBIGEO_id_ubigeo
    """)


def find_delivered_dates() -> list[dict]:
    """Returns the scheduled and actual date of every delivered row that has an actual date.

    Early deliveries are allowed since schema v13; delivery_rules.fulfillment_kpis counts them
    as on time with no delay.

    Returns:
        List of row dicts with scheduled_date and actual_date, empty when nothing was delivered.
    """
    return query_to_list("""
        SELECT scheduled_date, actual_date
        FROM DELIVERIES
        WHERE status = %s
          AND actual_date IS NOT NULL
    """, (STATUS_DELIVERED,))


def find_late_deliveries() -> list[dict]:
    """Returns the open deliveries whose scheduled date has already passed, oldest scheduled day first.

    A delivery is open while its status is one of OPEN_STATUSES (pending or on the way).
    checked_at is the SQL Server clock of the query (GETDATE()), the same one that the WHERE
    clause compares with, so delivery_rules.days_late counts the days late from it.

    Returns:
        List of row dicts with the delivery, location, scheduled_date and checked_at columns.
    """
    return query_to_list(f"""
        SELECT d.id_delivery,
               s.invoice_number,
               {UBIGEO_DEPARTMENT},
               u.district,
               d.status,
               d.scheduled_date,
               GETDATE() AS checked_at
        FROM DELIVERIES d
        JOIN SALES  s ON s.id_sale   = d.SALES_id_sale
        JOIN UBIGEO u ON u.id_ubigeo = d.UBIGEO_id_ubigeo
        WHERE d.status IN (%s, %s)
          AND d.scheduled_date < GETDATE()
        ORDER BY CAST(d.scheduled_date AS DATE)
    """, OPEN_STATUSES)
