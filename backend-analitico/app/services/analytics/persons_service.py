"""
Persons analytics service — business logic for the persons domain.
Source: MongoDB Atlas (collection: person).
"""
import math

import pandas as pd

from app.config.defaults import PERSONS_RECENT_DAYS_DEFAULT
from app.models.enums import (
    ACTIVE_STATUS,
    CLIENT_ROLE,
    STATUS_FILTER_ACTIVE,
    STATUS_FILTER_ALL,
    STATUS_FILTER_INACTIVE,
)
from app.utils.counts import count_by_column, group_and_count
from app.utils.frames import documents_to_frame, has_columns, registered_since
from app.utils.percentages import build_distribution, calc_percentage
from app.utils.summaries import registration_summary
from app.repositories.person_repository import find_all_persons


def _persons_frame() -> pd.DataFrame:
    """Loads every person document into a DataFrame.

    Returns:
        One row per person, or an empty DataFrame when the collection has none.
    """
    return documents_to_frame(find_all_persons())


def get_total_persons() -> int:
    """Counts the person documents.

    Returns:
        Number of documents in the person collection.
    """
    return len(find_all_persons())


def _clients_frame() -> pd.DataFrame:
    """Loads the persons whose role is CLIENT_ROLE.

    Returns:
        One row per client, or an empty DataFrame when there are none or no person has a role.
    """
    persons_frame = _persons_frame()
    if not has_columns(persons_frame, "role"):
        return pd.DataFrame()
    return persons_frame[persons_frame["role"] == CLIENT_ROLE].copy()


def get_doc_type_counts() -> list[dict]:
    """Counts persons by document type, a missing type as UNKNOWN, largest group first.

    Returns:
        List of dicts with keys: doc_type, total.
    """
    persons_frame = _persons_frame()
    return count_by_column(persons_frame, "doc_type")


def get_client_active_counts() -> dict:
    """Counts active and inactive clients (role CLIENT); a missing status counts as inactive.

    Returns:
        Dict with keys: active, inactive.
    """
    clients_frame = _clients_frame()
    if not has_columns(clients_frame, "status"):
        return {"active": 0, "inactive": 0}
    return {"active": int((clients_frame["status"] == ACTIVE_STATUS).sum()),
            "inactive": int((clients_frame["status"] != ACTIVE_STATUS).sum())}


def _customer_ubigeo(person: dict):
    """Returns the ubigeo_id of the person's 'customer' subdocument.

    Args:
        person: Person document as a dict.

    Returns:
        The ubigeo_id, or None when the person has no customer subdocument.
    """
    customer = person.get("customer")
    return customer.get("ubigeo_id") if isinstance(customer, dict) else None


def _ubigeo_or_none(ubigeo):
    """Converts a grouped ubigeo to int, keeping a missing one as None.

    Args:
        ubigeo: Ubigeo value from the grouped frame (a number, None or NaN).

    Returns:
        The ubigeo as int, or None when it is None or NaN.
    """
    return None if (ubigeo is None or (isinstance(ubigeo, float) and math.isnan(ubigeo))) else int(ubigeo)


def get_clients_by_ubigeo() -> list[dict]:
    """Counts clients (role CLIENT) by the ubigeo of their customer subdocument.

    Returns:
        List of dicts with keys: ubigeo_id, total_clients. Largest group first.
    """
    clients_frame = _clients_frame()
    if clients_frame.empty:
        return []
    clients_frame["ubigeo_id"] = clients_frame.apply(lambda client_row: _customer_ubigeo(client_row.to_dict()), axis=1)
    ubigeo_counts = (
        clients_frame.groupby("ubigeo_id", dropna=False)
        .size()
        .reset_index(name="total_clients")
        .sort_values("total_clients", ascending=False)
    )
    ubigeo_counts["ubigeo_id"] = ubigeo_counts["ubigeo_id"].apply(_ubigeo_or_none)
    return ubigeo_counts.to_dict(orient="records")


