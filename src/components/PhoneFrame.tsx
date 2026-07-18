import type { ReactNode } from "react";

/** Mobile-first centered container with subtle ambient orbs. */
export function PhoneFrame({ children, padBottom = true }: { children: ReactNode; padBottom?: boolean }) {
  return (
    <div className="min-h-screen relative overflow-hidden">
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-secondary/30 blur-3xl" />
      <div className="pointer-events-none absolute top-40 -right-24 w-80 h-80 rounded-full bg-primary/20 blur-3xl" />
      <div className={`relative max-w-md mx-auto px-5 pt-6 ${padBottom ? "pb-28" : "pb-6"}`}>
        {children}
      </div>
    </div>
  );
}
