from datetime import date
from tests.fake_firestore import FakeDB


def test_create_task_persists_fields(monkeypatch):
    from app.services import tasks_service as ts

    db = FakeDB()
    uid = "u_task"

    db.collection("users").document(uid).set({"name": "Task User"})

    monkeypatch.setattr(ts, "get_db", lambda: db)

    new_id = ts.create_task(
        uid,
        {
            "title": "Write tests",
            "category": "work",
            "dueAt": date.today().isoformat(),
            "xpAmount": 25,
            "isPublic": True,
            "isRecurring": True,
            "recurrence": "daily",
            "recurrenceInterval": 1,
        },
    )

    assert isinstance(new_id, str) and new_id
    snap = (
        db.collection("users").document(uid).collection("tasks").document(new_id).get()
    )
    assert snap.exists
    data = snap.to_dict()
    assert data["title"] == "Write tests"
    assert data["category"] == "work"
    assert data["isPublic"] is True
    assert data["xpAmount"] == 25
    assert data["isRecurring"] is True
    assert data["recurrence"] == "daily"
    assert data["recurrenceInterval"] == 1
    assert data["status"] in ("pending", "completed")


def _seed_task(db: FakeDB, uid: str, task_id: str, overrides: dict | None = None):
    db.collection("users").document(uid).set({"name": "User"})
    ref = db.collection("users").document(uid).collection("tasks").document(task_id)
    base = {
        "title": "Sample",
        "category": "work",
        "status": "pending",
        "isPublic": False,
        "isRecurring": False,
        "dueAt": date.today().isoformat(),
        "createdAt": date.today().isoformat(),
        "updatedAt": date.today().isoformat(),
    }
    base.update(overrides or {})
    ref.set(base)


def test_delete_task_removes_document(monkeypatch):
    from app.services import tasks_service as ts

    db = FakeDB()
    uid = "u_del"
    tid = "t1"
    _seed_task(db, uid, tid)

    monkeypatch.setattr(ts, "get_db", lambda: db)

    ok = ts.delete_task(uid, tid)
    assert ok is True
    snap = db.collection("users").document(uid).collection("tasks").document(tid).get()
    assert not snap.exists


def test_complete_task_sets_completedAt(monkeypatch):
    from app.services import tasks_service as ts
    from app.services import streaks_service as ss  # ✅ Add import

    db = FakeDB()
    uid = "u_comp"
    tid = "t2"
    _seed_task(db, uid, tid, {"status": "pending", "isRecurring": False})

    monkeypatch.setattr(ts, "get_db", lambda: db)
    monkeypatch.setattr(ss, "get_db", lambda: db)  # ✅ Patch streaks_service

    ok = ts.update_task(uid, tid, {"status": "completed"})
    assert ok is True
    snap = db.collection("users").document(uid).collection("tasks").document(tid).get()
    doc = snap.to_dict()
    assert doc["status"] == "completed"
    assert "completedAt" in doc and isinstance(doc["completedAt"], str)


def test_uncomplete_task_sets_status_back_to_pending(monkeypatch):
    from app.services import tasks_service as ts
    from app.services import streaks_service as ss  # ✅ Add import

    db = FakeDB()
    uid = "u_uncomp"
    tid = "t3"
    _seed_task(
        db, uid, tid, {"status": "completed", "completedAt": date.today().isoformat()}
    )

    monkeypatch.setattr(ts, "get_db", lambda: db)
    monkeypatch.setattr(ss, "get_db", lambda: db)  # ✅ Patch streaks_service

    ok = ts.update_task(uid, tid, {"status": "pending"})
    assert ok is True
    snap = db.collection("users").document(uid).collection("tasks").document(tid).get()
    doc = snap.to_dict()
    assert doc["status"] == "pending"
