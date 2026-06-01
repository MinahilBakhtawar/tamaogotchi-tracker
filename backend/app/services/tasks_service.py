from typing import Dict, Any, List, Optional
from ..firebase import get_db
from ..utils.time import now_iso
from google.cloud import firestore as gcf
import datetime
from datetime import timedelta
from .streaks_service import update_streak

BASE_XP_PER_TASK = 10


def get_streak_multiplier(streak: int) -> float:
    return min(1.0 + 0.05 * streak, 2.0)


def list_tasks(uid: str) -> List[Dict[str, Any]]:
    db = get_db()
    q = (
        db.collection("users")
        .document(uid)
        .collection("tasks")
        .order_by("createdAt", direction=gcf.Query.DESCENDING)
    )
    out: List[Dict[str, Any]] = []
    now_dt = datetime.datetime.now(datetime.UTC).date()

    for doc in q.stream():
        d = doc.to_dict()
        d["id"] = doc.id
        try:
            due_date = datetime.date.fromisoformat(d["dueAt"])
        except Exception as e:
            print(f"Skipping invalid date for task {d['id']}: {e}")
            out.append(d)
            continue

        # If overdue and not completed or already missed
        if d.get("status") not in ("completed", "missed") and due_date < now_dt:
            # Mark missed
            updates = {"status": "missed", "updatedAt": now_iso()}
            doc.reference.update(updates)
            d.update(updates)

            # Spawn next iteration ONCE for recurring tasks
            if d.get("isRecurring") and not d.get("missedHandled", False):
                next_due = calculate_due_date(d)
                new_task = {
                    **d,
                    "status": "pending",
                    "dueAt": next_due,
                    "createdAt": now_iso(),
                    "updatedAt": now_iso(),
                }
                new_task.pop("id", None)
                new_task.pop("completedAt", None)
                new_task.pop("missedHandled", None)

                db.collection("users").document(uid).collection("tasks").document().set(
                    new_task
                )

                # Mark that this missed task was already handled
                doc.reference.update({"missedHandled": True})

        out.append(d)

    return out


def list_public_tasks(uid: str) -> List[Dict[str, Any]]:
    db = get_db()
    q = (
        db.collection("users")
        .document(uid)
        .collection("tasks")
        .where("isPublic", "==", True)
        .where("status", "==", "pending")
    )
    out: List[Dict[str, Any]] = []
    for doc in q.stream():
        d = doc.to_dict()
        d["id"] = doc.id
        out.append(d)
    return out


def get_task(uid: str, task_id: str) -> Optional[Dict[str, Any]]:
    db = get_db()
    ref = db.collection("users").document(uid).collection("tasks").document(task_id)
    snap = ref.get()
    if not snap.exists:
        return None
    d = snap.to_dict()
    d["id"] = snap.id
    return d


def calculate_due_date(task: Dict[str, Any]) -> str:
    """
    Calculate the next due date for a recurring task, based on the previous due date.
    """
    prev_due_str = task.get("dueAt")
    if not prev_due_str:
        # fallback
        prev_due = datetime.utcnow()
    else:
        prev_due = datetime.datetime.fromisoformat(prev_due_str)

    recurrence = task.get("recurrence", "once")

    if recurrence == "once":
        return prev_due.date().isoformat()

    elif recurrence == "daily":
        next_due = prev_due + timedelta(days=1)

    elif recurrence == "weekly":
        next_due = prev_due + timedelta(weeks=1)

    elif recurrence == "monthly":
        month = prev_due.month + 1
        year = prev_due.year
        if month > 12:
            month = 1
            year += 1
        day = min(prev_due.day, 28)  # avoid invalid dates
        next_due = prev_due.replace(year=year, month=month, day=day)

    elif recurrence == "custom":
        interval = int(task.get("recurrenceInterval") or 1)
        next_due = prev_due + timedelta(days=interval)

    else:
        next_due = prev_due

    return next_due.date().isoformat()


