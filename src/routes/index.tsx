import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { PhoneFrame } from "@/components/PhoneFrame";
import { Sparkles, Flame, Zap } from "lucide-react";
import heroAthlete from "@/assets/hero-athlete.jpg";

export const Route = createFileRoute("/")({
  component: Landing,
});

function Landing() {
  const { user, loading } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (!loading && user) nav({ to: "/app" });
  }, [user, loading, nav]);

  return (
    <PhoneFrame padBottom={false}>
      <div className="flex flex-col items-center text-center pt-6">
        <div className="relative mb-6 animate-float">
          <div className="absolute inset-0 bg-gradient-primary blur-3xl opacity-50 rounded-full" />
          <img
            src={heroAthlete}
            alt="Neon athlete glowing with cyan and purple energy"
            width={1024} height={1024}
            className="relative w-60 h-60 object-cover rounded-3xl border border-primary/30 neon-glow"
          />
        </div>

        <h1 className="text-5xl font-extrabold tracking-tight leading-[1.05]">
          Train smarter.<br />
          <span className="text-gradient">Glow harder.</span>
        </h1>
        <p className="mt-4 text-muted-foreground max-w-xs">
          FitPulse AI is your pocket trainer — workouts, meals, steps, water and an AI coach in one neon-charged app.
        </p>

        <div className="grid grid-cols-3 gap-3 w-full mt-10">
          {[
            { icon: Flame, label: "Burn" },
            { icon: Sparkles, label: "AI Coach" },
            { icon: Zap, label: "Streak" },
          ].map(({ icon: Icon, label }) => (
            <div key={label} className="glass rounded-2xl p-4 flex flex-col items-center gap-2">
              <Icon className="w-5 h-5 text-primary" />
              <span className="text-xs text-muted-foreground">{label}</span>
            </div>
          ))}
        </div>

        <div className="w-full mt-10 space-y-3">
          <Link
            to="/auth"
            className="block w-full text-center py-4 rounded-2xl bg-gradient-primary font-semibold text-primary-foreground neon-glow ring-glow"
          >
            Get Started
          </Link>
          <Link
            to="/auth"
            search={{ mode: "login" }}
            className="block w-full text-center py-4 rounded-2xl glass font-medium"
          >
            I already have an account
          </Link>
        </div>
      </div>
    </PhoneFrame>
  );
}