def get_role_counts(status: str = STATUS_FILTER_ALL) -> list[dict]:
    """Counts persons by role, a missing role as UNKNOWN, with an optional status filter.

    Args:
        status: 'active' (status True), 'inactive' (anything else) or 'all'.

    Returns:
        List of dicts with keys: role, total. Largest group first.
    """
    persons_frame = _persons_frame()
    if not has_columns(persons_frame, "role"):
        return []
    if status == STATUS_FILTER_ACTIVE and "status" in persons_frame.columns:
        persons_frame = persons_frame[persons_frame["status"] == ACTIVE_STATUS]
    elif status == STATUS_FILTER_INACTIVE and "status" in persons_frame.columns:
        persons_frame = persons_frame[persons_frame["status"] != ACTIVE_STATUS]
    if persons_frame.empty:
        return []
    return group_and_count(persons_frame, "role").to_dict(orient="records")


def get_recent_persons(days: int = PERSONS_RECENT_DAYS_DEFAULT) -> dict:
    """Counts the persons registered in the last N days, by role.

    Args:
        days: Look-back window in days.

    Returns:
        Dict with keys: days, total_registered, by_role (role, total; largest group first).
    """
    recently_registered = registered_since(_persons_frame(), days)
    by_role = ([] if recently_registered.empty
               else group_and_count(recently_registered, "role").to_dict(orient="records"))
    return {**registration_summary(days, recently_registered), "by_role": by_role}


def get_doc_type_distribution() -> dict:
    """Returns person distribution by document type with percentages.

    Returns:
        Dict with total_persons and distribution list (doc_type, total, percentage).
    """
    total_persons, distribution = build_distribution(get_doc_type_counts(), "doc_type",
                                                     reference_total=get_total_persons())
    return {"total_persons": total_persons, "distribution": distribution}


def get_client_retention() -> dict:
    """Returns client retention and churn rates.

    Returns:
        Dict with total_clients, active, inactive, retention_rate, churn_rate.
    """
    client_counts = get_client_active_counts()
    total_clients = client_counts["active"] + client_counts["inactive"]
    return {
        "total_clients":  total_clients,
        "active_clients": client_counts["active"],
        "inactive_clients": client_counts["inactive"],
        "retention_rate": calc_percentage(client_counts["active"],   total_clients),
        "churn_rate":     calc_percentage(client_counts["inactive"], total_clients),
    }


def get_client_ubigeo_distribution() -> dict:
    """Returns geographic client distribution by ubigeo code with percentages.

    Returns:
        Dict with counts for clients with/without ubigeo and distribution list.
    """
    ubigeo_counts = get_clients_by_ubigeo()
    with_geo      = [ubigeo_count for ubigeo_count in ubigeo_counts if ubigeo_count["ubigeo_id"] is not None]
    without_geo   = [ubigeo_count for ubigeo_count in ubigeo_counts if ubigeo_count["ubigeo_id"] is None]
    total_geo, distribution = build_distribution(with_geo, "ubigeo_id", "total_clients")
    return {
        "clients_with_ubigeo":    total_geo,
        "clients_without_ubigeo": sum(ubigeo_count["total_clients"] for ubigeo_count in without_geo),
        "distribution":           distribution,
    }


def get_role_distribution(status: str = STATUS_FILTER_ALL) -> dict:
    """Returns person distribution by role with percentages and status filter.

    Args:
        status: 'active', 'inactive', or 'all'.

    Returns:
        Dict with total_persons, filters and distribution list (role, total, percentage).
    """
    total_persons = get_total_persons()
    filtered_total, distribution = build_distribution(get_role_counts(status=status), "role")
    return {
        "total_persons":   total_persons,
        "filtered_total":  filtered_total,
        "filters":         {"status": status},
        "distribution":    distribution,
    }


def get_recent_registrations(days: int = PERSONS_RECENT_DAYS_DEFAULT) -> dict:
    """Returns recently registered persons broken down by role.

    Args:
        days: Number of days to look back.

    Returns:
        Dict with days, total_registered, by_role list.
    """
    recent_persons = get_recent_persons(days)
    return {
        "days":             recent_persons["days"],
        "total_registered": recent_persons["total_registered"],
        "by_role":          [{"role": role_count["role"], "total": int(role_count["total"])}
                             for role_count in recent_persons["by_role"]],
    }
