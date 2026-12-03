"""
Supplier repository — MongoDB Atlas.
Collection: suppliers.
Queries only: every function is a find() that returns documents, and the suppliers
service groups, counts and calculates.
"""
from app.database.mongodb import get_mongo_collection
from app.models.enums import ACTIVE_STATUS, INACTIVE_STATUS, STATUS_FILTER_ACTIVE, STATUS_FILTER_INACTIVE

_STATUS_FILTER_VALUES = {STATUS_FILTER_ACTIVE: ACTIVE_STATUS, STATUS_FILTER_INACTIVE: INACTIVE_STATUS}


def _get_suppliers_collection():
    """Returns the suppliers MongoDB collection.

    Returns:
        pymongo Collection "suppliers" of the configured database.
    """
    return get_mongo_collection("suppliers")


def find_all_suppliers() -> list[dict]:
    """Returns every document of the suppliers collection.

    Returns:
        List of supplier documents, in the collection's natural order. Empty if there are none.
    """
    return list(_get_suppliers_collection().find({}))


def find_supplier_doc_types() -> list[dict]:
    """Returns the doc_type field of every supplier.

    Returns:
        List of dicts, one per supplier, with doc_type when the supplier has it.
    """
    return list(_get_suppliers_collection().find({}, {"_id": 0, "doc_type": 1}))


def find_supplier_statuses() -> list[dict]:
    """Returns the status field of every supplier.

    Returns:
        List of dicts, one per supplier, with status when the supplier has it.
    """
    return list(_get_suppliers_collection().find({}, {"_id": 0, "status": 1}))


def find_supplier_categories(status: str = STATUS_FILTER_ACTIVE) -> list[dict]:
    """Returns the product_categories field of the suppliers that match the status filter.

    Args:
        status: 'active' (status true), 'inactive' (status false), or 'all' (any other value too).

    Returns:
        List of dicts, one per matching supplier, with product_categories when it has them.
    """
    status_query = {"status": _STATUS_FILTER_VALUES[status]} if status in _STATUS_FILTER_VALUES else {}
    return list(_get_suppliers_collection().find(status_query, {"_id": 0, "product_categories": 1}))


def find_active_supplier_ubigeos() -> list[dict]:
    """Returns the ubigeo_id field of every active supplier.

    Returns:
        List of dicts, one per active supplier, with ubigeo_id when the supplier has it.
    """
    return list(_get_suppliers_collection().find({"status": ACTIVE_STATUS}, {"_id": 0, "ubigeo_id": 1}))
