import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { todayMeals } from "@/lib/data";
import { lookupFood } from "@/lib/nutrition";
import { PhoneFrame } from "@/components/PhoneFrame";
import { UtensilsCrossed, Plus, X, Sparkles, Search, Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/app/diet")({
  component: DietPage,
});

const MEAL_TYPES = ["Breakfast", "Lunch", "Dinner", "Snack"];

const SUGGESTIONS = [
  { name: "Greek yogurt + berries", calories: 220, protein: 18, carbs: 25, fats: 4, type: "Breakfast" },
  { name: "Grilled chicken salad", calories: 380, protein: 38, carbs: 18, fats: 14, type: "Lunch" },
  { name: "Salmon + quinoa + veggies", calories: 520, protein: 36, carbs: 42, fats: 22, type: "Dinner" },
  { name: "Apple + almond butter", calories: 200, protein: 5, carbs: 24, fats: 10, type: "Snack" },
  { name: "Protein oats", calories: 350, protein: 28, carbs: 40, fats: 8, type: "Breakfast" },
];

function DietPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [looking, setLooking] = useState(false);
  const [form, setForm] = useState({ meal_type: "Breakfast", food_name: "", calories: 0, protein: 0, carbs: 0, fats: 0 });

  const lookup = async () => {
    if (!form.food_name.trim()) return toast.error("Type a food first");
    setLooking(true);
    const r = await lookupFood(form.food_name);
    setLooking(false);
    if (!r) return toast.error("No match — enter macros manually");
    setForm((f) => ({ ...f, calories: r.calories, protein: r.protein, carbs: r.carbs, fats: r.fats }));
    toast.success(`Loaded macros from ${r.source}`);
  };

  const { data: meals } = useQuery({
    queryKey: ["today_meals", user?.id], enabled: !!user,
    queryFn: async () => (await todayMeals(user!.id)).data ?? [],
  });
  const { data: profile } = useQuery({
    queryKey: ["profile", user?.id], enabled: !!user,
    queryFn: async () => (await supabase.from("profiles").select("*").eq("id", user!.id).single()).data,
  });

  const totals = (meals ?? []).reduce((a, m) => ({
    cal: a.cal + (m.calories ?? 0),
    p: a.p + Number(m.protein ?? 0),
    c: a.c + Number(m.carbs ?? 0),
    f: a.f + Number(m.fats ?? 0),
  }), { cal: 0, p: 0, c: 0, f: 0 });

  const goal = profile?.daily_calorie_goal ?? 2200;

  const save = async () => {
    if (!user || !form.food_name) return toast.error("Add a food name");
    const { error } = await supabase.from("meals").insert({ user_id: user.id, ...form });
    if (error) return toast.error(error.message);
    toast.success("Meal logged 🍽️");
    setOpen(false);
    setForm({ meal_type: "Breakfast", food_name: "", calories: 0, protein: 0, carbs: 0, fats: 0 });
    qc.invalidateQueries({ queryKey: ["today_meals"] });
  };

  const quickAdd = async (s: typeof SUGGESTIONS[number]) => {
    if (!user) return;
    await supabase.from("meals").insert({
      user_id: user.id, meal_type: s.type, food_name: s.name,
      calories: s.calories, protein: s.protein, carbs: s.carbs, fats: s.fats,
    });
    toast.success(`Added ${s.name}`);
    qc.invalidateQueries({ queryKey: ["today_meals"] });
  };

  return (
    <PhoneFrame>
      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Diet</h1>
          <p className="text-muted-foreground">Track meals & macros</p>
        </div>
        <button onClick={() => setOpen(true)} className="w-11 h-11 rounded-full bg-gradient-primary flex items-center justify-center neon-glow">
          <Plus className="w-5 h-5 text-primary-foreground" />
        </button>
      </div>

      <div className="glass-strong rounded-3xl p-5 mb-5">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-xs text-muted-foreground">Today</div>
            <div className="text-3xl font-bold">{totals.cal} <span className="text-sm text-muted-foreground">/ {goal} kcal</span></div>
          </div>
          <div className="text-sm text-muted-foreground">{Math.max(0, goal - totals.cal)} left</div>
        </div>
        <div className="mt-3 h-2 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-gradient-primary" style={{ width: `${Math.min(100, (totals.cal / goal) * 100)}%` }} />
        </div>
        <div className="grid grid-cols-3 gap-2 mt-4 text-center">
          <Macro label="Protein" value={totals.p} color="text-primary" />
          <Macro label="Carbs" value={totals.c} color="text-secondary" />
          <Macro label="Fats" value={totals.f} color="text-warning" />
        </div>
      </div>

      <div className="flex items-center gap-2 mb-3 mt-2">
        <Sparkles className="w-4 h-4 text-secondary" />
        <h2 className="text-sm uppercase tracking-wider text-muted-foreground">AI suggestions</h2>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-2 -mx-5 px-5">
        {SUGGESTIONS.map((s) => (
          <button key={s.name} onClick={() => quickAdd(s)} className="glass rounded-2xl p-4 min-w-[180px] text-left active:scale-95">
            <div className="text-xs text-muted-foreground">{s.type}</div>
            <div className="font-medium mt-1">{s.name}</div>
            <div className="text-xs text-primary mt-2">{s.calories} kcal · P{s.protein}</div>
          </button>
        ))}
      </div>

      <h2 className="text-sm uppercase tracking-wider text-muted-foreground mt-6 mb-3">Today's meals</h2>
      {MEAL_TYPES.map((mt) => {
        const items = (meals ?? []).filter((m) => m.meal_type === mt);
        if (items.length === 0) return null;
        return (
          <div key={mt} className="mb-4">
            <div className="text-xs text-muted-foreground mb-2">{mt}</div>
            <div className="space-y-2">
              {items.map((m) => (
                <div key={m.id} className="glass rounded-2xl p-3 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-warm flex items-center justify-center">
                    <UtensilsCrossed className="w-4 h-4" />
                  </div>
                  <div className="flex-1">
                    <div className="text-sm font-medium">{m.food_name}</div>
                    <div className="text-xs text-muted-foreground">P{m.protein} · C{m.carbs} · F{m.fats}</div>
                  </div>
                  <div className="text-sm font-semibold">{m.calories} kcal</div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {(meals ?? []).length === 0 && (
        <div className="glass rounded-2xl p-5 text-center text-sm text-muted-foreground">No meals logged yet today.</div>
      )}

      {open && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-md flex items-end sm:items-center justify-center p-4" onClick={() => setOpen(false)}>
          <div className="glass-strong rounded-3xl p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-xl font-bold">Log a meal</h3>
              <button onClick={() => setOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <select value={form.meal_type} onChange={(e) => setForm({ ...form, meal_type: e.target.value })} className="w-full glass rounded-2xl px-4 py-3 outline-none">
                {MEAL_TYPES.map((m) => <option key={m} className="bg-popover">{m}</option>)}
              </select>
              <div className="flex gap-2">
                <input placeholder="Food name (e.g. banana, chicken)" value={form.food_name} onChange={(e) => setForm({ ...form, food_name: e.target.value })} className="flex-1 glass rounded-2xl px-4 py-3 outline-none" />
                <button type="button" onClick={lookup} disabled={looking} className="px-3 rounded-2xl bg-gradient-primary text-primary-foreground font-medium neon-glow flex items-center gap-1 disabled:opacity-50">
                  {looking ? <Loader2 className="w-4 h-4 animate-spin"/> : <Search className="w-4 h-4"/>}
                  <span className="text-xs">Lookup</span>
                </button>
              </div>
              <p className="text-[10px] text-muted-foreground -mt-1 px-1">Auto-fills KCAL/protein/carbs/fats from OpenFoodFacts.</p>
              <div className="grid grid-cols-2 gap-2">
                <NumIn label="Calories" v={form.calories} on={(v: number) => setForm({ ...form, calories: v })} />
                <NumIn label="Protein g" v={form.protein} on={(v: number) => setForm({ ...form, protein: v })} />
                <NumIn label="Carbs g" v={form.carbs} on={(v: number) => setForm({ ...form, carbs: v })} />
                <NumIn label="Fats g" v={form.fats} on={(v: number) => setForm({ ...form, fats: v })} />
              </div>
              <button onClick={save} className="w-full py-4 rounded-2xl bg-gradient-primary font-semibold text-primary-foreground neon-glow">Save meal</button>
            </div>
          </div>
        </div>
      )}
    </PhoneFrame>
  );
}

function Macro({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="glass rounded-xl py-2">
      <div className={`text-lg font-bold ${color}`}>{Math.round(value)}g</div>
      <div className="text-[10px] text-muted-foreground uppercase tracking-wider">{label}</div>
    </div>
  );
}
function NumIn({ label, v, on }: any) {
  return (
    <div className="glass rounded-2xl px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <input type="number" value={v} onChange={(e) => on(+e.target.value)} className="w-full bg-transparent outline-none" />
    </div>
  );
}
