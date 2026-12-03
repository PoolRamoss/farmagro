"""
Counting helpers for the MongoDB documents that the repositories return.

The repositories only find documents; the services count them here with the same rules as the
aggregation stages these helpers replace, so the indicators answer the same values:
- unwound_values: $unwind (array items one by one; a missing, null or empty field gives nothing;
  a single value counts as one item).
- counts_largest_first: $group with {"$sum": 1} and $sort by count descending; equal counts keep
  the order in which their values first appear.
- is_truthy: the truthiness of $cond (false, null, a missing field and 0 are false).
- bson_order_key: the BSON order of $sort for mixed values (null, then numbers, then strings).
"""
from collections import Counter
from collections.abc import Iterable

_NUMBER_RANK, _STRING_RANK, _OBJECT_RANK, _ARRAY_RANK, _BOOLEAN_RANK, _OTHER_RANK = 1, 2, 3, 4, 5, 6
_NULL_RANK = 0


def _array_items(field_value) -> list:
    """Returns the items that $unwind makes of one field value.

    Args:
        field_value: Value of the field, or None when the field is missing.

    Returns:
        The list itself, an empty list for None, or a one-item list for a single value.
    """
    if isinstance(field_value, list):
        return field_value
    return [] if field_value is None else [field_value]


def unwound_values(documents: list[dict], array_field: str) -> list:
    """Lists the items of array_field across the documents, as $unwind does.

    Args:
        documents: Documents found by a repository.
        array_field: Field that holds a list (or a single value) in each document.

    Returns:
        Every item, document by document and in list order.
    """
    return [array_item for document in documents for array_item in _array_items(document.get(array_field))]


def counts_largest_first(grouped_values: Iterable) -> list[tuple[object, int]]:
    """Counts equal values, largest group first, as $group with $sum: 1 and a descending $sort.

    Args:
        grouped_values: One value per counted item; None stands for a missing value.

    Returns:
        List of (value, count) pairs; equal counts keep the order of first appearance.
    """
    return sorted(Counter(grouped_values).items(), key=lambda value_and_count: value_and_count[1], reverse=True)


def is_truthy(field_value) -> bool:
    """Tells whether $cond would take field_value as true.

    Args:
        field_value: Value of a document field, or None when the field is missing.

    Returns:
        False for None, False and any number equal to 0; True for everything else, "" included.
    """
    return field_value is not None and field_value is not False and not (
        isinstance(field_value, (int, float)) and field_value == 0)


def bson_order_key(field_value) -> tuple:
    """Sort key that puts mixed values in the BSON order that $sort uses.

    Args:
        field_value: Grouped value: None, a number, a string, a dict, a list or a boolean.

    Returns:
        Tuple (type rank, comparable value): null first, then numbers, strings, objects, arrays and booleans.
    """
    if field_value is None:
        return _NULL_RANK, 0
    if isinstance(field_value, bool):
        return _BOOLEAN_RANK, field_value
    if isinstance(field_value, (int, float)):
        return _NUMBER_RANK, field_value
    if isinstance(field_value, str):
        return _STRING_RANK, field_value
    if isinstance(field_value, dict):
        return _OBJECT_RANK, str(field_value)
    if isinstance(field_value, list):
        return _ARRAY_RANK, str(field_value)
    return _OTHER_RANK, str(field_value)
