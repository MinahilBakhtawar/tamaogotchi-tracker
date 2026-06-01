import os
import json
import firebase_admin
from firebase_admin import credentials, firestore as fa_firestore

def init_firebase():
    if not firebase_admin._apps:
        sa_json = os.getenv("GOOGLE_CREDENTIALS")

        if sa_json:
            cred = credentials.Certificate(json.loads(sa_json))
            firebase_admin.initialize_app(cred)
            return

        local_path = os.path.join(os.path.dirname(__file__), "..", "service-account.json")
        local_path = os.path.abspath(local_path)

        if os.path.exists(local_path):
            cred = credentials.Certificate(local_path)
            firebase_admin.initialize_app(cred)
            return

        firebase_admin.initialize_app()


def get_db():
    return fa_firestore.client()