"""
JSON provider of the Flask application: every response body is written as valid JSON.

pandas can produce NaN and infinite floats, numpy scalars and, from SQL Server, Decimal amounts;
_sanitize turns them into values that json.dumps accepts before SafeJSONProvider writes the body.
"""
import json
import math
from decimal import Decimal

import numpy as np
from flask.json.provider import DefaultJSONProvider


def _sanitize_float(json_float: float):
    """Returns None for non-finite floats (NaN, +Inf, -Inf), the number otherwise.

    pandas can produce them and JSON has no token for them, so they are written as null.

    Args:
        json_float: Float to inspect.

    Returns:
        None if json_float is not finite, json_float itself otherwise.
    """
    return None if (math.isnan(json_float) or math.isinf(json_float)) else json_float


def _sanitize_numpy(numpy_value):
    """Converts numpy scalar types to JSON-serialisable Python primitives.

    Args:
        numpy_value: Any object — only numpy scalars are converted.

    Returns:
        int, float, bool, or the original object unchanged.
    """
    if isinstance(numpy_value, np.integer):
        return int(numpy_value)
    if isinstance(numpy_value, np.floating):
        return _sanitize_float(float(numpy_value))
    if isinstance(numpy_value, np.bool_):
        return bool(numpy_value)
    return numpy_value


def _sanitize(json_node):
    """Recursively replaces NaN, Infinity and Decimal with JSON-safe values.

    Args:
        json_node: Any part of the response body (dict, list, float, Decimal, numpy scalar, etc.).

    Returns:
        The same structure with NaN/Inf replaced by None and Decimal by float.
    """
    if isinstance(json_node, Decimal):
        return _sanitize_float(float(json_node))
    if isinstance(json_node, float):
        return _sanitize_float(json_node)
    if isinstance(json_node, dict):
        return {field_name: _sanitize(field_value) for field_name, field_value in json_node.items()}
    if isinstance(json_node, list):
        return [_sanitize(list_item) for list_item in json_node]
    return _sanitize_numpy(json_node)


class SafeJSONProvider(DefaultJSONProvider):
    """Flask JSON provider that always writes valid JSON for the analytics responses.

    pandas aggregations can produce NaN or infinite floats and SQL Server returns Decimal
    amounts; json.dumps would reject the Decimal values and write the others as tokens that
    JSON does not allow. dumps passes the body through _sanitize first, so non-finite floats
    become null and Decimal values become floats. loads behaves like the default provider.
    app.main installs it as the application JSON provider.
    """

    def dumps(self, response_body, **json_options) -> str:
        """Serialises the response body to a JSON string after sanitising non-finite floats.

        Args:
            response_body: Object to serialise; NaN and infinite floats become null.
            **json_options: Options passed through to json.dumps.

        Returns:
            The JSON text.

        Raises:
            TypeError: When the body holds a value that json.dumps cannot serialise.
        """
        return json.dumps(_sanitize(response_body), **json_options)

    def loads(self, json_string, **json_options):
        """Deserialises a JSON string.

        Args:
            json_string: JSON text to parse.
            **json_options: Options passed through to json.loads.

        Returns:
            The decoded Python object.

        Raises:
            ValueError: When json_string is not valid JSON (json.JSONDecodeError).
        """
        return json.loads(json_string, **json_options)
