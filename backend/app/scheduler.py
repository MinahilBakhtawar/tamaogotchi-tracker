from datetime import datetime, timezone
from .services.streaks_service import update_streak
from .firebase import get_db

import atexit

from apscheduler.schedulers.background import BackgroundScheduler
from apscheduler.triggers.cron import CronTrigger

_scheduler = None


def run_streak_rollover():
    today = datetime.now(timezone.utc).date()
    print(f"[{today}] Running daily streak rollover...", flush=True)

    db = get_db()
    users = db.collection("users").stream()
    for user in users:
        uid = user.id
        try:
            print(f"Updating streak for {uid}", flush=True)
            update_streak(uid)
        except Exception as e:
            print(f"Error updating streak for {uid}: {e}", flush=True)

    print("✅ Streak rollover completed.", flush=True)


def start_scheduler():
    """
    Idempotently start the APScheduler in the current process.
    Call this only in the serving process (e.g., WERKZEUG_RUN_MAIN == 'true' or with use_reloader=False).
    """
    global _scheduler
    if _scheduler and _scheduler.running:
        print("ℹ️ APScheduler already running.", flush=True)
        return

    _scheduler = BackgroundScheduler(timezone="UTC")

    # Daily job at 00:10 UTC
    _scheduler.add_job(
        run_streak_rollover,
        trigger=CronTrigger(hour=0, minute=1),  # UTC because scheduler timezone="UTC"
        id="streak_rollover",
        coalesce=True,
        max_instances=1,
        replace_existing=True,
    )

    _scheduler.start()
    atexit.register(lambda: _scheduler.shutdown(wait=False))
    print("🚀 APScheduler started (timezone=UTC).", flush=True)
