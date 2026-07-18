// XP / Levels / Badges / Daily Challenges
// Pure logic — no DB schema changes required. Uses existing
// `profiles.xp`, `profiles.streak` and `achievements` table.

export type Level = {
  level: number;
  title: string;
  xpInLevel: number;
  xpForNext: number;
  pct: number;
  totalXp: number;
};

const LEVEL_TITLES = [
  "Rookie",
  "Initiate",
  "Athlete",
  "Warrior",
  "Beast",
  "Champion",
  "Elite",
  "Legend",
  "Mythic",
  "Apex",
];

// Each level needs 100 * level XP (curve: 100, 200, 300, ...)
export function computeLevel(totalXp: number): Level {
  let level = 1;
  let remaining = Math.max(0, totalXp);
  while (remaining >= level * 100) {
    remaining -= level * 100;
    level += 1;
  }
  const xpForNext = level * 100;
  const title = LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, level - 1)];
  return {
    level,
    title,
    xpInLevel: remaining,
    xpForNext,
    pct: Math.round((remaining / xpForNext) * 100),
    totalXp,
  };
}

export const XP_REWARDS = {
  workout: 50,
  meal: 10,
  water: 5,
  steps_goal: 40,
  challenge: 75,
} as const;

export type BadgeDef = {
  key: string;
  title: string;
  emoji: string;
  desc: string;
  test: (s: BadgeStats) => boolean;
};

export type BadgeStats = {
  workouts: number;
  meals: number;
  waterCups: number;
  steps: number;
  streak: number;
  totalXp: number;
};

export const BADGES: BadgeDef[] = [
  { key: "first_sweat", title: "First Sweat", emoji: "💪", desc: "Log your first workout", test: (s) => s.workouts >= 1 },
  { key: "hydrated", title: "Hydrated", emoji: "💧", desc: "Drink 8 cups in a day", test: (s) => s.waterCups >= 8 },
  { key: "step_master", title: "Step Master", emoji: "👟", desc: "Hit 10,000 steps", test: (s) => s.steps >= 10000 },
  { key: "macro_chef", title: "Macro Chef", emoji: "🥗", desc: "Log 3 meals in a day", test: (s) => s.meals >= 3 },
  { key: "streak_3", title: "On Fire", emoji: "🔥", desc: "3-day streak", test: (s) => s.streak >= 3 },
  { key: "streak_7", title: "Unstoppable", emoji: "⚡", desc: "7-day streak", test: (s) => s.streak >= 7 },
  { key: "xp_500", title: "Rising Star", emoji: "⭐", desc: "Reach 500 XP", test: (s) => s.totalXp >= 500 },
  { key: "xp_2000", title: "Legend", emoji: "🏆", desc: "Reach 2,000 XP", test: (s) => s.totalXp >= 2000 },
];

// ---------- Daily challenges (deterministic per user per day) ----------
export type Challenge = {
  id: string;
  title: string;
  emoji: string;
  goal: number;
  metric: "steps" | "water" | "workouts" | "meals" | "calories_burned";
  xp: number;
};

const POOL: Omit<Challenge, "id">[] = [
  { title: "Hit 8,000 steps", emoji: "👟", goal: 8000, metric: "steps", xp: 75 },
  { title: "Drink 8 cups of water", emoji: "💧", goal: 8, metric: "water", xp: 50 },
  { title: "Complete 1 workout", emoji: "🏋️", goal: 1, metric: "workouts", xp: 75 },
  { title: "Log 3 meals", emoji: "🍽️", goal: 3, metric: "meals", xp: 50 },
  { title: "Burn 300 kcal", emoji: "🔥", goal: 300, metric: "calories_burned", xp: 100 },
  { title: "Hit 12,000 steps", emoji: "🚀", goal: 12000, metric: "steps", xp: 120 },
];

function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

export function dailyChallenges(userId: string, count = 3): Challenge[] {
  const day = new Date().toISOString().slice(0, 10);
  const seed = hashStr(`${userId}-${day}`);
  const picks: Challenge[] = [];
  const used = new Set<number>();
  for (let i = 0; picks.length < count && i < 20; i++) {
    const idx = (seed + i * 7) % POOL.length;
    if (used.has(idx)) continue;
    used.add(idx);
    picks.push({ ...POOL[idx], id: `${day}-${idx}` });
  }
  return picks;
}

export function progressFor(c: Challenge, stats: BadgeStats & { caloriesBurned: number }): number {
  switch (c.metric) {
    case "steps": return Math.min(1, stats.steps / c.goal);
    case "water": return Math.min(1, stats.waterCups / c.goal);
    case "workouts": return Math.min(1, stats.workouts / c.goal);
    case "meals": return Math.min(1, stats.meals / c.goal);
    case "calories_burned": return Math.min(1, stats.caloriesBurned / c.goal);
  }
}
