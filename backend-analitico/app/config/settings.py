"""
Service settings read from the environment (and from a local .env file when there is one).

The values are read once, when this module is first imported, into the shared settings object.
An SQLSERVER_PORT or APP_PORT that is not an integer stops that import with ValueError.
"""
import os

from dotenv import load_dotenv


load_dotenv()


class Settings:
    """Service configuration, read from environment variables once at import time.

    Attributes:
        MONGODB_URI: MongoDB connection string; required, empty when the variable is missing.
        MONGODB_DATABASE: Name of the MongoDB database.
        SQLSERVER_HOST: SQL Server host name.
        SQLSERVER_PORT: SQL Server port.
        SQLSERVER_DATABASE: Name of the SQL Server database.
        SQLSERVER_USER: SQL Server login.
        SQLSERVER_PASSWORD: SQL Server password; required, empty when the variable is missing.
        APP_NAME: Application name shown by the root route.
        APP_VERSION: Application version shown by the root route.
        APP_PORT: Port of the development server.
    """

    MONGODB_URI: str        = os.getenv("MONGODB_URI", "")
    MONGODB_DATABASE: str   = os.getenv("MONGODB_DATABASE", "farmagro_s4")

    SQLSERVER_HOST: str     = os.getenv("SQLSERVER_HOST", "localhost")
    SQLSERVER_PORT: int     = int(os.getenv("SQLSERVER_PORT", "1433"))
    SQLSERVER_DATABASE: str = os.getenv("SQLSERVER_DATABASE", "FARMAGRO_SA")
    SQLSERVER_USER: str     = os.getenv("SQLSERVER_USER", "sa")
    SQLSERVER_PASSWORD: str = os.getenv("SQLSERVER_PASSWORD", "")

    APP_NAME: str    = os.getenv("APP_NAME", "FarmAgro Backend Analítico")
    APP_VERSION: str = os.getenv("APP_VERSION", "2.0.0")
    APP_PORT: int    = int(os.getenv("APP_PORT", "8000"))


settings = Settings()
