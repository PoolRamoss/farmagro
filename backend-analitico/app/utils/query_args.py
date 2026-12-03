"""
Query parameter readers for the Flask route handlers.

Each reader returns (value, error), where error is the (response, 400) tuple of an invalid
parameter; merge_query_args combines several readers and stops at the first invalid one.
"""
from datetime import date
from functools import partial
from http import HTTPStatus
from typing import Callable

from flask import jsonify, request

from app.config.defaults import ISO_DATE_LENGTH
from app.models.enums import STATUS_FILTER_ACTIVE, STATUS_FILTER_ALL, STATUS_FILTER_INACTIVE

ACTIVE_STATUS_FILTERS = (STATUS_FILTER_ACTIVE, STATUS_FILTER_INACTIVE, STATUS_FILTER_ALL)


def _parse_iso_date(date_text: str) -> date | None:
    """Parses a strict YYYY-MM-DD string into a calendar date.

    Args:
        date_text: Text of the query parameter.

    Returns:
        The date, or None when the text is not exactly YYYY-MM-DD or not a real date.
    """
    if len(date_text) != ISO_DATE_LENGTH:
        return None
    try:
        return date.fromisoformat(date_text)
    except ValueError:
        return None


def _first_invalid_date_param(dates_by_param: dict[str, str | None]) -> str | None:
    """Returns the name of the first date parameter that is set but is not a real YYYY-MM-DD date.

    Args:
        dates_by_param: Date text (or None) of each parameter, in the order they are checked.

    Returns:
        The parameter name, or None when every date that is set is valid.
    """
    return next((param_name for param_name, date_text in dates_by_param.items()
                 if date_text and _parse_iso_date(date_text) is None), None)


def validate_date_range(date_from: str | None, date_to: str | None):
    """Validates optional YYYY-MM-DD bounds before they reach SQL Server.

    Rejects malformed and impossible dates (e.g. 2026-02-30) and inverted ranges,
    which SQL Server would otherwise turn into a 500 conversion error.

    Args:
        date_from: Lower bound or None.
        date_to: Upper bound or None.

    Returns:
        A (response, 400) tuple describing the first problem, or None when the range is valid.
    """
    invalid_param = _first_invalid_date_param({"date_from": date_from, "date_to": date_to})
    if invalid_param:
        date_error = f"'{invalid_param}' must be a valid date in YYYY-MM-DD format"
        return jsonify({"error": date_error}), HTTPStatus.BAD_REQUEST
    first_day = _parse_iso_date(date_from) if date_from else None
    last_day = _parse_iso_date(date_to) if date_to else None
    if first_day and last_day and first_day > last_day:
        return jsonify({"error": "'date_from' must be <= 'date_to'"}), HTTPStatus.BAD_REQUEST
    return None


def int_arg(param_name: str, default_value: int):
    """Reads an integer query parameter.

    Args:
        param_name: Query parameter name.
        default_value: Value used when the parameter is absent.

    Returns:
        Tuple (value, error). error is a (response, 400) tuple when the value is not an integer.
    """
    query_value = request.args.get(param_name, None)
    if query_value is None:
        return default_value, None
    try:
        return int(query_value), None
    except ValueError:
        return None, (jsonify({"error": f"'{param_name}' must be an integer"}), HTTPStatus.BAD_REQUEST)


def bounded_int_arg(param_name: str, default_value: int, minimum: int, maximum: int | None = None):
    """Reads an integer query parameter and checks that it lies in its accepted range.

    Args:
        param_name: Query parameter name.
        default_value: Value used when the parameter is absent.
        minimum: Smallest accepted value.
        maximum: Largest accepted value, or None when there is no upper limit.

    Returns:
        Tuple (value, error). error is a (response, 400) tuple when the value is not an
        integer or is out of range; value is None in that case.
    """
    parsed_int, int_error = int_arg(param_name, default_value)
    if int_error:
        return None, int_error
    if maximum is None and parsed_int < minimum:
        return None, (jsonify({"error": f"'{param_name}' must be >= {minimum}"}), HTTPStatus.BAD_REQUEST)
    if maximum is not None and not minimum <= parsed_int <= maximum:
        return None, (jsonify({"error": f"'{param_name}' must be between {minimum} and {maximum}"}),
                      HTTPStatus.BAD_REQUEST)
    return parsed_int, None


