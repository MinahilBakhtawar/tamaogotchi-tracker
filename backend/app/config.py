import os

_origins = os.getenv("FRONTEND_ORIGINS") or os.getenv("FRONTEND_ORIGIN") or ""
FRONTEND_ORIGINS = [o.strip() for o in _origins.split(",") if o and o.strip()]
