import type { User } from "firebase/auth";
import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check } from "lucide-react";

export type Task = {
  id: string;
  title: string;
  notes: string;
  status: "pending" | "completed" | "missed";
  category: "work" | "personal";
  dueAt: string;
  scheduleId: string | null;
  xpAmount: number;
  createdAt: string;
  updatedAt: string;
  isPublic?: boolean;
  isRecurring: boolean;
  recurrence: "once" | "daily" | "weekly" | "monthly" | "custom" | null;
  recurrenceInterval: number | null; // if custom
};

type Props = {
  user: User | null;
  calling: boolean;
  tasks: Task[];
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
  isPublic: boolean;
  setIsPublic: (v: boolean) => void;
  onCreateTask: () => Promise<void>;
  onUpdateTaskStatus: (
    id: string,
    status: "pending" | "completed" | "missed"
  ) => Promise<void>;
  onDeleteTask: (id: string) => Promise<void>;

  recurrence: "once" | "daily" | "weekly" | "monthly" | "custom";
  setRecurrence: (
    v: "once" | "daily" | "weekly" | "monthly" | "custom"
  ) => void;
  recurrenceInterval: number;
  setRecurrenceInterval: (v: number) => void;
};

export default function TasksTab(props: Props) {
  const {
    user,
    calling,
    tasks,
    title,
    setTitle,
    category,
    setCategory,
    dueAt,
    setDueAt,
    xpAmount,
    setXpAmount,
    notes,
    isPublic,
    setIsPublic,
    recurrence,
    recurrenceInterval,
    setRecurrence,
    setRecurrenceInterval,
    setNotes,
    onCreateTask,
    onUpdateTaskStatus,
    onDeleteTask,
  } = props;

  if (!user) {
    return <p>You need to sign in to view tasks.</p>;
  }

  // Difficulty ↔ XP mapping
  const DIFFICULTY_OPTIONS = [
    { value: "easy", label: "Easy", xp: 10 },
    { value: "medium", label: "Medium", xp: 25 },
    { value: "hard", label: "Hard", xp: 50 },
  ] as const;

  const difficultyForXp = (xp: number): "" | "easy" | "medium" | "hard" => {
    if (xp === 10) return "easy";
    if (xp === 25) return "medium";
    if (xp === 50) return "hard";
    return "";
  };

  const labelForXp = (xp: number): string | null => {
    const found = DIFFICULTY_OPTIONS.find((o) => o.xp === xp);
    return found ? found.label : null;
  };

  const renderMeta = (t: Task): ReactNode => {
    const items: ReactNode[] = [];
    items.push(<span key="due">Due {t.dueAt}</span>);
    items.push(
      <span key="vis">{t.isPublic === false ? "Private" : "Public"}</span>
    );
    if (t.category)
      items.push(
        <span key="cat">
          {t.category.charAt(0).toUpperCase() + t.category.slice(1)}
        </span>
      );
    if (typeof t.xpAmount === "number") {
      const label = labelForXp(t.xpAmount);
      items.push(<span key="xp">{label ?? `${t.xpAmount} XP`}</span>);
    }
    if (t.notes) items.push(<span key="notes">{t.notes}</span>);
    if (t.recurrence) {
      let recurText = "";

      switch (t.recurrence) {
        case "daily":
          recurText = "Daily";
          break;
        case "weekly":
          recurText = "Weekly";
          break;
        case "monthly":
          recurText = "Monthly";
          break;
        case "custom":
          recurText = t.recurrenceInterval
            ? `Every ${t.recurrenceInterval} day${
                t.recurrenceInterval > 1 ? "s" : ""
              }`
            : "";
          break;
        case "once":
          recurText = "Once";
          break;
        default:
          recurText = "";
      }

      if (recurText) items.push(<span key="recur">{recurText}</span>);
    }

    const out: ReactNode[] = [];
    items.forEach((el, i) => {
      if (i > 0) {
        out.push(
          <span
            key={`sep-${i}`}
            style={{ padding: "0 6px", color: "#bbb" }}
            aria-hidden="true"
          >
            •
          </span>
        );
      }
      out.push(el);
    });
    return out;
  };

  const dateRef = useRef<HTMLInputElement | null>(null);

  return (
    <div style={{ paddingTop: 38 }}>
      <h1 style={{ margin: 0, fontSize: 24 }}>Tasks</h1>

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
        <h3 style={{ margin: "0 0 8px" }}>Create Task</h3>
        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
          }}
        >
          <input
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={{ padding: "0.35rem 0.6rem", fontSize: "0.95rem" }}
          />
          <Dropdown
            label="Category"
            value={category}
            onChange={(v) => setCategory(v as any)}
            options={[
              { value: "work", label: "Work" },
              { value: "personal", label: "Personal" },
            ]}
          />

          <Dropdown
            label="Repeat"
            value={recurrence}
            onChange={(v) => setRecurrence(v as any)}
            options={[
              { value: "once", label: "Once" },
              { value: "daily", label: "Daily" },
              { value: "weekly", label: "Weekly" },
              { value: "monthly", label: "Monthly" },
              { value: "custom", label: "Custom" },
            ]}
          />
          {recurrence === "custom" && (
            <input
              type="number"
              min={1}
              value={recurrenceInterval}
              onChange={(e) => setRecurrenceInterval(parseInt(e.target.value))}
              placeholder="Repeat"
              style={{
                width: 100,
                padding: "0.35rem 0.6rem",
                fontSize: "0.95rem",
              }}
            />
          )}

          <div style={{ position: "relative", display: "inline-block" }}>
            <input
              type="date"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
              style={{
                padding: "0.35rem 0.6rem",
                fontSize: "0.95rem",
                color: dueAt ? "#000" : "transparent",
                position: "relative",
                zIndex: 2,
                backgroundColor: "#fff",
              }}
              ref={dateRef}
              className={`${!dueAt ? "date-empty " : ""}no-type-date`}
              inputMode="none"
              onKeyDown={(e) => e.preventDefault()}
              onBeforeInput={(e) => e.preventDefault()}
              onPaste={(e) => e.preventDefault()}
              onMouseDown={(e) => {
                const el = dateRef.current as any;
                if (el && typeof el.showPicker === "function") {
                  e.preventDefault();
                  el.showPicker();
                }
              }}
            />
            {!dueAt && (
              <span
                style={{
                  position: "absolute",
                  left: "10px",
                  top: "6px",
                  color: "#888",
                  fontSize: "0.95rem",
                  pointerEvents: "none",
                  zIndex: 3,
                }}
              >
                {recurrence === "once" ? "Due at" : "Start at"}
              </span>
            )}
          </div>
          <Dropdown
            label="Difficulty"
            value={difficultyForXp(xpAmount)}
            onChange={(v) => {
              const opt = DIFFICULTY_OPTIONS.find((o) => o.value === v);
              if (opt) setXpAmount(opt.xp);
            }}
            options={DIFFICULTY_OPTIONS.map(({ value, label }) => ({
              value,
              label,
            }))}
          />
          <Dropdown
            label="Visibility"
            value={isPublic ? "public" : "private"}
            onChange={(v) => setIsPublic(v === "public")}
            options={[
              { value: "public", label: "Public" },
              { value: "private", label: "Private" },
            ]}
          />
          <input
            placeholder="Notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            style={{
              padding: "0.35rem 0.6rem",
              fontSize: "0.95rem",
              minWidth: 245,
            }}
          />
          <button
            onClick={onCreateTask}
            disabled={calling}
            title="Add task"
            style={{
              width: 28,
              height: 28,
              borderRadius: "50%",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              padding: 0,
              lineHeight: 0,
              boxSizing: "border-box",
            }}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M12 5v14M5 12h14"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      </section>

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
        <h3 style={{ margin: "0 0 8px" }}>Active Tasks</h3>
        {tasks.filter((t) => t.status === "pending").length === 0 ? (
          <p style={{ color: "#666" }}>No active tasks.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {(() => {
              const list = tasks.filter((t) => t.status === "pending");
              return list.map((t, i) => (
                <li
                  key={t.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    borderBottom: i === list.length - 1 ? "none" : "1px solid #eee",
                  }}
                >
                  <div
                    style={{ display: "flex", gap: 12, alignItems: "center" }}
                  >
                    <button
                      title="Mark complete"
                      onClick={() => onUpdateTaskStatus(t.id, "completed")}
                      disabled={calling}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        border: "1px solid #ddd",
                        background: "#fff",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "background-color 120ms ease",
                        cursor: "pointer",
                        padding: 0,
                        lineHeight: 0,
                        boxSizing: "border-box",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = "#f3f3f3")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "#fff")
                      }
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M5 13l4 4L19 7"
                          stroke="#374151"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <span style={{ fontWeight: 500 }}>{t.title}</span>
                    <span
                      style={{
                        color: "#666",
                        fontSize: 12,
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      {renderMeta(t)}
                    </span>
                  </div>
                  <button
                    title="Delete task"
                    onClick={() => onDeleteTask(t.id)}
                    disabled={calling}
                    style={{
                      border: "none",
                      background: "transparent",
                      padding: 4,
                    }}
                    onMouseEnter={(e) => {
                      const svg = e.currentTarget.querySelector(
                        "circle"
                      ) as SVGCircleElement | null;
                      if (svg) svg.setAttribute("fill", "#b91c1c");
                    }}
                    onMouseLeave={(e) => {
                      const svg = e.currentTarget.querySelector(
                        "circle"
                      ) as SVGCircleElement | null;
                      if (svg) svg.setAttribute("fill", "#dc2626");
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <circle cx="12" cy="12" r="10" fill="#dc2626" />
                      <rect
                        x="6"
                        y="11"
                        width="12"
                        height="2"
                        fill="#fff"
                        rx="1"
                      />
                    </svg>
                  </button>
                </li>
              ));
            })()}
          </ul>
        )}
      </section>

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
        <h3 style={{ margin: "0 0 8px" }}>Completed Tasks</h3>
        {tasks.filter((t) => t.status === "completed").length === 0 ? (
          <p style={{ color: "#666" }}>No completed tasks.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {(() => {
              const list = tasks.filter((t) => t.status === "completed");
              return list.map((t, i) => (
                <li
                  key={t.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    borderBottom: i === list.length - 1 ? "none" : "1px solid #eee",
                  }}
                >
                  <div
                    style={{ display: "flex", gap: 12, alignItems: "center" }}
                  >
                    <button
                      title="Mark incomplete"
                      onClick={() => onUpdateTaskStatus(t.id, "pending")}
                      disabled={calling}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        border: "1px solid #58CC02", // Duolingo green
                        background: "#58CC02",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "background-color 120ms ease",
                        cursor: "pointer",
                        padding: 0,
                        lineHeight: 0,
                        boxSizing: "border-box",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = "#4EB202")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "#58CC02")
                      }
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M5 13l4 4L19 7"
                          stroke="#fff"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <span style={{ color: "#666", fontWeight: 500 }}>
                      {t.title}
                    </span>
                    <span
                      style={{
                        color: "#888",
                        fontSize: 12,
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      {renderMeta(t)}
                    </span>
                  </div>
                  <button
                    title="Delete task"
                    onClick={() => onDeleteTask(t.id)}
                    disabled={calling}
                    style={{
                      border: "none",
                      background: "transparent",
                      padding: 4,
                    }}
                    onMouseEnter={(e) => {
                      const svg = e.currentTarget.querySelector(
                        "circle"
                      ) as SVGCircleElement | null;
                      if (svg) svg.setAttribute("fill", "#b91c1c");
                    }}
                    onMouseLeave={(e) => {
                      const svg = e.currentTarget.querySelector(
                        "circle"
                      ) as SVGCircleElement | null;
                      if (svg) svg.setAttribute("fill", "#dc2626");
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <circle cx="12" cy="12" r="10" fill="#dc2626" />
                      <rect
                        x="6"
                        y="11"
                        width="12"
                        height="2"
                        fill="#fff"
                        rx="1"
                      />
                    </svg>
                  </button>
                </li>
              ));
            })()}
          </ul>
        )}
      </section>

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
        <h3 style={{ margin: "0 0 8px" }}>Missed Tasks</h3>
        {tasks.filter((t) => t.status === "missed").length === 0 ? (
          <p style={{ color: "#666" }}>No missed tasks.</p>
        ) : (
          <ul style={{ listStyle: "none", padding: 0, margin: 0 }}>
            {(() => {
              const list = tasks.filter((t) => t.status === "missed");
              return list.map((t, i) => (
                <li
                  key={t.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    borderBottom: i === list.length - 1 ? "none" : "1px solid #eee",
                  }}
                >
                  <div
                    style={{ display: "flex", gap: 12, alignItems: "center" }}
                  >
                    <button
                      title="Mark complete"
                      onClick={() => onUpdateTaskStatus(t.id, "completed")}
                      disabled={calling}
                      style={{
                        width: 24,
                        height: 24,
                        borderRadius: "50%",
                        border: "1px solid #ddd",
                        background: "#fff",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                        transition: "background-color 120ms ease",
                        cursor: "pointer",
                        padding: 0,
                        lineHeight: 0,
                        boxSizing: "border-box",
                      }}
                      onMouseEnter={(e) =>
                        (e.currentTarget.style.backgroundColor = "#f3f3f3")
                      }
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.backgroundColor = "#fff")
                      }
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path
                          d="M5 13l4 4L19 7"
                          stroke="#374151"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                    <span style={{ fontWeight: 500 }}>{t.title}</span>
                    <span
                      style={{
                        color: "#666",
                        fontSize: 12,
                        display: "inline-flex",
                        alignItems: "center",
                      }}
                    >
                      {renderMeta(t)}
                    </span>
                  </div>
                  <button
                    title="Delete task"
                    onClick={() => onDeleteTask(t.id)}
                    disabled={calling}
                    style={{
                      border: "none",
                      background: "transparent",
                      padding: 4,
                    }}
                  >
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <circle cx="12" cy="12" r="10" fill="#dc2626" />
                      <rect
                        x="6"
                        y="11"
                        width="12"
                        height="2"
                        fill="#fff"
                        rx="1"
                      />
                    </svg>
                  </button>
                </li>
              ));
            })()}
          </ul>
        )}
      </section>
    </div>
  );
}

