import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import BadgesTab from "../src/pages/BadgesTab";
import type { User } from "firebase/auth";

const backendUrl = "http://example.test";

function fakeUserWithToken(token = "tok-badges"): User {
  return {
    uid: "u-1",
    email: "me@example.com",
    getIdToken: vi.fn().mockResolvedValue(token),
  } as unknown as User;
}

function renderBadgesTab(
  overrides: Partial<React.ComponentProps<typeof BadgesTab>> = {}
) {
  const props: React.ComponentProps<typeof BadgesTab> = {
    user: null,
    backendUrl,
    ...overrides,
  };
  return { ...render(<BadgesTab {...props} />), props };
}

const jsonResponse = (data: any, init?: ResponseInit) =>
  new Response(JSON.stringify(data), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });

describe("BadgesTab", () => {
  it("shows sign-in prompt when user is null", () => {
    renderBadgesTab({ user: null });
    expect(
      screen.getByText(/you need to sign in to view badges\./i)
    ).toBeInTheDocument();
  });

  it("fetches badges with Authorization header, shows loading, then renders grouped & tier-sorted badges", async () => {
    const user = fakeUserWithToken("abc123");

    // Return two categories: consistency (3 tiers) and momentum (1)
    const badgesPayload = [
      {
        id: "c-b",
        name: "Streak Novice",
        category: "consistency",
        description: "Hit a small streak",
        tier: "bronze",
        unlocked: true,
      },
      {
        id: "c-g",
        name: "Streak Master",
        category: "consistency",
        description: "Huge streak",
        tier: "gold",
        unlocked: false,
      },
      {
        id: "c-s",
        name: "Streak Pro",
        category: "consistency",
        description: "Solid streak",
        tier: "silver",
        unlocked: true,
      },
      {
        id: "m-s",
        name: "Momentum Pro",
        category: "momentum",
        description: "Keep going!",
        tier: "silver",
        unlocked: false,
      },
    ];

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (url, init) => {
        if (String(url) === `${backendUrl}/api/badges`) {
          return jsonResponse(badgesPayload);
        }
        return jsonResponse({});
      });

    renderBadgesTab({ user });

    // Shows loading first
    expect(screen.getByText(/loading badges/i)).toBeInTheDocument();

    // Wait until badges are rendered (consistency appears first by design)
    const consistencyHeading = await screen.findByRole("heading", {
      name: /consistency/i,
    });
    // Loading disappears
    expect(screen.queryByText(/loading badges/i)).toBeNull();

    // Authorization header was sent
    const [, init] = fetchMock.mock.calls.find(
      ([u]) => String(u) === `${backendUrl}/api/badges`
    )!;
    expect((init!.headers as any).Authorization).toBe("Bearer abc123");

    // Sections are ordered by categoryOrder: consistency, balance, momentum.
    const momentumHeading = screen.getByRole("heading", { name: /momentum/i });
    expect(
      consistencyHeading.compareDocumentPosition(momentumHeading) &
        Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // "balance" wasn't in payload, so no section for it
    expect(
      screen.queryByRole("heading", { name: /balance/i })
    ).not.toBeInTheDocument();

    // Inside Consistency: badges sorted by tier bronze -> silver -> gold
    const consistencySection = consistencyHeading.closest("section")!;
    const novice = within(consistencySection).getByText(/streak novice/i);
    const pro = within(consistencySection).getByText(/streak pro/i);
    const master = within(consistencySection).getByText(/streak master/i);

    expect(
      novice.compareDocumentPosition(pro) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();
    expect(
      pro.compareDocumentPosition(master) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy();

    // Momentum section contains its single silver badge (and tier label appears)
    const momentumSection = momentumHeading.closest("section")!;
    expect(
      within(momentumSection).getByText(/momentum pro/i)
    ).toBeInTheDocument();
    expect(within(momentumSection).getByText(/silver/i)).toBeInTheDocument();
  });
});
