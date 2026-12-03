"""
Products analytics service — business logic for the products domain.
Source: MongoDB Atlas (collection: products).
"""
from datetime import datetime, timezone

import pandas as pd

from app.config.defaults import (
    CRITICAL_STOCK_THRESHOLD_DEFAULT,
    LICENSE_PERCENTAGE_DECIMALS,
    LOT_EXPIRY_DAYS_DEFAULT,
    MONEY_DECIMALS,
    PERCENT_SCALE,
    UNKNOWN_LABEL,
)
from app.utils.documents import bson_order_key, counts_largest_first, is_truthy, unwound_values
from app.utils.frames import documents_to_frame, has_columns
from app.utils.percentages import rows_with_percentages
from app.models.enums import LotTrafficLight
from app.repositories.product_repository import (
    find_active_product_categories,
    find_active_toxicity_levels,
    find_active_products,
    find_active_license_flags,
)
from app.services.analytics.product_rules import (
    apply_product_filters,
    critical_stock_rows,
    extract_stock_rows,
)
from app.services.analytics.lot_rules import collect_lots


def get_toxicity_counts() -> list[dict]:
    """Counts the active products by toxicity level, a missing level as UNKNOWN_LABEL.

    Returns:
        List of dicts with keys: level, total; levels in BSON order (a missing level first).
    """
    toxicity_levels = [product.get("toxicity_level") for product in find_active_toxicity_levels()]
    level_counts = sorted(counts_largest_first(toxicity_levels),
                          key=lambda level_and_count: bson_order_key(level_and_count[0]))
    return [{"level": UNKNOWN_LABEL if level is None else level, "total": level_total}
            for level, level_total in level_counts]


def get_products_by_category() -> list[dict]:
    """Counts the active products of each category; a product counts once in each of its categories.

    Returns:
        List of dicts with keys: category, products. Largest category first.
    """
    product_categories = unwound_values(find_active_product_categories(), "categories")
    return [{"category": category, "products": product_count}
            for category, product_count in counts_largest_first(product_categories)]


def _products_with_presentations() -> pd.DataFrame:
    """Loads the active product documents that the presentation indicators read.

    Returns:
        One row per active product, or an empty DataFrame when there are none or no product
        has a presentations field.
    """
    products_frame = documents_to_frame(find_active_products())
    return products_frame if has_columns(products_frame, "presentations") else pd.DataFrame()


def _counts_as_licensed(requires_license) -> bool:
    """Mirrors MongoDB's $cond truthiness: false, null, 0 and a missing field are not licensed.

    Args:
        requires_license: Value of the field, or None when the product does not have it.

    Returns:
        True when the product counts as requiring a license.
    """
    return is_truthy(requires_license)


def _license_counts(license_flags: list[dict]) -> dict:
    """Counts the products that require a license and their percentage, rounded to 1 decimal.

    Args:
        license_flags: One dict per active product, with requires_license when present.

    Returns:
        Dict with total, licensed_count, unlicensed_count and licensed_percentage, in this order.
    """
    product_count = len(license_flags)
    if product_count == 0:
        return {"total": 0, "licensed_count": 0, "unlicensed_count": 0, "licensed_percentage": 0.0}
    licensed_count = sum(1 for product in license_flags if _counts_as_licensed(product.get("requires_license")))
    return {
        "total":               product_count,
        "licensed_count":      licensed_count,
        "unlicensed_count":    product_count - licensed_count,
        "licensed_percentage": round(licensed_count / product_count * PERCENT_SCALE, LICENSE_PERCENTAGE_DECIMALS),
    }


def get_critical_stock_presentations(
    threshold: int = CRITICAL_STOCK_THRESHOLD_DEFAULT,
    category: str = None,
    requires_license: bool = None,
) -> list[dict]:
    """Returns the presentations whose stock is below the threshold, lowest stock first.

    Args:
        threshold: Stock level below which a presentation is considered critical.
        category: Filter by product category (e.g. 'Herbicides'). None = all.
        requires_license: Filter by license requirement. None = all.

    Returns:
        List of critical-stock rows sorted by stock ascending.
    """
    products_frame = apply_product_filters(_products_with_presentations(), category, requires_license)
    if products_frame.empty:
        return []
    critical_rows = critical_stock_rows(products_frame, threshold)
    if not critical_rows:
        return []
    return pd.DataFrame(critical_rows).sort_values("stock").to_dict(orient="records")


def get_expiring_lots_raw(days_limit: int = LOT_EXPIRY_DAYS_DEFAULT) -> list[dict]:
    """Returns the lots expiring within days_limit days with their FEFO traffic light.

    Args:
        days_limit: Maximum days ahead to include. Defaults to LOT_EXPIRY_DAYS_DEFAULT.

    Returns:
        List of lot dicts sorted by days_remaining ascending.
    """
    expiring_lots = collect_lots(_products_with_presentations(), days_limit, datetime.now(timezone.utc))
    if not expiring_lots:
        return []
    return pd.DataFrame(expiring_lots).sort_values("days_remaining").to_dict(orient="records")


