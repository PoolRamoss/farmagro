"""Domain enumerations and status values for the FarmAgro analytics backend.

Every business value that the code compares with is named here once:
- ACTIVE_STATUS / INACTIVE_STATUS: the MongoDB "status" field of an active or inactive person,
  supplier, product or lot; CLIENT_ROLE: the "role" field of a client.
- STATUS_PAID, STATUS_PENDING, STATUS_CANCELLED: the status column of SALES and PURCHASES;
  DELIVERIES uses STATUS_PENDING, STATUS_ON_THE_WAY, STATUS_DELIVERED and STATUS_CANCELLED.
- STATUS_FILTER_*: the values of the "status" query filter of the persons and suppliers indicators.
- FLAG_TRUE / FLAG_FALSE: the text of a true or false flag in a query parameter or variable.
"""
from enum import Enum


class LotTrafficLight(Enum):
    """FEFO traffic-light classification for expiring lots.

    Attributes:
        RED: The lot has expired or expires today.
        ORANGE: The lot expires within LOT_ORANGE_MAX_DAYS_LEFT days (app.config.defaults).
        YELLOW: The lot expires later, but within the requested horizon.
    """

    RED    = "red"
    ORANGE = "orange"
    YELLOW = "yellow"


ACTIVE_STATUS   = True
INACTIVE_STATUS = not ACTIVE_STATUS
CLIENT_ROLE     = "CLIENT"

STATUS_PAID       = "PAID"
STATUS_PENDING    = "PENDING"
STATUS_CANCELLED  = "CANCELLED"
STATUS_DELIVERED  = "DELIVERED"
STATUS_ON_THE_WAY = "ON_THE_WAY"

STATUS_FILTER_ACTIVE   = "active"
STATUS_FILTER_INACTIVE = "inactive"
STATUS_FILTER_ALL      = "all"

FLAG_TRUE  = "true"
FLAG_FALSE = "false"
