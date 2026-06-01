from datetime import date
from tests.fake_firestore import FakeDB


def test_list_public_tasks_filters_pending_and_public(monkeypatch):
    from app.services import tasks_service as ts

    db = FakeDB()
    uid = "u_pub"
    db.collection("users").document(uid).set({"name": "Alice"})

    # seed tasks: 2 public pending, 1 private pending, 1 public completed
    tasks_col = db.collection("users").document(uid).collection("tasks")
    def add(doc):
        ref = tasks_col.document()
        ref.set(doc)
        return ref.id

    today = date.today().isoformat()
    add({"title": "T1", "status": "pending", "isPublic": True, "createdAt": today})
    add({"title": "T2", "status": "pending", "isPublic": True, "createdAt": today})
    add({"title": "T3", "status": "pending", "isPublic": False, "createdAt": today})
    add({"title": "T4", "status": "completed", "isPublic": True, "createdAt": today})

    monkeypatch.setattr(ts, "get_db", lambda: db)

    rows = ts.list_public_tasks(uid)
    titles = {r["title"] for r in rows}
    assert titles == {"T1", "T2"}
    
    # ensure no non-public or non-pending entries
    assert all(r.get("isPublic") for r in rows)
    assert all(r.get("status") == "pending" for r in rows)
