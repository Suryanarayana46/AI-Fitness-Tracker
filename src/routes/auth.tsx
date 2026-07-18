import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { useAuth } from "@/lib/auth";
import { PhoneFrame } from "@/components/PhoneFrame";
import { toast } from "sonner";
import { Activity, Mail, Lock } from "lucide-react";

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>) => ({
    mode: (s.mode as string) === "login" ? "login" : "signup",
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode: initialMode } = Route.useSearch();
  const [mode, setMode] = useState<"login" | "signup">(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const { user, loading } = useAuth();
  const nav = useNavigate();

  useEffect(() => {
    if (!loading && user) nav({ to: "/app" });
  }, [user, loading, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (mode === "signup") {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { data: { name }, emailRedirectTo: window.location.origin + "/app" },
        });
        if (error) throw error;
        toast.success("Welcome to FitPulse!");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      }
      nav({ to: "/app" });
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    setBusy(true);
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin + "/app" });
    if (r.error) toast.error("Google sign-in failed");
    if (!r.redirected && !r.error) nav({ to: "/app" });
    setBusy(false);
  };

  return (
    <PhoneFrame padBottom={false}>
      <Link to="/" className="text-sm text-muted-foreground">← Back</Link>
      <div className="flex items-center gap-3 mt-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-primary flex items-center justify-center neon-glow">
          <Activity className="w-6 h-6 text-primary-foreground" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">{mode === "signup" ? "Create account" : "Welcome back"}</h1>
          <p className="text-sm text-muted-foreground">{mode === "signup" ? "Start your fitness journey" : "Let's get back to it"}</p>
        </div>
      </div>

      <form onSubmit={submit} className="mt-8 space-y-3">
        {mode === "signup" && (
          <div className="glass rounded-2xl px-4 py-3">
            <input
              required value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Name" className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
            />
          </div>
        )}
        <div className="glass rounded-2xl px-4 py-3 flex items-center gap-2">
          <Mail className="w-4 h-4 text-muted-foreground" />
          <input
            required type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Email" className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </div>
        <div className="glass rounded-2xl px-4 py-3 flex items-center gap-2">
          <Lock className="w-4 h-4 text-muted-foreground" />
          <input
            required minLength={6} type="password" value={password} onChange={(e) => setPassword(e.target.value)}
            placeholder="Password" className="w-full bg-transparent outline-none placeholder:text-muted-foreground"
          />
        </div>

        <button
          disabled={busy}
          className="w-full py-4 rounded-2xl bg-gradient-primary font-semibold text-primary-foreground neon-glow disabled:opacity-50"
        >
          {busy ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in"}
        </button>
      </form>

      <div className="flex items-center gap-3 my-6">
        <div className="flex-1 h-px bg-border" />
        <span className="text-xs text-muted-foreground">or</span>
        <div className="flex-1 h-px bg-border" />
      </div>

      <button
        onClick={google} disabled={busy}
        className="w-full py-3.5 rounded-2xl glass font-medium flex items-center justify-center gap-2"
      >
        <svg width="18" height="18" viewBox="0 0 48 48"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.3 29.3 35 24 35c-6.1 0-11-4.9-11-11s4.9-11 11-11c2.8 0 5.4 1.1 7.3 2.8l5.7-5.7C33.6 6.5 29 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 16 19 13 24 13c2.8 0 5.4 1.1 7.3 2.8l5.7-5.7C33.6 6.5 29 4 24 4 16.1 4 9.3 8.6 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5 0 9.6-1.9 13.1-5.1l-6-5.1C29 35.5 26.6 36 24 36c-5.3 0-9.7-2.7-11.3-7l-6.5 5C9.2 39.3 16.1 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.3-2.3 4.2-4.2 5.6l6 5.1C40.9 35.5 44 30.2 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>
        Continue with Google
      </button>

      <p className="text-center text-sm text-muted-foreground mt-8">
        {mode === "signup" ? "Already have an account?" : "New here?"}{" "}
        <button onClick={() => setMode(mode === "signup" ? "login" : "signup")} className="text-primary font-medium">
          {mode === "signup" ? "Sign in" : "Create one"}
        </button>
      </p>
    </PhoneFrame>
  );
}
