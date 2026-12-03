"""
Sales routes — SQL Server (5 indicators).
Prefix: /api/v1/analytics/sales

Each handler takes its OpenAPI spec from @swag_from. Its docstring ends with a bare '---'
line because Flasgger needs it to use the first line as summary and the rest as description.
"""
from flasgger import swag_from
from flask import Blueprint

from app.config.defaults import RANKING_TOP_DEFAULT
from app.config.swagger import date_range_parameters, indicator_spec, integer_query_parameter, text_query_parameter
from app.services.analytics.sales_service import (
    get_sales_summary_service,
    get_sales_by_status_service,
    get_sales_by_channel_service,
    get_sales_by_payment_method_service,
    get_top_products_sold,
)
from app.utils.route_helpers import filtered_service_response, service_response, top_ranking_response
from app.utils.query_args import choice_filter, date_range_args, merge_query_args

sales_bp = Blueprint("sales", __name__)

SALE_CHANNELS   = ("Store", "WhatsApp", "Web", "Phone", "Other")
PAYMENT_METHODS = ("Cash", "Transfer", "Yape", "Plin")

_SUMMARY_SPEC = indicator_spec("Sales", "Sales summary", [
    *date_range_parameters(),
    text_query_parameter("channel", f"Filter by sales channel. Accepted values: {', '.join(SALE_CHANNELS)}."),
    text_query_parameter("payment_method",
                         f"Filter by payment method. Accepted values: {', '.join(PAYMENT_METHODS)}."),
])


def _read_sale_summary_filters():
    """Reads the sales summary filters, checking the dates first, then channel and payment_method.

    Returns:
        Tuple (filters, error). filters maps date_from, date_to, channel and payment_method to
        their values; error is the (response, 400) tuple of the first invalid parameter.
    """
    return merge_query_args(
        date_range_args,
        choice_filter("channel", SALE_CHANNELS),
        choice_filter("payment_method", PAYMENT_METHODS),
    )


@sales_bp.get("/sales/summary")
@swag_from(_SUMMARY_SPEC)
def get_sales_summary():
    """General sales summary: total, amount, average, by status.

    Reads the optional query parameters date_from and date_to (YYYY-MM-DD, date_to not before
    date_from), channel (Store, WhatsApp, Web, Phone or Other) and payment_method (Cash,
    Transfer, Yape or Plin).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return filtered_service_response(get_sales_summary_service, _read_sale_summary_filters)


@sales_bp.get("/sales/by-status")
@swag_from(indicator_spec("Sales", "Sales by status"))
def get_sales_by_status():
    """Sales distribution by status (PAID, PENDING, CANCELLED).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_sales_by_status_service)


@sales_bp.get("/sales/by-channel")
@swag_from(indicator_spec("Sales", "Sales by channel"))
def get_sales_by_channel():
    """Sales distribution by sales channel.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_sales_by_channel_service)


@sales_bp.get("/sales/by-payment-method")
@swag_from(indicator_spec("Sales", "Sales by payment method"))
def get_sales_by_payment_method():
    """Sales distribution by payment method.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_sales_by_payment_method_service)


@sales_bp.get("/sales/top-products")
@swag_from(indicator_spec("Sales", "Top sold products",
                          [integer_query_parameter("top", RANKING_TOP_DEFAULT)]))
def get_top_products():
    """Top N products by units sold and revenue.

    Reads the optional query parameter top: the number of products, 1 to 50 (default 10).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return top_ranking_response(get_top_products_sold)
