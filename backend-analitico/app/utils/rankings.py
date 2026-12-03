"""
Top-N rankings of the sale and purchase details.

Both rank the products by the units of their detail rows and add up one amount per product
(revenue for sales, spend for purchases), so the grouping and the order live here once.
"""
import pandas as pd


def top_products_by_units(details: pd.DataFrame, top: int, amount_column: str, amount_key: str) -> pd.DataFrame:
    """Adds up units and one amount per product and keeps the top N by units.

    Args:
        details: Detail rows with mongo_id_product, quantity and amount_column.
        top: Number of products to keep.
        amount_column: Column of the amount to add up per product.
        amount_key: Name of the added-up amount in the result.

    Returns:
        DataFrame with product_id, total_units and amount_key, most units first.
    """
    return (
        details.groupby("mongo_id_product", dropna=False)
        .agg(total_units=("quantity", "sum"), **{amount_key: (amount_column, "sum")})
        .reset_index()
        .sort_values("total_units", ascending=False)
        .head(top)
        .rename(columns={"mongo_id_product": "product_id"})
    )
