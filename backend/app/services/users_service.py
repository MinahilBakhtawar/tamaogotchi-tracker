# users_service.py
from datetime import datetime, timezone
from firebase_admin import firestore, initialize_app, get_app


def _db():
    try:
        get_app()
    except ValueError:
        initialize_app()
    return firestore.client()


def _now_iso():
    return datetime.now(timezone.utc).isoformat()


def _norm_email(email: str | None) -> str | None:
    return email.strip().lower() if email else None


def upsert_and_get_user(uid: str, name: str, email: str | None = None):
    db = _db()
    ref = db.collection("users").document(uid)
    snap = ref.get()
    now = _now_iso()
    payload = {
        "name": name,
        "updatedAt": now,
    }
    # store email on user doc
    nemail = _norm_email(email)
    if nemail:
        payload["email"] = nemail

    if not snap.exists:
        payload.update(
            {
                "createdAt": now,
                "level": 0,
                "xp": 0,
                "streak": 0,
                "equipped": {"head": None, "neck": None, "back": None},
                "categories": ["work", "personal"],
            }
        )

    ref.set(payload, merge=True)

    # maintain email → uid lookup
    if nemail:
        db.collection("users_by_email").document(nemail).set(
            {"uid": uid, "updatedAt": now}, merge=True
        )

    data = ref.get().to_dict() or {}
    return {"uid": uid, **data}


def get_public_user(uid: str):
    db = _db()
    doc = db.collection("users").document(uid).get()
    if not doc.exists:
        return None
    d = doc.to_dict() or {}
    return {
        "uid": uid,
        "name": d.get("name"),
        "email": d.get("email"),
        "current_mood": d.get("current_mood"),
        "xp": d.get("xp", 0),
        "streak": d.get("streak", 0),
        "level": d.get("level", 0),
    }


def resolve_uid_by_email(email: str) -> str | None:
    db = _db()
    nemail = _norm_email(email)
    if not nemail:
        return None
    doc = db.collection("users_by_email").document(nemail).get()
    if not doc.exists:
        return None
    return doc.to_dict().get("uid")


def are_friends(a_uid: str, b_uid: str) -> bool:
    db = _db()
    path = db.collection("users").document(a_uid).collection("friends").document(b_uid)
    return path.get().exists


def _batch_user_map(uids: list[str]) -> dict[str, dict]:
    """Fetch user docs for a set of uids → { uid: {name,email,...} }"""
    db = _db()
    uniq = list({u for u in uids if u})
    if not uniq:
        return {}
    refs = [db.collection("users").document(u) for u in uniq]
    snaps = db.get_all(refs)
    return {s.id: (s.to_dict() or {}) for s in snaps if s.exists}


def list_friends(uid: str):
    db = _db()
    cur = db.collection("users").document(uid).collection("friends").stream()
    ids = [d.id for d in cur]
    if not ids:
        return []
    user_map = _batch_user_map(ids)
    return [
        {
            "uid": u,
            "name": user_map.get(u, {}).get("name"),
            "email": user_map.get(u, {}).get("email"),
            "current_mood": user_map.get(u, {}).get("current_mood"),
        }
        for u in ids
    ]


def set_current_mood(uid: str, mood: str | None):
    """
    Set the user's current mood. Mood can be one of preset emoji strings or None to clear.
    """
    db = _db()
    ref = db.collection("users").document(uid)
    if not ref.get().exists:
        raise KeyError("User not found")
    payload = {"updatedAt": _now_iso()}
    if mood:
        payload["current_mood"] = mood
    else:
        payload["current_mood"] = firestore.DELETE_FIELD
    ref.update(payload)
    return {"status": "ok", "current_mood": mood}


def send_friend_request(from_uid: str, to_uid: str):
    db = _db()

    if from_uid == to_uid:
        raise ValueError("You cannot friend yourself.")

    # Ensure both users exist
    users = db.collection("users")
    if not users.document(from_uid).get().exists:
        raise ValueError("Sender does not exist.")
    if not users.document(to_uid).get().exists:
        raise ValueError("No user found with that uid.")

    if are_friends(from_uid, to_uid):
        return {"status": "already_friends"}

    doc_id = f"{from_uid}_{to_uid}"
    ref = db.collection("friend_requests").document(doc_id)
    snap = ref.get()
    now = _now_iso()

    if snap.exists:
        data = snap.to_dict() or {}
        status = data.get("status")
        if status == "pending":
            return {"status": "pending", "id": doc_id}
        if status == "accepted":
            return {"status": "already_friends"}

    ref.set(
        {
            "from": from_uid,
            "to": to_uid,
            "status": "pending",
            "createdAt": snap.to_dict().get("createdAt", now) if snap.exists else now,
            "updatedAt": now,
        }
    )
    return {"status": "pending", "id": doc_id}


