"""
Database connections: the MongoDB Atlas client and the SQL Server connection, with their close functions.
"""
from app.database.mongodb import get_client, close_connection as close_mongo
from app.database.sqlserver import get_connection, close_connection as close_sqlserver
