import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import FriendsTab from "../src/pages/FriendsTab";
import type { User } from "firebase/auth";

const backendUrl = "http://example.test";

function fakeUserWithToken(token = "token123"): User {
  return {
    uid: "u-1",
    email: "me@example.com",
    getIdToken: vi.fn().mockResolvedValue(token),
  } as unknown as User;
}

function renderFriendsTab(
  overrides: Partial<React.ComponentProps<typeof FriendsTab>> = {}
) {
  const props: React.ComponentProps<typeof FriendsTab> = {
    user: null,
    backendUrl,
    initialMood: null,
    onSetMyMood: undefined,
    ...overrides,
  };
  return { ...render(<FriendsTab {...props} />), props };
}

const jsonResponse = (data: any, init?: ResponseInit) =>
  new Response(JSON.stringify(data), {
    status: 200,
    headers: { "Content-Type": "application/json" },
    ...init,
  });

describe("FriendsTab (basic)", () => {
  it("shows 'not signed in' prompt and disables Send Request when user is null", () => {
    renderFriendsTab({ user: null });
    expect(screen.getByText(/you are not signed in\./i)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /send request/i })
    ).toBeDisabled();
  });

  it("loads friends and requests on mount (logged-in) and uses Authorization header", async () => {
    const user = fakeUserWithToken("abc123");

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (url, init) => {
        const u = String(url);
        if (u === `${backendUrl}/api/users/me/friends`) {
          return jsonResponse([
            {
              uid: "f-1",
              name: "Alice",
              email: "alice@example.com",
              current_mood: "💪",
            },
          ]);
        }
        if (u === `${backendUrl}/api/users/me/friends/requests`) {
          return jsonResponse({
            incoming: [
              {
                id: "r-1",
                from: "u-2",
                fromEmail: "bob@example.com",
                to: user.uid,
                status: "pending",
              },
            ],
            outgoing: [
              {
                id: "r-2",
                to: "u-3",
                toEmail: "cara@example.com",
                from: user.uid,
                status: "pending",
              },
            ],
          });
        }
        return jsonResponse({});
      });

    renderFriendsTab({ user });

    // Wait until the specific /friends call happened
    await waitFor(() =>
      expect(
        fetchMock.mock.calls.some(
          ([u]) => String(u) === `${backendUrl}/api/users/me/friends`
        )
      ).toBe(true)
    );

    // Check Authorization header on that call
    const friendsCall = fetchMock.mock.calls.find(
      ([u]) => String(u) === `${backendUrl}/api/users/me/friends`
    )!;
    const friendsInit = friendsCall[1] as RequestInit;
    expect((friendsInit.headers as any).Authorization).toBe("Bearer abc123");

    // Scope to the "Your Friends" section then await Alice
    const friendsHeading = await screen.findByRole("heading", {
      name: /your friends/i,
    });
    const friendsSection = friendsHeading.closest("section")!;
    expect(
      await within(friendsSection).findByText((_, el) => {
        const txt = el?.textContent?.trim() ?? "";
        return /^Alice\b/i.test(txt); // starts with "Alice"
      })
    ).toBeInTheDocument();

    // Also assert requests section shows both emails
    const requestsHeading = screen.getByRole("heading", {
      name: /friend requests/i,
    });
    const requestsSection = requestsHeading.closest("section")!;
    expect(
      within(requestsSection).getByText(/bob@example.com/i)
    ).toBeInTheDocument();
    expect(
      within(requestsSection).getByText(/cara@example.com/i)
    ).toBeInTheDocument();
  });

  it("sends a friend request by email and clears the input", async () => {
    const user = fakeUserWithToken("tok-999");
    const ui = userEvent.setup();

    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockImplementation(async (url, init) => {
        const u = String(url);
        const method = (init?.method || "GET").toUpperCase();

        if (u === `${backendUrl}/api/users/me/friends` && method === "GET") {
          return jsonResponse([]);
        }
        if (
          u === `${backendUrl}/api/users/me/friends/requests` &&
          method === "GET"
        ) {
          return jsonResponse({ incoming: [], outgoing: [] });
        }
        if (
          u === `${backendUrl}/api/users/me/friends/requests` &&
          method === "POST"
        ) {
          return jsonResponse({});
        }
        return jsonResponse({});
      });

    renderFriendsTab({ user });

    // Wait until initial GETs happen
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());

    const input = screen.getByPlaceholderText(/friend email/i);
    await ui.type(input, "friend@example.com");

    const send = screen.getByRole("button", { name: /send request/i });
    expect(send).toBeEnabled();
    await ui.click(send);

    const post = fetchMock.mock.calls.find(
      ([u, init]) =>
        String(u) === `${backendUrl}/api/users/me/friends/requests` &&
        (init?.method || "GET").toUpperCase() === "POST"
    );
    expect(post).toBeTruthy();

    const [, init] = post!;
    const body = JSON.parse(String(init!.body));
    expect(body).toEqual({ to_email: "friend@example.com" });
    expect((init!.headers as any).Authorization).toBe("Bearer tok-999");

    expect((input as HTMLInputElement).value).toBe("");
  });
});