def _stock_value_rows() -> list[dict]:
    """Builds the stock value rows of every active presentation.

    Returns:
        One dict (category, stock_value) per category of each presentation; empty without presentations.
    """
    return extract_stock_rows(_products_with_presentations())


def get_toxicity_distribution() -> dict:
    """Indicator 1 — Products by toxicity level with percentages.

    Returns:
        Dict with indicator, chart_type, distribution list.
    """
    distribution = rows_with_percentages(get_toxicity_counts())
    return {
        "indicator":    "Products by toxicity level",
        "chart_type":   "pie",
        "distribution": distribution,
    }


def get_license_kpi() -> dict:
    """Indicator 2 — Products requiring a sales license (%).

    Returns:
        Dict with indicator, chart_type and KPI fields.
    """
    return {"indicator": "Products requiring license (%)", "chart_type": "kpi",
            **_license_counts(find_active_license_flags())}


def get_category_distribution() -> dict:
    """Indicator 3 — Product catalog distribution by agrochemical type.

    Returns:
        Dict with indicator, chart_type, distribution list.
    """
    return {"indicator": "Products by category", "chart_type": "bar",
            "distribution": get_products_by_category()}


def get_critical_stock(
    threshold: int = CRITICAL_STOCK_THRESHOLD_DEFAULT,
    category: str = None,
    requires_license: bool = None,
) -> dict:
    """Indicator 4 — Presentations below the critical stock threshold with filters.

    Args:
        threshold: Stock level below which a presentation is considered critical.
        category: Filter by product category (e.g. 'Herbicides'). None = all.
        requires_license: Filter by license requirement (true/false). None = all.

    Returns:
        Dict with indicator, chart_type, threshold, filters, total_critical, presentations.
    """
    critical_presentations = get_critical_stock_presentations(threshold=threshold, category=category,
                                                              requires_license=requires_license)
    return {
        "indicator":      "Presentations with critical stock",
        "chart_type":     "table",
        "threshold":      threshold,
        "filters":        {"category": category, "requires_license": requires_license},
        "total_critical": len(critical_presentations),
        "presentations":  critical_presentations,
    }


def _traffic_light_summary(lots: list[dict]) -> dict:
    """Counts the lots of each traffic-light color.

    Args:
        lots: Classified lots, each with its traffic_light value.

    Returns:
        Dict with the number of red, orange and yellow lots, in this order.
    """
    colors = [lot.get("traffic_light") for lot in lots]
    return {color.value: colors.count(color.value) for color in LotTrafficLight}


def get_expiring_lots(days_limit: int = LOT_EXPIRY_DAYS_DEFAULT) -> dict:
    """Indicator 5 — Lots expiring within days_limit with FEFO traffic light.

    Args:
        days_limit: Horizon in days for the expiry check.

    Returns:
        Dict with indicator, chart_type, days_limit, summary counts, lots.
    """
    lots = get_expiring_lots_raw(days_limit)
    return {
        "indicator":  "Expiring or expired lots",
        "chart_type": "traffic_light_table",
        "days_limit": days_limit,
        "summary":    _traffic_light_summary(lots),
        "lots":       lots,
    }


def _value_by_category(value_frame: pd.DataFrame) -> list[dict]:
    """Adds up the stock value of each category, largest first.

    Args:
        value_frame: One row per presentation, with category and stock_value.

    Returns:
        List of dicts with keys: category, stock_value.
    """
    category_values = (
        value_frame.groupby("category")["stock_value"]
        .sum()
        .reset_index()
        .sort_values("stock_value", ascending=False)
    )
    category_values["stock_value"] = category_values["stock_value"].round(MONEY_DECIMALS)
    return category_values.to_dict(orient="records")


def get_stock_value() -> dict:
    """Indicator 6 — Inventory value at sale price, grouped by category.

    Sums the per-presentation value rows into totals by category. The repository only
    returns the active product documents.

    Returns:
        Dict with indicator, chart_type, total_value and by_category list.
    """
    value_rows = _stock_value_rows()
    if not value_rows:
        return {"indicator": "Stock value at sale price", "chart_type": "kpi_bar",
                "total_value": 0.0, "by_category": []}
    value_frame = pd.DataFrame(value_rows)
    total_value = round(value_frame["stock_value"].sum(), MONEY_DECIMALS)
    return {
        "indicator":   "Stock value at sale price",
        "chart_type":  "kpi_bar",
        "total_value": total_value,
        "by_category": _value_by_category(value_frame),
    }
