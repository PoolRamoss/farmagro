"""
Products routes — MongoDB Atlas (6 indicators).
Prefix: /api/v1/analytics/products

Each handler takes its OpenAPI spec from @swag_from. Its docstring ends with a bare '---'
line because Flasgger needs it to use the first line as summary and the rest as description.
"""
from http import HTTPStatus

from flasgger import swag_from
from flask import Blueprint, jsonify, request

from app.config.defaults import CRITICAL_STOCK_THRESHOLD_DEFAULT, LOT_EXPIRY_DAYS_DEFAULT
from app.config.swagger import indicator_spec, integer_query_parameter, text_query_parameter
from app.models.enums import FLAG_FALSE, FLAG_TRUE
from app.services.analytics.products_service import (
    get_toxicity_distribution as toxicity_distribution_service,
    get_license_kpi           as license_kpi_service,
    get_category_distribution as category_distribution_service,
    get_critical_stock        as critical_stock_service,
    get_expiring_lots         as expiring_lots_service,
    get_stock_value           as stock_value_service,
)
from app.utils.route_helpers import bounded_int_response, filtered_service_response, service_response
from app.utils.query_args import bounded_int_arg, merge_query_args, query_filter, text_filter

products_bp = Blueprint("products", __name__)

_STOCK_THRESHOLD_MIN = 1
_DAYS_MIN            = 1

_CRITICAL_STOCK_SPEC = indicator_spec("Products", "Critical stock presentations", [
    {"name": "threshold", "in": "query", "type": "integer", "default": CRITICAL_STOCK_THRESHOLD_DEFAULT,
     "description": "Stock level below which a presentation is considered critical."},
    text_query_parameter("category", "Filter by product category (e.g. Herbicides, Insecticides, Fertilizers)."),
    {"name": "requires_license", "in": "query", "type": "boolean",
     "description": "Filter by license requirement (true or false)."},
])


def _requires_license_arg():
    """Reads the optional requires_license filter, 'true' or 'false' in any letter case.

    Returns:
        Tuple (requires_license, error). requires_license is True, False, or None when the
        parameter is absent; error is a (response, 400) tuple for any other value.
    """
    requires_license_arg = request.args.get("requires_license", None)
    if requires_license_arg is None:
        return None, None
    if requires_license_arg.lower() not in (FLAG_TRUE, FLAG_FALSE):
        return None, (jsonify({"error": "'requires_license' must be 'true' or 'false'"}), HTTPStatus.BAD_REQUEST)
    return requires_license_arg.lower() == FLAG_TRUE, None


def _read_critical_stock_filters():
    """Reads the critical stock filters, checking threshold first and then requires_license.

    Returns:
        Tuple (filters, error). filters maps threshold, category and requires_license to their
        values; error is the (response, 400) tuple of the first invalid parameter.
    """
    return merge_query_args(
        query_filter("threshold", bounded_int_arg, "threshold", CRITICAL_STOCK_THRESHOLD_DEFAULT, _STOCK_THRESHOLD_MIN),
        text_filter("category"),
        query_filter("requires_license", _requires_license_arg),
    )


@products_bp.get("/products/toxicity")
@swag_from(indicator_spec("Products", "Toxicity distribution"))
def get_toxicity():
    """Indicator 1 — Products by toxicity level (I, II, III, IV).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(toxicity_distribution_service)


@products_bp.get("/products/license-kpi")
@swag_from(indicator_spec("Products", "License KPI"))
def get_license_kpi():
    """Indicator 2 — Products requiring a sales license (%).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(license_kpi_service)


@products_bp.get("/products/by-category")
@swag_from(indicator_spec("Products", "Products by category"))
def get_by_category():
    """Indicator 3 — Product catalog distribution by agrochemical type.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(category_distribution_service)


@products_bp.get("/products/critical-stock")
@swag_from(_CRITICAL_STOCK_SPEC)
def get_critical_stock():
    """Indicator 4 — Presentations below the critical stock threshold.

    Reads the optional query parameters threshold (stock level below which a presentation is
    critical, 1 or more, default 70), category (product category) and requires_license ('true'
    or 'false', in any letter case).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return filtered_service_response(critical_stock_service, _read_critical_stock_filters)


@products_bp.get("/products/expiring-lots")
@swag_from(indicator_spec("Products", "Expiring lots with traffic-light color",
                          [integer_query_parameter("days", LOT_EXPIRY_DAYS_DEFAULT)]))
def get_expiring_lots():
    """Indicator 5 — Lots expiring within N days with FEFO traffic light.

    Reads the optional query parameter days: the expiry horizon, 1 or more days (default 180).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return bounded_int_response(expiring_lots_service, "days", LOT_EXPIRY_DAYS_DEFAULT, _DAYS_MIN)


@products_bp.get("/products/stock-value")
@swag_from(indicator_spec("Products", "Stock value KPI"))
def get_stock_value():
    """Indicator 6 — Inventory value at sale price (total + by category).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(stock_value_service)
