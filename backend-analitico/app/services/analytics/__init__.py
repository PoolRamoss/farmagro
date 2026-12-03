"""
Analytics sub-package — exports all domain service functions.
Each domain has its own module to keep file sizes manageable.

Every calculation of the indicators lives in this package: counts, percentages, delays, days late and KPIs.
The repositories only return documents and rows (tests/test_repository_rules.py), and every domain follows
Route -> Service -> Repository -> Database (tests/test_layer_rules.py).
"""
from app.services.analytics.persons_service import (
    get_doc_type_distribution,
    get_client_retention,
    get_client_ubigeo_distribution,
    get_role_distribution,
    get_recent_registrations,
)
from app.services.analytics.products_service import (
    get_toxicity_distribution,
    get_license_kpi,
    get_category_distribution,
    get_critical_stock,
    get_expiring_lots,
    get_stock_value,
)
from app.services.analytics.suppliers_service import (
    get_supplier_doc_type_distribution,
    get_supplier_retention,
    get_supplier_category_distribution,
    get_recent_supplier_registrations,
    get_supplier_ubigeo_distribution,
    get_top_suppliers_variety,
)
from app.services.analytics.sales_service import (
    get_sales_summary_service,
    get_sales_by_status_service,
    get_sales_by_channel_service,
    get_sales_by_payment_method_service,
    get_top_products_sold,
)
from app.services.analytics.purchases_service import (
    get_purchases_summary_service,
    get_purchases_by_status_service,
    get_top_suppliers_service,
    get_top_purchased_products_service,
)
from app.services.analytics.deliveries_service import (
    get_deliveries_summary_service,
    get_deliveries_by_status_service,
    get_deliveries_by_type_service,
    get_deliveries_by_department_service,
    get_fulfillment_kpi,
    get_late_deliveries_service,
    get_sales_value_by_department_service,
)

__all__ = [
    "get_doc_type_distribution", "get_client_retention",
    "get_client_ubigeo_distribution", "get_role_distribution",
    "get_recent_registrations",
    "get_toxicity_distribution", "get_license_kpi",
    "get_category_distribution", "get_critical_stock",
    "get_expiring_lots", "get_stock_value",
    "get_supplier_doc_type_distribution", "get_supplier_retention",
    "get_supplier_category_distribution", "get_recent_supplier_registrations",
    "get_supplier_ubigeo_distribution", "get_top_suppliers_variety",
    "get_sales_summary_service", "get_sales_by_status_service",
    "get_sales_by_channel_service", "get_sales_by_payment_method_service",
    "get_top_products_sold",
    "get_purchases_summary_service", "get_purchases_by_status_service",
    "get_top_suppliers_service", "get_top_purchased_products_service",
    "get_deliveries_summary_service", "get_deliveries_by_status_service",
    "get_deliveries_by_type_service", "get_deliveries_by_department_service",
    "get_fulfillment_kpi", "get_late_deliveries_service",
    "get_sales_value_by_department_service",
]
