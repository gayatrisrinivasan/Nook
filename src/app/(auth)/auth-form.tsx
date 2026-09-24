"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, signup } from "@/actions/auth";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { TextField } from "@/components/ui/text-field";

export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const isLogin = mode === "login";
  const [state, formAction, pending] = useActionState(isLogin ? login : signup, undefined);

  return (
    <main
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        gap: 24,
        width: "100%",
        maxWidth: 420,
        margin: "0 auto",
        padding: "48px var(--gutter-mobile)",
      }}
    >
      <div>
        <div style={{ fontSize: 28, fontWeight: 700, letterSpacing: "-0.03em" }}>Nook</div>
        <p style={{ margin: "6px 0 0", fontSize: 16, color: "var(--text-secondary)" }}>
          {isLogin ? "Welcome back. Pick up where you left off." : "Track money simply. It takes a minute to start."}
        </p>
      </div>

      <form action={formAction}>
        <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          {next && <input type="hidden" name="next" value={next} />}
          <TextField label="Email" name="email" type="email" placeholder="you@example.com" required />
          <TextField
            label="Password"
            name="password"
            type="password"
            placeholder={isLogin ? "Your password" : "At least 8 characters"}
            required
            hint={isLogin ? undefined : "At least 8 characters."}
          />
          {state?.error && <p style={{ margin: 0, fontSize: 14, color: "var(--negative)" }}>{state.error}</p>}
          <Button type="submit" size="lg" fullWidth disabled={pending}>
            {pending ? "…" : isLogin ? "Log in" : "Create account"}
          </Button>
        </Card>
      </form>

      <p style={{ margin: 0, fontSize: 15, color: "var(--text-secondary)", textAlign: "center" }}>
        {isLogin ? "No account? " : "Already have one? "}
        <Link href={isLogin ? "/signup" : "/login"} style={{ color: "var(--text-primary)", fontWeight: 600 }}>
          {isLogin ? "Sign up" : "Log in"}
        </Link>
      </p>
    </main>
  );
}
