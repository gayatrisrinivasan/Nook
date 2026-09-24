"use client";

import { useActionState, useState } from "react";
import { saveProfile } from "@/actions/profile";
import { INTERESTS, SALARY_FREQUENCIES, WEEKDAYS, type SalaryFrequency } from "@/lib/constants";
import { CURRENCIES, DEFAULT_CURRENCY, currencyOf, type CurrencyCode } from "@/lib/currency";
import { minorToInput } from "@/lib/money";
import { todayISO } from "@/lib/dates";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { TextField } from "@/components/ui/text-field";

export type ProfileDefaults = {
  display_name: string | null;
  interests: string[];
  currency: string | null;
  monthly_saving_goal: number; // minor units
  salary_frequency: SalaryFrequency | null;
  payday: number | null;
  payday_2: number | null;
  salary_weekday: number | null;
  salary_interval_days: number | null;
  salary_anchor: string | null;
};

const legend = { padding: 0, fontSize: 13, fontWeight: 500, color: "var(--text-secondary)" } as const;
const fieldset = { border: 0, margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 10 } as const;
const chipRow = { display: "flex", gap: 8, flexWrap: "wrap" } as const;

// Shared by /onboarding and /settings
export function ProfileForm({
  mode,
  defaults,
}: {
  mode: "onboarding" | "settings";
  defaults: ProfileDefaults;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, undefined);
  const [currency, setCurrency] = useState<CurrencyCode>(
    () => currencyOf(defaults.currency ?? DEFAULT_CURRENCY.code).code
  );
  const [frequency, setFrequency] = useState<SalaryFrequency>(defaults.salary_frequency ?? "monthly");

  const needsPayday = frequency === "monthly" || frequency === "semimonthly";
  const needsWeekday = frequency === "weekly";
  const needsAnchor = frequency === "fortnightly" || frequency === "custom";

  return (
    <form action={formAction} style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 640 }}>
      <input type="hidden" name="mode" value={mode} />
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="salary_frequency" value={frequency} />

      <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <TextField
          label="What should we call you?"
          name="display_name"
          defaultValue={defaults.display_name ?? ""}
          placeholder="Optional"
          maxLength={60}
        />

        <fieldset style={fieldset}>
          <legend style={legend}>Which currency do you use?</legend>
          <div style={chipRow}>
            {CURRENCIES.map((c) => (
              <Chip key={c.code} selected={currency === c.code} onClick={() => setCurrency(c.code)}>
                {c.symbol} {c.code}
              </Chip>
            ))}
          </div>
          <span style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
            {currencyOf(currency).label}. This changes how amounts are shown — it doesn&apos;t convert
            anything you&apos;ve already logged.
          </span>
        </fieldset>

        <fieldset style={fieldset}>
          <legend style={legend}>What do you want insights on?</legend>
          <div style={chipRow}>
            {INTERESTS.map((i) => (
              <label key={i.key} className="nook-check-chip">
                <input
                  type="checkbox"
                  name="interests"
                  value={i.key}
                  defaultChecked={defaults.interests.includes(i.key)}
                />
                {i.label}
              </label>
            ))}
          </div>
        </fieldset>

        <TextField
          label={`Monthly saving goal (${currencyOf(currency).symbol})`}
          name="monthly_saving_goal"
          defaultValue={minorToInput(defaults.monthly_saving_goal)}
          placeholder="e.g. 5000"
          inputMode="decimal"
          icon="piggy-bank"
          hint="Tracked against whatever you log under the Savings tag."
        />
      </Card>

      <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <fieldset style={fieldset}>
          <legend style={legend}>How often are you paid?</legend>
          <div style={chipRow}>
            {SALARY_FREQUENCIES.map((f) => (
              <Chip key={f.key} selected={frequency === f.key} onClick={() => setFrequency(f.key)}>
                {f.label}
              </Chip>
            ))}
          </div>
          <span style={{ fontSize: 13, color: "var(--text-tertiary)" }}>
            {SALARY_FREQUENCIES.find((f) => f.key === frequency)?.hint}. We&apos;ll ask &ldquo;Did your
            salary come in?&rdquo; around each payday. Leave the details empty to skip the reminder.
          </span>
        </fieldset>

        {needsPayday && (
          <div style={{ display: "grid", gridTemplateColumns: frequency === "semimonthly" ? "1fr 1fr" : "1fr", gap: 16 }}>
            <TextField
              label={frequency === "semimonthly" ? "First payday" : "Payday (day of month)"}
              name="payday"
              type="number"
              min={1}
              max={31}
              defaultValue={defaults.payday ? String(defaults.payday) : ""}
              icon="calendar"
            />
            {frequency === "semimonthly" && (
              <TextField
                label="Second payday"
                name="payday_2"
                type="number"
                min={1}
                max={31}
                defaultValue={defaults.payday_2 ? String(defaults.payday_2) : ""}
                icon="calendar"
              />
            )}
          </div>
        )}

        {needsWeekday && (
          <fieldset style={fieldset}>
            <legend style={legend}>Which day of the week?</legend>
            <div style={chipRow}>
              {WEEKDAYS.map((day, i) => (
                <label key={day} className="nook-check-chip">
                  <input
                    type="radio"
                    name="salary_weekday"
                    value={i}
                    defaultChecked={(defaults.salary_weekday ?? 5) === i}
                  />
                  {day.slice(0, 3)}
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {frequency === "custom" && (
          <TextField
            label="Paid every … days"
            name="salary_interval_days"
            type="number"
            min={1}
            max={90}
            defaultValue={defaults.salary_interval_days ? String(defaults.salary_interval_days) : "10"}
            icon="calendar"
          />
        )}

        {needsAnchor && (
          <TextField
            label="A date you were last paid"
            name="salary_anchor"
            type="date"
            defaultValue={defaults.salary_anchor ?? todayISO()}
            icon="calendar"
            hint={
              frequency === "fortnightly"
                ? "Paydays repeat every 14 days from here, on this same weekday."
                : "Every future payday is counted forward from this date."
            }
          />
        )}
      </Card>

      {state?.error && <p style={{ margin: 0, fontSize: 14, color: "var(--negative)" }}>{state.error}</p>}
      {state?.saved && <p style={{ margin: 0, fontSize: 14, color: "var(--positive)" }}>Saved.</p>}

      <Button type="submit" size="lg" disabled={pending} style={{ alignSelf: "flex-start" }}>
        {pending ? "Saving…" : mode === "onboarding" ? "Finish setup" : "Save changes"}
      </Button>
    </form>
  );
}
