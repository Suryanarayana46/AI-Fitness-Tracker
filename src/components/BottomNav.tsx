import { Link, useLocation } from "@tanstack/react-router";
import { Home, Dumbbell, UtensilsCrossed, BarChart3, User, Sparkles } from "lucide-react";

type Tab = { to: string; label: string; icon: typeof Home; exact?: boolean; accent?: boolean };
const tabs: Tab[] = [
  { to: "/app", label: "Home", icon: Home, exact: true },
  { to: "/app/workout", label: "Workout", icon: Dumbbell },
  { to: "/app/coach", label: "Coach", icon: Sparkles, accent: true },
  { to: "/app/diet", label: "Diet", icon: UtensilsCrossed },
  { to: "/app/profile", label: "Profile", icon: User },
];

export function BottomNav() {
  const loc = useLocation();
  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 px-3 pb-3 pt-2">
      <div className="glass-strong rounded-3xl px-2 py-2 flex items-center justify-between max-w-md mx-auto">
        {tabs.map((t) => {
          const active = t.exact ? loc.pathname === t.to : loc.pathname.startsWith(t.to);
          const Icon = t.icon;
          if (t.accent) {
            return (
              <Link key={t.to} to={t.to as string} className="-mt-6">
                <div className={`w-14 h-14 rounded-full bg-gradient-primary flex items-center justify-center neon-glow ${active ? "animate-pulse-glow" : ""}`}>
                  <Icon className="w-6 h-6 text-primary-foreground" />
                </div>
              </Link>
            );
          }
          return (
            <Link
              key={t.to}
              to={t.to as string}
              className={`flex flex-col items-center gap-0.5 px-3 py-2 rounded-xl transition ${
                active ? "text-foreground" : "text-muted-foreground"
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? "drop-shadow-[0_0_8px_oklch(0.78_0.18_220)]" : ""}`} />
              <span className="text-[10px] font-medium">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
