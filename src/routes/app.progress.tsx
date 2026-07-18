import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { PhoneFrame } from "@/components/PhoneFrame";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";
import { Trophy, Flame, Footprints, Target } from "lucide-react";

export const Route = createFileRoute("/app/progress")({
  component: ProgressPage,
});

function ProgressPage() {
  const { user } = useAuth();

  const { data: workouts } = useQuery({
    queryKey: ["all_workouts", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("workouts").select("*").eq("user_id", user!.id).gte("created_at", weekAgo()).order("created_at", { ascending: true })).data ?? [],
  });
  const { data: steps } = useQuery({
    queryKey: ["steps_week", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("steps_logs").select("*").eq("user_id", user!.id).gte("day", weekAgoDate()).order("day", { ascending: true })).data ?? [],
  });
  const { data: water } = useQuery({
    queryKey: ["water_week", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("water_logs").select("*").eq("user_id", user!.id).gte("created_at", weekAgo())).data ?? [],
  });
  const { data: badges } = useQuery({
    queryKey: ["badges", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("achievements").select("*").eq("user_id", user!.id).order("unlocked_at", { ascending: false })).data ?? [],
  });

  const burnedByDay = aggregateByDay(workouts ?? [], (w) => w.calories_burned);
  const stepsByDay = (steps ?? []).map((s) => ({ day: dayLabel(s.day), v: s.steps }));
  const waterByDay = aggregateByDay(water ?? [], (w) => w.glasses);

  const totalBurn = burnedByDay.reduce((a, b) => a + b.v, 0);
  const totalSteps = stepsByDay.reduce((a, b) => a + b.v, 0);
  const sessions = (workouts ?? []).length;

  return (
    <PhoneFrame>
      <h1 className="text-3xl font-bold tracking-tight mb-1">Progress</h1>
      <p className="text-muted-foreground mb-6">Last 7 days</p>

      <div className="grid grid-cols-3 gap-2 mb-5">
        <Tile icon={<Flame className="w-4 h-4 text-warning"/>} label="Burned" value={totalBurn} />
        <Tile icon={<Footprints className="w-4 h-4 text-primary"/>} label="Steps" value={totalSteps.toLocaleString()} />
        <Tile icon={<Target className="w-4 h-4 text-secondary"/>} label="Sessions" value={sessions} />
      </div>

      <Card title="Calories burned">
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={burnedByDay}>
            <defs>
              <linearGradient id="b1" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="oklch(0.78 0.18 220)" />
                <stop offset="100%" stopColor="oklch(0.65 0.25 300)" />
              </linearGradient>
            </defs>
            <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false}/>
            <XAxis dataKey="day" stroke="oklch(0.72 0.03 260)" fontSize={11} tickLine={false} axisLine={false}/>
            <YAxis hide/>
            <Tooltip contentStyle={{ background: "oklch(0.2 0.04 270)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 12 }} />
            <Bar dataKey="v" fill="url(#b1)" radius={[8,8,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Steps">
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={stepsByDay}>
            <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false}/>
            <XAxis dataKey="day" stroke="oklch(0.72 0.03 260)" fontSize={11} tickLine={false} axisLine={false}/>
            <YAxis hide/>
            <Tooltip contentStyle={{ background: "oklch(0.2 0.04 270)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 12 }} />
            <Line dataKey="v" stroke="oklch(0.78 0.18 220)" strokeWidth={3} dot={{ r: 4, fill: "oklch(0.65 0.25 300)" }} />
          </LineChart>
        </ResponsiveContainer>
      </Card>

      <Card title="Water">
        <ResponsiveContainer width="100%" height={140}>
          <BarChart data={waterByDay}>
            <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false}/>
            <XAxis dataKey="day" stroke="oklch(0.72 0.03 260)" fontSize={11} tickLine={false} axisLine={false}/>
            <YAxis hide/>
            <Tooltip contentStyle={{ background: "oklch(0.2 0.04 270)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 12 }} />
            <Bar dataKey="v" fill="oklch(0.7 0.18 220)" radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>

      <h2 className="text-sm uppercase tracking-wider text-muted-foreground mt-6 mb-3 flex items-center gap-2">
        <Trophy className="w-4 h-4"/> Achievements
      </h2>
      <div className="grid grid-cols-3 gap-3">
        {(badges ?? []).length === 0 && (
          <div className="col-span-3 glass rounded-2xl p-5 text-center text-sm text-muted-foreground">
            Keep going — your first badge is around the corner.
          </div>
        )}
        {(badges ?? []).map((b) => (
          <div key={b.id} className="glass rounded-2xl p-3 text-center">
            <div className="w-10 h-10 mx-auto rounded-full bg-gradient-warm flex items-center justify-center neon-glow">
              <Trophy className="w-5 h-5"/>
            </div>
            <div className="text-xs font-medium mt-2">{b.title}</div>
          </div>
        ))}
      </div>
    </PhoneFrame>
  );
}

function Card({ title, children }: any) {
  return (
    <div className="glass rounded-3xl p-4 mb-4">
      <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">{title}</div>
      {children}
    </div>
  );
}
function Tile({ icon, label, value }: any) {
  return (
    <div className="glass rounded-2xl p-3 text-center">
      <div className="flex items-center justify-center mb-1">{icon}</div>
      <div className="text-lg font-bold">{value}</div>
      <div className="text-[10px] uppercase text-muted-foreground tracking-wider">{label}</div>
    </div>
  );
}
function weekAgo() { const d = new Date(); d.setDate(d.getDate() - 6); d.setHours(0,0,0,0); return d.toISOString(); }
function weekAgoDate() { const d = new Date(); d.setDate(d.getDate() - 6); return d.toISOString().slice(0,10); }
function dayLabel(s: string) { return new Date(s).toLocaleDateString(undefined, { weekday: "short" }); }
function aggregateByDay<T extends { created_at: string }>(arr: T[], pick: (x: T) => number) {
  const map: Record<string, number> = {};
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    map[dayLabel(d.toISOString())] = 0;
  }
  for (const x of arr) {
    const k = dayLabel(x.created_at);
    if (k in map) map[k] += pick(x) || 0;
  }
  return Object.entries(map).map(([day, v]) => ({ day, v }));
}
