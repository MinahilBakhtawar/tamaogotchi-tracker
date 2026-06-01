import type { Task } from "./TasksTab";
import type { User } from "firebase/auth";
import { useMemo, useState } from "react";

export default function StatsTab({
  user,
  tasks,
}: {
  user: User | null;
  tasks: Task[];
}) {
  const [copiedWeekly, setCopiedWeekly] = useState(false);
  const [copiedYearly, setCopiedYearly] = useState(false);

  if (!user) {
    return <p>You need to sign in to view stats.</p>;
  }

  const now = new Date();
  const sevenDaysAgo = new Date(now);
  sevenDaysAgo.setDate(now.getDate() - 7);
  const yearStart = new Date(now.getFullYear(), 0, 1);

  // --- Weekly Stats ---
  const weeklyCompletedTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.status !== "completed") return false;
      const updatedAt = new Date(t.updatedAt);
      return updatedAt >= sevenDaysAgo && updatedAt <= now;
    });
  }, [tasks]);

  const weeklyTotal = weeklyCompletedTasks.length;
  const weeklyWork = weeklyCompletedTasks.filter(
    (t) => t.category === "work"
  ).length;
  const weeklyPersonal = weeklyCompletedTasks.filter(
    (t) => t.category === "personal"
  ).length;

  // --- Yearly Stats ---
  const yearlyCompletedTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (t.status !== "completed") return false;
      const updatedAt = new Date(t.updatedAt);
      return updatedAt >= yearStart && updatedAt <= now;
    });
  }, [tasks]);

  const yearlyTotal = yearlyCompletedTasks.length;
  const yearlyWork = yearlyCompletedTasks.filter(
    (t) => t.category === "work"
  ).length;
  const yearlyPersonal = yearlyCompletedTasks.filter(
    (t) => t.category === "personal"
  ).length;

  // --- Copy Summaries ---
  const copyWeeklySummary = () => {
    const summary = `Weekly Summary:
- Total Tasks Completed: ${weeklyTotal}
- Work Tasks Completed: ${weeklyWork}
- Personal Tasks Completed: ${weeklyPersonal}
`;
    navigator.clipboard.writeText(summary);
    setCopiedWeekly(true);
    setTimeout(() => setCopiedWeekly(false), 2000);
  };

  const copyYearlySummary = () => {
    const summary = `Yearly Summary:
- Total Tasks Completed: ${yearlyTotal}
- Work Tasks Completed: ${yearlyWork}
- Personal Tasks Completed: ${yearlyPersonal}
`;
    navigator.clipboard.writeText(summary);
    setCopiedYearly(true);
    setTimeout(() => setCopiedYearly(false), 2000);
  };

  const cardStyle = {
    marginTop: 24,
    border: "1px solid #E9D5FF",
    borderRadius: 12,
    padding: 16,
    background: "#fff",
    boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
    maxWidth: 400,
  } as const;

  const buttonStyle = (copied: boolean) => ({
    marginTop: 12,
    padding: "6px 10px",
    fontSize: "0.9rem",
    borderRadius: 8,
    border: "1px solid #E9D5FF",
    background: copied ? "#A855F7" : "#fff",
    color: copied ? "#fff" : "#4B5563",
    cursor: "pointer",
    transition: "all 0.2s ease",
    // Prevent width jump when label changes to "Copied!"
    minWidth: "20ch",
  });

  return (
    <div
      style={{
        padding: 20,
        textAlign: "center",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <h1 style={{ fontSize: 24, marginBottom: 20 }}>Your Stats</h1>

      <div
        style={{
          display: "flex",
          gap: 16,
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "stretch",
          width: "100%",
          maxWidth: 900,
        }}
      >
        {/* --- Weekly Summary --- */}
        <section style={cardStyle}>
          <h2 style={{ margin: "0 0 8px 0", fontSize: "1.1rem" }}>
            Weekly Summary
          </h2>
          <p style={{ margin: "6px 0", fontSize: "0.95rem" }}>
            <strong>{weeklyTotal}</strong> Tasks Completed
          </p>
        <p style={{ margin: "6px 0", fontSize: "0.95rem" }}>
          Work: <strong>{weeklyWork}</strong>
        </p>
        <p style={{ margin: "6px 0", fontSize: "0.95rem" }}>
          Personal: <strong>{weeklyPersonal}</strong>
        </p>

        <button
          onClick={copyWeeklySummary}
          style={buttonStyle(copiedWeekly)}
        >
          {copiedWeekly ? "Copied!" : "Copy Weekly Summary"}
        </button>
        </section>

        {/* --- Yearly Summary --- */}
        <section style={cardStyle}>
          <h2 style={{ margin: "0 0 8px 0", fontSize: "1.1rem" }}>
            Yearly Summary
          </h2>
          <p style={{ margin: "6px 0", fontSize: "0.95rem" }}>
            <strong>{yearlyTotal}</strong> Tasks Completed
          </p>
        <p style={{ margin: "6px 0", fontSize: "0.95rem" }}>
          Work: <strong>{yearlyWork}</strong>
        </p>
        <p style={{ margin: "6px 0", fontSize: "0.95rem" }}>
          Personal: <strong>{yearlyPersonal}</strong>
        </p>

        <button
          onClick={copyYearlySummary}
          style={buttonStyle(copiedYearly)}
        >
          {copiedYearly ? "Copied!" : "Copy Yearly Summary"}
        </button>
        </section>
      </div>
    </div>
  );
}
