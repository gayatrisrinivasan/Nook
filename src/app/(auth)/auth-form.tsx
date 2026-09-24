"use client";

import { useActionState } from "react";
import Link from "next/link";
import { login, signup } from "@/actions/auth";

// Bare-bones on purpose — styling comes later.
export function AuthForm({ mode, next }: { mode: "login" | "signup"; next?: string }) {
  const isLogin = mode === "login";
  const [state, formAction, pending] = useActionState(isLogin ? login : signup, undefined);

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="mb-4 text-2xl font-bold">{isLogin ? "Log in" : "Create account"}</h1>

      <form action={formAction} className="flex flex-col gap-3">
        {next && <input type="hidden" name="next" value={next} />}
        <input
          name="email" type="email" placeholder="Email" required
          autoComplete="email" className="rounded border p-2"
        />
        <input
          name="password" type="password" placeholder="Password" required minLength={8}
          autoComplete={isLogin ? "current-password" : "new-password"}
          className="rounded border p-2"
        />
        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        <button disabled={pending} className="rounded bg-black p-2 text-white disabled:opacity-50">
          {pending ? "…" : isLogin ? "Log in" : "Sign up"}
        </button>
      </form>

      <p className="mt-4 text-sm">
        {isLogin ? "No account? " : "Already have one? "}
        <Link href={isLogin ? "/signup" : "/login"} className="underline">
          {isLogin ? "Sign up" : "Log in"}
        </Link>
      </p>
    </main>
  );
}
