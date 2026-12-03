"""
SQL text helpers for the SQL Server repositories.
select_all_columns writes the full read of a table, and filtered_select adds to a query the
parameterised WHERE clause of its optional filters, so the filter values never become part of
the SQL text. Table names, columns and conditions come from the repositories, never from a request.
"""


def select_all_columns(table: str, computed_columns: str = "") -> str:
    """Writes the SELECT of every column of a table, optionally followed by computed columns.

    Args:
        table: Name of the SQL Server table.
        computed_columns: SQL of the extra columns added after *, or "" for none.

    Returns:
        The SELECT text, e.g. "SELECT * FROM SALES".
    """
    selected_columns = f"*, {computed_columns}" if computed_columns else "*"
    return f"SELECT {selected_columns} FROM {table}"


def build_where_clause(conditions: list[tuple[str, object]]) -> tuple[str, list]:
    """Builds a parameterised WHERE clause from (condition, value) pairs.

    A pair takes part only when its value is set (truthy), and the pairs keep the order
    given, so the clause and its parameters line up.

    Args:
        conditions: Pairs of (SQL condition with one %s placeholder, filter value or None).

    Returns:
        Tuple (where_clause, filter_values); ("", []) when no value is set.
    """
    set_conditions = [(condition, filter_value) for condition, filter_value in conditions if filter_value]
    if not set_conditions:
        return "", []
    condition_texts, filter_values = zip(*set_conditions)
    return "WHERE " + " AND ".join(condition_texts), list(filter_values)


def filtered_select(select_sql: str, conditions: list[tuple[str, object]]) -> tuple[str, tuple]:
    """Adds to a SELECT the parameterised WHERE clause of the filters that are set.

    Args:
        select_sql: SELECT ... FROM ... text, without a WHERE clause.
        conditions: Pairs of (SQL condition with one %s placeholder, filter value or None).

    Returns:
        Tuple (sql, filter_values) to pass to query_to_list; filter_values is () when no filter is set.
    """
    where_clause, filter_values = build_where_clause(conditions)
    return f"{select_sql} {where_clause}", tuple(filter_values)
