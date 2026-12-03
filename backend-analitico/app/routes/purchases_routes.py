"""
Purchases routes — SQL Server (4 indicators).
Prefix: /api/v1/analytics/purchases

Each handler takes its OpenAPI spec from @swag_from. Its docstring ends with a bare '---'
line because Flasgger needs it to use the first line as summary and the rest as description.
"""
from flasgger import swag_from
from flask import Blueprint

from app.config.defaults import RANKING_TOP_DEFAULT
from app.config.swagger import date_range_parameters, indicator_spec, integer_query_parameter, text_query_parameter
from app.utils.route_helpers import filtered_service_response, service_response, top_ranking_response
from app.utils.query_args import choice_filter, date_range_args, merge_query_args, text_filter
from app.services.analytics.purchases_service import (
    PURCHASE_STATUSES,
    get_purchases_summary_service,
    get_purchases_by_status_service,
    get_top_suppliers_service,
    get_top_purchased_products_service,
)

purchases_bp = Blueprint("purchases", __name__)

_SUMMARY_SPEC = indicator_spec("Purchases", "Purchases summary", [
    text_query_parameter("status", f"Filter by purchase status. Accepted values: {', '.join(PURCHASE_STATUSES)}."),
    *date_range_parameters(),
    text_query_parameter("supplier_id", "MongoDB supplier _id (e.g. SUP001)."),
])


def _read_purchase_summary_filters():
    """Reads the purchases summary filters: status, the date range and supplier_id.

    Returns:
        Tuple (filters, error). filters maps status, date_from, date_to and supplier_id to their
        values; error is the (response, 400) tuple of the first invalid parameter.
    """
    return merge_query_args(
        choice_filter("status", PURCHASE_STATUSES),
        date_range_args,
        text_filter("supplier_id"),
    )


@purchases_bp.get("/purchases/summary")
@swag_from(_SUMMARY_SPEC)
def get_purchases_summary():
    """General purchases summary: total orders, amount, average, by status.

    Reads the optional query parameters status (PAID, PENDING or CANCELLED), date_from and
    date_to (YYYY-MM-DD, date_to not before date_from) and supplier_id (MongoDB supplier _id).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return filtered_service_response(get_purchases_summary_service, _read_purchase_summary_filters)


@purchases_bp.get("/purchases/by-status")
@swag_from(indicator_spec("Purchases", "Purchases by status"))
def get_purchases_by_status():
    """Purchase orders distribution by status.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_purchases_by_status_service)


@purchases_bp.get("/purchases/top-suppliers")
@swag_from(indicator_spec("Purchases", "Top suppliers",
                          [integer_query_parameter("top", RANKING_TOP_DEFAULT)]))
def get_top_suppliers():
    """Top N suppliers by purchase volume.

    Reads the optional query parameter top: the number of suppliers, 1 to 50 (default 10).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return top_ranking_response(get_top_suppliers_service)


@purchases_bp.get("/purchases/top-products")
@swag_from(indicator_spec("Purchases", "Top purchased products",
                          [integer_query_parameter("top", RANKING_TOP_DEFAULT)]))
def get_top_purchased_products():
    """Top N products by units purchased and total spend.

    Reads the optional query parameter top: the number of products, 1 to 50 (default 10).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return top_ranking_response(get_top_purchased_products_service)
