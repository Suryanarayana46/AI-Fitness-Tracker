import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { PhoneFrame } from "@/components/PhoneFrame";
import { Dumbbell, Play, Square, Plus, Clock, Flame } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/workout")({
  component: WorkoutPage,
});

// MET values per category (rough)
const CATS = [
  { key: "Chest", met: 5, exercises: ["Bench Press", "Push-ups", "Chest Fly", "Incline Press"] },
  { key: "Back", met: 5, exercises: ["Pull-ups", "Lat Pulldown", "Row", "Deadlift"] },
  { key: "Legs", met: 7, exercises: ["Squats", "Lunges", "Leg Press", "Calf Raise"] },
  { key: "Shoulders", met: 4.5, exercises: ["Overhead Press", "Lateral Raise", "Rear Delt Fly"] },
  { key: "Arms", met: 4, exercises: ["Bicep Curl", "Tricep Dip", "Hammer Curl"] },
  { key: "Abs", met: 4, exercises: ["Crunch", "Plank", "Leg Raise", "Russian Twist"] },
  { key: "Cardio", met: 9, exercises: ["Running", "Cycling", "Jump Rope", "HIIT"] },
  { key: "Yoga", met: 3, exercises: ["Sun Salutation", "Flow", "Stretch"] },
];

function WorkoutPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [activeCat, setActiveCat] = useState<typeof CATS[number] | null>(null);
  const [active, setActive] = useState<{ exercise: string; cat: string; met: number; startedAt: number } | null>(null);
  const [tick, setTick] = useState(0);

  // Simple timer
  useState(() => {
    const i = setInterval(() => setTick((t) => t + 1), 1000);
    return () => clearInterval(i);
  });

  const { data: history } = useQuery({
    queryKey: ["workout_history", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("workouts").select("*").eq("user_id", user!.id).order("created_at", { ascending: false }).limit(15)).data ?? [],
  });

  const start = (cat: string, met: number, ex: string) => {
    setActive({ exercise: ex, cat, met, startedAt: Date.now() });
    setActiveCat(null);
    toast("⏱️ Workout started");
  };

  const finish = async () => {
    if (!active || !user) return;
    const minutes = Math.max(1, Math.round((Date.now() - active.startedAt) / 60000));
    // Calories = MET * weight(kg) * hours
    const { data: prof } = await supabase.from("profiles").select("weight_kg").eq("id", user.id).single();
    const w = prof?.weight_kg ?? 70;
    const cal = Math.round(active.met * w * (minutes / 60));
    const { error } = await supabase.from("workouts").insert({
      user_id: user.id,
      category: active.cat, exercise_name: active.exercise,
      duration_min: minutes, calories_burned: cal,
    });
    if (error) toast.error(error.message);
    else toast.success(`Saved! 🔥 ${cal} kcal in ${minutes} min`);
    setActive(null);
    qc.invalidateQueries({ queryKey: ["workout_history"] });
    qc.invalidateQueries({ queryKey: ["today_workouts"] });
  };

  const elapsed = active ? Math.floor((Date.now() - active.startedAt) / 1000) : 0;
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  return (
    <PhoneFrame>
      <h1 className="text-3xl font-bold tracking-tight mb-1">Workouts</h1>
      <p className="text-muted-foreground mb-6">Pick a category and crush it.</p>

      {active && (
        <div className="glass-strong rounded-3xl p-5 mb-5 neon-glow-purple">
          <div className="text-xs uppercase tracking-wider text-muted-foreground">Now training</div>
          <div className="text-xl font-bold mt-1">{active.exercise}</div>
          <div className="text-xs text-muted-foreground">{active.cat}</div>
          <div className="flex items-end justify-between mt-4">
            <div className="text-5xl font-bold tabular-nums text-gradient">{mm}:{ss}</div>
            <button onClick={finish} className="px-5 py-3 rounded-2xl bg-gradient-warm font-semibold flex items-center gap-2">
              <Square className="w-4 h-4" /> Finish
            </button>
          </div>
        </div>
      )}

      {!activeCat ? (
        <div className="grid grid-cols-2 gap-3">
          {CATS.map((c) => (
            <button key={c.key} onClick={() => setActiveCat(c)} className="glass rounded-2xl p-4 text-left active:scale-95 transition">
              <Dumbbell className="w-5 h-5 text-primary mb-3" />
              <div className="font-semibold">{c.key}</div>
              <div className="text-xs text-muted-foreground">{c.exercises.length} exercises</div>
            </button>
          ))}
        </div>
      ) : (
        <div>
          <button onClick={() => setActiveCat(null)} className="text-sm text-muted-foreground mb-3">← All categories</button>
          <h2 className="text-xl font-bold mb-3">{activeCat.key}</h2>
          <div className="space-y-2">
            {activeCat.exercises.map((ex) => (
              <div key={ex} className="glass rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <div className="font-medium">{ex}</div>
                  <div className="text-xs text-muted-foreground">3 × 12 · ~{Math.round(activeCat.met * 70 * 0.25)} kcal/15min</div>
                </div>
                <button
                  disabled={!!active}
                  onClick={() => start(activeCat.key, activeCat.met, ex)}
                  className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center text-primary-foreground neon-glow disabled:opacity-40"
                >
                  <Play className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <h2 className="text-sm uppercase tracking-wider text-muted-foreground mt-8 mb-3">Recent</h2>
      <div className="space-y-2">
        {(history ?? []).length === 0 && (
          <div className="glass rounded-2xl p-5 text-center text-sm text-muted-foreground">No workouts yet — start one above.</div>
        )}
        {(history ?? []).map((w) => (
          <div key={w.id} className="glass rounded-2xl p-3 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center">
              <Dumbbell className="w-4 h-4 text-primary-foreground" />
            </div>
            <div className="flex-1">
              <div className="font-medium text-sm">{w.exercise_name}</div>
              <div className="text-xs text-muted-foreground">{w.category} · {new Date(w.created_at).toLocaleDateString()}</div>
            </div>
            <div className="text-right">
              <div className="text-xs flex items-center gap-1 text-warning"><Flame className="w-3 h-3"/>{w.calories_burned}</div>
              <div className="text-xs flex items-center gap-1 text-muted-foreground"><Clock className="w-3 h-3"/>{w.duration_min}m</div>
            </div>
          </div>
        ))}
      </div>
    </PhoneFrame>
  );
}