def choice_arg(param_name: str, allowed_values: tuple[str, ...]):
    """Reads an optional query parameter that must be one of the allowed values.

    An absent or empty parameter is accepted and returned as it came (None or "").

    Args:
        param_name: Query parameter name.
        allowed_values: Accepted values, compared case-sensitively.

    Returns:
        Tuple (value, error). error is a (response, 400) tuple that lists the allowed_values tuple.
    """
    chosen_value = request.args.get(param_name, None)
    if chosen_value and chosen_value not in allowed_values:
        return None, (jsonify({"error": f"'{param_name}' must be one of {allowed_values}"}), HTTPStatus.BAD_REQUEST)
    return chosen_value, None


def active_status_arg(default_status: str):
    """Reads the case-insensitive 'status' filter of the MongoDB indicators.

    Args:
        default_status: Value used when the parameter is absent: active, inactive or all.

    Returns:
        Tuple (status, error). status is lower-case; error is a (response, 400) tuple for
        any value other than active, inactive or all.
    """
    status_filter = request.args.get("status", default_status).lower()
    if status_filter not in ACTIVE_STATUS_FILTERS:
        return None, (jsonify({"error": "'status' must be 'active', 'inactive', or 'all'"}), HTTPStatus.BAD_REQUEST)
    return status_filter, None


def date_range_args():
    """Reads the optional date_from and date_to parameters and validates them as a range.

    Returns:
        Tuple (date_range, error). date_range maps date_from and date_to to their text or None;
        error is the (response, 400) tuple from validate_date_range.
    """
    date_from = request.args.get("date_from", None)
    date_to = request.args.get("date_to", None)
    date_error = validate_date_range(date_from, date_to)
    if date_error:
        return None, date_error
    return {"date_from": date_from, "date_to": date_to}, None


def merge_query_args(*readers: Callable):
    """Runs query parameter readers in order and merges their values, stopping at the first error.

    Args:
        *readers: Functions without arguments that return (filters dict, error).

    Returns:
        Tuple (filters, error). filters merges the dict of every reader, in order; when a reader
        fails, filters is None and error is its (response, 400) tuple.
    """
    merged_filters = {}
    for reader in readers:
        reader_filters, reader_error = reader()
        if reader_error:
            return None, reader_error
        merged_filters.update(reader_filters)
    return merged_filters, None


def _read_keyed_value(filter_key: str, read_arg: Callable, read_arg_params: tuple):
    """Reads one parameter with read_arg and keys its value by filter_key.

    Args:
        filter_key: Key of the value in the merged filters.
        read_arg: Reader that returns (value, error).
        read_arg_params: Arguments passed to read_arg.

    Returns:
        Tuple ({filter_key: value}, error), with the error of read_arg or None.
    """
    filter_value, read_error = read_arg(*read_arg_params)
    return {filter_key: filter_value}, read_error


def query_filter(filter_key: str, read_arg: Callable, *read_arg_params) -> Callable:
    """Wraps a parameter reader so that merge_query_args stores its value under filter_key.

    Args:
        filter_key: Key of the value in the merged filters.
        read_arg: Reader that returns (value, error), such as choice_arg or bounded_int_arg.
        *read_arg_params: Arguments passed to read_arg.

    Returns:
        Function without arguments that returns ({filter_key: value}, error).
    """
    return partial(_read_keyed_value, filter_key, read_arg, read_arg_params)


def choice_filter(param_name: str, allowed_values: tuple[str, ...]) -> Callable:
    """Reader for merge_query_args of an optional parameter limited to the allowed values.

    Args:
        param_name: Query parameter name, also used as the filter key.
        allowed_values: Accepted values, compared case-sensitively.

    Returns:
        Function without arguments that returns ({param_name: value}, error), as choice_arg checks it.
    """
    return query_filter(param_name, choice_arg, param_name, allowed_values)


def _read_text_value(param_name: str):
    """Reads a free-text parameter as it was sent.

    Args:
        param_name: Query parameter name, also used as the filter key.

    Returns:
        Tuple ({param_name: text or None}, None); free text is never invalid.
    """
    return {param_name: request.args.get(param_name, None)}, None


def text_filter(param_name: str) -> Callable:
    """Reader for merge_query_args of an optional free-text parameter, which is never invalid.

    Args:
        param_name: Query parameter name, also used as the filter key.

    Returns:
        Function without arguments that returns ({param_name: text or None}, None).
    """
    return partial(_read_text_value, param_name)


def status_date_filters(allowed_statuses: tuple[str, ...]):
    """Reads an optional status, checked first against allowed_statuses, and the date range.

    Args:
        allowed_statuses: Accepted status values, compared case-sensitively.

    Returns:
        Tuple (filters, error). filters maps status, date_from and date_to to their values;
        error is the (response, 400) tuple of the first invalid parameter.
    """
    return merge_query_args(choice_filter("status", allowed_statuses), date_range_args)
