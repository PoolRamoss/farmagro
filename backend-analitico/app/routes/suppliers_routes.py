"""
Suppliers routes — MongoDB Atlas (6 indicators).
Prefix: /api/v1/analytics/suppliers

Each handler takes its OpenAPI spec from @swag_from. Its docstring ends with a bare '---'
line because Flasgger needs it to use the first line as summary and the rest as description.
"""
from flasgger import swag_from
from flask import Blueprint

from app.config.defaults import (
    MIN_SUPPLIERS_PER_CATEGORY_DEFAULT,
    RANKING_TOP_DEFAULT,
    RECENT_DAYS_MAX,
    RECENT_DAYS_MIN,
    SUPPLIERS_RECENT_DAYS_DEFAULT,
)
from app.config.swagger import indicator_spec, integer_query_parameter, text_query_parameter
from app.models.enums import STATUS_FILTER_ACTIVE
from app.utils.route_helpers import (
    bounded_int_response,
    filtered_service_response,
    service_response,
    top_ranking_response,
)
from app.utils.query_args import active_status_arg, bounded_int_arg, merge_query_args, query_filter
from app.services.analytics.suppliers_service import (
    get_supplier_doc_type_distribution,
    get_supplier_retention,
    get_supplier_category_distribution,
    get_recent_supplier_registrations,
    get_supplier_ubigeo_distribution,
    get_top_suppliers_variety,
)

suppliers_bp = Blueprint("suppliers", __name__)

_MIN_SUPPLIERS_MIN = 1

_BY_CATEGORY_SPEC = indicator_spec("Suppliers", "Suppliers by category", [
    text_query_parameter("status", "Filter suppliers by active status. Accepted values: active, inactive, all.",
                         STATUS_FILTER_ACTIVE),
    {"name": "min_suppliers", "in": "query", "type": "integer",
     "default": MIN_SUPPLIERS_PER_CATEGORY_DEFAULT,
     "description": "Only include categories with at least this many suppliers."},
])


def _read_category_filters():
    """Reads the suppliers-by-category filters, checking status first and then min_suppliers.

    Returns:
        Tuple (filters, error). filters maps status and min_suppliers to their values; error is
        the (response, 400) tuple of the first invalid parameter.
    """
    return merge_query_args(
        query_filter("status", active_status_arg, STATUS_FILTER_ACTIVE),
        query_filter("min_suppliers", bounded_int_arg, "min_suppliers",
                     MIN_SUPPLIERS_PER_CATEGORY_DEFAULT, _MIN_SUPPLIERS_MIN),
    )


@suppliers_bp.get("/suppliers/doc-type")
@swag_from(indicator_spec("Suppliers", "Document type distribution"))
def get_suppliers_doc_type():
    """Indicator 1 — Suppliers by document type (RUC, DNI, CE).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_supplier_doc_type_distribution)


@suppliers_bp.get("/suppliers/retention")
@swag_from(indicator_spec("Suppliers", "Retention KPI"))
def get_suppliers_retention():
    """Indicator 2 — Supplier retention rate (active vs inactive).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_supplier_retention)


@suppliers_bp.get("/suppliers/by-category")
@swag_from(_BY_CATEGORY_SPEC)
def get_suppliers_by_category():
    """Indicator 3 — Suppliers grouped by product category.

    Reads the optional query parameters status (active, inactive or all, default active, in any
    letter case) and min_suppliers (minimum suppliers per category, 1 or more, default 1).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return filtered_service_response(get_supplier_category_distribution, _read_category_filters)


@suppliers_bp.get("/suppliers/recent")
@swag_from(indicator_spec("Suppliers", "Recent suppliers",
                          [integer_query_parameter("days", SUPPLIERS_RECENT_DAYS_DEFAULT)]))
def get_recent_suppliers():
    """Indicator 4 — Suppliers registered in the last N days.

    Reads the optional query parameter days: the look-back window, 1 to 365 (default 90).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return bounded_int_response(
        get_recent_supplier_registrations, "days", SUPPLIERS_RECENT_DAYS_DEFAULT, RECENT_DAYS_MIN, RECENT_DAYS_MAX,
    )


@suppliers_bp.get("/suppliers/by-ubigeo")
@swag_from(indicator_spec("Suppliers", "Suppliers by geographic zone"))
def get_suppliers_by_ubigeo():
    """Indicator 5 — Geographic concentration of active suppliers.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_supplier_ubigeo_distribution)


@suppliers_bp.get("/suppliers/top-variety")
@swag_from(indicator_spec("Suppliers", "Top suppliers by variety",
                          [integer_query_parameter("top", RANKING_TOP_DEFAULT)]))
def get_top_variety():
    """Indicator 6 — Top suppliers with the most product category variety.

    Reads the optional query parameter top: the number of suppliers, 1 to 50 (default 10).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return top_ranking_response(get_top_suppliers_variety)
