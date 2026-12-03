"""
Gunicorn settings for the analytics backend.

Prometheus runs in multiprocess mode (PROMETHEUS_MULTIPROC_DIR): every worker writes its counters
to files in that directory, /metrics aggregates them, and stale files are removed here.
"""
import glob
import os

from prometheus_client import multiprocess

bind = "0.0.0.0:8000"
workers = int(os.getenv("GUNICORN_WORKERS", "2"))
timeout = 120

_MULTIPROC_DIR = os.getenv("PROMETHEUS_MULTIPROC_DIR")


def on_starting(arbiter):
    """Empties the multiprocess directory so counters from a previous run do not leak in.

    Args:
        arbiter: Gunicorn master process (Arbiter) passed to the hook; not needed here.
    """
    if not _MULTIPROC_DIR:
        return
    os.makedirs(_MULTIPROC_DIR, exist_ok=True)
    for metrics_file in glob.glob(os.path.join(_MULTIPROC_DIR, "*.db")):
        os.remove(metrics_file)


def child_exit(arbiter, worker):
    """Marks the exited worker's gauges as dead (counters keep their totals).

    Args:
        arbiter: Gunicorn master process (Arbiter) passed to the hook; not needed here.
        worker: Worker that exited; its pid identifies its metric files.
    """
    if _MULTIPROC_DIR:
        multiprocess.mark_process_dead(worker.pid)
