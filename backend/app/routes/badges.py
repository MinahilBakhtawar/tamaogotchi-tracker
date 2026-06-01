from flask import Blueprint, jsonify, g
from ..auth import require_auth
from ..services.badges_service import get_user_badges, check_and_award_badges

badges_bp = Blueprint("badges", __name__)


@badges_bp.get("")
@require_auth
def get_badges():
    user_id = g.user["uid"]
    badges = get_user_badges(user_id)
    return jsonify(badges)


@badges_bp.post("/check")
@require_auth
def award_badges():
    user_id = g.user["uid"]
    awarded_badges = check_and_award_badges(user_id)
    return jsonify(awarded_badges)