import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PhoneFrame } from "@/components/PhoneFrame";
import { Bell, BellOff, ArrowLeft, Check } from "lucide-react";
import { loadReminders, saveReminders, ensurePermission, type Reminder } from "@/lib/reminders";
import { toast } from "sonner";

export const Route = createFileRoute("/app/reminders")({
  component: RemindersPage,
});

function RemindersPage() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [perm, setPerm] = useState<NotificationPermission>("default");

  useEffect(() => {
    setReminders(loadReminders());
    if (typeof window !== "undefined" && "Notification" in window) {
      setPerm(Notification.permission);
    }
  }, []);

  const update = (i: number, patch: Partial<Reminder>) => {
    const next = reminders.map((r, idx) => (idx === i ? { ...r, ...patch } : r));
    setReminders(next);
    saveReminders(next);
  };

  const enableAll = async () => {
    const p = await ensurePermission();
    setPerm(p);
    if (p === "granted") {
      toast.success("Reminders enabled 🔔");
      try { new Notification("FitPulse AI", { body: "You'll get gentle nudges through the day." }); } catch {}
    } else {
      toast.error("Permission denied — enable notifications in your browser settings.");
    }
  };

  return (
    <PhoneFrame>
      <Link to="/app/profile" className="inline-flex items-center gap-1 text-sm text-muted-foreground mb-4">
        <ArrowLeft className="w-4 h-4" /> Back
      </Link>

      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-primary flex items-center justify-center neon-glow">
          <Bell className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Reminders</h1>
          <p className="text-xs text-muted-foreground">Daily check-ins & motivation</p>
        </div>
      </div>

      <div className={`glass-strong rounded-3xl p-5 mb-5 flex items-center gap-3 ${perm === "granted" ? "" : "border border-primary/40"}`}>
        {perm === "granted" ? <Check className="w-5 h-5 text-success" /> : <BellOff className="w-5 h-5 text-primary" />}
        <div className="flex-1">
          <div className="font-semibold text-sm">
            {perm === "granted" ? "Notifications on" : "Turn on notifications"}
          </div>
          <div className="text-xs text-muted-foreground">
            {perm === "granted" ? "Push alerts will fire at scheduled times." : "Allow alerts so we can ping you on schedule."}
          </div>
        </div>
        {perm !== "granted" && (
          <button onClick={enableAll} className="px-3 py-2 rounded-xl bg-gradient-primary text-primary-foreground text-xs font-semibold neon-glow">
            Enable
          </button>
        )}
      </div>

      <div className="space-y-3">
        {reminders.map((r, i) => (
          <div key={r.key} className="glass rounded-2xl p-4">
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <div className="font-semibold text-sm">{r.label}</div>
                <div className="text-xs text-muted-foreground">{r.body}</div>
              </div>
              <button
                onClick={() => update(i, { enabled: !r.enabled })}
                className={`w-12 h-7 rounded-full relative transition ${r.enabled ? "bg-gradient-primary" : "bg-muted"}`}
              >
                <span className={`absolute top-0.5 w-6 h-6 rounded-full bg-background transition ${r.enabled ? "left-[22px]" : "left-0.5"}`} />
              </button>
            </div>
            {r.enabled && (
              <div className="mt-3 flex items-center gap-2">
                <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Time</span>
                <input
                  type="time"
                  value={r.time}
                  onChange={(e) => update(i, { time: e.target.value })}
                  className="bg-transparent border border-border rounded-xl px-3 py-1.5 text-sm outline-none"
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <p className="text-[11px] text-muted-foreground mt-6 text-center">
        Reminders run while the app is open in your browser. Add to home screen for the best experience.
      </p>
    </PhoneFrame>
  );
}
