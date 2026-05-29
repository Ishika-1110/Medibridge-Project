import os
from flask import Flask
from flask_sqlalchemy import SQLAlchemy
from flask_jwt_extended import JWTManager
from flask_cors import CORS
from flask_migrate import Migrate
from flask_bcrypt import Bcrypt
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from flask_talisman import Talisman
from .config import config
from .utils.jwt_helpers import is_token_revoked

db = SQLAlchemy()
jwt = JWTManager()
migrate = Migrate()
bcrypt = Bcrypt()
limiter = Limiter(key_func=get_remote_address, default_limits=["5000 per day", "2000 per hour"], storage_uri="memory://")
talisman = Talisman()

def create_app(config_name='default'):
    app = Flask(__name__)
    # Accept both `/path` and `/path/` without redirecting.
    # This avoids CORS/preflight failures that can surface as generic network errors.
    app.url_map.strict_slashes = False
    app.config.from_object(config[config_name])
    config[config_name].init_app(app)

    db.init_app(app)
    jwt.init_app(app)
    limiter.init_app(app)
    cors_origins = [o.strip() for o in str(app.config["FRONTEND_URL"]).split(",") if o.strip()]

    CORS(
        app,
        resources={r"/api/*": {"origins": cors_origins}},
        methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
        allow_headers=["Content-Type", "Authorization"],
    )
    talisman.init_app(
        app,
        force_https=False,
        strict_transport_security=False,
        content_security_policy=False,
        x_content_type_options=True,
        frame_options="DENY",
        referrer_policy="strict-origin-when-cross-origin",
    )
    migrate.init_app(app, db)
    bcrypt.init_app(app)

    # Import models to ensure they are registered with SQLAlchemy
    from .models import (
        User,
        Entity,
        AuditLog,
        TokenBlocklist,
        Order,
        Medicine,
        Inventory,
        Kit,
        KitItem,
        KitInventory,
        KitStockpile,
        Delivery,
        ChatbotLog,
        ReturnRequest,
        Refund,
        Rating,
        SellerTrustScore,
        OrganizationProfile,
        ApprovedOrganizationSource,
    )

    # JWT blocklist check
    @jwt.token_in_blocklist_loader
    def check_if_token_revoked(jwt_header, jwt_payload: dict) -> bool:
        """Callback to check if a JTI is in the blocklist database."""
        jti = jwt_payload["jti"]
        if is_token_revoked(jti):
            return True
        token = db.session.scalar(db.select(TokenBlocklist).filter_by(jti=jti))
        return token is not None

    # Blueprint registrations
    from .routes.auth import auth_bp
    from .routes.onboarding import onboarding_bp
    from .routes.admin import admin_bp
    from .routes.orders import orders_bp
    from .routes.seller_deliveries import seller_deliveries_bp
    from .routes.buyer_deliveries import buyer_deliveries_bp
    from .routes.admin_orders import admin_orders_bp
    from .routes.inventory import inventory_bp
    from .routes.seller_medicines import seller_medicines_bp
    from .routes.admin_medicines import admin_medicines_bp
    from .routes.seller_kits import seller_kits_bp
    from .routes.admin_kits import admin_kits_bp
    from .routes.buyer_requests import buyer_requests_bp
    from .routes.admin_requests import admin_requests_bp
    from .routes.buyer_returns import buyer_returns_bp
    from .routes.seller_returns import seller_returns_bp
    from .routes.admin_returns import admin_returns_bp
    from .routes.kit_inventory import kit_inventory_bp
    from .routes.chatbot import chatbot_bp
    from .routes.admin_analytics import admin_analytics_bp
    from .routes.seller_reports import seller_reports_bp
    from .routes.buyer_reports import buyer_reports_bp
    from .routes.admin_reports import admin_reports_bp
    from .routes.buyer_ratings import buyer_ratings_bp
    from .routes.seller_ratings import seller_ratings_bp
    from .routes.admin_ratings import admin_ratings_bp
    from .routes.maps import maps_bp
    from .services.organization_verification_service import seed_approved_organizations
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(onboarding_bp, url_prefix='/api/onboarding')
    app.register_blueprint(admin_bp, url_prefix='/api/admin')
    app.register_blueprint(orders_bp, url_prefix='/api/orders')
    app.register_blueprint(seller_deliveries_bp, url_prefix='/api/seller')
    app.register_blueprint(buyer_deliveries_bp, url_prefix='/api/buyer')
    app.register_blueprint(admin_orders_bp, url_prefix='/api/admin')
    app.register_blueprint(inventory_bp, url_prefix='/api/inventory')
    app.register_blueprint(seller_medicines_bp, url_prefix='/api/seller/medicines')
    app.register_blueprint(admin_medicines_bp, url_prefix='/api/admin/medicines')
    app.register_blueprint(seller_kits_bp, url_prefix='/api/seller/kits')
    app.register_blueprint(admin_kits_bp, url_prefix='/api/admin/kits')
    app.register_blueprint(buyer_requests_bp, url_prefix='/api/buyer/requests')
    app.register_blueprint(admin_requests_bp, url_prefix='/api/admin')
    app.register_blueprint(buyer_returns_bp, url_prefix='/api/buyer')
    app.register_blueprint(seller_returns_bp, url_prefix='/api/seller')
    app.register_blueprint(admin_returns_bp, url_prefix='/api/admin')
    app.register_blueprint(kit_inventory_bp, url_prefix='/api/inventory/kits')
    app.register_blueprint(chatbot_bp, url_prefix='/api/chatbot')
    app.register_blueprint(admin_analytics_bp, url_prefix='/api/admin/analytics')
    app.register_blueprint(seller_reports_bp, url_prefix='/api/seller')
    app.register_blueprint(buyer_reports_bp, url_prefix='/api/buyer')
    app.register_blueprint(admin_reports_bp, url_prefix='/api/admin')
    app.register_blueprint(buyer_ratings_bp, url_prefix='/api/buyer/ratings')
    app.register_blueprint(seller_ratings_bp, url_prefix='/api/seller/ratings')
    app.register_blueprint(admin_ratings_bp, url_prefix='/api/admin/ratings')
    app.register_blueprint(maps_bp, url_prefix='/api/maps')

    with app.app_context():
        db.create_all()
        seed_approved_organizations()

    if (not app.config.get("TESTING")) and (not app.debug or os.environ.get("WERKZEUG_RUN_MAIN") == "true"):
        from .jobs.expiry_checker import register_scheduler_jobs
        register_scheduler_jobs(app)

    return app
