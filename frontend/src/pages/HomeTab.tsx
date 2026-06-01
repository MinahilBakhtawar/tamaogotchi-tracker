import type { User } from "firebase/auth";
import { useState, useEffect } from "react";
// Animated pet sprites (two frames per variant)
import PetBase1 from "../assets/pet/pet-base-1.png";
import PetBase2 from "../assets/pet/pet-base-2.png";
import PetHat1 from "../assets/pet/pet-hat-1.png";
import PetHat2 from "../assets/pet/pet-hat-2.png";
import PetBeret1 from "../assets/pet/pet-beret-1.png";
import PetBeret2 from "../assets/pet/pet-beret-2.png";
import PetParty1 from "../assets/pet/pet-party-1.png";
import PetParty2 from "../assets/pet/pet-party-2.png";
import PetBeanie1 from "../assets/pet/pet-beanie-1.png";
import PetBeanie2 from "../assets/pet/pet-beanie-2.png";
import PetSunglasses1 from "../assets/pet/pet-sunglasses-1.png";
import PetSunglasses2 from "../assets/pet/pet-sunglasses-2.png";
import PetPlant1 from "../assets/pet/pet-plant-1.png";
import PetPlant2 from "../assets/pet/pet-plant-2.png";
import Hat from "../assets/accessories/hat.png";
import Beret from "../assets/accessories/beret.png";
import PartyHat from "../assets/accessories/party-hat.png";
import WinterHat from "../assets/accessories/winter-hat.png";
import Sunglasses from "../assets/accessories/sunglasses.png";
import Plant from "../assets/accessories/plant.png";
import { useRef } from "react";

// (equip/unequip API helpers are handled in App and passed via props)

const accessories = [
  { id: 1, name: "Hat", image: Hat },
  { id: 2, name: "Beret", image: Beret },
  { id: 3, name: "Party Hat", image: PartyHat },
  { id: 4, name: "Winter Hat", image: WinterHat },
  { id: 5, name: "Sunglasses", image: Sunglasses },
  { id: 6, name: "Plant", image: Plant },
];

export type Task = {
  id: string;
  title: string;
  notes: string;
  status: "pending" | "completed";
  category: "work" | "personal";
  dueAt: string;
  scheduleId: string | null;
  xpAmount: number;
  createdAt: string;
  updatedAt: string;
};

type Props = {
  user: User | null;
  tasks: Task[];
  profile: { pet_name?: string; equipped?: { head?: string | null } } | null;
  onSetPetName: (name: string | null) => Promise<void> | void;
  onEquipHead: (name: string) => Promise<void> | void;
  onUnequipHead: () => Promise<void> | void;
  backendUrl: string;
};

function getStreakMultiplier(streak: number): number {
  return Math.min(1 + 0.05 * streak, 2.0);
}

