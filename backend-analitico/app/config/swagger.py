"""
Swagger / Flasgger configuration for the FarmAgro analytics backend.
Holds SWAGGER_CONFIG and SWAGGER_TEMPLATE, which app/main.py uses, and the builders of the
@swag_from specs of the indicator routes.
"""
from http import HTTPStatus

from app.config.settings import settings

SWAGGER_CONFIG = {
    "headers": [],
    "specs": [
        {
            "endpoint":     "apispec",
            "route":        "/apispec.json",
            "rule_filter":  lambda rule: True,
            "model_filter": lambda tag: True,
        }
    ],
    "static_url_path": "/flasgger_static",
    "swagger_ui":      True,
    "specs_route":     "/docs",
}

SWAGGER_TEMPLATE = {
    "swagger": "2.0",
    "info": {
        "title":       "FarmAgro — Analytics Backend",
        "description": (
            "Analytics API for the FarmAgro system.\n\n"
            "Reads the persons, products and suppliers of **MongoDB Atlas** "
            "and the sales, purchases and deliveries of **SQL Server**, using "
            "Python + Flask + Pandas.\n\n"
            "### Indicators per module\n"
            "| Module | Engine | Indicators |\n"
            "|--------|--------|:----------:|\n"
            "| Persons | MongoDB Atlas | 5 |\n"
            "| Products | MongoDB Atlas | 6 |\n"
            "| Suppliers | MongoDB Atlas | 6 |\n"
            "| Sales | SQL Server | 5 |\n"
            "| Purchases | SQL Server | 4 |\n"
            "| Deliveries | SQL Server | 7 |\n"
        ),
        "version": settings.APP_VERSION,
    },
    "basePath": "/",
    "schemes":  ["http", "https"],
    "tags": [
        {"name": "System",     "description": "Health check and app status"},
        {"name": "Persons",    "description": "5 indicators — MongoDB Atlas"},
        {"name": "Products",   "description": "6 indicators — MongoDB Atlas"},
        {"name": "Suppliers",  "description": "6 indicators — MongoDB Atlas"},
        {"name": "Sales",      "description": "5 indicators — SQL Server"},
        {"name": "Purchases",  "description": "4 indicators — SQL Server"},
        {"name": "Deliveries", "description": "7 indicators — SQL Server"},
    ],
    "consumes": ["application/json"],
    "produces": ["application/json"],
}


def integer_query_parameter(param_name: str, default_value: int) -> dict:
    """Builds the Swagger spec of an optional integer query parameter.

    Args:
        param_name: Query parameter name.
        default_value: Value that the route uses when the parameter is absent.

    Returns:
        Dict with name, in, type and default, as @swag_from takes each parameter.
    """
    return {"name": param_name, "in": "query", "type": "integer", "default": default_value}


def text_query_parameter(param_name: str, description: str, default_value: str | None = None) -> dict:
    """Builds the Swagger spec of an optional text query parameter.

    Args:
        param_name: Query parameter name.
        description: What the parameter filters and the values it accepts.
        default_value: Value that the route uses when the parameter is absent, or None for none.

    Returns:
        Dict with name, in, type, default (only when given) and description, as @swag_from takes it.
    """
    parameter_spec = {"name": param_name, "in": "query", "type": "string"}
    if default_value is not None:
        parameter_spec["default"] = default_value
    parameter_spec["description"] = description
    return parameter_spec


def date_range_parameters(date_field: str | None = None) -> list[dict]:
    """Builds the Swagger specs of the optional date_from and date_to query parameters.

    Args:
        date_field: Column that the dates filter, named in the descriptions, or None to leave it out.

    Returns:
        List with the date_from spec and the date_to spec.
    """
    filtered_field = f" on {date_field}" if date_field else ""
    return [
        text_query_parameter("date_from", f"Start date filter{filtered_field} (YYYY-MM-DD)."),
        text_query_parameter("date_to", f"End date filter{filtered_field} (YYYY-MM-DD)."),
    ]


def indicator_spec(tag: str, ok_description: str, parameters: list[dict] | None = None) -> dict:
    """Builds the @swag_from spec of an analytics indicator route.

    Args:
        tag: Swagger tag of the route module, e.g. "Sales".
        ok_description: Description of the 200 response.
        parameters: Query parameter specs; a route that reads parameters can also answer 400.

    Returns:
        Dict with tags, parameters (only when given) and the 200, 400 (only with parameters)
        and 500 responses.
    """
    responses = {HTTPStatus.OK: {"description": ok_description}}
    if parameters:
        responses[HTTPStatus.BAD_REQUEST] = {"description": "Invalid parameter"}
    responses[HTTPStatus.INTERNAL_SERVER_ERROR] = {"description": "Internal server error"}
    spec = {"tags": [tag], "responses": responses}
    if parameters:
        spec["parameters"] = parameters
    return spec
