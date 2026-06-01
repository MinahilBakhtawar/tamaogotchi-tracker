import { useState, useEffect } from "react";
import { Medal, Trophy, Lock, Crown } from "lucide-react";

export type Badge = {
  id: string;
  name: string;
  category: "consistency" | "momentum" | "balance";
  description: string;
  threshold?: number;
  tier: "bronze" | "silver" | "gold";
  unlocked: boolean;
  subcategory?: "work" | "personal"; // Add subcategory to distinguish
};

const tierColors: Record<Badge["tier"], string> = {
  bronze: "#cd7f32",
  silver: "#c0c0c0",
  gold: "#d4af37",
};

const tierIcons: Record<Badge["tier"], React.ComponentType<any>> = {
  bronze: Crown,
  silver: Trophy,
  gold: Medal,
};



const categoryOrder: Badge["category"][] = ["consistency", "balance", "momentum"];

export default function BadgesTab({ user, backendUrl }: { user: any; backendUrl: string }) {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const fetchBadges = async () => {
      try {
        const token = await user.getIdToken();
        const response = await fetch(`${backendUrl}/api/badges`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setBadges(data);
        }
      } catch (error) {
        console.error("Error fetching badges:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchBadges();
  }, [user, backendUrl]);

  if (!user) {
    return <p>You need to sign in to view badges.</p>;
  }

  if (loading) {
    return <p>Loading badges...</p>;
  }

  // Group badges by category, then by subcategory
  const grouped: Record<Badge["category"], { work: Badge[], personal: Badge[], other: Badge[] }> = 
    badges.reduce((acc, badge) => {
      if (!acc[badge.category]) {
        acc[badge.category] = { work: [], personal: [], other: [] };
      }
      
      // Determine subcategory from badge ID or subcategory field
      const isPersonal = badge.id.endsWith('_p') || badge.subcategory === 'personal';
      const isWork = badge.id.includes('work') && !isPersonal || badge.subcategory === 'work';
      
      if (isPersonal) {
        acc[badge.category].personal.push(badge);
      } else if (isWork) {
        acc[badge.category].work.push(badge);
      } else {
        acc[badge.category].other.push(badge);
      }
      
      return acc;
    }, {} as Record<Badge["category"], { work: Badge[], personal: Badge[], other: Badge[] }>);

  // Sort badges within each subcategory by tier
  const tierOrder = { bronze: 1, silver: 2, gold: 3 };
  Object.values(grouped).forEach(subcategories => {
    Object.values(subcategories).forEach(badgeList => {
      badgeList.sort((a, b) => tierOrder[a.tier] - tierOrder[b.tier]);
    });
  });

  return (
    <div
      style={{
        textAlign: "center",
        padding: 20,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
      }}
    >
      <h1 style={{ fontSize: 24, marginBottom: 0 }}>Badges</h1>

      {categoryOrder.map((category) => {
        const categoryData = grouped[category];
        if (!categoryData) return null;

        const hasWork = categoryData.work.length > 0;
        const hasPersonal = categoryData.personal.length > 0;
        const hasOther = categoryData.other.length > 0;
        
        if (!hasWork && !hasPersonal && !hasOther) return null;

        return (
          <section key={category} style={{ marginTop: 30, width: "100%" }}>
            <h2 style={{ 
              margin: "0 0 20px", 
              textTransform: "capitalize",
              fontSize: 22,
              fontWeight: 600
            }}>
              {category}
            </h2>

            {/* All badges in this category */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 220px))",
                gap: 16,
                width: "100%",
                maxWidth: 900,
                margin: "0 auto",
                justifyContent: "center",
              }}
            >
              {[...categoryData.work, ...categoryData.personal, ...categoryData.other].map((b) => (
                <BadgeCard key={b.id} badge={b} />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function BadgeCard({ badge }: { badge: Badge }) {
  const [isHovered, setIsHovered] = useState(false);
  
  const bg = badge.unlocked ? tierColors[badge.tier] : "#f5f5f5";
  const color = badge.unlocked ? "#fff" : "#666";
  const borderColor = badge.unlocked ? tierColors[badge.tier] : "#ddd";
  const TierIcon = tierIcons[badge.tier];

  return (
    <div
      style={{
        background: bg,
        color: color,
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        borderRadius: 12,
        padding: 16,
        textAlign: "center",
        border: `2px solid ${borderColor}`,
        minHeight: 180,
        boxShadow: isHovered && badge.unlocked
          ? "0 6px 16px rgba(0,0,0,0.25)"
          : badge.unlocked
          ? "0 4px 12px rgba(0,0,0,0.2)"
          : "0 2px 4px rgba(0,0,0,0.08)",
        opacity: badge.unlocked ? 1 : 0.85,
        transform: isHovered && badge.unlocked ? "translateY(-4px)" : "translateY(0)",
        transition: "transform 0.2s, box-shadow 0.2s",
        cursor: badge.unlocked ? "default" : "not-allowed",
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div>
        <div style={{ marginBottom: 8, display: "flex", justifyContent: "center" }}>
          {badge.unlocked ? (
            <TierIcon size={48} strokeWidth={1.5} />
          ) : (
            <Lock size={48} strokeWidth={1.5} style={{ opacity: 0.6 }} />
          )}
        </div>
        <strong style={{ 
          display: "block", 
          fontSize: 16, 
          marginBottom: 4, 
          fontWeight: 600 
        }}>
          {badge.name}
        </strong>
        <span
          style={{
            fontSize: 11,
            textTransform: "uppercase",
            fontWeight: 500,
            opacity: 0.9,
            letterSpacing: "0.5px",
          }}
        >
          {badge.tier}
        </span>
      </div>
      <p style={{ 
        fontSize: 12, 
        margin: "12px 0 0 0", 
        lineHeight: 1.4 
      }}>
        {badge.description}
      </p>
    </div>
  );
}