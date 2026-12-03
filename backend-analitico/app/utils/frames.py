"""
DataFrame builders and checks for the analytics services.

MongoDB documents and SQL Server rows become pandas DataFrames here, and has_columns tells
whether a frame holds what a calculation needs.
"""
from datetime import datetime, timedelta, timezone

import pandas as pd


def documents_to_frame(documents: list[dict]) -> pd.DataFrame:
    """Builds a DataFrame from MongoDB documents, with _id converted to text.

    The responses can then hold _id as it is, because JSON has no ObjectId type.

    Args:
        documents: Documents returned by a repository query.

    Returns:
        DataFrame with one row per document, or an empty DataFrame when there are none.
    """
    if not documents:
        return pd.DataFrame()
    documents_frame = pd.DataFrame(documents)
    if "_id" in documents_frame.columns:
        documents_frame["_id"] = documents_frame["_id"].astype(str)
    return documents_frame


def rows_to_frame(query_rows: list[dict]) -> pd.DataFrame:
    """Builds a DataFrame from the rows of a SQL Server query.

    Args:
        query_rows: Rows returned by a repository query, as dicts.

    Returns:
        DataFrame with one row per record, or an empty DataFrame when there are none.
    """
    return pd.DataFrame(query_rows) if query_rows else pd.DataFrame()


def has_columns(source_frame: pd.DataFrame, *required_columns: str) -> bool:
    """Tells whether a frame has rows and every column that a calculation needs.

    Args:
        source_frame: Rows loaded from a repository.
        *required_columns: Names of the required columns.

    Returns:
        True when the frame is not empty and contains all the columns.
    """
    return not source_frame.empty and all(
        required_column in source_frame.columns for required_column in required_columns
    )


def registered_since(source_frame: pd.DataFrame, days: int) -> pd.DataFrame:
    """Keeps the rows whose created_at falls in the last days days (UTC).

    Args:
        source_frame: Documents loaded from a repository, with a created_at column when they have one.
        days: Look-back window in days.

    Returns:
        The rows registered since then; an empty DataFrame when there is no created_at column.
    """
    if not has_columns(source_frame, "created_at"):
        return pd.DataFrame()
    registration_cutoff = datetime.now(timezone.utc) - timedelta(days=days)
    return source_frame[pd.to_datetime(source_frame["created_at"], utc=True, errors="coerce") >= registration_cutoff]
