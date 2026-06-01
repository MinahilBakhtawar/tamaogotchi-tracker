import { useEffect, useState } from "react";
import type { User } from "firebase/auth";

type Friend = {
  uid: string;
  name: string;
  email: string;
  xp: number;
  streak: number;
};

type Props = {
  user: User | null;
  backendUrl: string;
};

function getLevel(xp: number): number {
  return Math.floor(xp / 100);
}

export default function LeaderboardsTab({ user, backendUrl }: Props) {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [me, setMe] = useState<Friend | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!user) return;

    (async () => {
      setLoading(true);
      try {
        const token = await user.getIdToken();

        // Get own profile
        const meRes = await fetch(`${backendUrl}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const meJson = await meRes.json();
        const meData: Friend = {
          uid: meJson.uid,
          name: meJson.name ?? meJson.email,
          email: meJson.email,
          xp: meJson.xp ?? 0,
          streak: meJson.streak ?? 0,
        };
        setMe(meData);

        // Get friends list
        const friendsRes = await fetch(`${backendUrl}/api/users/me/friends`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const friendList = await friendsRes.json();

        const enriched: Friend[] = [];

        for (const f of friendList) {
          // Avoid duplicate if current user is in friends list
          if (f.uid === meData.uid) continue;

          try {
            const detailRes = await fetch(`${backendUrl}/api/users/${f.uid}`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            const detail = await detailRes.json();
            enriched.push({
              uid: f.uid,
              name: f.name ?? f.email,
              email: f.email,
              xp: detail.xp ?? 0,
              streak: detail.streak ?? 0,
            });
          } catch (err) {
            console.warn(`Failed to fetch friend: ${f.uid}`, err);
          }
        }

        setFriends(enriched);
      } catch (err) {
        console.error("Failed to load leaderboard:", err);
      } finally {
        setLoading(false);
      }
    })();
  }, [user, backendUrl]);

  // Combine me + friends
  const leaderboard: Friend[] = me ? [me, ...friends] : [...friends];

  const sortedByXp = [...leaderboard].sort((a, b) => b.xp - a.xp);
  const sortedByStreak = [...leaderboard].sort((a, b) => b.streak - a.streak);

  const renderLeaderboard = (
    title: string,
    data: Friend[],
    key: "xp" | "streak"
  ) => (
    <div style={{ marginTop: 24, width: "100%", maxWidth: 500 }}>
      <h3 style={{ fontSize: 18, marginBottom: 8 }}>{title}</h3>
      <div
        style={{
          background: "#fff",
          border: "1px solid #E9D5FF",
          borderRadius: 12,
          overflow: "hidden",
        }}
      >
        {data.map((friend, i) => {
          const isMe = friend.email === user?.email;
          return (
            <div
              key={friend.uid}
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "10px 14px",
                background: isMe
                  ? "#f0fdf4"
                  : i % 2 === 0
                  ? "#f9f9f9"
                  : "#ffffff",
                fontWeight: isMe ? "bold" : "normal",
                color: isMe ? "#166534" : "#000",
                borderBottom: "1px solid #eee",
              }}
            >
              <span>
                #{i + 1} {friend.name}{" "}
                {isMe && <span style={{ fontSize: 12 }}>✨ (You)</span>}
              </span>
              <span>
                {key === "xp"
                  ? `Level ${getLevel(friend.xp)} (${friend.xp} XP)`
                  : `🔥 ${friend.streak} day streak`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );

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
      <h1 style={{ fontSize: 24, marginBottom: 20 }}>Leaderboard</h1>
      {loading ? (
        <div>Loading leaderboard…</div>
      ) : (
        <>
          {renderLeaderboard("Top Levels", sortedByXp, "xp")}
          {renderLeaderboard("Top Streaks", sortedByStreak, "streak")}
        </>
      )}
    </div>
  );
}
