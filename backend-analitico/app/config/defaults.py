"""
Default horizons, thresholds, limits, percentage scale, rounding and missing-value label of the analytics indicators.

Routes, services, repositories and the @swag_from specs of the routes import these values,
so an endpoint applies and documents the same default in every layer. The route docstrings,
which flasgger publishes as the Swagger description, also quote some ranges and defaults in
prose; tests/test_documentation_routes.py fails when a quoted number differs from its constant.
"""

PERSONS_RECENT_DAYS_DEFAULT        = 30
SUPPLIERS_RECENT_DAYS_DEFAULT      = 90
MIN_SUPPLIERS_PER_CATEGORY_DEFAULT = 1
CRITICAL_STOCK_THRESHOLD_DEFAULT   = 70
LOT_EXPIRY_DAYS_DEFAULT            = 180

LOT_RED_MAX_DAYS_LEFT    = 0
LOT_ORANGE_MAX_DAYS_LEFT = 90
EMPTY_STOCK              = 0

RECENT_DAYS_MIN     = 1
RECENT_DAYS_MAX     = 365
RANKING_TOP_DEFAULT = 10
RANKING_TOP_MIN     = 1
RANKING_TOP_MAX     = 50

ISO_DATE_LENGTH             = len("YYYY-MM-DD")
MONEY_DECIMALS              = 2
PERCENT_SCALE               = 100
PERCENTAGE_DECIMALS         = 2
AVERAGE_DELAY_DECIMALS      = 6
LICENSE_PERCENTAGE_DECIMALS = 1
UNKNOWN_LABEL               = "UNKNOWN"