export default function HomeTab({
  user,
  profile,
  onSetPetName,
  onEquipHead,
  onUnequipHead,
  backendUrl,
}: Props) {
  const [xp, setXp] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [multiplier, setMultiplier] = useState<number>(1.0);
  const [dailyXp, setDailyXp] = useState<{ [category: string]: number }>({
    work: 0,
    personal: 0,
  });

  const level = Math.floor(xp / 100);
  const xpRemainder = xp % 100;

  const [messageType, setMessageType] = useState<"level" | "work" | "personal">(
    "level"
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setMessageType((prev) =>
        prev === "level" ? "work" : prev === "work" ? "personal" : "level"
      );
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!user) return;

    (async () => {
      try {
        const token = await user.getIdToken();
        const res = await fetch(`${backendUrl}/api/users/me`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();

        // Equipped accessory
        const headName = json.equipped?.head;
        if (headName) {
          const index = accessories.findIndex((acc) => acc.name === headName);
          if (index >= 0) setEquippedAccessory(index);
        }

        // Streak and multiplier
        const userStreak = json.streak ?? 0;
        setStreak(userStreak);
        setMultiplier(getStreakMultiplier(userStreak));

        const userXp = json.xp ?? 0;
        setXp(userXp);

        const backendDailyXp = json.dailyXp ?? {};
        setDailyXp({
          work: Math.min(backendDailyXp.work ?? 0, 50),
          personal: Math.min(backendDailyXp.personal ?? 0, 50),
        });
      } catch (err) {
        console.error("Failed to fetch user data:", err);
      }
    })();
  }, [user, backendUrl]);

  const levelPercent = (xpRemainder / 100) * 100;
  const workPercent = (dailyXp.work / 50) * 100;
  const personalPercent = (dailyXp.personal / 50) * 100;

  let message = "";
  if (messageType === "level") {
    message =
      levelPercent < 75
        ? "Keep working hard! You're gaining XP!"
        : "Almost there! Level up soon!";
  } else if (messageType === "work") {
    message =
      workPercent <= 20
        ? "Focus more on your work goals!"
        : workPercent < 80
        ? "Good job on work tasks, just a bit more!"
        : "Work progress on point!";
  } else if (messageType === "personal") {
    message =
      personalPercent <= 20
        ? "Focus more on your personal goals!"
        : personalPercent < 80
        ? "Good job on personal tasks, just a bit more!!"
        : "Personal progress on point!";
  }

  const renderBar = (label: string, xp: number) => {
    const percent = (xp / 50) * 100;
    return (
      <div style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 14, color: "#000000ff" }}>
          {label}: {xp}/50 XP
        </span>
        <div
          style={{
            width: "100%",
            height: 10,
            background: "#eee",
            borderRadius: 5,
            border: "1px solid #E9D5FF",
            marginTop: 2,
          }}
        >
          <div
            style={{
              width: `${percent}%`,
              height: "100%",
              background: "#4ade80",
              borderRadius: 5,
            }}
          />
        </div>
      </div>
    );
  };

  const renderLevelBar = (xp: number) => {
    const percent = (xp / 100) * 100;
    return (
      <div style={{ marginBottom: 12 }}>
        <span style={{ fontSize: 14, color: "#000000ff" }}>
          Level {level} ({xp}/100 XP)
        </span>
        <div
          style={{
            width: "100%",
            height: 12,
            background: "#eee",
            borderRadius: 6,
            border: "1px solid #E9D5FF",
            marginTop: 4,
          }}
        >
          <div
            style={{
              width: `${percent}%`,
              height: "100%",
              background: "#4586f0ff",
              borderRadius: 6,
            }}
          />
        </div>
      </div>
    );
  };

  const [equippedAccessory, setEquippedAccessory] = useState<number | null>(
    null
  );
  const [petName, setPetName] = useState<string>(profile?.pet_name || "");
  const [editingName, setEditingName] = useState(false);
  const [frame, setFrame] = useState<1 | 2>(1);

  // Simple 2-frame animation: toggle every 500ms between -1 and -2
  useEffect(() => {
    const id = setInterval(() => setFrame((f) => (f === 1 ? 2 : 1)), 500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    // Sync from profile on mount or when profile changes
    const headName = profile?.equipped?.head || null;
    if (headName) {
      const index = accessories.findIndex((acc) => acc.name === headName);
      setEquippedAccessory(index >= 0 ? index : null);
    } else {
      setEquippedAccessory(null);
    }
    setPetName(profile?.pet_name || "");
  }, [profile]);

  const unlockedCount = Math.min(level, accessories.length);

  const today = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const defaultPetName = "Taski";

  async function savePetName(newName: string) {
    try {
      await onSetPetName(newName || null);
      setPetName(newName || "");
      setEditingName(false);
    } catch (e: any) {
      alert(`Failed to save name: ${e?.message ?? e}`);
    }
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        minHeight: "100vh",
        textAlign: "center",
        padding: 20,
      }}
    >
      <h1 style={{ marginBottom: 8, fontSize: 20 }}>{today}</h1>

      <div style={{ position: "relative", width: 300, marginTop: 32 }}>
        <div
          style={{
            position: "absolute",
            top: -24,
            left: "50%",
            transform: "translateX(-50%)",
            borderRadius: 12,
            padding: "6px 8px",
            fontSize: 13,
            width: 300,
          }}
        >
          {message}
        </div>

        <div
          style={{
            position: "relative",
            width: 300,
            height: 300,
            marginTop: 36,
          }}
        >
          {(() => {
            // Map accessory index/name to pet sprite base key
            const name =
              equippedAccessory !== null
                ? accessories[equippedAccessory].name
                : null;
            let variant:
              | "base"
              | "hat"
              | "beret"
              | "party"
              | "beanie"
              | "sunglasses"
              | "plant" = "base";
            if (name) {
              const lower = name.toLowerCase();
              if (lower.includes("winter"))
                variant = "beanie"; // Winter Hat -> beanie
              else if (lower.includes("party"))
                variant = "party"; // Party Hat -> party
              else if (lower.includes("beret")) variant = "beret";
              else if (lower.includes("sunglass")) variant = "sunglasses";
              else if (lower.includes("plant")) variant = "plant";
              else if (lower.includes("hat")) variant = "hat";
            }

            const spriteMap: Record<string, { 1: string; 2: string }> = {
              base: { 1: PetBase1, 2: PetBase2 },
              hat: { 1: PetHat1, 2: PetHat2 },
              beret: { 1: PetBeret1, 2: PetBeret2 },
              party: { 1: PetParty1, 2: PetParty2 },
              beanie: { 1: PetBeanie1, 2: PetBeanie2 },
              sunglasses: { 1: PetSunglasses1, 2: PetSunglasses2 },
              plant: { 1: PetPlant1, 2: PetPlant2 },
            };
            const src = spriteMap[variant][frame];
            return (
              <img
                src={src}
                alt={`Pet${variant !== "base" ? ` with ${variant}` : ""}`}
                className="pixelated"
                style={{ width: "100%", height: "100%" }}
              />
            );
          })()}
        </div>
      </div>

      <NameInline
        name={petName || defaultPetName}
        onStartEdit={() => {
          if (!petName) setPetName(defaultPetName);
          setEditingName(true);
        }}
        editing={editingName}
        onCommit={(v) => savePetName(v || defaultPetName)}
        onCancel={() => setEditingName(false)}
      />

      {user && (
        <>
          <div style={{ marginTop: 12, width: "100%", maxWidth: 300 }}>
            {renderLevelBar(xpRemainder)}
            {renderBar("Work", dailyXp.work)}
            {renderBar("Personal", dailyXp.personal)}
            <div style={{ marginTop: 12, fontSize: 14, color: "#333" }}>
              🔥 Current Streak: <strong>{streak}</strong> days
              <br />⚡ XP Multiplier: <strong>{multiplier.toFixed(2)}×</strong>
            </div>
          </div>

          <h2 style={{ marginTop: 32, fontSize: 20 }}>Accessories</h2>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))",
              gap: 16,
              width: "100%",
              maxWidth: 500,
              marginTop: 12,
            }}
          >
            {accessories.map((acc, i) => {
              const isUnlocked = i < unlockedCount;
              const isEquipped = equippedAccessory === i;
              return (
                <div
                  key={acc.id}
                  style={{
                    border: "1px solid #E9D5FF",
                    borderRadius: 12,
                    padding: 12,
                    background: isUnlocked
                      ? isEquipped
                        ? "#dcfce7"
                        : "#fff"
                      : "#f3f4f6",
                    opacity: isUnlocked ? 1 : 0.6,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    cursor: isUnlocked ? "default" : "not-allowed",
                  }}
                >
                  <div
                    style={{
                      width: 72,
                      height: 72,
                      overflow: "hidden",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      marginBottom: 4,
                    }}
                  >
                    <img
                      src={acc.image}
                      alt={acc.name}
                      className="pixelated"
                      style={{ width: 110, height: 110 }}
                    />
                  </div>
                  <p style={{ fontSize: 14, margin: "2px 0 4px" }}>
                    {acc.name}
                  </p>
                  {isUnlocked ? (
                    isEquipped ? (
                      <button
                        onClick={async () => {
                          try {
                            await onUnequipHead();
                            setEquippedAccessory(null);
                          } catch (err: any) {
                            console.error("Unequip failed:", err);
                            alert(`Failed to unequip: ${err?.message ?? err}`);
                          }
                        }}
                      >
                        Unequip
                      </button>
                    ) : (
                      <button
                        onClick={async () => {
                          try {
                            await onEquipHead(acc.name);
                            setEquippedAccessory(i);
                          } catch (err: any) {
                            console.error("Equip failed:", err);
                            alert(`Failed to equip: ${err?.message ?? err}`);
                          }
                        }}
                      >
                        Equip
                      </button>
                    )
                  ) : (
                    <span style={{ fontSize: 12, color: "#9ca3af" }}>
                      Unlocks at level {i + 1}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

type NameInlineProps = {
  name: string;
  editing: boolean;
  onStartEdit: () => void;
  onCommit: (v: string) => void;
  onCancel: () => void;
};

function NameInline({
  name,
  editing,
  onStartEdit,
  onCommit,
  onCancel,
}: NameInlineProps) {
  const spanRef = useRef<HTMLSpanElement | null>(null);
  const [hovered, setHovered] = useState(false);

  // Focus and move caret to end when entering edit mode
  useEffect(() => {
    if (editing && spanRef.current) {
      // Initialize content with latest name when entering edit mode
      if (spanRef.current.textContent !== name) {
        spanRef.current.textContent = name;
      }
      const el = spanRef.current;
      el.focus();
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    }
  }, [editing]);

  function commitOrError() {
    const text = (spanRef.current?.textContent ?? "").trim();
    if (!text) {
      alert("Pet name cannot be empty");
      // restore previous visible value and re-focus
      if (spanRef.current) {
        spanRef.current.textContent = name;
        // re-focus after blur to keep editing state
        setTimeout(() => {
          spanRef.current?.focus();
          const range = document.createRange();
          const el = spanRef.current!;
          range.selectNodeContents(el);
          range.collapse(false);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        }, 0);
      }
      return;
    }
    onCommit(text);
  }

  return (
    <div
      style={{
        marginTop: -8,
        width: "100%",
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div style={{ position: "relative", display: "inline-block" }}>
        <span
          ref={spanRef}
          role="textbox"
          contentEditable={editing}
          suppressContentEditableWarning
          onClick={() => {
            if (!editing) onStartEdit();
          }}
          // Let the browser manage typing; commit value on blur/Enter
          onBlur={commitOrError}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commitOrError();
            } else if (e.key === "Escape") {
              e.preventDefault();
              // revert text visually
              if (spanRef.current) spanRef.current.textContent = name;
              onCancel();
            }
          }}
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          style={{
            fontSize: 16,
            color: "#000",
            minWidth: 160,
            textAlign: "center",
            direction: "ltr",
            caretColor: "#000",
            outline: "none",
            cursor: "text",
            borderBottom: editing || hovered ? "1px solid #ddd" : "none",
            paddingBottom: 0,
            whiteSpace: "pre-wrap",
          }}
        >
          {editing ? null : name}
        </span>
      </div>
    </div>
  );
}
