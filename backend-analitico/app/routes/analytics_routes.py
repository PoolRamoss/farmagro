"""
Analytics blueprint — Flask.
Registers all module sub-blueprints under /api/v1/analytics.

  /api/v1/analytics/persons/*    → MongoDB Atlas (5 indicators)
  /api/v1/analytics/products/*   → MongoDB Atlas (6 indicators)
  /api/v1/analytics/suppliers/*  → MongoDB Atlas (6 indicators)
  /api/v1/analytics/sales/*      → SQL Server    (5 indicators)
  /api/v1/analytics/purchases/*  → SQL Server    (4 indicators)
  /api/v1/analytics/deliveries/* → SQL Server    (7 indicators)
"""
from flask import Blueprint

from app.routes.persons_routes    import persons_bp
from app.routes.products_routes   import products_bp
from app.routes.suppliers_routes  import suppliers_bp
from app.routes.sales_routes      import sales_bp
from app.routes.purchases_routes  import purchases_bp
from app.routes.deliveries_routes import deliveries_bp

analytics_bp = Blueprint("analytics", __name__, url_prefix="/api/v1/analytics")

analytics_bp.register_blueprint(persons_bp)
analytics_bp.register_blueprint(products_bp)
analytics_bp.register_blueprint(suppliers_bp)
analytics_bp.register_blueprint(sales_bp)
analytics_bp.register_blueprint(purchases_bp)
analytics_bp.register_blueprint(deliveries_bp)
