import type { User } from "firebase/auth";

type Props = {
  user: User | null;
  calling: boolean;
  onGetMe: () => Promise<void>;
  onGetTasks: () => Promise<void>;
  onCreateTask: () => Promise<void>;
  title: string;
  setTitle: (v: string) => void;
  category: "" | "work" | "personal";
  setCategory: (v: "" | "work" | "personal") => void;
  dueAt: string;
  setDueAt: (v: string) => void;
  xpAmount: number;
  setXpAmount: (v: number) => void;
  notes: string;
  setNotes: (v: string) => void;
  apiResponse: string;
};

export default function ApiTab(props: Props) {
  const {
    user,
    calling,
    onGetMe,
    onGetTasks,
    onCreateTask,
    title,
    setTitle,
    category,
    setCategory,
    dueAt,
    setDueAt,
    xpAmount,
    setXpAmount,
    notes,
    setNotes,
    apiResponse,
  } = props;

  return (
    <div>
      <h1 style={{ margin: 0, fontSize: 24 }}>API</h1>
      <p style={{ color: "#555", marginTop: 4 }}>
        {user ? (user.displayName || user.email) : "You are not signed in."}
      </p>

      <section style={{ marginTop: 16 }}>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button onClick={onGetMe} disabled={calling}>
            {calling ? "…" : "GET /api/users/me"}
          </button>
          <button onClick={onGetTasks} disabled={calling}>
            {calling ? "…" : "GET /api/users/me/tasks"}
          </button>
        </div>
      </section>

      <section style={{ marginTop: 20 }}>
        <h3 style={{ margin: "0 0 8px" }}>Create Task</h3>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <input
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ padding: "0.35rem 0.6rem", fontSize: "0.95rem" }}
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as "work" | "personal")}
            style={{ padding: "0.35rem 0.6rem", fontSize: "0.95rem" }}
          >
            <option value="" disabled>
              Category
            </option>
            <option value="work">Work</option>
            <option value="personal">Personal</option>
          </select>
          <input
            type="date"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            style={{ padding: "0.35rem 0.6rem", fontSize: "0.95rem" }}
          />
          <input
            type="number"
            placeholder="XP"
            value={xpAmount}
            onChange={(e) => setXpAmount(parseInt(e.target.value || "0", 10))}
            style={{ width: 100, padding: "0.35rem 0.6rem", fontSize: "0.95rem" }}
          />
          <input
            placeholder="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{ padding: "0.35rem 0.6rem", fontSize: "0.95rem", minWidth: 230 }}
          />
          <button
            onClick={onCreateTask}
            disabled={calling}
            title="Add task"
            style={{
              width: 24,
              height: 24,
              borderRadius: "50%",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
              lineHeight: 0,
              boxSizing: "border-box",
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M12 5v14M5 12h14" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </button>
        </div>
      </section>

      {apiResponse && (
        <section style={{ marginTop: 16 }}>
          <strong>API Response:</strong>
          <pre
            style={{
              background: "#f6f6f6",
              padding: 12,
              overflow: "auto",
              border: "1px solid #eee",
              borderRadius: 6,
            }}
          >
            {apiResponse}
          </pre>
        </section>
      )}
    </div>
  );
}
