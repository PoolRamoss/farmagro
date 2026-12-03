"""
Shared helpers of the test modules: the Flask test clients of the route tests and the file lists of
the code rule tests.

client_in_testing_mode puts the new application in testing mode, so an unhandled exception reaches the
test unless propagate_exceptions is False; production_client keeps the production settings, so
unhandled exceptions are answered by the generic 500 handler. application_files and project_files
list the Python files that the naming, docstring, comment and error handling rules read, and
parameter_names reads a signature for the parameter limit and the Args section rule.
"""
import ast
from pathlib import Path

from app.main import create_app

PROJECT_ROOT = Path(__file__).resolve().parent.parent
UNBOUND_PARAMETERS = {"self", "cls"}


def application_files() -> list[Path]:
    """Returns the Python files of the application: app/ with its subpackages, and gunicorn.conf.py.

    Returns:
        The files of app/ sorted by path, followed by gunicorn.conf.py.
    """
    return sorted((PROJECT_ROOT / "app").rglob("*.py")) + [PROJECT_ROOT / "gunicorn.conf.py"]


def project_files() -> list[Path]:
    """Returns the application files and the test modules.

    Returns:
        application_files() followed by the Python files of tests/, sorted by name.
    """
    return application_files() + sorted((PROJECT_ROOT / "tests").glob("*.py"))


def parameter_names(function_node: ast.FunctionDef) -> list[str]:
    """Returns the parameter names of a function, *args and **kwargs included, self and cls left out.

    Args:
        function_node: The ast node of the function or method.

    Returns:
        The names in signature order.
    """
    arguments = function_node.args
    every_argument = arguments.posonlyargs + arguments.args + arguments.kwonlyargs + [
        variadic for variadic in (arguments.vararg, arguments.kwarg) if variadic]
    return [argument.arg for argument in every_argument if argument.arg not in UNBOUND_PARAMETERS]


def project_location(source_file: Path) -> str:
    """Returns the path of source_file relative to the project root, with forward slashes.

    Args:
        source_file: A file inside the project.

    Returns:
        The relative path, e.g. "app/main.py".
    """
    return source_file.relative_to(PROJECT_ROOT).as_posix()


def client_in_testing_mode(propagate_exceptions: bool = True):
    """Returns a test client of a new application in testing mode.

    Args:
        propagate_exceptions: True lets an unhandled exception reach the test; False answers it with
            the generic 500, as production does.

    Returns:
        FlaskClient of the new application.
    """
    app = create_app()
    app.config["TESTING"] = True
    app.config["PROPAGATE_EXCEPTIONS"] = propagate_exceptions
    return app.test_client()


def production_client():
    """Returns a test client of a new application with the production settings.

    Returns:
        FlaskClient whose unhandled exceptions are answered by the generic 500 handler.
    """
    return create_app().test_client()
