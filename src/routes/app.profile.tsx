import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth, signOut } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { PhoneFrame } from "@/components/PhoneFrame";
import { LogOut, Settings, Target, Bell, ChevronRight, Edit3, Trophy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { computeLevel, BADGES } from "@/lib/gamification";
import { todayMeals, todaySteps, todayWater, todayWorkouts } from "@/lib/data";

export const Route = createFileRoute("/app/profile")({
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [editing, setEditing] = useState(false);

  const { data: profile, refetch } = useQuery({
    queryKey: ["profile", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("*").eq("id", user!.id).single()).data,
  });
  const { data: workouts } = useQuery({
    queryKey: ["today_workouts", user?.id], enabled: !!user,
    queryFn: async () => (await todayWorkouts(user!.id)).data ?? [],
  });
  const { data: meals } = useQuery({
    queryKey: ["today_meals", user?.id], enabled: !!user,
    queryFn: async () => (await todayMeals(user!.id)).data ?? [],
  });
  const { data: water } = useQuery({
    queryKey: ["today_water", user?.id], enabled: !!user,
    queryFn: async () => (await todayWater(user!.id)).data ?? [],
  });
  const { data: stepsRow } = useQuery({
    queryKey: ["today_steps", user?.id], enabled: !!user,
    queryFn: async () => (await todaySteps(user!.id)).data,
  });

  const [form, setForm] = useState<any>(null);

  const startEdit = () => { setForm({ ...profile }); setEditing(true); };
  const save = async () => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update({
      name: form.name, weight_kg: +form.weight_kg, target_weight_kg: +form.target_weight_kg,
      daily_step_goal: +form.daily_step_goal, daily_calorie_goal: +form.daily_calorie_goal,
      daily_water_goal: +form.daily_water_goal,
    }).eq("id", user.id);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    setEditing(false);
    refetch();
  };

  if (!profile) return <PhoneFrame><div className="h-40" /></PhoneFrame>;

  const progress = profile.target_weight_kg && profile.weight_kg
    ? Math.min(100, Math.max(0, Math.round(((Number(profile.weight_kg) - Number(profile.target_weight_kg)) / Number(profile.weight_kg)) * 100 * 5)))
    : 0;

  return (
    <PhoneFrame>
      <div className="flex items-center gap-4 mb-6">
        <div className="w-20 h-20 rounded-3xl bg-gradient-primary flex items-center justify-center text-3xl font-bold text-primary-foreground neon-glow">
          {(profile.name ?? "A")[0]?.toUpperCase()}
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{profile.name}</h1>
          <p className="text-xs text-muted-foreground">{user?.email}</p>
          <div className="flex gap-2 mt-2">
            <span className="text-[10px] px-2 py-1 rounded-full glass">XP {profile.xp}</span>
            <span className="text-[10px] px-2 py-1 rounded-full glass">🔥 {profile.streak}d</span>
          </div>
        </div>
        <button onClick={startEdit} className="w-10 h-10 rounded-full glass flex items-center justify-center">
          <Edit3 className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-5">
        <Stat label="Height" value={`${profile.height_cm} cm`} />
        <Stat label="Weight" value={`${profile.weight_kg} kg`} />
        <Stat label="Target" value={`${profile.target_weight_kg ?? "-"} kg`} />
      </div>

      {(() => {
        const lv = computeLevel(profile.xp ?? 0);
        const stats = {
          workouts: workouts?.length ?? 0,
          meals: meals?.length ?? 0,
          waterCups: (water ?? []).reduce((s: number, w: any) => s + w.glasses, 0),
          steps: stepsRow?.steps ?? 0,
          streak: profile.streak ?? 0,
          totalXp: profile.xp ?? 0,
        };
        const earned = BADGES.filter((b) => b.test(stats));
        return (
          <>
            <div className="glass-strong rounded-3xl p-5 mb-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center text-primary-foreground font-bold neon-glow">{lv.level}</div>
                <div className="flex-1">
                  <div className="text-sm font-semibold flex items-center gap-1"><Trophy className="w-3.5 h-3.5 text-primary"/> {lv.title}</div>
                  <div className="text-[11px] text-muted-foreground">{lv.totalXp} total XP</div>
                </div>
                <div className="text-xs text-muted-foreground">{lv.xpInLevel}/{lv.xpForNext}</div>
              </div>
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-gradient-primary" style={{ width: `${lv.pct}%` }} />
              </div>
            </div>

            <h2 className="text-sm uppercase tracking-wider text-muted-foreground mb-3">Achievements</h2>
            <div className="grid grid-cols-4 gap-2 mb-5">
              {BADGES.map((b) => {
                const got = earned.some((e) => e.key === b.key);
                return (
                  <div key={b.key} className={`glass rounded-2xl p-3 text-center ${got ? "neon-glow" : "opacity-40 grayscale"}`} title={b.desc}>
                    <div className="text-2xl">{b.emoji}</div>
                    <div className="text-[9px] mt-1 font-semibold uppercase tracking-wider truncate">{b.title}</div>
                  </div>
                );
              })}
            </div>
          </>
        );
      })()}

      <div className="glass-strong rounded-3xl p-5 mb-5">
        <div className="flex items-center gap-2 text-muted-foreground mb-2">
          <Target className="w-4 h-4 text-primary"/>
          <span className="text-xs uppercase tracking-wider">Goal · {labelGoal(profile.fitness_goal ?? undefined)}</span>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-gradient-primary" style={{ width: `${progress}%` }} />
        </div>
        <div className="text-xs text-muted-foreground mt-2">{progress}% toward target weight</div>
      </div>

      <div className="space-y-2">
        <Link to="/app/reminders" className="w-full glass rounded-2xl p-4 flex items-center gap-3 active:scale-[0.99] transition">
          <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center"><Bell className="w-4 h-4"/></div>
          <div className="flex-1 text-left">
            <div className="text-sm font-medium">Reminders</div>
            <div className="text-xs text-muted-foreground">Workout, meals, water, motivation</div>
          </div>
          <ChevronRight className="w-4 h-4 text-muted-foreground"/>
        </Link>
        <Row icon={<Settings className="w-4 h-4"/>} label="Edit profile" onClick={startEdit} />
        <Row icon={<LogOut className="w-4 h-4 text-destructive"/>} label="Sign out" onClick={signOut} />
      </div>

      {editing && form && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4" onClick={() => setEditing(false)}>
          <div className="glass-strong rounded-3xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-xl font-bold mb-4">Edit profile</h3>
            <div className="space-y-3">
              {[
                ["name","Name","text"],
                ["weight_kg","Weight (kg)","number"],
                ["target_weight_kg","Target weight (kg)","number"],
                ["daily_step_goal","Daily steps goal","number"],
                ["daily_calorie_goal","Daily calories goal","number"],
                ["daily_water_goal","Daily water goal (cups)","number"],
              ].map(([k,l,t]) => (
                <div key={k} className="glass rounded-2xl px-4 py-3">
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{l}</div>
                  <input type={t} value={form[k] ?? ""} onChange={(e) => setForm({ ...form, [k]: e.target.value })} className="w-full bg-transparent outline-none" />
                </div>
              ))}
              <button onClick={save} className="w-full py-4 rounded-2xl bg-gradient-primary font-semibold text-primary-foreground neon-glow">Save</button>
            </div>
          </div>
        </div>
      )}
    </PhoneFrame>
  );
}

function Stat({ label, value }: any) {
  return (
    <div className="glass rounded-2xl p-3 text-center">
      <div className="text-base font-bold">{value}</div>
      <div className="text-[10px] uppercase text-muted-foreground tracking-wider">{label}</div>
    </div>
  );
}
function Row({ icon, label, sub, onClick }: any) {
  return (
    <button onClick={onClick} className="w-full glass rounded-2xl p-4 flex items-center gap-3 active:scale-[0.99] transition">
      <div className="w-9 h-9 rounded-xl bg-muted flex items-center justify-center">{icon}</div>
      <div className="flex-1 text-left">
        <div className="text-sm font-medium">{label}</div>
        {sub && <div className="text-xs text-muted-foreground">{sub}</div>}
      </div>
      <ChevronRight className="w-4 h-4 text-muted-foreground"/>
    </button>
  );
}
function labelGoal(g?: string) {
  return ({ weight_loss:"Weight Loss", muscle_gain:"Muscle Gain", fat_loss:"Fat Loss", general_fitness:"General Fitness", endurance:"Endurance" } as any)[g ?? ""] ?? "Fitness";
}
