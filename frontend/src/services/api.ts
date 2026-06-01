// NO firebase imports in here
import type { User as FbUser } from "firebase/auth";

const API_BASE = (import.meta.env.VITE_BACKEND_URL ?? "http://127.0.0.1:5000").replace(/\/+$/, "");

async function authFetch(user: FbUser, path: string, init?: RequestInit) {
  const token = await user.getIdToken();
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  return res;
}

export async function getMe(user: FbUser) {
  const r = await authFetch(user, "/api/users/me");
  return r.json();
}

export async function getTasks(user: FbUser) {
  const r = await authFetch(user, "/api/users/me/tasks");
  return r.json();
}

export async function createTask(
  user: FbUser,
  body: {
    title: string;
    category: "work" | "personal";
    dueAt: string;
    notes?: string;
    scheduleId?: string | null;
    xpAmount?: number;
  }
) {
  const r = await authFetch(user, "/api/users/me/tasks", {
    method: "POST",
    body: JSON.stringify({
      status: "pending",
      xpAmount: 0,
      scheduleId: null,
      ...body,
    }),
  });
  return r.json() as Promise<{ id: string }>;
}
