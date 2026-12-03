"""
Tests for the specific errors that app.database.sqlserver raises.

pymssql is replaced by fakes, so no SQL Server is needed: a connection that cannot be opened
raises DatabaseConnectionError and a failed query raises DatabaseQueryError, both with the
driver error kept as __cause__ and without the SQL text in the message.
"""
import unittest
from unittest.mock import MagicMock, patch

import pymssql

from app.config.settings import settings
from app.database import sqlserver
from app.database.errors import DatabaseConnectionError, DatabaseQueryError, DataSourceError

TEST_PASSWORD = "unit-test-only"


def _connection_with_failing_query(driver_error: Exception) -> MagicMock:
    """Builds a fake pymssql connection whose cursor raises driver_error on execute."""
    failing_cursor = MagicMock()
    failing_cursor.__enter__.return_value.execute.side_effect = driver_error
    fake_connection = MagicMock()
    fake_connection.cursor.return_value = failing_cursor
    return fake_connection


class TestSqlServerErrors(unittest.TestCase):
    """Driver failures become DatabaseConnectionError or DatabaseQueryError, never a bare RuntimeError."""

    def setUp(self):
        """Starts every test without a cached connection."""
        connection_patch = patch.object(sqlserver, "_connection", None)
        connection_patch.start()
        self.addCleanup(connection_patch.stop)

    def test_driver_connection_failure_raises_database_connection_error(self):
        driver_error = pymssql.OperationalError("login timeout")
        with patch.object(settings, "SQLSERVER_PASSWORD", TEST_PASSWORD), \
             patch.object(sqlserver.pymssql, "connect", side_effect=driver_error):
            with self.assertRaises(DatabaseConnectionError) as raised:
                sqlserver.get_connection()
        self.assertIs(raised.exception.__cause__, driver_error)
        self.assertIn("Could not connect to SQL Server", str(raised.exception))

    def test_missing_password_raises_database_connection_error(self):
        with patch.object(settings, "SQLSERVER_PASSWORD", ""), \
             patch.object(sqlserver.pymssql, "connect") as connect_mock:
            with self.assertRaises(DatabaseConnectionError):
                sqlserver.get_connection()
        connect_mock.assert_not_called()

    def test_failed_query_raises_database_query_error_without_the_sql(self):
        driver_error = pymssql.ProgrammingError("Invalid object name 'SALES'")
        with patch.object(sqlserver, "get_connection", return_value=_connection_with_failing_query(driver_error)):
            with self.assertRaises(DatabaseQueryError) as raised:
                sqlserver.query_to_list("SELECT * FROM SALES")
        self.assertIs(raised.exception.__cause__, driver_error)
        self.assertEqual(str(raised.exception), "SQL Server query failed")

    def test_both_errors_are_data_source_errors(self):
        self.assertTrue(issubclass(DatabaseConnectionError, DataSourceError))
        self.assertTrue(issubclass(DatabaseQueryError, DataSourceError))


if __name__ == "__main__":
    unittest.main()
