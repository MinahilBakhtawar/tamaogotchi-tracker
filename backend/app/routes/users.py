# routes/users.py
from flask import Blueprint, jsonify, g, request
from ..auth import require_auth
from ..services.users_service import (
    upsert_and_get_user,
    get_public_user,
    list_friends,
    list_friend_requests,
    accept_friend_request,
    remove_friend,
    are_friends,
    cancel_friend_request,
    reject_friend_request,
    send_friend_request,
    resolve_uid_by_email,
    equip_head,
    set_current_mood,
    set_pet_name,
)
from ..services.tasks_service import list_public_tasks

users_bp = Blueprint("users", __name__)


# --- Me ---
@users_bp.route("/me", methods=["GET", "OPTIONS"])
@require_auth
def me():
    doc = upsert_and_get_user(g.user["uid"], g.user["name"], g.user.get("email"))
    return jsonify(doc)


# --- Friends list ---
@users_bp.route("/me/friends", methods=["GET", "OPTIONS"])
@require_auth
def get_my_friends():
    return jsonify(list_friends(g.user["uid"]))


# --- Friend requests: list incoming/outgoing ---
@users_bp.route("/me/friends/requests", methods=["GET", "OPTIONS"])
@require_auth
def my_friend_requests():
    return jsonify(list_friend_requests(g.user["uid"]))


# --- Friend requests: create (send) ---
@users_bp.route("/me/friends/requests", methods=["POST", "OPTIONS"])
@require_auth
def create_friend_request():
    body = request.get_json(silent=True) or {}
    to_uid = body.get("to_uid")
    to_email = body.get("to_email")

    if not to_uid and not to_email:
        return jsonify(error="Provide to_uid or to_email"), 400

    if to_email and not to_uid:
        resolved = resolve_uid_by_email(to_email)
        if not resolved:
            return jsonify(error="No user found with that email"), 404
        to_uid = resolved

    try:
        res = send_friend_request(g.user["uid"], to_uid)
        return jsonify(res), 201
    except ValueError as e:
        return jsonify(error=str(e)), 400


# --- Friend requests: accept ---
@users_bp.route("/me/friends/requests/<request_id>/accept", methods=["POST", "OPTIONS"])
@require_auth
def accept_request(request_id):
    try:
        res = accept_friend_request(request_id, g.user["uid"])
        return jsonify(res)
    except KeyError:
        return jsonify(error="Not found"), 404
    except PermissionError as e:
        return jsonify(error=str(e)), 403


# --- Unfriend ---
@users_bp.route("/me/friends/<friend_uid>", methods=["DELETE", "OPTIONS"])
@require_auth
def unfriend(friend_uid):
    if not are_friends(g.user["uid"], friend_uid):
        return jsonify(error="Not friends"), 400
    return jsonify(remove_friend(g.user["uid"], friend_uid))


# --- Public profile (friend-only for extended fields; minimal otherwise) ---
@users_bp.route("/<uid>", methods=["GET", "OPTIONS"])
@require_auth
def public_profile(uid):
    profile = get_public_user(uid)
    if not profile:
        return jsonify(error="User not found"), 404

    # If same user or friends, return full public profile (currently name+uid)
    if uid == g.user["uid"] or are_friends(g.user["uid"], uid):
        return jsonify(profile)

    # Not friends yet → limited fields
    return jsonify({"uid": profile["uid"], "name": profile["name"]})


# --- Public tasks for a user (active only) ---
@users_bp.route("/<uid>/public-tasks", methods=["GET", "OPTIONS"])
@require_auth
def user_public_tasks(uid):
    return jsonify(list_public_tasks(uid))


# Sender cancels their outgoing request
@users_bp.route("/me/friends/requests/<request_id>/cancel", methods=["POST", "OPTIONS"])
@require_auth
def cancel_request(request_id):
    try:
        res = cancel_friend_request(request_id, g.user["uid"])
        return jsonify(res)
    except KeyError:
        return jsonify(error="Not found"), 404
    except PermissionError as e:
        return jsonify(error=str(e)), 403


# Receiver declines an incoming request
@users_bp.route("/me/friends/requests/<request_id>/reject", methods=["POST", "OPTIONS"])
@require_auth
def reject_request(request_id):
    try:
        res = reject_friend_request(request_id, g.user["uid"])
        return jsonify(res)
    except KeyError:
        return jsonify(error="Not found"), 404
    except PermissionError as e:
        return jsonify(error=str(e)), 403
    
@users_bp.route("/me/equip/head", methods=["POST", "OPTIONS"])
@require_auth
def equip_head_route():
    body = request.get_json(silent=True) or {}
    new_head = body.get("head")

    if not new_head:
        return jsonify({"error": "Missing 'head' parameter"}), 400

    try:
        updated_user = equip_head(g.user["uid"], new_head)
        return jsonify({
            "status": "success",
            "head": updated_user.get("equipped", {}).get("head"),
            "user": updated_user,
        })
    except KeyError:
        return jsonify({"error": "User not found"}), 404
    except Exception as e:
        print(f"[equip_head_route] {e}")
        return jsonify({"error": str(e)}), 500

@users_bp.route("/me/unequip/head", methods=["POST", "OPTIONS"])
@require_auth
def unequip_head_route():
    try:
        updated_user = equip_head(g.user["uid"], None)
        return jsonify({
            "status": "success",
            "head": updated_user.get("equipped", {}).get("head"),
            "user": updated_user,
        })
    except KeyError:
        return jsonify({"error": "User not found"}), 404
    except Exception as e:
        print(f"[unequip_head_route] {e}")
        return jsonify({"error": str(e)}), 500

@users_bp.route("/me/mood", methods=["POST", "OPTIONS"])
@require_auth
def set_mood_route():
    body = request.get_json(silent=True) or {}
    mood = body.get("mood")
    if mood is not None and not isinstance(mood, str):
        return jsonify({"error": "mood must be a string or null"}), 400
    try:
        res = set_current_mood(g.user["uid"], mood if mood else None)
        return jsonify(res)
    except KeyError:
        return jsonify({"error": "User not found"}), 404


@users_bp.route("/me/pet-name", methods=["POST", "OPTIONS"])
@require_auth
def set_pet_name_route():
    body = request.get_json(silent=True) or {}
    pet_name = body.get("pet_name")
    if pet_name is not None and not isinstance(pet_name, str):
        return jsonify({"error": "pet_name must be a string or null"}), 400
    try:
        updated = set_pet_name(g.user["uid"], pet_name)
        return jsonify({"status": "ok", "pet_name": updated.get("pet_name")})
    except KeyError:
        return jsonify({"error": "User not found"}), 404
