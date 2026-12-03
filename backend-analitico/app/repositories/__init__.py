"""
Repositories that query MongoDB and SQL Server for the analytics indicators.
MongoDB    : person_repository, product_repository, supplier_repository
SQL Server : sqlserver/sale_repository, sqlserver/purchase_repository, sqlserver/delivery_repository

Queries only: find() and SELECT return documents and rows, with no grouping, counting or arithmetic;
tests/test_repository_rules.py checks every repository module.
"""
