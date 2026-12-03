"""
Route helper utilities — shared response building for Flask route handlers.

The query parameter readers live in app.utils.query_args.
"""
from http import HTTPStatus
from typing import Callable

from flask import current_app, jsonify

from app.config.defaults import RANKING_TOP_DEFAULT, RANKING_TOP_MAX, RANKING_TOP_MIN
from app.database.errors import DataSourceError
from app.utils.query_args import bounded_int_arg


def service_response(service_fn: Callable, *service_args, **service_kwargs):
    """Calls a service function and returns a Flask JSON response.

    Handles DataSourceError (a database connection or query that failed, app.database.errors)
    with a structured 500 response that names the failure, the same answer for every route; the
    error is logged with its traceback for the container logs. Any other exception is not caught
    here and reaches the generic 500 handler.

    Args:
        service_fn: Service function to call.
        *service_args: Positional arguments forwarded to service_fn.
        **service_kwargs: Keyword arguments forwarded to service_fn.

    Returns:
        Flask Response with 200 on success or 500 on DataSourceError.
    """
    try:
        return jsonify(service_fn(*service_args, **service_kwargs)), HTTPStatus.OK
    except DataSourceError as data_source_error:
        current_app.logger.exception("Service error in %s", getattr(service_fn, "__name__", service_fn))
        return jsonify({"error": f"Service error: {data_source_error}"}), HTTPStatus.INTERNAL_SERVER_ERROR


def bounded_int_response(service_fn: Callable, param_name: str, default_value: int, minimum: int,
                         maximum: int | None = None):
    """Validates one integer query parameter and passes it to the service as its only argument.

    Args:
        service_fn: Service function called with the validated value.
        param_name: Query parameter name.
        default_value: Value used when the parameter is absent.
        minimum: Smallest accepted value.
        maximum: Largest accepted value, or None when there is no upper limit.

    Returns:
        The (response, 400) tuple of an invalid value, or the service_response of service_fn(value).
    """
    bounded_value, error = bounded_int_arg(param_name, default_value, minimum, maximum)
    if error:
        return error
    return service_response(service_fn, bounded_value)


def top_ranking_response(service_fn: Callable):
    """Validates the 'top' ranking size and passes it to the ranking service.

    Args:
        service_fn: Ranking service called with top, from RANKING_TOP_MIN to RANKING_TOP_MAX
            (default RANKING_TOP_DEFAULT).

    Returns:
        The (response, 400) tuple of an invalid 'top', or the service_response of service_fn(top).
    """
    return bounded_int_response(service_fn, "top", RANKING_TOP_DEFAULT, RANKING_TOP_MIN, RANKING_TOP_MAX)


def filtered_service_response(service_fn: Callable, read_filters: Callable):
    """Reads the query filters with read_filters and answers the service result for them.

    Args:
        service_fn: Service function called with the filters as keyword arguments.
        read_filters: Function without arguments that returns (filters, error).

    Returns:
        The 400 error of the first invalid filter, or the service_response of service_fn(**filters).
    """
    filters, error = read_filters()
    if error:
        return error
    return service_response(service_fn, **filters)
