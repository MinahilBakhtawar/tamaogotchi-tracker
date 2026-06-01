from ..firebase import get_db
from google.cloud import firestore as gcf
from datetime import datetime, timezone, timedelta, date


def update_streak(uid: str) -> None:
    db = get_db()
    user_ref = db.collection("users").document(uid)
    user_doc = user_ref.get()
    if not user_doc.exists:
        return

    user_data = user_doc.to_dict() or {}
    daily_xp = user_data.get("dailyXp", {})
    streak_meta = user_data.get("streakMeta", {})

    today = datetime.now(timezone.utc).date()
    yesterday = today - timedelta(days=1)

    last_increment_str = streak_meta.get("lastIncrementDate")
    last_increment_date = None
    if last_increment_str:
        try:
            last_increment_date = date.fromisoformat(last_increment_str)
        except ValueError:
            pass

    updates = {}

    all_categories_meet_cap = all(xp >= 50 for xp in daily_xp.values())

    # CASE 1: All categories met cap today, but streak not yet awarded
    if all_categories_meet_cap and last_increment_date != today:
        updates["streak"] = gcf.Increment(1)
        updates["streakMeta"] = {"lastIncrementDate": today.isoformat()}

    # CASE 2: Streak already awarded today, but one category dropped below cap
    elif not all_categories_meet_cap and last_increment_date == today:
        updates["streak"] = gcf.Increment(-1)
        updates["streakMeta"] = {"lastIncrementDate": None}

    # CASE 3: It's a new day and user missed a day → reset streak
    elif last_increment_date is not None and last_increment_date < yesterday:
        updates["streak"] = 0
        updates["streakMeta"] = {"lastIncrementDate": None}
        updates["dailyXp"] = {}

    if updates:
        user_ref.set(updates, merge=True)
