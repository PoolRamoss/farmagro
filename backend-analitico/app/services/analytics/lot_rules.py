"""
Lot rules — expiry date parsing and FEFO traffic-light classification of product lots.

Pure calculations over the active product documents that product_repository returns; the
products service turns them into the expiring-lots indicator.
"""
import logging
from datetime import timezone

import pandas as pd

from app.config.defaults import EMPTY_STOCK, ISO_DATE_LENGTH, LOT_ORANGE_MAX_DAYS_LEFT, LOT_RED_MAX_DAYS_LEFT
from app.models.enums import ACTIVE_STATUS, INACTIVE_STATUS, LotTrafficLight
from app.services.analytics.product_rules import product_presentation_pairs, product_reference

_log = logging.getLogger(__name__)


def _parse_expiry_date(raw_date):
    """Parses a lot expiry date to a timezone-aware datetime.

    Args:
        raw_date: Raw date value (str, datetime, or date-like object).

    Returns:
        Timezone-aware datetime, or None if parsing fails; the log records which cause it was.
    """
    try:
        if isinstance(raw_date, str):
            return pd.to_datetime(raw_date, utc=True)
        if hasattr(raw_date, "tzinfo") and raw_date.tzinfo is None:
            return raw_date.replace(tzinfo=timezone.utc)
        return raw_date
    except ValueError as parse_error:
        _log.debug("Expiry date %r is not a valid date: %s", raw_date, parse_error)
        return None
    except TypeError as type_error:
        _log.debug("Expiry date of type %s cannot be read as a date: %s", type(raw_date).__name__, type_error)
        return None


def _lot_traffic_light(days_left: int) -> str:
    """Returns the traffic-light color string for a given days-remaining value.

    Red up to LOT_RED_MAX_DAYS_LEFT (expired or expiring today), orange up to
    LOT_ORANGE_MAX_DAYS_LEFT, yellow after that.

    Args:
        days_left: Number of days until expiry (negative means already expired).

    Returns:
        Traffic-light color string from LotTrafficLight enum.
    """
    if days_left <= LOT_RED_MAX_DAYS_LEFT:
        return LotTrafficLight.RED.value
    if days_left <= LOT_ORANGE_MAX_DAYS_LEFT:
        return LotTrafficLight.ORANGE.value
    return LotTrafficLight.YELLOW.value


def _classify_lot(lot: dict, product, days_limit: int, now_utc) -> dict | None:
    """Classifies a single lot by its days remaining until expiry.

    Args:
        lot: Lot sub-document of the presentation, as stored in MongoDB.
        product: Parent product row from the DataFrame.
        days_limit: Maximum days ahead to include in results.
        now_utc: Current UTC datetime reference.

    Returns:
        Dict with product_id, product, batch, stock, expires, days_remaining and traffic_light,
        or None when the expiry date cannot be read or falls after days_limit.
    """
    expiry_date = _parse_expiry_date(lot.get("expiration_date"))
    if expiry_date is None:
        return None
    days_left = (expiry_date - now_utc).days
    if days_left > days_limit:
        return None
    return {
        **product_reference(product),
        "batch":          lot.get("batch_number", ""),
        "stock":          int(lot.get("batch_stock") or EMPTY_STOCK),
        "expires":        str(expiry_date)[:ISO_DATE_LENGTH],
        "days_remaining": days_left,
        "traffic_light":  _lot_traffic_light(days_left),
    }


def _is_sellable_lot(lot: dict) -> bool:
    """Tells whether a lot can expire on the shelf: it is active and still holds stock.

    Args:
        lot: Lot sub-document; a lot without status counts as active.

    Returns:
        True when the lot is not inactive and its batch_stock is above EMPTY_STOCK.
    """
    return (lot.get("status", ACTIVE_STATUS) is not INACTIVE_STATUS
            and int(lot.get("batch_stock") or EMPTY_STOCK) > EMPTY_STOCK)


def _collect_lots_from_presentation(presentation: dict, product, days_limit: int, now_utc) -> list[dict]:
    """Collects expiring lots from a single product presentation.

    Args:
        presentation: Presentation dict with a 'batches' list.
        product: Parent product row.
        days_limit: Expiry horizon in days.
        now_utc: Current UTC datetime.

    Returns:
        List of classified lot dicts within the expiry window.
    """
    return [
        classified_lot
        for lot in (presentation.get("batches") or [])
        if isinstance(lot, dict) and _is_sellable_lot(lot)
        for classified_lot in [_classify_lot(lot, product, days_limit, now_utc)]
        if classified_lot is not None
    ]


def collect_lots(products_frame: pd.DataFrame, days_limit: int, now_utc) -> list[dict]:
    """Iterates product presentations and collects expiring lots.

    Args:
        products_frame: Products DataFrame.
        days_limit: Days horizon for the expiry check.
        now_utc: Current UTC datetime reference.

    Returns:
        List of lot dicts within the expiry window, product by product and presentation by presentation.
    """
    return [
        expiring_lot
        for product, presentation in product_presentation_pairs(products_frame)
        for expiring_lot in _collect_lots_from_presentation(presentation, product, days_limit, now_utc)
    ]
