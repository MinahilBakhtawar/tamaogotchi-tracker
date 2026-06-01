from flask import Flask, jsonify
from flask_cors import CORS
from .config import FRONTEND_ORIGINS
from .firebase import init_firebase
from .routes.users import users_bp
from .routes.tasks import tasks_bp
from .routes.badges import badges_bp
from .scheduler import start_scheduler
import os


def create_app():
    app = Flask(__name__)
    origins = ["http://localhost:5173", "http://127.0.0.1:5173", *FRONTEND_ORIGINS]

    CORS(
        app,
        resources={r"/api/*": {"origins": origins}},
        supports_credentials=True,
        allow_headers="*",
        expose_headers=["Content-Type"],
        methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    )

    init_firebase()

    app.register_blueprint(users_bp, url_prefix="/api/users")
    app.register_blueprint(tasks_bp, url_prefix="/api/users/me/tasks")
    app.register_blueprint(badges_bp, url_prefix="/api/badges")

    if os.environ.get("WERKZEUG_RUN_MAIN") == "true":
        print("✅ Starting APScheduler in reloader child...", flush=True)
        start_scheduler()
    else:
        print("↩️ Skipping scheduler in reloader parent.", flush=True)

    @app.get("/api/health")
    def api_health():
        return jsonify(status="ok")

    @app.get("/health")
    def root_health():
        return jsonify(status="ok")

    return app