type DDOption = { value: string; label: string };

function Dropdown({
  label,
  value,
  onChange,
  options,
  style,
}: {
  label: string;
  value: string | "";
  onChange: (v: string) => void;
  options: DDOption[];
  style?: React.CSSProperties;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (!open) return;
      const t = e.target as Node;
      if (!btnRef.current?.contains(t) && !menuRef.current?.contains(t)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div style={{ position: "relative", display: "inline-block", ...style }}>
      <button
        ref={btnRef}
        type="button"
        onClick={() => setOpen((o) => !o)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          background: "#fff",
          backgroundColor: "#fff",
          color: "#555",
          border: "1px solid #E9D5FF",
          borderRadius: 10,
          padding: "0.35rem 0.6rem",
          fontSize: "0.95rem",
          fontWeight: 400,
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
      >
        <span style={{ textTransform: "none" }}>
          {selected?.label || label}
        </span>
        <ChevronDown size={16} />
      </button>
      {open && (
        <div
          ref={menuRef}
          role="listbox"
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            left: 0,
            minWidth: 160,
            background: "#fff",
            border: "1px solid #E9D5FF",
            borderRadius: 10,
            boxShadow: "0 6px 18px rgba(0,0,0,0.06)",
            zIndex: 20,
            padding: 6,
          }}
        >
          {options.map((o) => (
            <button
              key={o.value}
              role="option"
              aria-selected={o.value === value}
              onClick={() => {
                onChange(o.value);
                setOpen(false);
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                padding: "6px 8px",
                background: o.value === value ? "#F3E8FF" : "transparent",
                border: "none",
                color: "#555",
                borderRadius: 8,
                cursor: "pointer",
                fontWeight: 400,
                fontSize: "0.95rem",
              }}
              onMouseEnter={(e) => {
                if (o.value !== value)
                  e.currentTarget.style.backgroundColor = "#F8F5FF";
              }}
              onMouseLeave={(e) => {
                if (o.value !== value)
                  e.currentTarget.style.backgroundColor = "transparent";
              }}
            >
              <span>{o.label}</span>
              {o.value === value ? <Check size={16} /> : null}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
