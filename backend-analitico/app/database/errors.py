"""
Database errors of the analytics backend.

DataSourceError is the base of every failure to read from a database, and service_response
(app.utils.route_helpers) answers only these errors with the 500 "Service error: ..." body:
DatabaseConnectionError when the connection cannot be opened and DatabaseQueryError when a query
fails on an open connection. Any other exception is a programming error and reaches the generic
500 handler of app.routes.error_handlers. The classes extend RuntimeError, so code that already
catches RuntimeError keeps working.
"""


class DataSourceError(RuntimeError):
    """A database could not answer a query; base of the connection and query errors."""


class DatabaseConnectionError(DataSourceError):
    """The connection to the database could not be opened (driver error kept as __cause__)."""


class DatabaseQueryError(DataSourceError):
    """A query failed after the connection was opened (driver error kept as __cause__)."""