def list_friend_requests(uid: str):
    db = _db()
    incoming_docs = list(
        db.collection("friend_requests")
        .where("to", "==", uid)
        .where("status", "==", "pending")
        .stream()
    )
    outgoing_docs = list(
        db.collection("friend_requests")
        .where("from", "==", uid)
        .where("status", "==", "pending")
        .stream()
    )

    # collect uids to enrich with emails
    uids = []
    for d in incoming_docs:
        data = d.to_dict() or {}
        uids.extend([data.get("from"), data.get("to")])
    for d in outgoing_docs:
        data = d.to_dict() or {}
        uids.extend([data.get("from"), data.get("to")])

    user_map = _batch_user_map(uids)

    def fmt(docs):
        out = []
        for doc in docs:
            data = doc.to_dict() or {}
            frm, to = data.get("from"), data.get("to")
            out.append(
                {
                    "id": doc.id,
                    "from": frm,
                    "to": to,
                    "fromEmail": user_map.get(frm, {}).get("email"),
                    "toEmail": user_map.get(to, {}).get("email"),
                    "status": data.get("status"),
                    "createdAt": data.get("createdAt"),
                    "updatedAt": data.get("updatedAt"),
                }
            )
        return out

    return {"incoming": fmt(incoming_docs), "outgoing": fmt(outgoing_docs)}


def accept_friend_request(request_id: str, accepter_uid: str):
    db = _db()
    ref = db.collection("friend_requests").document(request_id)
    snap = ref.get()
    if not snap.exists:
        raise KeyError("Request not found.")
    data = snap.to_dict() or {}
    if data.get("to") != accepter_uid:
        raise PermissionError("Not authorized to accept this request.")
    if data.get("status") != "pending":
        return {"status": data.get("status")}

    a, b = data["from"], data["to"]
    now = _now_iso()
    batch = db.batch()
    fa = db.collection("users").document(a).collection("friends").document(b)
    fb = db.collection("users").document(b).collection("friends").document(a)
    batch.set(fa, {"since": now})
    batch.set(fb, {"since": now})
    batch.update(ref, {"status": "accepted", "updatedAt": now})
    batch.commit()
    return {"status": "accepted"}


def remove_friend(uid: str, friend_uid: str):
    db = _db()
    batch = db.batch()
    fa = db.collection("users").document(uid).collection("friends").document(friend_uid)
    fb = db.collection("users").document(friend_uid).collection("friends").document(uid)
    batch.delete(fa)
    batch.delete(fb)
    batch.commit()
    return {"status": "removed"}


def cancel_friend_request(request_id: str, requester_uid: str):
    """
    Sender cancels their own pending request.
    """
    db = _db()
    ref = db.collection("friend_requests").document(request_id)
    snap = ref.get()
    if not snap.exists:
        raise KeyError("Request not found.")
    data = snap.to_dict()
    if data.get("from") != requester_uid:
        raise PermissionError("Not authorized to cancel this request.")
    if data.get("status") != "pending":
        return {"status": data.get("status")}

    ref.update({"status": "canceled", "updatedAt": _now_iso()})
    return {"status": "canceled"}


def reject_friend_request(request_id: str, rejecter_uid: str):
    """
    Receiver declines an incoming pending request.
    """
    db = _db()
    ref = db.collection("friend_requests").document(request_id)
    snap = ref.get()
    if not snap.exists:
        raise KeyError("Request not found.")
    data = snap.to_dict()
    if data.get("to") != rejecter_uid:
        raise PermissionError("Not authorized to reject this request.")
    if data.get("status") != "pending":
        return {"status": data.get("status")}

    ref.update({"status": "rejected", "updatedAt": _now_iso()})
    return {"status": "rejected"}


def equip_head(uid: str, head_name: str):
    """
    Updates equipped.head for the user and returns the full updated doc.
    """
    db = _db()
    ref = db.collection("users").document(uid)
    snap = ref.get()

    if not snap.exists:
        raise KeyError(f"User {uid} not found")

    now = _now_iso()

    ref.update(
        {
            "equipped.head": head_name,
            "updatedAt": now,
        }
    )

    updated_doc = ref.get().to_dict() or {}
    return {"uid": uid, **updated_doc}


def set_pet_name(uid: str, pet_name: str | None):
    """Set or clear the user's pet_name field."""
    db = _db()
    ref = db.collection("users").document(uid)
    snap = ref.get()
    if not snap.exists:
        raise KeyError(f"User {uid} not found")

    now = _now_iso()
    if pet_name is None or pet_name.strip() == "":
        ref.update({
            "pet_name": firestore.DELETE_FIELD,
            "updatedAt": now,
        })
    else:
        ref.update({
            "pet_name": pet_name.strip(),
            "updatedAt": now,
        })

    updated_doc = ref.get().to_dict() or {}
    return {"uid": uid, **updated_doc}
