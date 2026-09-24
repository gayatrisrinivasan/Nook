"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api } from "@/lib/api-client";
import { formatMoney } from "@/lib/money";
import { useCurrency } from "@/lib/currency-context";
import { describeSchedule } from "@/lib/salary-schedule";
import { WEEKDAYS } from "@/lib/constants";
import { formatDay } from "@/lib/dates";
import type { SalaryPrompt as Prompt } from "@/lib/salary";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

// Mounted once in the (app) layout. Re-checks on every navigation,
// so it disappears as soon as the salary is logged.
export function SalaryPrompt() {
  const pathname = usePathname();
  const router = useRouter();
  const currency = useCurrency();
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
    <Dialog
      icon="banknote"
      title="Did your salary come in?"
      description={`You're paid ${describeSchedule(prompt.schedule, WEEKDAYS)}, so one was due on ${formatDay(
        prompt.dueOn
      )}. Logging it keeps your balance and insights accurate.${
        prompt.lastAmount ? ` Last time: ${formatMoney(prompt.lastAmount, currency.code)}.` : ""
      }`}
      onClose={() => snooze("later")}
      actions={
        <>
          <Button variant="secondary" onClick={() => snooze("later")}>
            Not yet
          </Button>
          <Button onClick={addIt}>Add salary</Button>
        </>
      }
    >
      <button
        type="button"
        onClick={() => snooze("month")}
        style={{
          alignSelf: "flex-start",
          border: 0,
          background: "transparent",
          padding: 0,
          fontFamily: "inherit",
          fontSize: 14,
          color: "var(--text-secondary)",
          textDecoration: "underline",
          cursor: "pointer",
        }}
      >
        Don&apos;t ask again this month
      </button>
    </Dialog>
  );
}
