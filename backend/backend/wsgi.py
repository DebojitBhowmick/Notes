"""
WSGI config for backend project.

It exposes the WSGI callable as a module-level variable named ``application``.

For more information on this file, see
https://docs.djangoproject.com/en/6.1/howto/deployment/wsgi/
"""

import json
import os
import threading
import traceback

from django.core.wsgi import get_wsgi_application

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'backend.settings')

from backend.settings import get_database_url

_django_app = get_wsgi_application()
_init_lock = threading.Lock()
_db_ready = False


def _json_error(start_response, status, detail):
    body = json.dumps({"detail": detail}).encode("utf-8")
    start_response(
        status,
        [
            ("Content-Type", "application/json"),
            ("Content-Length", str(len(body))),
        ],
    )
    return [body]


def _ensure_database_ready():
    """Run initial migrations on Vercel cold start if Postgres is configured."""
    global _db_ready
    if _db_ready or not os.getenv("VERCEL"):
        return None
    if not get_database_url():
        db_keys = sorted(
            k for k in os.environ
            if any(tok in k.upper() for tok in ("DATABASE", "POSTGRES", "NEON", "PGHOST", "PGUSER"))
        )
        env_name = os.getenv("VERCEL_ENV", "unknown")
        keys_info = ", ".join(db_keys) if db_keys else "none"
        return (
            "503 Service Unavailable",
            f"Database is not configured in Vercel ({env_name}; detected keys: {keys_info}). "
            "Connect Neon Postgres to this project in Vercel Storage (Production & Preview) and redeploy.",
        )

    with _init_lock:
        if _db_ready:
            return None
        from django.core.management import call_command
        from django.db import connection
        from django.db.migrations.executor import MigrationExecutor

        executor = MigrationExecutor(connection)
        targets = executor.loader.graph.leaf_nodes()
        if executor.migration_plan(targets):
            call_command("migrate", interactive=False, verbosity=0)
        _db_ready = True
    return None


def application(environ, start_response):
    try:
        error = _ensure_database_ready()
        if error is not None:
            status, detail = error
            return _json_error(start_response, status, detail)
    except Exception as exc:
        traceback.print_exc()
        return _json_error(
            start_response,
            "500 Internal Server Error",
            f"Database setup error: {exc}",
        )
    return _django_app(environ, start_response)
