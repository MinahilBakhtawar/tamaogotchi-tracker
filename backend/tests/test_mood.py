import pytest
from tests.fake_firestore import FakeDB


def _seed_user(db: FakeDB, uid: str, name: str = "Test User"):
    db.collection("users").document(uid).set({
        "name": name,
        "email": "user@example.com",
    })


def test_set_and_clear_mood(monkeypatch):
    from app.services import users_service as us

    db = FakeDB()
    uid = "u1"
    _seed_user(db, uid)

    monkeypatch.setattr(us, "_db", lambda: db)

    # set mood
    res = us.set_current_mood(uid, "😀")
    assert res["status"] == "ok"
    assert res["current_mood"] == "😀"
    snap = db.collection("users").document(uid).get()
    assert snap.to_dict().get("current_mood") == "😀"

    # clear mood
    res2 = us.set_current_mood(uid, None)
    assert res2["status"] == "ok"
    assert res2["current_mood"] is None
    snap2 = db.collection("users").document(uid).get()
    assert "current_mood" not in snap2.to_dict()