def create_task(uid: str, data: Dict[str, Any]) -> str:
    db = get_db()
    now = now_iso()
    task = {
        "title": data["title"],
        "notes": data.get("notes") or "",
        "status": data.get("status") or "pending",
        "category": data["category"],
        "dueAt": data.get("dueAt"),
        "scheduleId": data.get("scheduleId"),
        "xpAmount": data.get("xpAmount") or BASE_XP_PER_TASK,
        "createdAt": data.get("createdAt") or now,
        "updatedAt": data.get("updatedAt") or now,
        "isPublic": data.get("isPublic", False),
        # task frequency
        "isRecurring": data.get("isRecurring", False),
        "recurrence": data.get("recurrence", None),
        "recurrenceInterval": data.get("recurrenceInterval", 1),
    }
    ref = db.collection("users").document(uid).collection("tasks").document()
    ref.set(task)
    return ref.id


def update_task(uid: str, task_id: str, data: Dict[str, Any]) -> bool:
    db = get_db()
    ref = db.collection("users").document(uid).collection("tasks").document(task_id)
    snap = ref.get()
    if not snap.exists:
        return False

    task = snap.to_dict()
    old_status = task.get("status")
    new_status = data.get("status")
    payload: Dict[str, Any] = {**data, "updatedAt": data.get("updatedAt") or now_iso()}
    payload = {k: v for k, v in payload.items() if v is not None}

    marking_completed = new_status == "completed"
    uncompleting = old_status == "completed" and new_status != "completed"

    if marking_completed:
        payload["completedAt"] = now_iso()
    elif uncompleting:
        payload["completedAt"] = None

    # Save task update first
    ref.update(payload)

    user_ref = db.collection("users").document(uid)
    user_doc = user_ref.get()
    user_data = user_doc.to_dict() or {}

    if marking_completed and old_status != "missed":
        xp_award = int(task.get("xpAmount") or 0)
        category = task.get("category")

        if category and xp_award > 0:
            streak = int(user_data.get("streak", 0))
            multiplier = get_streak_multiplier(streak)

            total_award = int(xp_award * multiplier)
            current_daily_xp = user_data.get("dailyXp", {}).get(category, 0)
            remaining = max(50 - current_daily_xp, 0)
            capped_award = min(total_award, remaining)

            if capped_award > 0:
                user_ref.set(
                    {
                        "xp": gcf.Increment(capped_award),
                        "dailyXp": {category: gcf.Increment(capped_award)},
                    },
                    merge=True,
                )

    elif uncompleting:
        xp_award = int(task.get("xpAmount") or 0)
        category = task.get("category")

        if category and xp_award > 0:
            # Important: use the XP that was originally granted
            streak = int(user_data.get("streak", 0))
            multiplier = get_streak_multiplier(streak)

            total_award = int(xp_award * multiplier)

            # Be conservative — only remove up to what the user currently has
            current_daily_xp = user_data.get("dailyXp", {}).get(category, 0)
            removable = min(current_daily_xp, total_award)

            if removable > 0:
                user_ref.set(
                    {
                        "xp": gcf.Increment(-removable),
                        "dailyXp": {category: gcf.Increment(-removable)},
                    },
                    merge=True,
                )

    # Handle recurring task spawning
    if marking_completed and task.get("isRecurring"):
        next_due = calculate_due_date(task)
        new_task = {
            **task,
            "status": "pending",
            "dueAt": next_due,
            "createdAt": now_iso(),
            "updatedAt": now_iso(),
        }
        new_task.pop("id", None)
        new_task.pop("completedAt", None)
        db.collection("users").document(uid).collection("tasks").document().set(
            new_task
        )

    update_streak(uid)
    return True


def delete_task(uid: str, task_id: str) -> bool:
    db = get_db()
    ref = db.collection("users").document(uid).collection("tasks").document(task_id)
    snap = ref.get()
    if not snap.exists:
        return False
    ref.delete()
    return True
