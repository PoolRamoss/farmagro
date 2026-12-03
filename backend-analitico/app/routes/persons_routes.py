"""
Persons routes — MongoDB Atlas (5 indicators).
Prefix: /api/v1/analytics/persons

Each handler takes its OpenAPI spec from @swag_from. Its docstring ends with a bare '---'
line because Flasgger needs it to use the first line as summary and the rest as description.
"""
from flasgger import swag_from
from flask import Blueprint

from app.config.defaults import PERSONS_RECENT_DAYS_DEFAULT, RECENT_DAYS_MAX, RECENT_DAYS_MIN
from app.config.swagger import indicator_spec, integer_query_parameter, text_query_parameter
from app.models.enums import STATUS_FILTER_ALL
from app.utils.route_helpers import bounded_int_response, filtered_service_response, service_response
from app.utils.query_args import active_status_arg, query_filter
from app.services.analytics.persons_service import (
    get_doc_type_distribution     as doc_type_distribution_service,
    get_client_retention          as client_retention_service,
    get_client_ubigeo_distribution as client_ubigeo_distribution_service,
    get_role_distribution         as role_distribution_service,
    get_recent_registrations      as recent_registrations_service,
)

persons_bp = Blueprint("persons", __name__)

_ROLE_STATUS_PARAMETER = text_query_parameter(
    "status", "Filter persons by active status before grouping by role. Accepted values: active, inactive, all.",
    STATUS_FILTER_ALL,
)


@persons_bp.get("/persons/doc-type")
@swag_from(indicator_spec("Persons", "Document type distribution"))
def route_doc_type():
    """Distribution of persons by document type (DNI, CE, RUC, PAS).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(doc_type_distribution_service)


@persons_bp.get("/persons/client-retention")
@swag_from(indicator_spec("Persons", "Client retention KPI"))
def route_client_retention():
    """Client retention and churn rates (role=CLIENT).

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(client_retention_service)


@persons_bp.get("/persons/clients-by-ubigeo")
@swag_from(indicator_spec("Persons", "Clients grouped by ubigeo"))
def route_clients_by_ubigeo():
    """Geographic distribution of clients by INEI ubigeo code.

    Returns:
        200 with the indicator JSON, or 500 with an error message if the service fails.
    ---
    """
    return service_response(client_ubigeo_distribution_service)


@persons_bp.get("/persons/role-distribution")
@swag_from(indicator_spec("Persons", "Role distribution", [_ROLE_STATUS_PARAMETER]))
def route_role_distribution():
    """Distribution of persons by role (ADMIN, VEND, ALMAC, DELIV, CLIENT).

    Reads the optional query parameter status: active, inactive or all (default all),
    in any letter case.

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return filtered_service_response(
        role_distribution_service, query_filter("status", active_status_arg, STATUS_FILTER_ALL)
    )


@persons_bp.get("/persons/recent-registrations")
@swag_from(indicator_spec("Persons", "Recent registrations by role",
                          [integer_query_parameter("days", PERSONS_RECENT_DAYS_DEFAULT)]))
def route_recent_registrations():
    """Persons registered in the last N days, broken down by role.

    Reads the optional query parameter days: the look-back window, 1 to 365 (default 30).

    Returns:
        200 with the indicator JSON, 400 if a parameter is invalid, or 500 if the service fails.
    ---
    """
    return bounded_int_response(
        recent_registrations_service, "days", PERSONS_RECENT_DAYS_DEFAULT, RECENT_DAYS_MIN, RECENT_DAYS_MAX,
    )
