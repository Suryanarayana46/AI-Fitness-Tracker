// Lightweight client-side reminders using the browser Notification API.
// Stores schedule in localStorage. Checks every minute and fires when the
// current HH:MM matches a scheduled reminder for today.

export type ReminderKey = "workout" | "meal" | "water" | "motivation";

export type Reminder = {
  key: ReminderKey;
  label: string;
  time: string; // "HH:MM"
  enabled: boolean;
  body: string;
};

const STORAGE_KEY = "fitpulse.reminders.v1";
const FIRED_KEY = "fitpulse.reminders.fired";

export const DEFAULT_REMINDERS: Reminder[] = [
  { key: "workout",    label: "Workout check-in", time: "07:30", enabled: true,  body: "Time to move 💪 Crush today's workout." },
  { key: "meal",       label: "Meal log",         time: "13:00", enabled: true,  body: "Lunch logged? Track your macros to stay on target 🍱" },
  { key: "water",      label: "Hydration nudge",  time: "16:00", enabled: true,  body: "Hydrate ⚡ Aim for another glass of water." },
  { key: "motivation", label: "Daily motivation", time: "20:00", enabled: true,  body: "Consistency beats intensity. One more rep tomorrow 🔥" },
];

export function loadReminders(): Reminder[] {
  if (typeof window === "undefined") return DEFAULT_REMINDERS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_REMINDERS;
    const parsed = JSON.parse(raw) as Reminder[];
    // merge any new defaults
    return DEFAULT_REMINDERS.map((d) => parsed.find((p) => p.key === d.key) ?? d);
  } catch { return DEFAULT_REMINDERS; }
}

export function saveReminders(rs: Reminder[]) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(rs));
}

export async function ensurePermission(): Promise<NotificationPermission> {
  if (typeof window === "undefined" || !("Notification" in window)) return "denied";
  if (Notification.permission === "default") return await Notification.requestPermission();
  return Notification.permission;
}

function todayKey() { return new Date().toISOString().slice(0, 10); }
function getFired(): Record<string, string[]> {
  try { return JSON.parse(localStorage.getItem(FIRED_KEY) || "{}"); } catch { return {}; }
}
function markFired(key: string) {
  const f = getFired();
  const day = todayKey();
  f[day] = Array.from(new Set([...(f[day] ?? []), key]));
  // prune old days
  Object.keys(f).forEach((k) => { if (k !== day) delete f[k]; });
  localStorage.setItem(FIRED_KEY, JSON.stringify(f));
}

export function startReminderLoop() {
  if (typeof window === "undefined" || !("Notification" in window)) return () => {};
  const tick = () => {
    if (Notification.permission !== "granted") return;
    const reminders = loadReminders();
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const fired = getFired()[todayKey()] ?? [];
    for (const r of reminders) {
      if (!r.enabled) continue;
      if (r.time !== hhmm) continue;
      if (fired.includes(r.key)) continue;
      try {
        new Notification(`FitPulse — ${r.label}`, { body: r.body, icon: "/favicon.ico" });
        markFired(r.key);
      } catch { /* noop */ }
    }
  };
  tick();
  const id = window.setInterval(tick, 30_000);
  return () => window.clearInterval(id);
}
