"""
Row counts for the analytics services: rows per value of a column and rows per status.

A missing group value is counted under UNKNOWN_LABEL, and the groups come largest first.
"""
import pandas as pd

from app.config.defaults import UNKNOWN_LABEL
from app.utils.frames import has_columns, rows_to_frame


def fillna_default(group_labels: pd.Series, missing_label: str) -> pd.Series:
    """Fills null values with a default string.

    Args:
        group_labels: Column of group labels that may contain NaN.
        missing_label: Label written in place of each null entry.

    Returns:
        Series with NaN replaced by missing_label.
    """
    return group_labels.fillna(missing_label)


def group_and_count(source_frame: pd.DataFrame, group_column: str,
                    missing_label: str = UNKNOWN_LABEL) -> pd.DataFrame:
    """Groups a DataFrame by one column and counts the rows of each group.

    Args:
        source_frame: Rows to group.
        group_column: Name of the column to group by.
        missing_label: Label used for NaN values in the grouped column.

    Returns:
        DataFrame with columns [group_column, 'total'], sorted by total descending.
    """
    group_counts = (
        source_frame.groupby(group_column, dropna=False)
        .size()
        .reset_index(name="total")
        .sort_values("total", ascending=False)
    )
    group_counts[group_column] = fillna_default(group_counts[group_column], missing_label)
    return group_counts


def count_by_column(source_frame: pd.DataFrame, group_column: str, group_key: str | None = None) -> list[dict]:
    """Counts the rows of each value of a column, a missing value as UNKNOWN, largest group first.

    Args:
        source_frame: Rows to count; an empty frame or one without the column gives no groups.
        group_column: Name of the column to group by.
        group_key: Name of the group key in the result; None keeps the column name.

    Returns:
        List of dicts with keys: group_key (or group_column) and total.
    """
    if not has_columns(source_frame, group_column):
        return []
    group_counts = group_and_count(source_frame, group_column, UNKNOWN_LABEL)
    return group_counts.rename(columns={group_column: group_key or group_column}).to_dict(orient="records")


def count_rows_by_column(query_rows: list[dict], group_column: str, group_key: str | None = None) -> list[dict]:
    """Counts the rows of a SQL Server query by the values of one column, as count_by_column does.

    Args:
        query_rows: Rows returned by a repository query, as dicts.
        group_column: Name of the column to group by.
        group_key: Name of the group key in the result; None keeps the column name.

    Returns:
        List of dicts with keys: group_key (or group_column) and total; empty when there are no
        rows or they lack the column.
    """
    return count_by_column(rows_to_frame(query_rows), group_column, group_key)


def count_statuses(source_frame: pd.DataFrame, status_by_key: dict[str, str]) -> dict:
    """Counts the rows of each status, under the output key chosen for it.

    Args:
        source_frame: Rows with a 'status' column; without it every count is 0.
        status_by_key: Maps each output key to the status value it counts, in output order.

    Returns:
        Dict with one integer count per output key.
    """
    if "status" not in source_frame.columns:
        return {output_key: 0 for output_key in status_by_key}
    return {
        output_key: int((source_frame["status"] == status_value).sum())
        for output_key, status_value in status_by_key.items()
    }
