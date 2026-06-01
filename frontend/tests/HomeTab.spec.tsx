import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import HomeTab, { type Task } from "../src/pages/HomeTab";
import type { User } from "firebase/auth";

function renderHomeTab(
  overrides: Partial<React.ComponentProps<typeof HomeTab>> = {}
) {
  const props: React.ComponentProps<typeof HomeTab> = {
    user: null,
    tasks: [] as Task[],
    profile: { pet_name: "", equipped: { head: null } },
    onSetPetName: vi.fn().mockResolvedValue(undefined),
    onEquipHead: vi.fn().mockResolvedValue(undefined),
    onUnequipHead: vi.fn().mockResolvedValue(undefined),
    backendUrl: "http://example.test",
    ...overrides,
  };
  return { ...render(<HomeTab {...props} />), props };
}

it("loads user data via fetch and updates UI (logged-in path, mocked)", async () => {
  // 1) mock fetch for /api/users/me
  const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
    new Response(
      JSON.stringify({
        xp: 120, // -> level 1, remainder 20
        streak: 3, // -> multiplier 1.15x
        dailyXp: { work: 10, personal: 5 }, // -> bars 10/50 and 5/50
        equipped: { head: "Beret" }, // -> sprite "Pet with beret"
      }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    )
  );

  // 2) fake firebase user that returns an ID token
  const fakeUser = {
    getIdToken: vi.fn().mockResolvedValue("token123"),
  } as unknown as User;

  // 3) render with user -> triggers the data fetch effect
  renderHomeTab({ user: fakeUser });

  // 4) assert fetch was called with the auth header
  await waitFor(() => {
    expect(fetchMock).toHaveBeenCalled();
  });
  const [, init] = fetchMock.mock.calls[0];
  expect((init as any).headers.Authorization).toBe("Bearer token123");

  // 5) assert UI reflects returned data
  // sprite:
  await waitFor(() =>
    expect(
      screen.getByRole("img", { name: /pet with beret/i })
    ).toBeInTheDocument()
  );
  // level
  expect(screen.getByText(/level\s+1\s+\(20\/100 xp\)/i)).toBeInTheDocument();

  //streak data
  const stats = screen.getByText(/current streak:/i).closest("div")!;
  expect(stats).toHaveTextContent(/Current Streak:\s*3\s*days/i);
  expect(stats).toHaveTextContent(/XP Multiplier:\s*1\.15\s*×/i);

  // daily bars
  expect(screen.getByText(/work:\s*10\/50 xp/i)).toBeInTheDocument();
  expect(screen.getByText(/personal:\s*5\/50 xp/i)).toBeInTheDocument();
});
