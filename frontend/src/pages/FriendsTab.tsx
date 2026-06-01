import { useEffect, useMemo, useState } from "react";
import type { User } from "firebase/auth";

type Friend = {
  uid: string;
  name?: string;
  email?: string;
  since?: string;
  current_mood?: string | null;
};
type FriendRequest = {
  id: string;
  from: string;
  to: string;
  fromEmail?: string;
  toEmail?: string;
  status: "pending" | "accepted" | "rejected" | "canceled";
  createdAt?: string;
  updatedAt?: string;
};

type Props = {
  user: User | null;
  backendUrl: string; // pass BACKEND_URL from App
  initialMood?: string | null;
  onSetMyMood?: (mood: string | null) => Promise<void> | void;
};

export default function FriendsTab({
  user,
  backendUrl,
  initialMood = null,
  onSetMyMood,
}: Props) {
  const [loading, setLoading] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [incoming, setIncoming] = useState<FriendRequest[]>([]);
  const [outgoing, setOutgoing] = useState<FriendRequest[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [toUid, setToUid] = useState("");
  const [profile, setProfile] = useState<{
    uid: string;
    name?: string;
    email?: string;
    tasks?: Array<{
      id: string;
      title: string;
      dueAt?: string;
      category?: string;
    }>;
  } | null>(null);
  const [error, setError] = useState("");
  const MOODS = ["😀", "😢", "😴", "😠", "🔥", "💪"] as const;
  const [myMood, setMyMood] = useState<string | null>(initialMood);
  useEffect(() => {
    setMyMood(initialMood);
  }, [initialMood]);

  const hasUser = !!user;
  const base = useMemo(() => backendUrl.replace(/\/+$/, ""), [backendUrl]);

  async function authFetch(path: string, init?: RequestInit) {
    setError("");
    if (!user) throw new Error("Not signed in");
    const token = await user.getIdToken();
    const res = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {}),
      },
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok)
      throw new Error(json?.error || res.statusText || "Request failed");
    return json;
  }

  async function refreshFriends() {
    setLoading(true);
    try {
      const j = await authFetch("/api/users/me/friends");
      setFriends(j as Friend[]);
      setLoaded(true);
    } catch (e: any) {
      setError(e.message || "Failed to load friends");
    } finally {
      setLoading(false);
    }
  }

  async function refreshRequests() {
    setLoading(true);
    try {
      const j = await authFetch("/api/users/me/friends/requests");
      setIncoming(j.incoming || []);
      setOutgoing(j.outgoing || []);
      setLoaded(true);
    } catch (e: any) {
      setError(e.message || "Failed to load requests");
    } finally {
      setLoading(false);
    }
  }

  async function sendRequest() {
    const val = toUid.trim();
    if (!val) return;
    setLoading(true);
    try {
      const looksEmail = val.includes("@");
      await authFetch("/api/users/me/friends/requests", {
        method: "POST",
        body: JSON.stringify(looksEmail ? { to_email: val } : { to_uid: val }),
      });
      setToUid("");
      await refreshRequests();
    } catch (e: any) {
      setError(e.message || "Failed to send request");
    } finally {
      setLoading(false);
    }
  }

  async function acceptRequest(id: string) {
    setLoading(true);
    try {
      await authFetch(`/api/users/me/friends/requests/${id}/accept`, {
        method: "POST",
      });
      await Promise.all([refreshRequests(), refreshFriends()]);
    } catch (e: any) {
      setError(e.message || "Failed to accept request");
    } finally {
      setLoading(false);
    }
  }

  async function removeFriend(uid: string) {
    if (!confirm("Remove this friend?")) return;
    setLoading(true);
    try {
      await authFetch(`/api/users/me/friends/${uid}`, { method: "DELETE" });
      await refreshFriends();
    } catch (e: any) {
      setError(e.message || "Failed to remove friend");
    } finally {
      setLoading(false);
    }
  }

  async function updateMyMood(newMood: string | null) {
    setLoading(true);
    try {
      if (onSetMyMood) {
        await onSetMyMood(newMood);
      } else {
        await authFetch("/api/users/me/mood", {
          method: "POST",
          body: JSON.stringify({ mood: newMood }),
        });
      }
      setMyMood(newMood);
      await refreshFriends();
    } catch (e: any) {
      setError(e.message || "Failed to update mood");
    } finally {
      setLoading(false);
    }
  }

  async function viewProfile(uid: string) {
    setLoading(true);
    try {
      const j = await authFetch(`/api/users/${uid}`);
      const tasks = await authFetch(`/api/users/${uid}/public-tasks`).catch(
        () => []
      );
      setProfile({ ...(j as any), tasks });
    } catch (e: any) {
      setError(e.message || "Failed to fetch profile");
    } finally {
      setLoading(false);
    }
  }

  async function cancelRequest(id: string) {
    setLoading(true);
    try {
      await authFetch(`/api/users/me/friends/requests/${id}/cancel`, {
        method: "POST",
      });
      await refreshRequests();
    } catch (e: any) {
      setError(e.message || "Failed to cancel request");
    } finally {
      setLoading(false);
    }
  }

  async function rejectRequest(id: string) {
    setLoading(true);
    try {
      await authFetch(`/api/users/me/friends/requests/${id}/reject`, {
        method: "POST",
      });
      await refreshRequests();
    } catch (e: any) {
      setError(e.message || "Failed to reject request");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (hasUser) {
      refreshFriends();
      refreshRequests();
    } else {
      setFriends([]);
      setIncoming([]);
      setOutgoing([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasUser, base]);

  return (
    <div style={{ paddingTop: 38 }}>
      <h1 style={{ margin: 0, fontSize: 24 }}>Friends</h1>

      {/* Add friend */}
      <section
        style={{
          marginTop: 16,
          background: "#fff",
          border: "1px solid #E9D5FF",
          borderRadius: 12,
          padding: 12,
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        <h3 style={{ margin: "0 0 8px" }}>Add Friend</h3>
        {!hasUser && (
          <p style={{ margin: 0, color: "#666", fontSize: 13 }}>
            You are not signed in.
          </p>
        )}
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <input
            placeholder="Friend email"
            value={toUid}
            onChange={(e) => setToUid(e.target.value)}
            style={{
              padding: "0.35rem 0.6rem",
              fontSize: "0.95rem",
              minWidth: 240,
            }}
          />
          <button
            onClick={sendRequest}
            disabled={loading || !hasUser || !toUid.trim()}
            style={{
              opacity: loading || !hasUser || !toUid.trim() ? 0.6 : 1,
              fontWeight: 400,
              fontSize: "0.9rem",
            }}
          >
            Send Request
          </button>
        </div>
      </section>

      {/* Requests */}
      <section
        style={{
          marginTop: 16,
          background: "#fff",
          border: "1px solid #E9D5FF",
          borderRadius: 12,
          padding: 12,
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        <h3 style={{ margin: "0 0 8px" }}>Friend Requests</h3>
        <div
          style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}
        >
          <div
            style={{
              background: "#fff",
              border: "1px solid #E9D5FF",
              borderRadius: 6,
              padding: 12,
            }}
          >
            <strong>Incoming</strong>
            <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
              {loaded && incoming.length === 0 && (
                <li style={{ color: "#777" }}>No Incoming Requests</li>
              )}
              {incoming.map((req) => (
                <li
                  key={req.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <span style={{ flex: 1 }}>
                    From <code>{req.fromEmail || req.from}</code> → You
                  </span>
                  <button
                    onClick={() => acceptRequest(req.id)}
                    disabled={loading}
                    style={{ fontWeight: 400, fontSize: "0.9rem" }}
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => rejectRequest(req.id)}
                    disabled={loading}
                    style={{ fontWeight: 400, fontSize: "0.9rem" }}
                  >
                    Decline
                  </button>
                </li>
              ))}
            </ul>
          </div>
          <div
            style={{
              background: "#fff",
              border: "1px solid #E9D5FF",
              borderRadius: 6,
              padding: 12,
            }}
          >
            <strong>Outgoing</strong>
            <ul style={{ margin: "8px 0 0", paddingLeft: 18 }}>
              {loaded && outgoing.length === 0 && (
                <li style={{ color: "#777" }}>No Outgoing Requests</li>
              )}
              {outgoing.map((req) => (
                <li
                  key={req.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    marginBottom: 6,
                  }}
                >
                  <span style={{ flex: 1 }}>
                    You → <code>{req.toEmail || req.to}</code>
                  </span>
                  <span style={{ fontSize: 12, color: "#999" }}>
                    {req.status.charAt(0).toUpperCase() + req.status.slice(1)}
                  </span>
                  <button
                    onClick={() => cancelRequest(req.id)}
                    disabled={loading}
                    style={{ fontWeight: 400, fontSize: "0.9rem" }}
                  >
                    Cancel
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Friends */}
      <section
        style={{
          marginTop: 16,
          background: "#fff",
          border: "1px solid #E9D5FF",
          borderRadius: 12,
          padding: 12,
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)",
        }}
      >
        <h3 style={{ margin: "0 0 8px" }}>Your Friends</h3>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            margin: "6px 0 10px",
          }}
        >
          <span style={{ color: "#666", fontSize: 13 }}>Mood:</span>
          <button
            onClick={() => updateMyMood(null)}
            disabled={loading}
            title="Clear mood"
            style={{
              padding: "6px 6px",
              borderRadius: 6,
              border: "1px solid #ddd",
              background: myMood == null ? "#eef2ff" : "#fff",
              color: "#777",
              fontSize: 12,
              cursor: "pointer",
            }}
          >
            None
          </button>
          {MOODS.map((m) => (
            <button
              key={m}
              onClick={() => updateMyMood(m)}
              disabled={loading}
              style={{
                padding: "2px 6px",
                borderRadius: 6,
                border: "1px solid #ddd",
                background: myMood === m ? "#eef2ff" : "#fff",
                cursor: "pointer",
              }}
            >
              {m}
            </button>
          ))}
        </div>
        <ul style={{ margin: 0, paddingLeft: 0, listStyle: "none" }}>
          {loaded && friends.length === 0 && (
            <li style={{ color: "#777" }}>
              You haven’t added any friends yet.
            </li>
          )}
          {friends.map((f) => (
            <li
              key={f.uid}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                marginBottom: 6,
              }}
            >
              <span
                style={{
                  flex: 1,
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                }}
              >
                <span style={{ fontSize: 18 }}>{f.current_mood ?? ""}</span>
                <span>
                  {f.name || f.email || "Unnamed"}{" "}
                  <span style={{ color: "#999" }}>({f.email || f.uid})</span>
                </span>
              </span>
              <button
                onClick={() => viewProfile(f.uid)}
                disabled={loading}
                style={{ fontWeight: 400, fontSize: "0.9rem" }}
              >
                View
              </button>
              <button
                onClick={() => removeFriend(f.uid)}
                disabled={loading}
                style={{ fontWeight: 400, fontSize: "0.9rem" }}
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      </section>

      {/* Error */}
      {error && (
        <section style={{ marginTop: 16 }}>
          <div
            style={{
              background: "#fff3f3",
              border: "1px solid #ffd6d6",
              color: "#a40000",
              padding: 10,
              borderRadius: 6,
            }}
          >
            {error}
          </div>
        </section>
      )}

      {/* Simple profile modal */}
      {profile && (
        <div
          onClick={() => setProfile(null)}
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(0,0,0,0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 16,
            zIndex: 1000,
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              background: "#fff",
              borderRadius: 8,
              padding: 16,
              minWidth: 280,
              maxWidth: 420,
              boxShadow: "0 8px 30px rgba(0,0,0,0.15)",
            }}
          >
            <p style={{ margin: 0 }}>
              <strong>{profile.name || profile.email || "Unnamed"}</strong>
              <br />
              {profile.email && (
                <>
                  <span style={{ color: "#444" }}>{profile.email}</span>
                  <br />
                </>
              )}
            </p>
            {/* Public tasks */}
            <div style={{ marginTop: 12 }}>
              <strong>Active Public Tasks</strong>
              <ul style={{ margin: "6px 0 0", paddingLeft: 18 }}>
                {(!profile.tasks || profile.tasks.length === 0) && (
                  <li style={{ color: "#777" }}>No Active Public Tasks</li>
                )}
                {profile.tasks &&
                  profile.tasks.map((t) => (
                    <li key={t.id}>
                      {t.title}
                      {t.dueAt ? (
                        <span style={{ color: "#777" }}> — Due {t.dueAt}</span>
                      ) : null}
                    </li>
                  ))}
              </ul>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "flex-end",
                gap: 8,
                marginTop: 16,
              }}
            >
              <button
                onClick={() => setProfile(null)}
                style={{ fontWeight: 400, fontSize: "0.9rem" }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
