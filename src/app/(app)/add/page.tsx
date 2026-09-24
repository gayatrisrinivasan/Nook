import { AddTransaction } from "./add-transaction";

// /add                → new expense
// /add?kind=income    → new income
// /add?edit=ID        → edit existing one
export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string; kind?: string }>;
}) {
  const { edit, kind } = await searchParams;
  const initialKind = kind === "income" ? "income" : "expense";
  // key forces a fresh form when switching between edit/new/kinds
  return <AddTransaction key={edit ?? `new-${initialKind}`} editId={edit} initialKind={initialKind} />;
}
