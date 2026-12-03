"""
sqlserver subpackage — repositories that query SQL Server directly.
Tables: SALES, SALE_DETAILS, PURCHASES, PURCHASE_DETAILS, DELIVERIES, UBIGEO.
"""
from app.repositories.sqlserver.sale_repository import (
    find_all_sales,
    find_active_sale_details,
    find_sales_for_summary,
)
from app.repositories.sqlserver.purchase_repository import (
    find_all_purchases,
    find_active_purchase_details,
    find_purchases_for_summary,
)
from app.repositories.sqlserver.delivery_repository import (
    find_all_deliveries,
    find_deliveries_with_location,
    find_deliveries_with_sales,
    find_delivered_dates,
    find_late_deliveries,
)

__all__ = [
    "find_all_sales", "find_active_sale_details", "find_sales_for_summary",
    "find_all_purchases", "find_active_purchase_details", "find_purchases_for_summary",
    "find_all_deliveries", "find_deliveries_with_location", "find_deliveries_with_sales",
    "find_delivered_dates", "find_late_deliveries",
]
