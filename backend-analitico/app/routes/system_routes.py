"""
System routes of the application, outside the analytics API: the root status, the short
/swagger redirect and the health check.
"""
from http import HTTPStatus

from flask import Flask, jsonify, redirect
from flasgger import swag_from

from app.config.settings import settings


def _add_root_route(app: Flask) -> None:
    """Registers the root route, which answers the application name, version, status and useful links.

    Args:
        app: Flask application instance.
    """

    @app.get("/")
    @swag_from({"tags": ["System"], "responses": {HTTPStatus.OK: {"description": "App status and version"}}})
    def root():
        """Application name, version, status and useful links.

        Returns:
            JSON with app, version, status, stack, docs and health.
        ---
        """
        return jsonify({
            "app":     settings.APP_NAME,
            "version": settings.APP_VERSION,
            "status":  "running",
            "stack":   "Python + Flask + Pandas + PyMongo + pymssql",
            "docs":    "/docs",
            "health":  "/health",
        })


def _add_swagger_redirect(app: Flask) -> None:
    """Registers the short /swagger redirect to the Swagger UI.

    Args:
        app: Flask application instance.
    """

    @app.get("/swagger")
    def swagger_redirect():
        """Short redirect to Swagger UI at /docs.

        Returns:
            A 302 redirect response to /docs.
        """
        return redirect("/docs")


def _add_health_route(app: Flask) -> None:
    """Registers the health-check route.

    Args:
        app: Flask application instance.
    """

    @app.get("/health")
    @swag_from({"tags": ["System"], "responses": {HTTPStatus.OK: {"description": "Service is up"}}})
    def health():
        """Health check — confirms the service is available.

        Returns:
            JSON {"status": "ok"}.
        ---
        """
        return jsonify({"status": "ok"})


def register_system_routes(app: Flask) -> None:
    """Adds the root, Swagger shortcut and health-check routes.

    Args:
        app: Flask application instance to configure.
    """
    _add_root_route(app)
    _add_swagger_redirect(app)
    _add_health_route(app)
