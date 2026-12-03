"""
Product repository — MongoDB Atlas.
Collection: products.
Queries only: every function is a find() that returns documents, and the products
service, product_rules and lot_rules group, count and calculate.
"""
from app.database.mongodb import get_mongo_collection
from app.models.enums import ACTIVE_STATUS


def _get_products_collection():
    """Returns the products MongoDB collection.

    Returns:
        pymongo Collection "products" of the configured database.
    """
    return get_mongo_collection("products")


def find_active_products() -> list[dict]:
    """Returns every active product document.

    Returns:
        List of product documents with status true, in the collection's natural order.
    """
    return list(_get_products_collection().find({"status": ACTIVE_STATUS}))


def find_active_license_flags() -> list[dict]:
    """Returns the requires_license field of every active product.

    Returns:
        List of dicts, one per active product, with requires_license when the product has it.
    """
    return list(_get_products_collection().find({"status": ACTIVE_STATUS}, {"_id": 0, "requires_license": 1}))


def find_active_toxicity_levels() -> list[dict]:
    """Returns the toxicity_level field of every active product.

    Returns:
        List of dicts, one per active product, with toxicity_level when the product has it.
    """
    return list(_get_products_collection().find({"status": ACTIVE_STATUS}, {"_id": 0, "toxicity_level": 1}))


def find_active_product_categories() -> list[dict]:
    """Returns the categories field of every active product.

    Returns:
        List of dicts, one per active product, with categories when the product has it.
    """
    return list(_get_products_collection().find({"status": ACTIVE_STATUS}, {"_id": 0, "categories": 1}))
