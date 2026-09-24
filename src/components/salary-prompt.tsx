"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { formatINR } from "@/lib/money";
import type { SalaryPrompt as Prompt } from "@/lib/salary";

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
};

// Mounted once in the (app) layout. Re-checks on every navigation,
// so it disappears as soon as the salary is logged.
export function SalaryPrompt() {
  const pathname = usePathname();
  const router = useRouter();
  const [prompt, setPrompt] = useState<Prompt | null>(null);

  useEffect(() => {
    if (pathname.startsWith("/add")) {
      queueMicrotask(() => setPrompt(null)); // don't nag while they're adding something
      return;
    }
    let cancelled = false;
    api<Prompt>("/api/salary-prompt")
      .then((p) => !cancelled && setPrompt(p))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  if (!prompt?.show) return null;

  const snooze = (action: "later" | "month") => {
    setPrompt(null);
    api("/api/salary-prompt", { method: "POST", json: { action } }).catch(() => {});
  };

  const addIt = () => {
    setPrompt(null);
    router.push(`/add?kind=income&salary=1${prompt.lastAmount ? `&amount=${prompt.lastAmount}` : ""}`);
  };

  return (
    <div
      role="dialog" aria-modal="true" aria-labelledby="salary-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onKeyDown={(e) => e.key === "Escape" && snooze("later")}
    >
      <div className="w-full max-w-sm rounded bg-white p-6 text-black shadow-lg">
        <p className="text-4xl">💸</p>
        <h2 id="salary-title" className="mt-2 text-xl font-bold">Did you get your salary yet?</h2>
        <p className="mt-1 text-gray-600">
          Payday was the {ordinal(prompt.payday)}. Logging it keeps your balance and insights accurate.
        </p>
        {prompt.lastAmount && (
          <p className="mt-1 text-sm text-gray-500">Last time: {formatINR(prompt.lastAmount)}</p>
        )}

        <div className="mt-5 flex flex-col gap-2">
          <button autoFocus onClick={addIt} className="rounded bg-black p-3 text-white">
            Yes, add it
          </button>
          <button onClick={() => snooze("later")} className="rounded border p-3">
            Not yet — ask me tomorrow
          </button>
          <button onClick={() => snooze("month")} className="text-sm text-gray-500 underline">
            Don&apos;t ask again this month
          </button>
        </div>
      </div>
    </div>
  );
}
