"""
JSON error handlers of the application: 404 for an unknown route and a generic 500 that
never shows internal details.
"""
from http import HTTPStatus

from flask import Flask, jsonify


def _add_not_found_handler(app: Flask) -> None:
    """Registers the JSON answer for a route that does not exist.

    Args:
        app: Flask application instance.
    """

    @app.errorhandler(HTTPStatus.NOT_FOUND)
    def not_found(error):
        """Returns the JSON body for a route that does not exist.

        Args:
            error: The NotFound error raised by Flask; the answer does not depend on it.

        Returns:
            Tuple of the JSON error body, which points to /docs, and status 404.
        """
        return jsonify({"error": "Route not found", "docs": "/docs"}), HTTPStatus.NOT_FOUND


def _add_server_error_handler(app: Flask) -> None:
    """Registers the generic JSON answer for an unhandled error.

    Args:
        app: Flask application instance.
    """

    @app.errorhandler(HTTPStatus.INTERNAL_SERVER_ERROR)
    def server_error(error):
        """Returns a generic JSON body for an unhandled error, so no internal details leak.

        Args:
            error: The error that reached the handler; it is never shown to the client.

        Returns:
            Tuple of the JSON error body and status 500.
        """
        return jsonify({"error": "Internal server error"}), HTTPStatus.INTERNAL_SERVER_ERROR


def register_error_handlers(app: Flask) -> None:
    """Adds the JSON answers for a route that does not exist and for an unhandled error.

    Args:
        app: Flask application instance to configure.
    """
    _add_not_found_handler(app)
    _add_server_error_handler(app)
