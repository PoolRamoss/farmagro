"""
Percentages of count rows for the distribution indicators.

Each percentage is rounded to PERCENTAGE_DECIMALS and is 0.0 when the reference total is not positive.
"""
from app.config.defaults import PERCENT_SCALE, PERCENTAGE_DECIMALS


def calc_percentage(part_count: int, total_count: int) -> float:
    """Calculates the percentage that a part represents of a total.

    Args:
        part_count: Count of the part.
        total_count: Reference total.

    Returns:
        Percentage rounded to 2 decimals, or 0.0 when total_count is 0 or less.
    """
    return round(part_count / total_count * PERCENT_SCALE, PERCENTAGE_DECIMALS) if total_count > 0 else 0.0


def rows_with_percentages(count_rows: list[dict], count_key: str = "total",
                          reference_total: int | None = None) -> list[dict]:
    """Copies each count row and adds its percentage of the total.

    Args:
        count_rows: Count rows, each with count_key.
        count_key: Name of the count field.
        reference_total: Total that the percentages refer to; None uses the sum of count_key.

    Returns:
        One dict per row with its own keys and 'percentage' at the end.
    """
    if reference_total is None:
        reference_total = sum(count_row[count_key] for count_row in count_rows)
    return [
        {**count_row, "percentage": calc_percentage(int(count_row[count_key]), reference_total)}
        for count_row in count_rows
    ]


def add_percentages(count_rows: list[dict], count_key: str = "total") -> tuple[int, list[dict]]:
    """Adds to each count row its percentage of the summed count.

    Args:
        count_rows: Count rows, each with count_key.
        count_key: Name of the count field.

    Returns:
        Tuple (total, rows). total is the sum of count_key; each row keeps its own keys and
        gains 'percentage' at the end.
    """
    count_total = sum(count_row[count_key] for count_row in count_rows)
    return count_total, rows_with_percentages(count_rows, count_key, count_total)


def build_distribution(count_rows: list[dict], label_key: str, count_key: str = "total",
                       reference_total: int | None = None) -> tuple[int, list[dict]]:
    """Builds distribution rows with only the label, the count as an integer and its percentage.

    Args:
        count_rows: Count rows, each with label_key and count_key.
        label_key: Name of the field that identifies each group.
        count_key: Name of the count field.
        reference_total: Total that the percentages refer to; None uses the sum of count_key.

    Returns:
        Tuple (total, distribution): the total used and one dict per row with label_key,
        count_key and percentage, in this order.
    """
    if reference_total is None:
        reference_total = sum(count_row[count_key] for count_row in count_rows)
    distribution = [
        {label_key: count_row[label_key], count_key: int(count_row[count_key]),
         "percentage": calc_percentage(int(count_row[count_key]), reference_total)}
        for count_row in count_rows
    ]
    return reference_total, distribution
