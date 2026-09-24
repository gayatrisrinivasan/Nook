import { AddTransaction } from "./add-transaction";

// /add                              → new expense
// /add?kind=income                  → new income
// /add?kind=income&salary=1&amount= → salary, prefilled (from the payday popup)
// /add?edit=ID                      → edit existing one
export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; kind?: string; salary?: string; amount?: string }>;
}) {
  const { edit, kind, salary, amount } = await searchParams;
  const initialKind = kind === "income" ? "income" : "expense";
  const presetSalary = initialKind === "income" && salary === "1";
  const paise = Number(amount);
  const presetAmount = Number.isInteger(paise) && paise > 0 ? paise : undefined;

  return (
    <AddTransaction
      key={edit ?? `new-${initialKind}-${presetSalary}`}
      editId={edit}
      initialKind={initialKind}
      presetSalary={presetSalary}
      presetAmount={presetAmount}
    />
  );
}
