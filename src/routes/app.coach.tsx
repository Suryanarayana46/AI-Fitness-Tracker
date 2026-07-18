import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { PhoneFrame } from "@/components/PhoneFrame";
import { Sparkles, Send, Trash2, Dumbbell, UtensilsCrossed } from "lucide-react";
import { toast } from "sonner";
import heroCoach from "@/assets/hero-coach.jpg";
import {
  loadHistory, saveHistory, clearHistory, QUICK_PROMPTS, type CoachMsg,
} from "@/lib/coach-history";

export const Route = createFileRoute("/app/coach")({
  component: CoachPage,
});

const GREETING: CoachMsg = {
  role: "assistant",
  ts: 0,
  content:
    "Hey! I'm your AI coach 💫\n\nAsk me about workouts, nutrition, recovery — or tap a quick prompt below.",
};

function CoachPage() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [messages, setMessages] = useState<CoachMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const h = loadHistory();
    setMessages(h.length ? h : [GREETING]);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, busy]);

  useEffect(() => {
    if (messages.length && messages !== ([GREETING] as CoachMsg[])) saveHistory(messages);
  }, [messages]);

  const sendText = async (text: string) => {
    if (!text.trim() || busy) return;
    const userMsg: CoachMsg = { role: "user", content: text, ts: Date.now() };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setBusy(true);

    try {
      let context = "";
      if (user) {
        const { data: p } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
        if (p)
          context = `User profile: name=${p.name}, age=${p.age}, gender=${p.gender}, height=${p.height_cm}cm, weight=${p.weight_kg}kg, target=${p.target_weight_kg}kg, goal=${p.fitness_goal}, dailyCalories=${p.daily_calorie_goal}, dailySteps=${p.daily_step_goal}, streak=${p.streak}d.`;
      }

      const recent = [...messages, userMsg].slice(-12).map((m) => ({ role: m.role, content: m.content }));

      const resp = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/ai-coach`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
        },
        body: JSON.stringify({ messages: recent, context }),
      });

      if (!resp.ok || !resp.body) {
        if (resp.status === 429) toast.error("Rate limited — slow down a sec.");
        else if (resp.status === 402) toast.error("AI credits exhausted.");
        else toast.error("Coach is offline.");
        setBusy(false);
        return;
      }

      const reader = resp.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      let acc = "";
      setMessages((m) => [...m, { role: "assistant", content: "", ts: Date.now() }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        let idx;
        while ((idx = buf.indexOf("\n")) !== -1) {
          let line = buf.slice(0, idx);
          buf = buf.slice(idx + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (!line.startsWith("data: ")) continue;
          const j = line.slice(6).trim();
          if (j === "[DONE]") break;
          try {
            const p = JSON.parse(j);
            const c = p.choices?.[0]?.delta?.content;
            if (c) {
              acc += c;
              setMessages((m) => {
                const copy = [...m];
                copy[copy.length - 1] = { role: "assistant", content: acc, ts: Date.now() };
                return copy;
              });
            }
          } catch {
            buf = line + "\n" + buf;
            break;
          }
        }
      }
    } catch {
      toast.error("Network error");
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    clearHistory();
    setMessages([GREETING]);
    toast.success("Conversation cleared");
  };

  // simple intent detection on the latest assistant message for action chips
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const lower = lastAssistant?.content.toLowerCase() ?? "";
  const showWorkoutAction =
    /workout|reps|sets|exercise|hiit|cardio|push-?up|squat/.test(lower) && messages.length > 1;
  const showMealAction =
    /meal|breakfast|lunch|dinner|snack|protein|calorie|kcal|recipe/.test(lower) && messages.length > 1;

  const onlyGreeting = messages.length <= 1;

  return (
    <PhoneFrame>
      <div className="flex items-center gap-3 mb-4">
        <div className="w-12 h-12 rounded-2xl overflow-hidden neon-glow animate-pulse-glow border border-primary/40">
          <img src={heroCoach} alt="AI coach orb" className="w-full h-full object-cover" />
        </div>
        <div className="flex-1">
          <h1 className="text-2xl font-bold flex items-center gap-2">
            AI Coach <Sparkles className="w-4 h-4 text-primary" />
          </h1>
          <p className="text-xs text-muted-foreground">Personal trainer in your pocket</p>
        </div>
        {messages.length > 1 && (
          <button onClick={reset} className="w-9 h-9 rounded-xl glass flex items-center justify-center" aria-label="Clear chat">
            <Trash2 className="w-4 h-4 text-muted-foreground" />
          </button>
        )}
      </div>

      {onlyGreeting && (
        <div className="mb-5">
          <div className="relative rounded-3xl overflow-hidden mb-4">
            <img src={heroCoach} alt="AI Coach hero" width={1024} height={768} loading="lazy" className="w-full h-32 object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
            <div className="absolute bottom-3 left-4 right-4">
              <div className="text-xs uppercase tracking-wider text-primary">Powered by Lovable AI</div>
              <div className="text-lg font-bold">What should we tackle today?</div>
            </div>
          </div>
        </div>
      )}

      <div className="space-y-3 mb-4">
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                m.role === "user" ? "bg-gradient-primary text-primary-foreground" : "glass"
              }`}
            >
              {m.role === "assistant" ? (
                <div className="prose prose-sm prose-invert max-w-none [&_*]:text-foreground [&_strong]:text-primary [&_ul]:my-2 [&_li]:my-0.5 [&_p]:my-1.5">
                  <ReactMarkdown>{m.content || (busy && i === messages.length - 1 ? "…" : "")}</ReactMarkdown>
                </div>
              ) : (
                <span className="whitespace-pre-wrap">{m.content}</span>
              )}
            </div>
          </div>
        ))}
        {busy && messages[messages.length - 1]?.role === "user" && (
          <div className="flex justify-start">
            <div className="glass rounded-2xl px-4 py-3 text-sm">
              <span className="inline-flex gap-1">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: "0.15s" }} />
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" style={{ animationDelay: "0.3s" }} />
              </span>
            </div>
          </div>
        )}

        {!busy && (showWorkoutAction || showMealAction) && (
          <div className="flex gap-2 flex-wrap pl-1">
            {showWorkoutAction && (
              <button
                onClick={() => nav({ to: "/app/workout" })}
                className="text-xs px-3 py-2 rounded-xl bg-gradient-primary text-primary-foreground font-semibold neon-glow inline-flex items-center gap-1.5"
              >
                <Dumbbell className="w-3.5 h-3.5" /> Start workout
              </button>
            )}
            {showMealAction && (
              <button
                onClick={() => nav({ to: "/app/diet" })}
                className="text-xs px-3 py-2 rounded-xl glass-strong font-semibold inline-flex items-center gap-1.5"
              >
                <UtensilsCrossed className="w-3.5 h-3.5" /> Log a meal
              </button>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      {/* Quick prompts */}
      <div className="mb-32">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2">Quick prompts</div>
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {QUICK_PROMPTS.map((q) => (
            <button
              key={q.label}
              onClick={() => sendText(q.prompt)}
              disabled={busy}
              className="shrink-0 glass rounded-2xl px-3 py-2 text-xs flex items-center gap-1.5 disabled:opacity-50"
            >
              <span>{q.emoji}</span>
              <span>{q.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="fixed bottom-24 inset-x-0 px-5 max-w-md mx-auto">
        <div className="glass-strong rounded-2xl p-2 flex items-center gap-2">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendText(input)}
            placeholder="Ask anything..."
            className="flex-1 bg-transparent outline-none px-3 py-2 text-sm"
          />
          <button
            onClick={() => sendText(input)}
            disabled={busy || !input.trim()}
            className="w-10 h-10 rounded-xl bg-gradient-primary flex items-center justify-center neon-glow disabled:opacity-50"
          >
            <Send className="w-4 h-4 text-primary-foreground" />
          </button>
        </div>
      </div>
    </PhoneFrame>
  );
}
