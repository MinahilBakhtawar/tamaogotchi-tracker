import { useEffect, useState } from "react";
import type { User } from "firebase/auth";
import { auth, firebaseConfig } from "./firebase";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  signInWithCredential,
  GoogleAuthProvider,
  getAuth,
} from "firebase/auth";
import { initializeApp, deleteApp, type FirebaseApp } from "firebase/app";
import HomeTab from "./pages/HomeTab";
import TasksTab from "./pages/TasksTab";
import FriendsTab from "./pages/FriendsTab";
import BadgesTab from "./pages/BadgesTab";
import LeaderboardsTab from "./pages/LeaderboardsTab";
import StatsTab from "./pages/StatsTab";

const BACKEND_URL = (import.meta.env.VITE_BACKEND_URL ?? "http://127.0.0.1:5000").replace(/\/+$/, "");

type Tab = "home" | "tasks" | "friends" | "badges" | "leaderboard" | "stats";

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [calling, setCalling] = useState(false);
  // const [loggingIn, setLoggingIn] = useState(false);
  const [activeTab, setActiveTab] = useState<Tab>("home");
  type Task = {
    id: string;
    title: string;
    notes: string;
    status: "pending" | "completed";
    category: "work" | "personal";
    dueAt: string;
    scheduleId: string | null;
    xpAmount: number;
    createdAt: string;
    updatedAt: string;
    isPublic?: boolean;
    isRecurring: boolean;
    recurrence: "once" | "daily" | "weekly" | "monthly" | "custom" | null;
    recurrenceInterval: number | null;
  };
  const [tasks, setTasks] = useState<Task[]>([]);
  type MeProfile = {
    uid: string;
    name?: string;
    email?: string;
    pet_name?: string;
    current_mood?: string | null;
    equipped?: { head?: string | null };
  } | null;
  const [meProfile, setMeProfile] = useState<MeProfile>(null);
  const [profileLoaded, setProfileLoaded] = useState(false);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"" | "work" | "personal">("");
  const [dueAt, setDueAt] = useState("");
  const [notes, setNotes] = useState("");
  const [xpAmount, setXpAmount] = useState(0);
  const [isPublic, setIsPublic] = useState(false);
  useEffect(() => {
    if (user) {
      getTasks();
    }
  }, [user]);
  const [recurrence, setRecurrence] = useState<
    "once" | "daily" | "weekly" | "monthly" | "custom"
  >("once");
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);

  useEffect(() => onAuthStateChanged(auth, setUser), []);
  useEffect(() => {
    (async () => {
      setProfileLoaded(false);
      setMeProfile(null);
      if (!user) return;
      try {
        const res = await authFetch(user, "/api/users/me");
        const json = await res.json();
        setMeProfile(json);
      } catch {
      } finally {
        setProfileLoaded(true);
      }
    })();
  }, [user]);
  useEffect(() => {
    if (activeTab === "tasks" && user) {
      getTasks();
    }
  }, [activeTab, user]);

  async function handleLogin() {
    // Allow multiple popups by using a temporary Firebase app per click.
    // When a popup completes, transfer the credential into the primary auth.
    let tempApp: FirebaseApp | null = null;
    try {
      const name = `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      tempApp = initializeApp(firebaseConfig, name);
      const tempAuth = getAuth(tempApp);
      const result = await signInWithPopup(tempAuth, new GoogleAuthProvider());
      const credential = GoogleAuthProvider.credentialFromResult(result);
      if (credential) {
        await signInWithCredential(auth, credential);
      }
    } catch (err: any) {
      const code = err?.code || err?.name;
      if (
        code === "auth/cancelled-popup-request" ||
        code === "auth/popup-closed-by-user"
      ) {
        return; // ignore benign popup cancellations
      }
      alert(`Login failed: ${err?.message ?? err}`);
    } finally {
      if (tempApp) {
        try {
          await deleteApp(tempApp);
        } catch {}
      }
    }
  }

  async function handleLogout() {
    try {
      await signOut(auth);
    } catch (err: any) {
      alert(`Logout failed: ${err?.message ?? err}`);
    }
  }

  async function authFetch(u: User, path: string, init?: RequestInit) {
    const token = await u.getIdToken();
    const res = await fetch(`${BACKEND_URL}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(init?.headers ?? {}),
      },
    });
    return res;
  }

  // removed API tab helpers

  async function getTasks() {
    if (!user) return;
    setCalling(true);
    try {
      const res = await authFetch(user, "/api/users/me/tasks");
      const json = await res.json();
      setTasks(json);
    } catch (err: any) {
      // ignore
    } finally {
      setCalling(false);
    }
  }

  async function createTask() {
    if (!user) return;
    setCalling(true);
    try {
      if (!title || !category || !dueAt) {
        alert("Please fill title, category, and due date.");
        return;
      }
      const body = {
        title,
        notes,
        status: "pending",
        category,
        dueAt,
        scheduleId: null,
        xpAmount,
        isPublic,
        isRecurring: recurrence !== "once",
        recurrence,
        recurrenceInterval: recurrence === "custom" ? recurrenceInterval : null,
      };
      const res = await authFetch(user, "/api/users/me/tasks", {
        method: "POST",
        body: JSON.stringify(body),
      });
      await res.json();
      setTitle("");
      setCategory("");
      setDueAt("");
      setXpAmount(0);
      setNotes("");
      setIsPublic(false);
      await getTasks();
    } catch (err: any) {
      // ignore
    } finally {
      setCalling(false);
    }
  }

  // --- Profile updaters to avoid per-tab fetch and flicker ---
  async function setPetName(name: string | null) {
    if (!user) return;
    const res = await authFetch(user, "/api/users/me/pet-name", {
      method: "POST",
      body: JSON.stringify({ pet_name: name }),
    });
    const j = await res.json();
    setMeProfile((p) => (p ? { ...p, pet_name: j.pet_name || "" } : p));
  }

  async function equipHead(name: string) {
    if (!user) return;
    const res = await authFetch(user, "/api/users/me/equip/head", {
      method: "POST",
      body: JSON.stringify({ head: name }),
    });
    const j = await res.json();
    if (j && j.status === "success") {
      setMeProfile((p) =>
        p ? { ...p, equipped: { ...(p.equipped || {}), head: j.head } } : p
      );
    }
  }

  async function unequipHead() {
    if (!user) return;
    const res = await authFetch(user, "/api/users/me/unequip/head", {
      method: "POST",
    });
    const j = await res.json();
    if (j && j.status === "success") {
      setMeProfile((p) =>
        p
          ? { ...p, equipped: { ...(p.equipped || {}), head: j.head || null } }
          : p
      );
    }
  }

  async function setMyMood(newMood: string | null) {
    if (!user) return;
    await authFetch(user, "/api/users/me/mood", {
      method: "POST",
      body: JSON.stringify({ mood: newMood }),
    });
    setMeProfile((p) => (p ? { ...p, current_mood: newMood } : p));
  }

  async function updateTaskStatus(
    taskId: string,
    status: "pending" | "completed" | "missed"
  ) {
    if (!user) return;
    setCalling(true);
    try {
      const res = await authFetch(user, `/api/users/me/tasks/${taskId}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await res.json();
      await getTasks();

      // Check for new badges after completing a task
      if (status === "completed") {
        await authFetch(user, "/api/badges/check", { method: "POST" });
      }
    } catch (err: any) {
    } finally {
      setCalling(false);
    }
  }

  async function deleteTask(taskId: string) {
    if (!user) return;
    setCalling(true);
    try {
      const res = await authFetch(user, `/api/users/me/tasks/${taskId}`, {
        method: "DELETE",
      });
      await res.json();
      await getTasks();
    } catch (err: any) {
      // ignore
    } finally {
      setCalling(false);
    }
  }

  return (
    <div style={styles.page}>
      <header style={styles.header}>
        <div style={styles.brand}>Taskipet</div>
        {user && (
          <nav style={styles.tabs}>
            <button
              onClick={() => setActiveTab("home")}
              style={{
                ...styles.tab,
                ...(activeTab === "home" ? styles.tabActive : null),
              }}
            >
              Home
            </button>
            <button
              onClick={() => setActiveTab("tasks")}
              style={{
                ...styles.tab,
                ...(activeTab === "tasks" ? styles.tabActive : null),
              }}
            >
              Tasks
            </button>
            <button
              onClick={() => setActiveTab("friends")}
              style={{
                ...styles.tab,
                ...(activeTab === "friends" ? styles.tabActive : null),
              }}
            >
              Friends
            </button>

            <button
              onClick={() => setActiveTab("badges")}
              style={{
                ...styles.tab,
                ...(activeTab === "badges" ? styles.tabActive : null),
              }}
            >
              Badges
            </button>
            <button
              onClick={() => setActiveTab("leaderboard")}
              style={{
                ...styles.tab,
                ...(activeTab === "leaderboard" ? styles.tabActive : null),
              }}
            >
              Leaderboard
            </button>
               <button
              onClick={() => setActiveTab("stats")}
              style={{
                ...styles.tab,
                ...(activeTab === "stats" ? styles.tabActive : null),
              }}
            >
              Stats
            </button>
          </nav>
        )}
        <div>
          {!user ? (
            <button onClick={handleLogin}>Sign in</button>
          ) : (
            <button onClick={handleLogout}>Logout</button>
          )}
        </div>
      </header>

      <main style={styles.main}>
        {!user ? (
          <div
            style={{
              minHeight: "50vh",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 12,
            }}
          >
            <h2 style={{ margin: 0 }}>Welcome to Taskipet</h2>
            <p style={{ color: "#555" }}>Sign in to get started.</p>
            <button onClick={handleLogin}>Sign in</button>
          </div>
        ) : activeTab === "home" ? (
          !profileLoaded ? (
            <div
              style={{
                minHeight: 200,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              Loading…
            </div>
          ) : (
            <HomeTab
              user={user}
              tasks={tasks}
              profile={meProfile}
              onSetPetName={setPetName}
              onEquipHead={equipHead}
              onUnequipHead={unequipHead}
              backendUrl={BACKEND_URL}
            />
          )
        ) : activeTab === "tasks" ? (
          <TasksTab
            user={user}
            calling={calling}
            tasks={tasks}
            title={title}
            setTitle={setTitle}
            category={category}
            setCategory={setCategory}
            dueAt={dueAt}
            setDueAt={setDueAt}
            xpAmount={xpAmount}
            setXpAmount={setXpAmount}
            notes={notes}
            setNotes={setNotes}
            isPublic={isPublic}
            setIsPublic={setIsPublic}
            recurrence={recurrence}
            setRecurrence={setRecurrence}
            recurrenceInterval={recurrenceInterval}
            setRecurrenceInterval={setRecurrenceInterval}
            onCreateTask={createTask}
            onUpdateTaskStatus={updateTaskStatus}
            onDeleteTask={deleteTask}
          />
        ) : activeTab === "friends" ? (
          !profileLoaded ? (
            <div
              style={{
                minHeight: 200,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              Loading…
            </div>
          ) : (
            <FriendsTab
              user={user}
              backendUrl={BACKEND_URL}
              initialMood={meProfile?.current_mood ?? null}
              onSetMyMood={setMyMood}
            />
          )
        ) : activeTab === "badges" ? (
          <BadgesTab user={user} backendUrl={BACKEND_URL} />
        ) : activeTab === "leaderboard" ? (
          <LeaderboardsTab user={user} backendUrl={BACKEND_URL} />
        ) : activeTab === "stats" ? (
          <StatsTab user={user} tasks={tasks} />

        ) : null}
      </main>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  page: {
    minHeight: "100vh",
    background: "transparent",
    color: "#111",
    fontFamily:
      '-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Oxygen,Ubuntu,Cantarell,"Helvetica Neue",Arial,sans-serif',
  },
  header: {
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    padding: "12px 16px",
    borderBottom: "none",
    position: "sticky",
    zIndex: 1000,
    top: 0,
    /* Translucent header over background */
    background: "rgba(247, 244, 255, 0.7)",
    backdropFilter: "saturate(180%) blur(8px)",
    WebkitBackdropFilter: "saturate(180%) blur(8px)",
    width: "100%",
    left: 0,
    right: 0,
    boxSizing: "border-box",
  },
  brand: { fontWeight: 600 },
  tabs: { display: "flex", gap: 8, alignItems: "center" },
  tab: {
    border: "none",
    background: "transparent",
    padding: "8px 10px",
    borderBottom: "2px solid transparent",
    borderRadius: 0,
    boxShadow: "none",
    color: "#111",
  },
  tabActive: { borderBottom: "2px solid #A855F7" },
  main: {
    padding: 16,
    maxWidth: 900,
    margin: "0 auto",
    // Scrolling is handled by #root to avoid rubber-banding
    overflow: "visible",
  },
};
