import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import TasksTab, { type Task } from "../src/pages/TasksTab";
import type { User } from "firebase/auth";
import { useState } from "react";

// --- Small harness to provide the controlled parent state ---
function TasksHarness({
  user,
  tasks,
  calling = false,
  onCreateTask = vi.fn(),
  onUpdateTaskStatus = vi.fn(),
  onDeleteTask = vi.fn(),
}: {
  user: User | null;
  tasks: Task[];
  calling?: boolean;
  onCreateTask?: () => Promise<void>;
  onUpdateTaskStatus?: (id: string, s: Task["status"]) => Promise<void>;
  onDeleteTask?: (id: string) => Promise<void>;
}) {
  // Controlled fields the parent normally owns
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<"" | "work" | "personal">("");
  const [dueAt, setDueAt] = useState("");
  const [xpAmount, setXpAmount] = useState(10);
  const [notes, setNotes] = useState("");
  const [isPublic, setIsPublic] = useState(true);
  const [recurrence, setRecurrence] = useState<
    "once" | "daily" | "weekly" | "monthly" | "custom"
  >("once");
  const [recurrenceInterval, setRecurrenceInterval] = useState(1);

  return (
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
      onCreateTask={onCreateTask}
      onUpdateTaskStatus={onUpdateTaskStatus}
      onDeleteTask={onDeleteTask}
    />
  );
}

const fakeUser = { uid: "u1" } as unknown as User;

const sampleTasks: Task[] = [
  {
    id: "t1",
    title: "Write report",
    notes: "Q4 numbers",
    status: "pending",
    category: "work",
    dueAt: "2025-11-12",
    scheduleId: null,
    xpAmount: 25,
    createdAt: "2025-11-01",
    updatedAt: "2025-11-01",
    isPublic: true,
    isRecurring: false,
    recurrence: "once",
    recurrenceInterval: null,
  },
  {
    id: "t2",
    title: "Gym",
    notes: "",
    status: "completed",
    category: "personal",
    dueAt: "2025-11-10",
    scheduleId: null,
    xpAmount: 10,
    createdAt: "2025-11-01",
    updatedAt: "2025-11-10",
    isPublic: false,
    isRecurring: false,
    recurrence: "once",
    recurrenceInterval: null,
  },
  {
    id: "t3",
    title: "Call mom",
    notes: "",
    status: "missed",
    category: "personal",
    dueAt: "2025-11-08",
    scheduleId: null,
    xpAmount: 10,
    createdAt: "2025-11-01",
    updatedAt: "2025-11-08",
    isPublic: true,
    isRecurring: false,
    recurrence: "once",
    recurrenceInterval: null,
  },
];

describe("TasksTab (basic)", () => {
  it("shows sign-in prompt when user is null", () => {
    render(<TasksHarness user={null} tasks={[]} />);
    expect(
      screen.getByText(/you need to sign in to view tasks\./i)
    ).toBeInTheDocument();
  });

  it("renders active/completed/missed lists and calls status update/delete correctly", async () => {
    const onUpdateTaskStatus = vi.fn();
    const onDeleteTask = vi.fn();
    const user = userEvent.setup();

    render(
      <TasksHarness
        user={fakeUser}
        tasks={sampleTasks}
        onUpdateTaskStatus={onUpdateTaskStatus}
        onDeleteTask={onDeleteTask}
      />
    );

    // Active task row
    const activeHeading = screen.getByRole("heading", {
      name: /active tasks/i,
    });
    const activeSection = activeHeading.closest("section")!;
    expect(
      within(activeSection).getByText(/write report/i)
    ).toBeInTheDocument();

    // Completed
    const completedHeading = screen.getByRole("heading", {
      name: /completed tasks/i,
    });
    const completedSection = completedHeading.closest("section")!;
    expect(within(completedSection).getByText(/gym/i)).toBeInTheDocument();

    // Missed
    const missedHeading = screen.getByRole("heading", {
      name: /missed tasks/i,
    });
    const missedSection = missedHeading.closest("section")!;
    expect(within(missedSection).getByText(/call mom/i)).toBeInTheDocument();

    // Click "Mark complete" on the active item
    const activeRow = within(activeSection)
      .getByText(/write report/i)
      .closest("li")!;
    await user.click(
      within(activeRow).getByRole("button", { name: /mark complete/i })
    );
    expect(onUpdateTaskStatus).toHaveBeenCalledWith("t1", "completed");

    // Click "Delete task" on the same row
    await user.click(
      within(activeRow).getByRole("button", { name: /delete task/i })
    );
    expect(onDeleteTask).toHaveBeenCalledWith("t1");
  });

  it("clicking Add task triggers onCreateTask", async () => {
    const onCreateTask = vi.fn();
    const user = userEvent.setup();

    render(
      <TasksHarness user={fakeUser} tasks={[]} onCreateTask={onCreateTask} />
    );

    // Button is only an icon; use its title attribute
    await user.click(screen.getByRole("button", { name: /add task/i }));
    expect(onCreateTask).toHaveBeenCalledTimes(1);
  });
});
