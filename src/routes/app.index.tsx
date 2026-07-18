import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { todayMeals, todaySteps, todayWater, todayWorkouts, QUOTES } from "@/lib/data";
import { PhoneFrame } from "@/components/PhoneFrame";
import { CircleProgress } from "@/components/CircleProgress";
import { Dumbbell, UtensilsCrossed, Droplets, BarChart3, Flame, Footprints, Trophy, Zap, Check } from "lucide-react";
import { toast } from "sonner";
import { computeLevel, dailyChallenges, progressFor } from "@/lib/gamification";

export const Route = createFileRoute("/app/")({
  component: HomePage,
});

function HomePage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const nav = useNavigate();

  const { data: profile } = useQuery({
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
  const { data: steps } = useQuery({
    queryKey: ["today_steps", user?.id], enabled: !!user,
    queryFn: async () => (await todaySteps(user!.id)).data,
  });

  const burned = (workouts ?? []).reduce((s, w) => s + (w.calories_burned ?? 0), 0);
  const eaten = (meals ?? []).reduce((s, m) => s + (m.calories ?? 0), 0);
  const glasses = (water ?? []).reduce((s, w) => s + w.glasses, 0);
  const stepsCount = steps?.steps ?? 0;
  const stepsGoal = profile?.daily_step_goal ?? 10000;
  const calGoal = profile?.daily_calorie_goal ?? 2200;
  const waterGoal = profile?.daily_water_goal ?? 8;
  const score = Math.min(100, Math.round(
    (stepsCount / stepsGoal) * 35 +
    (burned / 500) * 25 +
    (glasses / waterGoal) * 20 +
    ((workouts?.length ?? 0) > 0 ? 20 : 0)
  ));

  const quote = QUOTES[new Date().getDate() % QUOTES.length];

  const addWater = async () => {
    if (!user) return;
    const { error } = await supabase.from("water_logs").insert({ user_id: user.id, glasses: 1 });
    if (error) toast.error(error.message);
    else { toast.success("+1 glass 💧"); qc.invalidateQueries({ queryKey: ["today_water"] }); }
  };

  return (
    <PhoneFrame>
      <div className="flex items-center justify-between mb-6">
        <div>
          <p className="text-sm text-muted-foreground">{greet()}</p>
          <h1 className="text-2xl font-bold">{profile?.name ?? "Athlete"} 👋</h1>
        </div>
        <Link to="/app/profile" className="w-11 h-11 rounded-full bg-gradient-primary flex items-center justify-center font-bold text-primary-foreground neon-glow">
          {(profile?.name ?? "A")[0]?.toUpperCase()}
        </Link>
      </div>

      {/* Hero score */}
      <div className="glass-strong rounded-3xl p-6 mb-5 relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-40 h-40 rounded-full bg-gradient-primary blur-3xl opacity-30" />
        <div className="flex items-center gap-5 relative">
          <CircleProgress value={score} max={100} label={`${score}`} sub="FIT SCORE" size={130} stroke={12} />
          <div className="flex-1">
            <div className="flex items-center gap-2 text-warning">
              <Flame className="w-4 h-4" /> <span className="text-xs uppercase tracking-wider">Streak</span>
            </div>
            <div className="text-3xl font-bold mt-1">{profile?.streak ?? 0} days</div>
            <p className="text-xs text-muted-foreground mt-2 italic">"{quote}"</p>
          </div>
        </div>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-2 gap-3 mb-5">
        <StatCard
          icon={<Footprints className="w-5 h-5" />} label="Steps"
          value={stepsCount.toLocaleString()} sub={`of ${stepsGoal.toLocaleString()}`}
          pct={stepsCount / stepsGoal}
        />
        <StatCard
          icon={<Flame className="w-5 h-5" />} label="Burned"
          value={`${burned}`} sub="kcal"
          pct={burned / 500} accent
        />
        <StatCard
          icon={<UtensilsCrossed className="w-5 h-5" />} label="Eaten"
          value={`${eaten}`} sub={`of ${calGoal} kcal`}
          pct={eaten / calGoal}
        />
        <StatCard
          icon={<Droplets className="w-5 h-5" />} label="Water"
          value={`${glasses}`} sub={`of ${waterGoal} cups`}
          pct={glasses / waterGoal}
        />
      </div>

      {/* Level + XP */}
      {profile && (() => {
        const lv = computeLevel(profile.xp ?? 0);
        return (
          <div className="glass rounded-2xl p-4 mb-5 flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-primary flex items-center justify-center text-primary-foreground font-bold neon-glow">
              {lv.level}
            </div>
            <div className="flex-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1"><Trophy className="w-3 h-3 text-primary"/> {lv.title}</span>
                <span className="text-muted-foreground">{lv.xpInLevel}/{lv.xpForNext} XP</span>
              </div>
              <div className="mt-2 h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-gradient-primary" style={{ width: `${lv.pct}%` }} />
              </div>
            </div>
          </div>
        );
      })()}

      <h2 className="text-sm uppercase tracking-wider text-muted-foreground mb-3">Quick actions</h2>
      <div className="grid grid-cols-4 gap-3">
        <QuickAction icon={<Dumbbell className="w-5 h-5" />} label="Workout" onClick={() => nav({ to: "/app/workout" })} />
        <QuickAction icon={<UtensilsCrossed className="w-5 h-5" />} label="Meal" onClick={() => nav({ to: "/app/diet" })} />
        <QuickAction icon={<Droplets className="w-5 h-5" />} label="Water" onClick={addWater} />
        <QuickAction icon={<BarChart3 className="w-5 h-5" />} label="Stats" onClick={() => nav({ to: "/app/progress" })} />
      </div>

      {/* Daily Challenges */}
      {user && (() => {
        const ch = dailyChallenges(user.id, 3);
        const stats = {
          workouts: workouts?.length ?? 0,
          meals: meals?.length ?? 0,
          waterCups: glasses,
          steps: stepsCount,
          streak: profile?.streak ?? 0,
          totalXp: profile?.xp ?? 0,
          caloriesBurned: burned,
        };
        return (
          <div className="mt-6">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2"><Zap className="w-4 h-4 text-primary"/> Daily Challenges</h2>
              <span className="text-[10px] text-muted-foreground">resets at midnight</span>
            </div>
            <div className="space-y-2">
              {ch.map((c) => {
                const p = progressFor(c, stats);
                const done = p >= 1;
                return (
                  <div key={c.id} className="glass rounded-2xl p-3 flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-lg ${done ? "bg-gradient-primary neon-glow" : "bg-muted"}`}>
                      {done ? <Check className="w-4 h-4 text-primary-foreground"/> : c.emoji}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between text-sm">
                        <span className={`font-medium truncate ${done ? "text-primary" : ""}`}>{c.title}</span>
                        <span className="text-[10px] text-muted-foreground ml-2">+{c.xp} XP</span>
                      </div>
                      <div className="mt-1.5 h-1 rounded-full bg-muted overflow-hidden">
                        <div className="h-full bg-gradient-primary" style={{ width: `${p * 100}%` }} />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}

      <div className="mt-6 grid grid-cols-2 gap-3">
        <Link to="/app/steps" className="glass rounded-2xl p-4">
          <Footprints className="w-5 h-5 text-primary mb-2" />
          <div className="text-sm font-semibold">Step tracker</div>
          <div className="text-xs text-muted-foreground">Log today's steps</div>
        </Link>
        <Link to="/app/progress" className="glass rounded-2xl p-4">
          <BarChart3 className="w-5 h-5 text-secondary mb-2" />
          <div className="text-sm font-semibold">Weekly analytics</div>
          <div className="text-xs text-muted-foreground">See your trends</div>
        </Link>
      </div>
    </PhoneFrame>
  );
}

function greet() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function StatCard({ icon, label, value, sub, pct, accent }: any) {
  const p = Math.min(1, Math.max(0, pct || 0));
  return (
    <div className="glass rounded-2xl p-4 relative overflow-hidden">
      <div className="flex items-center gap-2 text-muted-foreground">
        <span className={accent ? "text-warning" : "text-primary"}>{icon}</span>
        <span className="text-xs uppercase tracking-wider">{label}</span>
      </div>
      <div className="text-2xl font-bold mt-2">{value}</div>
      <div className="text-[11px] text-muted-foreground">{sub}</div>
      <div className="mt-3 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${accent ? "bg-gradient-warm" : "bg-gradient-primary"}`} style={{ width: `${p * 100}%` }} />
      </div>
    </div>
  );
}

function QuickAction({ icon, label, onClick }: any) {
  return (
    <button onClick={onClick} className="glass rounded-2xl p-3 flex flex-col items-center gap-1.5 active:scale-95 transition">
      <div className="w-9 h-9 rounded-xl bg-gradient-primary flex items-center justify-center text-primary-foreground">
        {icon}
      </div>
      <span className="text-[11px] font-medium">{label}</span>
    </button>
  );
}
