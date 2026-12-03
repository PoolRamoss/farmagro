"""
Error handling rules of the application code (app/ and gunicorn.conf.py), read with the ast module.

- Errors are caught by their specific class: no bare except and no except Exception or BaseException,
  so an unexpected error reaches the generic 500 handler of app/routes/error_handlers.py.
- No except block is empty or only prints: each one logs, converts, answers or returns a value.
- Errors are raised with a specific class and a useful message: never a bare Exception or BaseException.

app/database/errors.py defines the errors of the data sources (DatabaseConnectionError,
DatabaseQueryError); tests/test_sqlserver_errors.py and tests/test_route_handlers.py check their messages.
"""
import ast
import unittest

from tests.support import application_files, project_location

GENERIC_EXCEPTIONS = {"Exception", "BaseException"}
SILENT_STATEMENTS = (ast.Pass, ast.Continue)


def _nodes_of(node_type: type) -> list[tuple[str, ast.AST]]:
    """Returns ('file:line', node) for every node of node_type in the application files."""
    found_nodes = []
    for source_file in application_files():
        location = project_location(source_file)
        found_nodes.extend((f"{location}:{node.lineno}", node)
                           for node in ast.walk(ast.parse(source_file.read_text(encoding="utf-8")))
                           if isinstance(node, node_type))
    return found_nodes


def _class_names(exception_expression: ast.expr | None) -> list[str]:
    """Returns the class names that an except clause or raise statement names (several for a tuple)."""
    if exception_expression is None:
        return []
    if isinstance(exception_expression, ast.Call):
        return _class_names(exception_expression.func)
    if isinstance(exception_expression, ast.Tuple):
        return [class_name for element in exception_expression.elts for class_name in _class_names(element)]
    return [getattr(exception_expression, "id", getattr(exception_expression, "attr", ""))]


def _is_silent(statement: ast.stmt) -> bool:
    """Tells whether a statement of an except block does nothing with the error: pass, continue, ... or print()."""
    if isinstance(statement, SILENT_STATEMENTS):
        return True
    if not isinstance(statement, ast.Expr):
        return False
    is_print = isinstance(statement.value, ast.Call) and getattr(statement.value.func, "id", None) == "print"
    return is_print or isinstance(statement.value, ast.Constant)


def _only_silences_or_prints(handler: ast.ExceptHandler) -> bool:
    """Tells whether every statement of an except block is silent."""
    return all(_is_silent(statement) for statement in handler.body)


class TestErrorHandlingRules(unittest.TestCase):
    """Errors are caught and raised by their specific class and never silenced."""

    def test_every_except_names_a_specific_exception_class(self):
        handlers = _nodes_of(ast.ExceptHandler)
        self.assertTrue(handlers)
        broad = [f"{location} {ast.unparse(handler.type) if handler.type else 'bare except'}"
                 for location, handler in handlers
                 if handler.type is None or GENERIC_EXCEPTIONS.intersection(_class_names(handler.type))]
        self.assertEqual(broad, [])

    def test_no_except_block_is_empty_or_only_prints(self):
        silent = [location for location, handler in _nodes_of(ast.ExceptHandler) if _only_silences_or_prints(handler)]
        self.assertEqual(silent, [])

    def test_no_generic_exception_is_raised(self):
        generic = [location for location, raise_node in _nodes_of(ast.Raise)
                   if GENERIC_EXCEPTIONS.intersection(_class_names(raise_node.exc))]
        self.assertEqual(generic, [])


if __name__ == "__main__":
    unittest.main()
