import { supabase } from "@/integrations/supabase/client";

export const startOfDay = () => {
  const d = new Date(); d.setHours(0,0,0,0); return d.toISOString();
};
export const todayDate = () => new Date().toISOString().slice(0,10);

export async function todayWorkouts(uid: string) {
  return supabase.from("workouts").select("*").eq("user_id", uid).gte("created_at", startOfDay());
}
export async function todayMeals(uid: string) {
  return supabase.from("meals").select("*").eq("user_id", uid).gte("created_at", startOfDay());
}
export async function todayWater(uid: string) {
  return supabase.from("water_logs").select("glasses").eq("user_id", uid).gte("created_at", startOfDay());
}
export async function todaySteps(uid: string) {
  return supabase.from("steps_logs").select("*").eq("user_id", uid).eq("day", todayDate()).maybeSingle();
}

export const QUOTES = [
  "Discipline beats motivation. Show up.",
  "One workout closer to who you want to be.",
  "Sweat now, shine later. ✨",
  "Your future body is built today.",
  "Small steps, big glow up.",
  "Energy is currency. Spend it on yourself.",
];
