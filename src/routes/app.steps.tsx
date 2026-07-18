import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { PhoneFrame } from "@/components/PhoneFrame";
import { CircleProgress } from "@/components/CircleProgress";
import { todayDate, todaySteps } from "@/lib/data";
import { Footprints, Plus, Minus } from "lucide-react";
import { toast } from "sonner";
import { LineChart, Line, ResponsiveContainer, XAxis, Tooltip, CartesianGrid } from "recharts";

export const Route = createFileRoute("/app/steps")({
  component: StepsPage,
});

function StepsPage() {
  const { user } = useAuth();
  const qc = useQueryClient();

  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("*").eq("id", user!.id).single()).data,
  });
  const { data: today } = useQuery({
    queryKey: ["today_steps", user?.id], enabled: !!user,
    queryFn: async () => (await todaySteps(user!.id)).data,
  });
  const { data: week } = useQuery({
    queryKey: ["steps_week", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("steps_logs").select("*").eq("user_id", user!.id).order("day", { ascending: true }).limit(7)).data ?? [],
  });

  const goal = profile?.daily_step_goal ?? 10000;
  const cur = today?.steps ?? 0;
  const distanceKm = (cur * 0.00075).toFixed(2);
  const cal = Math.round(cur * 0.04);

  const adjust = async (delta: number) => {
    if (!user) return;
    const next = Math.max(0, cur + delta);
    const { error } = await supabase.from("steps_logs").upsert({
      user_id: user.id, day: todayDate(), steps: next,
    }, { onConflict: "user_id,day" });
    if (error) toast.error(error.message);
    else qc.invalidateQueries({ queryKey: ["today_steps"] });
  };

  return (
    <PhoneFrame>
      <Link to="/app" className="text-sm text-muted-foreground">← Home</Link>
      <h1 className="text-3xl font-bold tracking-tight mt-2">Step tracker</h1>
      <p className="text-muted-foreground mb-6">Log your daily steps</p>

      <div className="glass-strong rounded-3xl p-6 flex flex-col items-center mb-5">
        <CircleProgress value={cur} max={goal} size={200} stroke={16}
          label={cur.toLocaleString()} sub={`of ${goal.toLocaleString()}`} />
        <div className="grid grid-cols-2 gap-3 w-full mt-6">
          <div className="glass rounded-2xl p-3 text-center">
            <div className="text-lg font-bold">{distanceKm} km</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Distance</div>
          </div>
          <div className="glass rounded-2xl p-3 text-center">
            <div className="text-lg font-bold">{cal} kcal</div>
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Burned</div>
          </div>
        </div>
        <div className="flex gap-3 mt-5 w-full">
          <button onClick={() => adjust(-500)} className="flex-1 py-3 rounded-2xl glass font-medium flex items-center justify-center gap-2"><Minus className="w-4 h-4"/>500</button>
          <button onClick={() => adjust(1000)} className="flex-[2] py-3 rounded-2xl bg-gradient-primary font-semibold text-primary-foreground neon-glow flex items-center justify-center gap-2"><Plus className="w-4 h-4"/>1,000 steps</button>
        </div>
      </div>

      <div className="glass rounded-3xl p-4">
        <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Last 7 days</div>
        <ResponsiveContainer width="100%" height={160}>
          <LineChart data={(week ?? []).map((s) => ({ day: new Date(s.day).toLocaleDateString(undefined, { weekday: "short" }), v: s.steps }))}>
            <CartesianGrid stroke="oklch(1 0 0 / 0.05)" vertical={false}/>
            <XAxis dataKey="day" stroke="oklch(0.72 0.03 260)" fontSize={11} tickLine={false} axisLine={false}/>
            <Tooltip contentStyle={{ background: "oklch(0.2 0.04 270)", border: "1px solid oklch(1 0 0 / 0.1)", borderRadius: 12 }} />
            <Line dataKey="v" stroke="oklch(0.78 0.18 220)" strokeWidth={3} dot={{ r: 4, fill: "oklch(0.65 0.25 300)" }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </PhoneFrame>
  );
}
