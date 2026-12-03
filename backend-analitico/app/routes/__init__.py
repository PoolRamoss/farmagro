"""
HTTP routes of the analytics backend: one blueprint per domain, grouped by analytics_routes.

A route only reads and validates its query parameters and calls one service: it runs no database
query and holds no calculation (tests/test_layer_rules.py).
"""
