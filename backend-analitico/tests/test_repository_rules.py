"""
Layer and naming rules of the application code.

- Repositories only read: MongoDB repositories only call find() (no aggregate(), $group, $sum,
  $unwind or count_documents) and SQL Server queries hold no aggregation, arithmetic or CASE
  (SUM, AVG, COUNT, DATEDIFF, GROUP BY, CASE). Groups, counts, percentages, delays, days late and
  effective statuses live in the services.
- Status values are named once: each status text of the SQL Server tables is written only in
  app/models/enums.py, and every other module imports its constant.
- Business numbers are named: inside a function the only numbers written are 0 and 1; thresholds,
  horizons, scales, decimals and timeouts come from app/config/defaults.py, the settings or a module constant.
"""
import ast
import re
import unittest
from pathlib import Path

from tests.support import application_files, project_location

PROJECT_ROOT = Path(__file__).resolve().parent.parent
REPOSITORIES = PROJECT_ROOT / "app" / "repositories"
STATUS_TEXTS = {"PAID", "PENDING", "CANCELLED", "DELIVERED", "ON_THE_WAY"}
STATUS_MODULE = "app/models/enums.py"
CHECKED_LAYERS = ("config", "models", "repositories", "routes", "services", "utils")
UNNAMED_NUMBERS_ALLOWED = {0, 1}

QUERY_CALCULATION = re.compile(
    r"\b(SUM|AVG|COUNT|DATEDIFF)\s*\(|\bGROUP\s+BY\b|\bCASE\s+WHEN\b|\.aggregate\(|\bcount_documents\b"
    r"|\$(group|sum|unwind|subtract|divide|multiply|add|avg|cond)\b",
)


def _python_files(folder: Path) -> list[Path]:
    """Returns the Python files of a folder and its subfolders, sorted."""
    return sorted(folder.rglob("*.py"))


def _status_text_locations(source_file: Path) -> list[str]:
    """Returns 'file:line' for every string constant of source_file that is exactly a status text."""
    location = source_file.relative_to(PROJECT_ROOT).as_posix()
    tree = ast.parse(source_file.read_text(encoding="utf-8"))
    return [f"{location}:{node.lineno} {node.value}" for node in ast.walk(tree)
            if isinstance(node, ast.Constant) and node.value in STATUS_TEXTS]


def _unnamed_numbers(source_file: Path) -> list[str]:
    """Returns 'file:line value' for every number other than 0 and 1 written inside a function of source_file."""
    tree = ast.parse(source_file.read_text(encoding="utf-8"))
    function_nodes = [node for node in ast.walk(tree) if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef))]
    numbers = {(node.lineno, node.value) for function_node in function_nodes for node in ast.walk(function_node)
               if isinstance(node, ast.Constant) and type(node.value) in (int, float)
               and node.value not in UNNAMED_NUMBERS_ALLOWED}
    return [f"{project_location(source_file)}:{line} {number}" for line, number in sorted(numbers)]


class TestRepositoriesOnlyQuery(unittest.TestCase):
    """The repositories return rows or documents; the services group, count and calculate."""

    def test_repository_queries_hold_no_aggregation_or_arithmetic(self):
        calculations = [
            f"{source_file.relative_to(PROJECT_ROOT).as_posix()}: {match.group(0)}"
            for source_file in _python_files(REPOSITORIES)
            for match in QUERY_CALCULATION.finditer(source_file.read_text(encoding="utf-8"))
        ]
        self.assertEqual(calculations, [])


class TestStatusValuesAreNamedOnce(unittest.TestCase):
    """PAID, PENDING, CANCELLED, DELIVERED and ON_THE_WAY are written once, in app/models/enums.py."""

    def test_status_texts_appear_only_in_the_enums_module(self):
        status_files = [source_file for layer in CHECKED_LAYERS
                        for source_file in _python_files(PROJECT_ROOT / "app" / layer)]
        locations = [location for source_file in status_files for location in _status_text_locations(source_file)]
        self.assertEqual(sorted(location.split()[-1] for location in locations), sorted(STATUS_TEXTS))
        self.assertTrue(all(location.startswith(STATUS_MODULE) for location in locations), locations)


class TestBusinessNumbersAreNamed(unittest.TestCase):
    """Functions use named constants for every number with a business meaning."""

    def test_functions_write_no_number_other_than_0_and_1(self):
        unnamed_numbers = [location for source_file in application_files()
                           for location in _unnamed_numbers(source_file)]
        self.assertEqual(unnamed_numbers, [])


if __name__ == "__main__":
    unittest.main()
