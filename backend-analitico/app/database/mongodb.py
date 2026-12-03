"""
MongoDB Atlas connection shared by the MongoDB repositories.

One MongoClient is created on first use and reused by every request; close_connection
releases it.
"""
from pymongo import MongoClient
from pymongo.collection import Collection

from app.config.settings import settings

_client: MongoClient | None = None


def get_client() -> MongoClient:
    """Returns the reusable MongoClient singleton.

    Returns:
        MongoClient: Active connection to MongoDB Atlas.

    Raises:
        pymongo.errors.ConfigurationError: When MONGODB_URI is empty or not a valid connection string.
    """
    global _client
    if _client is None:
        _client = MongoClient(settings.MONGODB_URI)
    return _client


def get_mongo_collection(collection_name: str) -> Collection:
    """Returns a named collection from the configured database.

    The database name is read from settings.MONGODB_DATABASE only here, so every repository
    reads the same database and asks for its collection by name alone.

    Args:
        collection_name: Name of the MongoDB collection to retrieve.

    Returns:
        PyMongo Collection object.

    Raises:
        pymongo.errors.ConfigurationError: When the client cannot be created (see get_client).
    """
    return get_client()[settings.MONGODB_DATABASE][collection_name]


def close_connection() -> None:
    """Closes the MongoDB connection and resets the singleton."""
    global _client
    if _client is not None:
        _client.close()
        _client = None
