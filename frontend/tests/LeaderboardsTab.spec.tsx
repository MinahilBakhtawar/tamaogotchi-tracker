// tests/LeaderboardsTab.spec.tsx
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import LeaderboardsTab from "../src/pages/LeaderboardsTab";
import type { User } from "firebase/auth";

const backendUrl = "http://example.test";

function fakeUserWithToken(token = "abc123"): User {
  return {
    uid: "me-1",
    email: "me@example.com",
    getIdToken: vi.fn().mockResolvedValue(token),
  } as unknown as User;
}

const jsonResponse = (data: any, init?: ResponseInit) =>
  new Response(JSON.stringify(data), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });

afterEach(() => {
  vi.clearAllMocks();
});

describe("LeaderboardsTab", () => {
  it("renders both leaderboards sorted correctly and uses Authorization headers", async () => {
    const user = fakeUserWithToken("tok-777");

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (url, init) => {
        const u = String(url);
        const method = (init?.method || "GET").toUpperCase();

        if (u === `${backendUrl}/api/users/me` && method === "GET") {
          return jsonResponse({
            uid: "me-1",
            name: "Me",
            email: "me@example.com",
            xp: 250, // Level 2
            streak: 7,
          });
        }

        if (u === `${backendUrl}/api/users/me/friends` && method === "GET") {
          return jsonResponse([
            { uid: "me-1", name: "Me", email: "me@example.com" }, // should be skipped
            { uid: "u-a", name: "Alice", email: "alice@example.com" },
            { uid: "u-b", name: "Bob", email: "bob@example.com" },
          ]);
        }

        if (u === `${backendUrl}/api/users/u-a` && method === "GET") {
          return jsonResponse({
            uid: "u-a",
            email: "alice@example.com",
            xp: 380, // Level 3
            streak: 2,
          });
        }
        if (u === `${backendUrl}/api/users/u-b` && method === "GET") {
          return jsonResponse({
            uid: "u-b",
            email: "bob@example.com",
            xp: 90, // Level 0
            streak: 12,
          });
        }

        return jsonResponse({});
      });

    render(<LeaderboardsTab user={user} backendUrl={backendUrl} />);

    // Ensure /api/users/me was called and check Authorization header
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([u]) => String(u) === `${backendUrl}/api/users/me`
        )
      ).toBe(true)
    );
    const meCall = fetchMock.mock.calls.find(
      ([u]) => String(u) === `${backendUrl}/api/users/me`
    )!;
    const meInit = meCall[1] as RequestInit;
    expect((meInit.headers as any).Authorization).toBe("Bearer tok-777");

    // ----- Top Levels -----
    const levelsHeading = await screen.findByRole("heading", {
      name: /top levels/i,
    });
    const levelsBox = levelsHeading.closest("div")!;

    // #1 Alice (380 XP, Level 3)
    expect(within(levelsBox).getByText(/#1\s+Alice/i)).toBeInTheDocument();
    expect(
      within(levelsBox).getByText(/Level 3 \(380 XP\)/i)
    ).toBeInTheDocument();

    // #2 Me (Level 2, 250 XP) + "You" indicator
    expect(within(levelsBox).getByText(/#2\s+Me/i)).toBeInTheDocument();
    expect(within(levelsBox).getByText(/✨ \(You\)/i)).toBeInTheDocument();
    expect(
      within(levelsBox).getByText(/Level 2 \(250 XP\)/i)
    ).toBeInTheDocument();

    // #3 Bob (Level 0, 90 XP)
    expect(within(levelsBox).getByText(/#3\s+Bob/i)).toBeInTheDocument();
    expect(
      within(levelsBox).getByText(/Level 0 \(90 XP\)/i)
    ).toBeInTheDocument();

    // ----- Top Streaks -----
    const streaksHeading = screen.getByRole("heading", {
      name: /top streaks/i,
    });
    const streaksBox = streaksHeading.closest("div")!;

    // #1 Bob - 12 day streak
    const bobRow = within(streaksBox)
      .getByText(/#1\s+Bob/i)
      .closest("div")!;
    expect(within(bobRow).getByText(/\b12 day streak\b/i)).toBeInTheDocument();

    // #2 Me - 7 day streak + "You"
    const meRow = within(streaksBox)
      .getByText(/#2\s+Me/i)
      .closest("div")!;
    expect(within(meRow).getByText(/✨ \(You\)/i)).toBeInTheDocument();
    expect(within(meRow).getByText(/\b7 day streak\b/i)).toBeInTheDocument();

    // #3 Alice - 2 day streak (scope to Alice row OR use word-boundary regex)
    const aliceRow = within(streaksBox)
      .getByText(/#3\s+Alice/i)
      .closest("div")!;
    expect(within(aliceRow).getByText(/\b2 day streak\b/i)).toBeInTheDocument();

    // No extra rows (#4 should not exist)
    expect(screen.queryByText(/^#4\b/)).toBeNull();
  });

  it("renders headings but no rows when user is null", () => {
    render(<LeaderboardsTab user={null} backendUrl={backendUrl} />);
    expect(
      screen.getByRole("heading", { name: /leaderboard/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /top levels/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: /top streaks/i })
    ).toBeInTheDocument();
    expect(screen.queryByText(/^#\d+\s+/)).toBeNull();
  });
});
