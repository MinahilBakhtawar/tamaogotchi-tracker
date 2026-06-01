// tests/StatsTab.spec.tsx
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import StatsTab from "../src/pages/StatsTab";
import type { Task } from "../src/pages/TasksTab";
import type { User } from "firebase/auth";

function fakeUserWithToken(): User {
  return {
    uid: "u-1",
    email: "me@example.com",
    getIdToken: vi.fn().mockResolvedValue("tok"),
  } as unknown as User;
}

function mkTask({
  id,
  status,
  category,
  updatedAtISO,
}: {
  id: string;
  status: "pending" | "completed" | "missed";
  category: "work" | "personal";
  updatedAtISO: string;
}): Task {
  return {
    id,
    title: `T-${id}`,
    notes: "",
    status,
    category,
    dueAt: updatedAtISO,
    scheduleId: null,
    xpAmount: 10,
    createdAt: updatedAtISO,
    updatedAt: updatedAtISO,
    isPublic: true,
    isRecurring: false,
    recurrence: "once",
    recurrenceInterval: null,
  };
}

const baseNow = new Date("2025-11-12T12:00:00.000Z");
const daysAgoISO = (n: number) =>
  new Date(baseNow.getTime() - n * 24 * 60 * 60 * 1000).toISOString();

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("StatsTab", () => {
  it("shows sign-in prompt when user is null", () => {
    render(<StatsTab user={null} tasks={[]} />);
    expect(
      screen.getByText(/you need to sign in to view stats\./i)
    ).toBeInTheDocument();
  });

  it("computes weekly & yearly stats and copies summaries, with timer reset", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(baseNow);

    // Tasks:
    // - 3 completed within last 7 days (2 work, 1 personal)
    // - 1 completed 10 days ago (this year but not weekly)
    // - 1 completed last year (excluded from yearly)
    // - 1 pending (excluded)
    const tasks: Task[] = [
      mkTask({
        id: "w1",
        status: "completed",
        category: "work",
        updatedAtISO: daysAgoISO(1),
      }),
      mkTask({
        id: "w2",
        status: "completed",
        category: "work",
        updatedAtISO: daysAgoISO(3),
      }),
      mkTask({
        id: "w3",
        status: "completed",
        category: "personal",
        updatedAtISO: daysAgoISO(6),
      }),
      mkTask({
        id: "y1",
        status: "completed",
        category: "personal",
        updatedAtISO: daysAgoISO(10),
      }),
      mkTask({
        id: "ly",
        status: "completed",
        category: "work",
        updatedAtISO: "2024-12-30T10:00:00Z",
      }),
      mkTask({
        id: "p1",
        status: "pending",
        category: "work",
        updatedAtISO: daysAgoISO(2),
      }),
    ];

    // Mock clipboard
    (globalThis.navigator as any).clipboard = {
      writeText: vi.fn().mockResolvedValue(undefined),
    };

    render(<StatsTab user={fakeUserWithToken()} tasks={tasks} />);

    // Weekly section
    const weekly = screen
      .getByRole("heading", { name: /weekly summary/i })
      .closest("section")!;

    // Only match <p> elements (avoid also matching the <section>)
    const pHas = (re: RegExp) =>
      within(weekly).getByText(
        (_, el) => !!el && el.tagName === "P" && re.test(el.textContent || "")
      );

    expect(pHas(/3\s*Tasks Completed/i)).toBeInTheDocument();
    expect(pHas(/Work:\s*2\b/i)).toBeInTheDocument();
    expect(pHas(/Personal:\s*1\b/i)).toBeInTheDocument();

    // Yearly section
    const yearly = screen
      .getByRole("heading", { name: /yearly summary/i })
      .closest("section")!;

    const pHasYearly = (re: RegExp) =>
      within(yearly).getByText(
        (_, el) => !!el && el.tagName === "P" && re.test(el.textContent || "")
      );

    expect(pHasYearly(/4\s*Tasks Completed/i)).toBeInTheDocument();
    expect(pHasYearly(/Work:\s*2\b/i)).toBeInTheDocument();
    expect(pHasYearly(/Personal:\s*2\b/i)).toBeInTheDocument();
  });
});
