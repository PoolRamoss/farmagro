"""
SQL Server connection via pymssql (synchronous).
Tables: SALES, SALE_DETAILS, PURCHASES, PURCHASE_DETAILS, DELIVERIES, UBIGEO

Driver failures leave this module as specific errors (app.database.errors), with the pymssql
error kept as __cause__: DatabaseConnectionError when the connection cannot be opened and
DatabaseQueryError when a query fails. service_response answers both with a 500 "Service error".
"""
import logging
import pymssql
from app.config.settings import settings
from app.database.errors import DatabaseConnectionError, DatabaseQueryError

SQLSERVER_LOGIN_TIMEOUT_SECONDS = 10
SQLSERVER_QUERY_TIMEOUT_SECONDS = 30
SQLSERVER_PROBE_QUERY = "SELECT 1"

_connection = None
_log = logging.getLogger(__name__)


def _close_cached_connection(log_close_failure, failure_message: str) -> None:
    """Closes the cached connection and resets the singleton; a driver error is logged, not raised.

    Args:
        log_close_failure: Logger method that records a failed close, e.g. _log.debug.
        failure_message: Message of that log entry, with one %s for the driver error.
    """
    global _connection
    try:
        _connection.close()
    except pymssql.Error as close_error:
        log_close_failure(failure_message, close_error)
    _connection = None


def _close_stale_connection() -> None:
    """Closes a connection that stopped answering and resets the singleton.

    get_connection calls it when the probe query fails, so the next step opens a new connection.
    """
    _close_cached_connection(_log.debug, "Could not close stale connection cleanly: %s")


def _probe_connection() -> bool:
    """Returns True if the existing connection responds to a lightweight query.

    Returns:
        True if connection is alive, False if it should be replaced.
    """
    try:
        _connection.cursor().execute(SQLSERVER_PROBE_QUERY)
        return True
    except pymssql.Error:
        return False


def _open_connection() -> None:
    """Opens a new pymssql connection and stores it in the singleton.

    Raises:
        DatabaseConnectionError: If SQLSERVER_PASSWORD is not set or the driver cannot connect.
    """
    global _connection
    if not settings.SQLSERVER_PASSWORD:
        raise DatabaseConnectionError("SQLSERVER_PASSWORD is not set; define it in the environment")
    try:
        _connection = pymssql.connect(
            server=settings.SQLSERVER_HOST,
            port=settings.SQLSERVER_PORT,
            user=settings.SQLSERVER_USER,
            password=settings.SQLSERVER_PASSWORD,
            database=settings.SQLSERVER_DATABASE,
            charset="UTF-8",
            login_timeout=SQLSERVER_LOGIN_TIMEOUT_SECONDS,
            timeout=SQLSERVER_QUERY_TIMEOUT_SECONDS,
        )
        _log.info(
            "SQL Server connection established (%s:%s)",
            settings.SQLSERVER_HOST,
            settings.SQLSERVER_PORT,
        )
    except pymssql.Error as driver_error:
        _connection = None
        raise DatabaseConnectionError(f"Could not connect to SQL Server: {driver_error}") from driver_error


def get_connection():
    """Returns a pymssql connection (singleton with safe reconnect on failure).

    The cached connection is probed first; a connection that no longer answers is closed and
    replaced, so every caller gets one that responds.

    Returns:
        pymssql.Connection: The shared connection of this worker process, open and answering.

    Raises:
        DatabaseConnectionError: If the connection cannot be established.
    """
    if _connection is not None and not _probe_connection():
        _log.warning("SQL Server connection lost — reconnecting.")
        _close_stale_connection()

    if _connection is None:
        _open_connection()

    return _connection


def close_connection() -> None:
    """Closes the SQL Server connection and resets the singleton."""
    if _connection is not None:
        _close_cached_connection(_log.warning, "Failed to close SQL Server connection: %s")


def query_to_list(sql: str, query_params: tuple = None) -> list[dict]:
    """Executes a SELECT query and returns a list of dicts.

    Args:
        sql: SQL query string.
        query_params: Optional tuple of bind parameters.

    Returns:
        List of dicts, one per row. Empty list if no rows returned.

    Raises:
        DatabaseConnectionError: If the connection cannot be opened.
        DatabaseQueryError: If the query fails; the message does not repeat the SQL or the driver
            text, which stay in the logged cause.
    """
    connection = get_connection()
    try:
        with connection.cursor(as_dict=True) as cursor:
            cursor.execute(sql, query_params or ())
            return cursor.fetchall()
    except pymssql.Error as driver_error:
        raise DatabaseQueryError("SQL Server query failed") from driver_error
