"""
FarmAgro — Analytics Backend v2.0.0
Stack: Python 3.12 + Flask 3.1 + Pandas 2.2 + PyMongo + pymssql + Flasgger

create_app builds the application from its parts: the JSON provider (app.utils.json_provider),
the extensions, the blueprints, the system routes (app.routes.system_routes) and the JSON
error handlers (app.routes.error_handlers).
"""
from flask import Flask
from flask_cors import CORS
from flasgger import Swagger

from app.config.settings import settings
from app.config.swagger import SWAGGER_CONFIG, SWAGGER_TEMPLATE
from app.routes.analytics_routes import analytics_bp
from app.routes.error_handlers import register_error_handlers
from app.routes.system_routes import register_system_routes
from app.utils.json_provider import SafeJSONProvider
from app.utils.metrics import register_metrics


def _register_extensions(app: Flask) -> None:
    """Attaches Flask extensions: SafeJSON provider, CORS, Swagger UI and Prometheus metrics.

    Args:
        app: Flask application instance to configure.
    """
    app.json_provider_class = SafeJSONProvider
    app.json = SafeJSONProvider(app)
    # Read-only public indicators: any origin may call /api/*.
    CORS(app, resources={r"/api/*": {"origins": "*"}})
    Swagger(app, config=SWAGGER_CONFIG, template=SWAGGER_TEMPLATE)
    register_metrics(app)


def _register_blueprints(app: Flask) -> None:
    """Registers the analytics blueprint.

    Args:
        app: Flask application instance to configure.
    """
    app.register_blueprint(analytics_bp)


def create_app() -> Flask:
    """Creates and configures the Flask application.

    Returns:
        Flask: Fully configured app with extensions, blueprints, routes and error handlers.
    """
    app = Flask(__name__, static_folder="static")
    _register_extensions(app)
    _register_blueprints(app)
    register_system_routes(app)
    register_error_handlers(app)
    return app


app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=settings.APP_PORT, debug=False)
