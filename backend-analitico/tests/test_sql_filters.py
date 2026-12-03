"""
Tests for the SQL text helpers shared by the SQL Server repositories.
They only build SQL text and parameters, so no database connection is required.
"""
import unittest

from app.repositories.sqlserver.sql_filters import filtered_select, select_all_columns


class TestSelectAllColumns(unittest.TestCase):
    """select_all_columns reads every column of a table, plus the computed ones it is given."""

    def test_reads_every_column(self):
        self.assertEqual(select_all_columns("SALES"), "SELECT * FROM SALES")

    def test_adds_the_computed_columns_after_every_column(self):
        self.assertEqual(select_all_columns("PURCHASES", "total * 2 AS doubled"),
                         "SELECT *, total * 2 AS doubled FROM PURCHASES")


class TestFilteredSelect(unittest.TestCase):
    """filtered_select adds only the filters that are set, in order, as parameters."""

    def test_keeps_the_set_filters_in_order(self):
        sql, filter_values = filtered_select("SELECT status FROM SALES", [
            ("status = %s", "PAID"),
            ("channel = %s", None),
            ("payment_method = %s", "Cash"),
        ])
        self.assertEqual(sql, "SELECT status FROM SALES WHERE status = %s AND payment_method = %s")
        self.assertEqual(filter_values, ("PAID", "Cash"))

    def test_without_filters_adds_no_where_clause_nor_parameters(self):
        sql, filter_values = filtered_select("SELECT status FROM SALES", [("status = %s", None)])
        self.assertEqual(sql.strip(), "SELECT status FROM SALES")
        self.assertEqual(filter_values, ())


if __name__ == "__main__":
    unittest.main()
