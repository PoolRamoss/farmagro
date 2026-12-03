"""
Deliveries routes — SQL Server (7 indicators).
Prefix: /api/v1/analytics/deliveries

Each handler takes its OpenAPI spec from @swag_from. Its docstring ends with a bare '---'
line because Flasgger needs it to use the first line as summary and the rest as description.
"""
from flasgger import swag_from
from flask import Blueprint

from app.config.swagger import date_range_parameters, indicator_spec, text_query_parameter
from app.services.analytics.deliveries_service import (
    DELIVERY_STATUSES,
    get_deliveries_summary_service,
    get_deliveries_by_status_service,
    get_deliveries_by_type_service,
    get_deliveries_by_department_service,
    get_fulfillment_kpi,
    get_late_deliveries_service,
    get_sales_value_by_department_service,
)
from app.utils.route_helpers import filtered_service_response, service_response
from app.utils.query_args import status_date_filters

deliveries_bp = Blueprint("deliveries", __name__)

_BY_DEPARTMENT_SPEC = indicator_spec("Deliveries", "Deliveries by department", [
    text_query_parameter("status", f"Filter by delivery status. Accepted values: {', '.join(DELIVERY_STATUSES)}."),
    *date_range_parameters("scheduled_date"),
])


def _read_by_department_filters():
    """Reads the status and scheduled_date range filters of deliveries by department.

    Returns:
        Tuple (filters, error) as status_date_filters returns it.
    """
    return status_date_filters(DELIVERY_STATUSES)


@deliveries_bp.get("/deliveries/summary")
@swag_from(indicator_spec("Deliveries", "Deliveries summary"))
def get_deliveries_summary():
    """General deliveries summary: total, delivery rate, by status.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_deliveries_summary_service)


@deliveries_bp.get("/deliveries/by-status")
@swag_from(indicator_spec("Deliveries", "Deliveries by status"))
def get_deliveries_by_status():
    """Indicator 1 — Deliveries by status (DELIVERED, PENDING, ON_THE_WAY, CANCELLED).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_deliveries_by_status_service)


@deliveries_bp.get("/deliveries/by-type")
@swag_from(indicator_spec("Deliveries", "Deliveries by type"))
def get_deliveries_by_type():
    """Indicator 2 — Deliveries by type (Delivery, Pickup, Courier).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_deliveries_by_type_service)


@deliveries_bp.get("/deliveries/by-department")
@swag_from(_BY_DEPARTMENT_SPEC)
def get_deliveries_by_department():
    """Indicator 3 — Deliveries by department (JOIN DELIVERIES × UBIGEO).

    Reads the optional query parameters status (DELIVERED, PENDING, ON_THE_WAY or CANCELLED)
    and date_from and date_to (YYYY-MM-DD bounds on scheduled_date, date_to not before date_from).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return filtered_service_response(get_deliveries_by_department_service, _read_by_department_filters)


@deliveries_bp.get("/deliveries/fulfillment")
@swag_from(indicator_spec("Deliveries", "Fulfillment KPI"))
def get_fulfillment():
    """Indicator 4 — On-time delivery rate and average delay days.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_fulfillment_kpi)


@deliveries_bp.get("/deliveries/late")
@swag_from(indicator_spec("Deliveries", "Late deliveries alert list"))
def get_late_deliveries():
    """Indicator 5 — Open deliveries past their scheduled date.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_late_deliveries_service)


@deliveries_bp.get("/deliveries/value-by-department")
@swag_from(indicator_spec("Deliveries", "Delivered sales value by department"))
def get_value_by_department():
    """Indicator 6 — Value of delivered sales by department.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(get_sales_value_by_department_service)
