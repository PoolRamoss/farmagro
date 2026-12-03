"""
Person repository — MongoDB Atlas.
Collection: person.
Queries only: find() returns the documents, and the persons service does every count.
"""
from app.database.mongodb import get_mongo_collection


def _get_person_collection():
    """Returns the person MongoDB collection.

    Returns:
        pymongo Collection "person" of the configured database.
    """
    return get_mongo_collection("person")


def find_all_persons() -> list[dict]:
    """Returns every document of the person collection.

    Returns:
        List of person documents, in the collection's natural order. Empty if there are none.
    """
    return list(_get_person_collection().find({}))
