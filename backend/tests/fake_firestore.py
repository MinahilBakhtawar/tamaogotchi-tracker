"""A minimal in-memory Firestore fake for unit tests.

Implements just enough of the API used by users_service and tasks_service:
- db.collection(name)
- .document(id)
- .get(), .set(..., merge=bool), .update(dict)
- subcollections via .collection(name) off a document
- simple .where(...), .order_by(...), .stream()
"""

from __future__ import annotations
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Iterable
import uuid


class FakeSnapshot:
    def __init__(self, doc_id: str, data: Optional[Dict[str, Any]]):
        self.id = doc_id
        self._data = data

    @property
    def exists(self) -> bool:
        return self._data is not None

    def to_dict(self) -> Dict[str, Any]:
        return dict(self._data or {})


class FakeDocumentRef:
    def __init__(self, collection: "FakeCollection", doc_id: Optional[str] = None):
        self._collection = collection
        self.id = doc_id or str(uuid.uuid4())

    @property
    def _store(self) -> Dict[str, Any]:
        return self._collection._docs.setdefault(self.id, {"_sub": {}})

    def get(self) -> FakeSnapshot:
        data = self._collection._docs.get(self.id)
        if data is None:
            return FakeSnapshot(self.id, None)
        return FakeSnapshot(self.id, {k: v for k, v in data.items() if k != "_sub"})

    def set(self, data: Dict[str, Any], merge: bool = False):
        if merge and self.id in self._collection._docs:
            cur = self._collection._docs[self.id]
            cur.update({k: v for k, v in data.items()})
        else:
            self._collection._docs[self.id] = {**data, "_sub": self._store.get("_sub", {})}

    def update(self, updates: Dict[str, Any]):
        cur = self._collection._docs.setdefault(self.id, {"_sub": {}})
        from firebase_admin import firestore as _fs
        for k, v in updates.items():
            if v is _fs.DELETE_FIELD:
                if k in cur:
                    del cur[k]
            else:
                cur[k] = v

    def delete(self):
        if self.id in self._collection._docs:
            del self._collection._docs[self.id]

    @property
    def reference(self) -> "FakeDocumentRef":
        return self

    def collection(self, name: str) -> "FakeCollection":
        sub = self._store.setdefault("_sub", {})
        sub.setdefault(name, {})
        return FakeCollection(name, sub[name])


class FakeQuery:
    def __init__(self, collection: "FakeCollection"):
        self._collection = collection
        self._filters: List[tuple[str, str, Any]] = []
        self._orders: List[tuple[str, str]] = []

    def where(self, field: str, op: str, value: Any) -> "FakeQuery":
        self._filters.append((field, op, value))
        return self

    def order_by(self, field: str, direction: Any = None) -> "FakeQuery":
        dir_name = getattr(direction, "name", str(direction) if direction else "ASC")
        self._orders.append((field, dir_name))
        return self

    def stream(self) -> Iterable[FakeSnapshot]:
        docs = []
        for doc_id, data in self._collection._docs.items():
            if not isinstance(data, dict):
                continue
            row = {k: v for k, v in data.items() if k != "_sub"}
            ok = True
            for f, op, val in self._filters:
                if op == "==":
                    if row.get(f) != val:
                        ok = False
                        break
                else:
                    pass
            if ok:
                docs.append((doc_id, row))
        for field, direction in reversed(self._orders):
            reverse = direction.upper().endswith("DESCENDING") or direction.upper() == "DESC"
            docs.sort(key=lambda item: item[1].get(field), reverse=reverse)
        for doc_id, row in docs:
            yield FakeSnapshot(doc_id, row)


class FakeCollection:
    def __init__(self, name: str, backing: Optional[Dict[str, Any]] = None):
        self.name = name
        self._docs: Dict[str, Dict[str, Any]] = backing if backing is not None else {}

    def document(self, doc_id: Optional[str] = None) -> FakeDocumentRef:
        return FakeDocumentRef(self, doc_id)

    # query helpers used in code
    def where(self, field: str, op: str, value: Any) -> FakeQuery:
        return FakeQuery(self).where(field, op, value)

    def order_by(self, field: str, direction: Any = None) -> FakeQuery:
        return FakeQuery(self).order_by(field, direction)

    def stream(self) -> Iterable[FakeSnapshot]:
        return FakeQuery(self).stream()


class FakeDB:
    def __init__(self):
        self._cols: Dict[str, Dict[str, Any]] = {}

    def collection(self, name: str) -> FakeCollection:
        backing = self._cols.setdefault(name, {})
        return FakeCollection(name, backing)

    def get_all(self, refs: List[FakeDocumentRef]):
        return [r.get() for r in refs]

    class _Batch:
        def __init__(self, db: "FakeDB"):
            self._ops: List[tuple[str, Any, Any]] = []

        def set(self, ref: FakeDocumentRef, data: Dict[str, Any]):
            self._ops.append(("set", ref, data))

        def update(self, ref: FakeDocumentRef, data: Dict[str, Any]):
            self._ops.append(("update", ref, data))

        def delete(self, ref: FakeDocumentRef):
            self._ops.append(("delete", ref, None))

        def commit(self):
            for op, ref, data in self._ops:
                if op == "set":
                    ref.set(data)
                elif op == "update":
                    ref.update(data)
                elif op == "delete":
                    ref.delete()
            self._ops.clear()

    def batch(self) -> "FakeDB._Batch":
        return FakeDB._Batch(self)
