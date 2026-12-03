"""
Product rules — critical stock and stock value rows.

Pure calculations over the active product documents that product_repository returns; the
products service combines them into the indicators. Lot expiry lives in lot_rules.
"""
import pandas as pd

from app.config.defaults import EMPTY_STOCK


def _is_below_threshold(current_stock, threshold: int) -> bool:
    """Returns True if current_stock is non-null and below the threshold.

    Args:
        current_stock: Raw stock quantity from MongoDB (may be None).
        threshold: Minimum acceptable stock level.

    Returns:
        True if stock is present and below threshold.
    """
    return current_stock is not None and int(current_stock) < threshold


def product_presentations(product: dict) -> list[dict]:
    """Returns the presentations of a product that are dicts; anything else in the list is skipped.

    Args:
        product: Product row with an optional 'presentations' list.

    Returns:
        List of presentation dicts, empty when the product has none.
    """
    return [presentation for presentation in (product.get("presentations") or []) if isinstance(presentation, dict)]


def product_presentation_pairs(products_frame: pd.DataFrame):
    """Walks every presentation of every product, in product and presentation order.

    Args:
        products_frame: Products DataFrame; an empty frame yields nothing.

    Yields:
        Tuple (product, presentation): the product row as a dict and one of its presentation dicts.
    """
    for product in products_frame.to_dict(orient="records"):
        for presentation in product_presentations(product):
            yield product, presentation


def product_reference(product: dict) -> dict:
    """Returns the product_id and product name that open every per-product row of the indicators.

    Args:
        product: Product row from the DataFrame, as a dict.

    Returns:
        Dict with product_id and product, in this order ("" when the field is missing).
    """
    return {"product_id": product.get("_id", ""), "product": product.get("name", "")}


def _build_stock_row(product, presentation: dict, threshold: int) -> dict:
    """Builds a single critical-stock row from a product presentation.

    Args:
        product: Product row from the DataFrame, as a dict.
        presentation: Presentation dict with stock fields.
        threshold: Stock threshold used in the query.

    Returns:
        Dict with product, presentation, stock and threshold fields.
    """
    return {
        **product_reference(product),
        "presentation": presentation.get("label", ""),
        "stock":        int(presentation.get("current_stock")),
        "threshold":    threshold,
    }


def apply_product_filters(
    products_frame: pd.DataFrame,
    category: str | None,
    requires_license: bool | None,
) -> pd.DataFrame:
    """Applies optional product-level filters to the DataFrame.

    Args:
        products_frame: Products DataFrame.
        category: Category string to filter by, or None to skip.
        requires_license: Boolean filter, or None to skip.

    Returns:
        Filtered DataFrame.
    """
    if category and "categories" in products_frame.columns:
        products_frame = products_frame[products_frame["categories"].apply(
            lambda categories: isinstance(categories, list) and category in categories
        )]
    if requires_license is not None and "requires_license" in products_frame.columns:
        products_frame = products_frame[products_frame["requires_license"] == requires_license]
    return products_frame


def critical_stock_rows(products_frame: pd.DataFrame, threshold: int) -> list[dict]:
    """Builds one row per presentation whose stock is below the threshold.

    Args:
        products_frame: Products DataFrame, already filtered.
        threshold: Stock level below which a presentation is critical.

    Returns:
        List of critical-stock rows, in product and presentation order.
    """
    return [
        _build_stock_row(product, presentation, threshold)
        for product, presentation in product_presentation_pairs(products_frame)
        if _is_below_threshold(presentation.get("current_stock"), threshold)
    ]


def _presentation_value_rows(product, presentation: dict) -> list[dict]:
    """Calculates the stock value for one presentation across all its categories.

    Args:
        product: Product row from the DataFrame, as a dict.
        presentation: Presentation dict with stock and price fields.

    Returns:
        List of dicts with keys: category, stock_value (one per category).
    """
    presentation_value = float(presentation.get("current_stock") or EMPTY_STOCK) * float(presentation.get("sale_price") or 0)
    return [
        {"category": category, "stock_value": presentation_value}
        for category in (product.get("categories") or [])
        if isinstance(product.get("categories"), list)
    ]


def extract_stock_rows(products_frame: pd.DataFrame) -> list[dict]:
    """Extracts stock value rows from all product presentations.

    Args:
        products_frame: Products DataFrame.

    Returns:
        List of dicts with keys: category, stock_value.
    """
    return [
        value_row
        for product, presentation in product_presentation_pairs(products_frame)
        for value_row in _presentation_value_rows(product, presentation)
    ]
