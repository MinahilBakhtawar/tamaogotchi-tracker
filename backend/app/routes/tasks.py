from flask import Blueprint, jsonify, request, g
from pydantic import ValidationError
from ..auth import require_auth
from ..services.tasks_service import (
    list_tasks,
    get_task,
    create_task,
    update_task,
    delete_task,
)
from ..schemas.tasks import TaskCreate, TaskUpdate

tasks_bp = Blueprint("tasks", __name__)


@tasks_bp.get("/")
@require_auth
def get_tasks():
    return jsonify(list_tasks(g.user["uid"]))


@tasks_bp.get("/<task_id>")
@require_auth
def get_one(task_id: str):
    doc = get_task(g.user["uid"], task_id)
    if not doc:
        return jsonify(error="Not found"), 404
    return jsonify(doc)


@tasks_bp.post("")
@require_auth
def post_task():
    body = request.get_json(force=True, silent=True) or {}
    # Fill server timestamps if client omitted them
    try:
        payload = TaskCreate(
            **{
                **body,
                "createdAt": body.get("createdAt") or "",
                "updatedAt": body.get("updatedAt") or "",
            }
        )
    except ValidationError as e:
        # Try again with server-side ISO timestamps if missing
        from ..utils.time import now_iso

        try:
            payload = TaskCreate(
                **{
                    **body,
                    "createdAt": now_iso(),
                    "updatedAt": now_iso(),
                }
            )
        except ValidationError as e2:
            return jsonify(error="Invalid payload", details=e2.errors()), 400

    new_id = create_task(g.user["uid"], payload.model_dump())
    return jsonify(id=new_id), 201


@tasks_bp.patch("/<task_id>")
@require_auth
def patch_task(task_id: str):
    body = request.get_json(force=True, silent=True) or {}
    try:
        payload = TaskUpdate(**body)
    except ValidationError as e:
        return jsonify(error="Invalid payload", details=e.errors()), 400

    ok = update_task(g.user["uid"], task_id, payload.model_dump())
    if not ok:
        return jsonify(error="Not found"), 404
    return jsonify(ok=True)


@tasks_bp.delete("/<task_id>")
@require_auth
def remove_task(task_id: str):
    ok = delete_task(g.user["uid"], task_id)
    if not ok:
        return jsonify(error="Not found"), 404
    return jsonify(ok=True)
