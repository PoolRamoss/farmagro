"""
Suppliers analytics service — business logic for the suppliers domain.
Source: MongoDB Atlas (collection: suppliers).
"""
import pandas as pd

from app.config.defaults import (
    MIN_SUPPLIERS_PER_CATEGORY_DEFAULT,
    RANKING_TOP_DEFAULT,
    SUPPLIERS_RECENT_DAYS_DEFAULT,
    UNKNOWN_LABEL,
)
from app.models.enums import ACTIVE_STATUS, INACTIVE_STATUS, STATUS_FILTER_ACTIVE
from app.utils.documents import counts_largest_first, is_truthy, unwound_values
from app.utils.frames import documents_to_frame, has_columns, registered_since
from app.utils.percentages import add_percentages, calc_percentage, rows_with_percentages
from app.utils.summaries import registration_summary
from app.repositories.supplier_repository import (
    find_active_supplier_ubigeos,
    find_all_suppliers,
    find_supplier_categories,
    find_supplier_doc_types,
    find_supplier_statuses,
)


def get_suppliers_by_doc_type() -> list[dict]:
    """Counts the suppliers by document type, a missing type as UNKNOWN_LABEL.

    Returns:
        List of dicts with keys: doc_type, total. Largest group first.
    """
    supplier_doc_types = [supplier.get("doc_type") for supplier in find_supplier_doc_types()]
    return [{"doc_type": UNKNOWN_LABEL if doc_type is None else doc_type, "total": supplier_count}
            for doc_type, supplier_count in counts_largest_first(supplier_doc_types)]


def get_supplier_active_counts() -> dict:
    """Counts all the suppliers and the active ones (a true status, as MongoDB $cond reads it).

    Returns:
        Dict with keys: total, active. get_supplier_retention derives inactive and the rates.
    """
    supplier_statuses = [supplier.get("status") for supplier in find_supplier_statuses()]
    return {"total": len(supplier_statuses), "active": sum(is_truthy(status) for status in supplier_statuses)}


def get_suppliers_by_category(status: str = STATUS_FILTER_ACTIVE,
                              min_suppliers: int = MIN_SUPPLIERS_PER_CATEGORY_DEFAULT) -> list[dict]:
    """Counts the suppliers of each product category that has at least min_suppliers of them.

    Args:
        status: 'active', 'inactive' or 'all', applied by the repository query.
        min_suppliers: Smallest number of suppliers that a category needs to be listed.

    Returns:
        List of dicts with keys: category, suppliers. Largest category first.
    """
    supplier_categories = unwound_values(find_supplier_categories(status), "product_categories")
    return [{"category": category, "suppliers": supplier_count}
            for category, supplier_count in counts_largest_first(supplier_categories)
            if supplier_count >= min_suppliers]


def get_suppliers_by_ubigeo() -> list[dict]:
    """Counts the active suppliers by ubigeo code; a missing code is kept as None.

    Returns:
        List of dicts with keys: ubigeo_id, suppliers. Largest group first.
    """
    supplier_ubigeos = [supplier.get("ubigeo_id") for supplier in find_active_supplier_ubigeos()]
    return [{"ubigeo_id": ubigeo_id, "suppliers": supplier_count}
            for ubigeo_id, supplier_count in counts_largest_first(supplier_ubigeos)]


def _suppliers_frame() -> pd.DataFrame:
    """Loads every supplier document into a DataFrame.

    Returns:
        One row per supplier, or an empty DataFrame when the collection has none.
    """
    return documents_to_frame(find_all_suppliers())


def get_recent_suppliers(days: int = SUPPLIERS_RECENT_DAYS_DEFAULT) -> dict:
    """Counts the suppliers registered in the last N days, active and inactive.

    Args:
        days: Look-back window in days.

    Returns:
        Dict with keys: days, total_registered, active, inactive.
    """
    recently_registered = registered_since(_suppliers_frame(), days)
    has_status = "status" in recently_registered.columns
    return {
        **registration_summary(days, recently_registered),
        "active":   int((recently_registered["status"] == ACTIVE_STATUS).sum()) if has_status else 0,
        "inactive": int((recently_registered["status"] != ACTIVE_STATUS).sum()) if has_status else 0,
    }


