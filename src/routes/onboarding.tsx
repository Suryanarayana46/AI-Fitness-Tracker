import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { PhoneFrame } from "@/components/PhoneFrame";
import { toast } from "sonner";
import heroOnboarding from "@/assets/hero-onboarding.jpg";

export const Route = createFileRoute("/onboarding")({
  component: Onboarding,
});

const goals = [
  { v: "weight_loss", label: "Weight Loss", emoji: "🔥" },
  { v: "muscle_gain", label: "Muscle Gain", emoji: "💪" },
  { v: "fat_loss", label: "Fat Loss", emoji: "⚡" },
  { v: "general_fitness", label: "General Fitness", emoji: "🏃" },
  { v: "endurance", label: "Endurance", emoji: "🚴" },
] as const;

function Onboarding() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: "", age: 25, gender: "male",
    height_cm: 175, weight_kg: 70, target_weight_kg: 68,
    fitness_goal: "general_fitness" as typeof goals[number]["v"],
    daily_step_goal: 10000, daily_calorie_goal: 2200,
  });

  useEffect(() => {
    if (!loading && !user) nav({ to: "/auth" });
  }, [user, loading, nav]);

  const save = async () => {
    if (!user) return;
    setBusy(true);
    const { error } = await supabase.from("profiles").update({ ...form, onboarded: true }).eq("id", user.id);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("All set! Let's go 🚀");
    nav({ to: "/app" });
  };

  const steps = [
    {
      title: "What's your name?",
      body: (
        <input
          className="w-full glass rounded-2xl px-4 py-4 outline-none text-lg"
          placeholder="Your name" value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
        />
      ),
      valid: form.name.length > 1,
    },
    {
      title: "Tell us about you",
      body: (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Age">
              <input type="number" className="w-full bg-transparent outline-none" value={form.age}
                onChange={(e) => setForm({ ...form, age: +e.target.value })} />
            </Field>
            <Field label="Gender">
              <select className="w-full bg-transparent outline-none" value={form.gender}
                onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option className="bg-popover" value="male">Male</option>
                <option className="bg-popover" value="female">Female</option>
                <option className="bg-popover" value="other">Other</option>
              </select>
            </Field>
            <Field label="Height (cm)">
              <input type="number" className="w-full bg-transparent outline-none" value={form.height_cm}
                onChange={(e) => setForm({ ...form, height_cm: +e.target.value })} />
            </Field>
            <Field label="Weight (kg)">
              <input type="number" className="w-full bg-transparent outline-none" value={form.weight_kg}
                onChange={(e) => setForm({ ...form, weight_kg: +e.target.value })} />
            </Field>
          </div>
        </div>
      ),
      valid: form.age > 0 && form.height_cm > 0 && form.weight_kg > 0,
    },
    {
      title: "Pick your goal",
      body: (
        <div className="grid grid-cols-2 gap-3">
          {goals.map((g) => (
            <button key={g.v} type="button"
              onClick={() => setForm({ ...form, fitness_goal: g.v })}
              className={`glass rounded-2xl p-4 text-left transition ${form.fitness_goal === g.v ? "neon-glow border-primary" : ""}`}
            >
              <div className="text-2xl">{g.emoji}</div>
              <div className="font-medium mt-2">{g.label}</div>
            </button>
          ))}
        </div>
      ),
      valid: true,
    },
    {
      title: "Daily targets",
      body: (
        <div className="space-y-3">
          <Field label="Target weight (kg)">
            <input type="number" className="w-full bg-transparent outline-none" value={form.target_weight_kg}
              onChange={(e) => setForm({ ...form, target_weight_kg: +e.target.value })} />
          </Field>
          <Field label="Daily steps goal">
            <input type="number" step={500} className="w-full bg-transparent outline-none" value={form.daily_step_goal}
              onChange={(e) => setForm({ ...form, daily_step_goal: +e.target.value })} />
          </Field>
          <Field label="Daily calories goal">
            <input type="number" step={50} className="w-full bg-transparent outline-none" value={form.daily_calorie_goal}
              onChange={(e) => setForm({ ...form, daily_calorie_goal: +e.target.value })} />
          </Field>
        </div>
      ),
      valid: true,
    },
  ];

  const cur = steps[step];

  return (
    <PhoneFrame padBottom={false}>
      {step === 0 && (
        <div className="relative mb-6 -mt-2">
          <div className="absolute inset-0 bg-gradient-primary blur-3xl opacity-30 rounded-full" />
          <img
            src={heroOnboarding}
            alt="Neon dumbbell and running shoe with electric glow"
            width={1024} height={768} loading="lazy"
            className="relative w-full h-44 object-cover rounded-3xl border border-primary/20"
          />
        </div>
      )}
      <div className="flex gap-1.5 mb-8">
        {steps.map((_, i) => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? "bg-gradient-primary" : "bg-muted"}`} />
        ))}
      </div>
      <h1 className="text-3xl font-bold tracking-tight mb-2">{cur.title}</h1>
      <p className="text-muted-foreground mb-8">Step {step + 1} of {steps.length}</p>

      <div className="mb-10">{cur.body}</div>

      <div className="flex gap-3">
        {step > 0 && (
          <button onClick={() => setStep(step - 1)} className="flex-1 py-4 rounded-2xl glass font-medium">Back</button>
        )}
        <button
          disabled={!cur.valid || busy}
          onClick={() => (step < steps.length - 1 ? setStep(step + 1) : save())}
          className="flex-[2] py-4 rounded-2xl bg-gradient-primary font-semibold text-primary-foreground neon-glow disabled:opacity-50"
        >
          {busy ? "Saving…" : step < steps.length - 1 ? "Continue" : "Finish"}
        </button>
      </div>
    </PhoneFrame>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="glass rounded-2xl px-4 py-3">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground mb-1">{label}</div>
      {children}
    </div>
  );
}
