from functools import wraps
from flask import request, jsonify, g
from firebase_admin import auth as admin_auth


def require_auth(f):
    @wraps(f)
    def wrapper(*args, **kwargs):
        # Allow CORS preflight to pass without auth
        if request.method == "OPTIONS":
            # Flask-CORS will attach the proper headers
            return ("", 204)

        auth_header = request.headers.get("Authorization", "")
        parts = auth_header.split()
        if len(parts) != 2 or parts[0].lower() != "bearer":
            return jsonify(error="Missing or malformed Authorization header"), 401

        token = parts[1]
        try:
            decoded = admin_auth.verify_id_token(token)
        except Exception as e:
            return jsonify(error="Invalid token", details=str(e)), 401

        g.user = {
            "uid": decoded.get("uid"),
            "email": decoded.get("email"),
            "name": decoded.get("name") or decoded.get("email") or "",
        }
        return f(*args, **kwargs)

    return wrapper
