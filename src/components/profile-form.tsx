"use client";

import { useActionState } from "react";
import { saveProfile } from "@/actions/profile";
import { INTERESTS } from "@/lib/constants";
import { paiseToInput } from "@/lib/money";

export type ProfileDefaults = {
  display_name: string | null;
  interests: string[];
  payday: number | null;
  monthly_saving_goal: number; // paise
};

// Shared by /onboarding and /settings
export function ProfileForm({
  mode,
  defaults,
}: {
  mode: "onboarding" | "settings";
  defaults: ProfileDefaults;
}) {
  const [state, formAction, pending] = useActionState(saveProfile, undefined);

  return (
    <form action={formAction} className="flex max-w-md flex-col gap-5">
      <input type="hidden" name="mode" value={mode} />

      <label className="flex flex-col gap-1">
        <span>What should we call you? (optional)</span>
        <input
          name="display_name" maxLength={60} className="rounded border p-2"
          defaultValue={defaults.display_name ?? ""}
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1">What do you want insights on?</legend>
        {INTERESTS.map((i) => (
          <label key={i.key} className="flex items-center gap-2">
            <input
              type="checkbox" name="interests" value={i.key}
              defaultChecked={defaults.interests.includes(i.key)}
            />
            {i.label}
          </label>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1">
        <span>Payday (day of month)</span>
        <input
          name="payday" type="number" min={1} max={31} inputMode="numeric"
          className="rounded border p-2" defaultValue={defaults.payday ?? ""}
        />
        <span className="text-sm text-gray-500">
          We&apos;ll ask &quot;Did you get your salary yet?&quot; around this day. Leave empty to skip.
        </span>
      </label>

      <label className="flex flex-col gap-1">
        <span>Monthly saving goal (₹)</span>
        <input
          name="monthly_saving_goal" inputMode="decimal" placeholder="e.g. 5000"
          className="rounded border p-2" defaultValue={paiseToInput(defaults.monthly_saving_goal)}
        />
      </label>

      {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
      {state?.saved && <p className="text-sm text-green-600">Saved.</p>}

      <button disabled={pending} className="rounded bg-black p-2 text-white disabled:opacity-50">
        {pending ? "Saving…" : mode === "onboarding" ? "Finish setup" : "Save"}
      </button>
    </form>
  );
}