def _variety_row(supplier) -> dict:
    """Builds the ranking row of one supplier.

    Args:
        supplier: Supplier row from the DataFrame, as a dict.

    Returns:
        Dict with id, company_name, doc_type, doc_number, category_count, categories and active.
    """
    categories = supplier.get("product_categories")
    is_list = isinstance(categories, list)
    return {
        "id":             supplier.get("_id", ""),
        "company_name":   supplier.get("company_name", ""),
        "doc_type":       supplier.get("doc_type", ""),
        "doc_number":     supplier.get("doc_number", ""),
        "category_count": len(categories) if is_list else 0,
        "categories":     categories if is_list else [],
        "active":         bool(supplier.get("status", INACTIVE_STATUS)),
    }


def get_top_suppliers_by_variety(top: int = RANKING_TOP_DEFAULT) -> list[dict]:
    """Returns the top N active suppliers by number of product categories.

    Args:
        top: Maximum number of suppliers to return.

    Returns:
        List of ranking rows (see _variety_row), most categories first.
    """
    suppliers_frame = _suppliers_frame()
    if not has_columns(suppliers_frame, "product_categories"):
        return []
    ranking = pd.DataFrame([_variety_row(supplier) for supplier in suppliers_frame.to_dict(orient="records")])
    ranking = ranking[ranking["active"]].sort_values("category_count", ascending=False).head(top)
    return ranking.to_dict(orient="records") if not ranking.empty else []


def get_supplier_doc_type_distribution() -> dict:
    """Indicator 1 — Suppliers by document type with percentages.

    Returns:
        Dict with indicator, chart_type, distribution list.
    """
    distribution = rows_with_percentages(get_suppliers_by_doc_type())
    return {
        "indicator":    "Suppliers by document type",
        "chart_type":   "pie",
        "distribution": distribution,
    }


def get_supplier_retention() -> dict:
    """Indicator 2 — Supplier retention and churn rates.

    The repository only counts the suppliers; inactive (total minus active) and both rates are
    calculated here.

    Returns:
        Dict with indicator, chart_type, total, active, inactive, retention_rate and churn_rate.
    """
    status_counts = get_supplier_active_counts()
    total_suppliers = status_counts.get("total", 0)
    active_suppliers = status_counts.get("active", 0)
    inactive_suppliers = total_suppliers - active_suppliers
    return {
        "indicator":      "Supplier retention rate",
        "chart_type":     "kpi",
        "total":          total_suppliers,
        "active":         active_suppliers,
        "inactive":       inactive_suppliers,
        "retention_rate": calc_percentage(active_suppliers, total_suppliers),
        "churn_rate":     calc_percentage(inactive_suppliers, total_suppliers),
    }


def get_supplier_category_distribution(
    status: str = STATUS_FILTER_ACTIVE,
    min_suppliers: int = MIN_SUPPLIERS_PER_CATEGORY_DEFAULT,
) -> dict:
    """Indicator 3 — Suppliers grouped by product category with filters.

    Args:
        status: 'active', 'inactive', or 'all'.
        min_suppliers: Minimum number of suppliers per category to include.

    Returns:
        Dict with indicator, chart_type, filters and distribution list.
    """
    total_suppliers, distribution = add_percentages(
        get_suppliers_by_category(status=status, min_suppliers=min_suppliers), "suppliers"
    )
    return {
        "indicator":    "Suppliers by product category",
        "chart_type":   "horizontal_bar",
        "filters":      {"status": status, "min_suppliers": min_suppliers},
        "total":        total_suppliers,
        "distribution": distribution,
    }


def get_recent_supplier_registrations(days: int = SUPPLIERS_RECENT_DAYS_DEFAULT) -> dict:
    """Indicator 4 — Suppliers registered in the last N days.

    Args:
        days: Look-back period in days.

    Returns:
        Dict with indicator, chart_type and recent counts.
    """
    return {"indicator": "Recently registered suppliers", "chart_type": "line",
            **get_recent_suppliers(days)}


def get_supplier_ubigeo_distribution() -> dict:
    """Indicator 5 — Geographic concentration of active suppliers with percentages.

    Returns:
        Dict with indicator, chart_type, distribution list.
    """
    distribution = rows_with_percentages(get_suppliers_by_ubigeo(), "suppliers")
    return {
        "indicator":    "Supplier geographic concentration",
        "chart_type":   "bar",
        "distribution": distribution,
    }


def get_top_suppliers_variety(top: int = RANKING_TOP_DEFAULT) -> dict:
    """Indicator 6 — Top suppliers by product category variety.

    Args:
        top: Number of suppliers to return.

    Returns:
        Dict with indicator, chart_type, top, suppliers list.
    """
    return {"indicator": "Top suppliers by category variety", "chart_type": "bar_table",
            "top": top, "suppliers": get_top_suppliers_by_variety(top)}
