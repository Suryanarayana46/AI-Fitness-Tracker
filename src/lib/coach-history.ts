export type CoachMsg = { role: "user" | "assistant"; content: string; ts: number };

const KEY = "fitpulse.coach.history.v1";
const MAX = 80;

export function loadHistory(): CoachMsg[] {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch { return []; }
}
export function saveHistory(msgs: CoachMsg[]) {
  try { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-MAX))); } catch { /* noop */ }
}
export function clearHistory() {
  try { localStorage.removeItem(KEY); } catch { /* noop */ }
}

export const QUICK_PROMPTS: { label: string; prompt: string; emoji: string }[] = [
  { emoji: "🏋️", label: "Today's workout",  prompt: "Design a 30-min workout for me today based on my goal. Include sets, reps and 1 finisher." },
  { emoji: "🥗", label: "Meal ideas",       prompt: "Suggest 3 high-protein meals under 600 kcal that fit my goal. Include macros." },
  { emoji: "🔥", label: "Burn fat fast",    prompt: "Give me a 15-minute HIIT routine I can do at home with no equipment." },
  { emoji: "💧", label: "Hydration plan",   prompt: "How much water should I drink today and when? Build a simple schedule." },
  { emoji: "😴", label: "Recovery tips",    prompt: "I'm sore. Give me a recovery + mobility routine for tonight." },
  { emoji: "📈", label: "Weekly plan",      prompt: "Build a 7-day workout split for my goal with rest days and intensity notes." },
];
