import fs from "node:fs";
import path from "node:path";
import { Document, Font, Page, StyleSheet, Text, View, renderToBuffer } from "@react-pdf/renderer";
import { formatMoney } from "@/lib/money";
import type { CurrencyCode } from "@/lib/currency";
import { formatDay, formatMonth } from "@/lib/dates";
import type { Summary, Transaction } from "@/lib/types";

// ---------- Fonts (Noto Sans has the ₹ glyph; built-in Helvetica doesn't) ----------
const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");
const REGULAR = path.join(FONT_DIR, "NotoSans-Regular.ttf");
const BOLD = path.join(FONT_DIR, "NotoSans-Bold.ttf");
const HAS_FONT = fs.existsSync(REGULAR) && fs.existsSync(BOLD);

if (HAS_FONT) {
  Font.register({
    family: "Noto Sans",
    fonts: [{ src: REGULAR }, { src: BOLD, fontWeight: 700 }],
  });
}
Font.registerHyphenationCallback((word) => [word]); // never hyphenate

const FAMILY = HAS_FONT ? "Noto Sans" : "Helvetica";

// Without the bundled font, Helvetica has no ₹ glyph — fall back to "Rs.".
function formatters(code: CurrencyCode) {
  const money = (minor: number) => {
    const out = formatMoney(Math.abs(minor), code);
    return HAS_FONT ? out : out.replace("₹", "Rs. ");
  };
  return { money, signed: (minor: number) => `${minor < 0 ? "-" : ""}${money(minor)}` };
}

// ---------- Styles ----------
const C = { ink: "#111111", muted: "#6b7280", line: "#e5e7eb", soft: "#f5f5f4", green: "#15803d", red: "#b91c1c" };

const s = StyleSheet.create({
  page: { padding: 36, paddingBottom: 56, fontFamily: FAMILY, fontSize: 9, color: C.ink },
  row: { flexDirection: "row" },
  between: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontWeight: 700 },
  muted: { color: C.muted },
  brand: { fontSize: 22, fontWeight: 700 },
  title: { fontSize: 16, fontWeight: 700, letterSpacing: 2 },
  rule: { borderBottomWidth: 2, borderBottomColor: C.ink, marginVertical: 12 },
  label: { fontSize: 7, color: C.muted, textTransform: "uppercase", letterSpacing: 1, marginBottom: 2 },
  box: { flex: 1, padding: 8, borderWidth: 1, borderColor: C.line },
  boxDark: { flex: 1, padding: 8, backgroundColor: C.ink, color: "#ffffff" },
  boxValue: { fontSize: 12, fontWeight: 700, marginTop: 2 },
  section: { fontSize: 10, fontWeight: 700, marginTop: 18, marginBottom: 6 },
  th: { flexDirection: "row", backgroundColor: C.soft, paddingVertical: 4, paddingHorizontal: 4, fontWeight: 700 },
  tr: { flexDirection: "row", paddingVertical: 4, paddingHorizontal: 4, borderBottomWidth: 0.5, borderBottomColor: C.line },
  total: { flexDirection: "row", paddingVertical: 5, paddingHorizontal: 4, borderTopWidth: 1.5, borderTopColor: C.ink, fontWeight: 700 },
  right: { textAlign: "right" },
  footer: { position: "absolute", bottom: 24, left: 36, right: 36, flexDirection: "row", justifyContent: "space-between", fontSize: 7, color: C.muted },
});

// Transaction table column widths
const COL = { date: "11%", desc: "31%", tag: "15%", method: "9%", debit: "11%", credit: "11%", bal: "12%" } as const;

export type StatementData = {
  month: string;         // "2026-09"
  statementNo: string;
  issuedOn: string;      // "2026-09-24"
  name: string | null;
  email: string | null;
  summary: Summary;
  transactions: Transaction[]; // oldest first
  currency: CurrencyCode;
};

function Statement({ month, statementNo, issuedOn, name, email, summary: sm, transactions, currency }: StatementData) {
  const { money, signed } = formatters(currency);
  // Every entry hits the ledger, so the debit column covers spending AND savings.
  const totalOut = sm.expense + sm.savings;
  const closing = sm.balances.total;
  const opening = closing - sm.net;
  const runningBalances = transactions.reduce<number[]>((acc, t) => {
    const prev = acc.length ? acc[acc.length - 1] : opening;
    acc.push(prev + (t.kind === "income" ? t.amount : -t.amount));
    return acc;
  }, []);

  return (
    <Document title={`Nook statement ${formatMonth(month)}`} author="Nook">
      <Page size="A4" style={s.page}>
        {/* Header */}
        <View style={s.between}>
          <View>
            <Text style={s.brand}>Nook</Text>
            <Text style={s.muted}>Personal money statement</Text>
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.title}>STATEMENT</Text>
            <Text>No. {statementNo}</Text>
            <Text>Period: {formatMonth(month)}</Text>
            <Text>Issued: {formatDay(issuedOn)} {issuedOn.slice(0, 4)}</Text>
          </View>
        </View>
        <View style={s.rule} />

        {/* Bill to */}
        <View style={s.between}>
          <View>
            <Text style={s.label}>Statement for</Text>
            <Text style={s.bold}>{name || email || "Nook user"}</Text>
            {name && email && <Text style={s.muted}>{email}</Text>}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={s.label}>Entries</Text>
            <Text style={s.bold}>{sm.count}</Text>
          </View>
        </View>

        {/* Summary boxes */}
        <View style={[s.row, { marginTop: 14, gap: 6 }]}>
          <View style={s.box}>
            <Text style={s.label}>Opening balance</Text>
            <Text style={s.boxValue}>{signed(opening)}</Text>
          </View>
          <View style={s.box}>
            <Text style={s.label}>Money in</Text>
            <Text style={[s.boxValue, { color: C.green }]}>+{money(sm.income)}</Text>
          </View>
          <View style={s.box}>
            <Text style={s.label}>Money out</Text>
            <Text style={[s.boxValue, { color: C.red }]}>-{money(totalOut)}</Text>
            {sm.savings > 0 && <Text style={s.muted}>incl. {money(sm.savings)} saved</Text>}
          </View>
          <View style={s.boxDark}>
            <Text style={[s.label, { color: "#d1d5db" }]}>Closing balance</Text>
            <Text style={s.boxValue}>{signed(closing)}</Text>
          </View>
        </View>

        {/* Bank / cash + goal */}
        <View style={[s.row, { marginTop: 6, gap: 6 }]}>
          <View style={s.box}>
            <Text style={s.label}>Bank</Text>
            <Text>In {money(sm.byMethod.bank.income)} · Out {money(sm.byMethod.bank.expense)}</Text>
          </View>
          <View style={s.box}>
            <Text style={s.label}>Cash</Text>
            <Text>In {money(sm.byMethod.cash.income)} · Out {money(sm.byMethod.cash.expense)}</Text>
          </View>
          <View style={s.box}>
            <Text style={s.label}>Saving goal</Text>
            <Text>
              {sm.goal.target
                ? `${money(sm.goal.saved)} of ${money(sm.goal.target)} (${sm.goal.pct}%)`
                : "Not set"}
            </Text>
          </View>
        </View>

        {/* Spending by tag */}
        <Text style={s.section}>Spending by tag</Text>
        {sm.byTag.expense.length === 0 ? (
          <Text style={s.muted}>No expenses this month.</Text>
        ) : (
          <View>
            <View style={s.th}>
              <Text style={{ width: "50%" }}>Tag</Text>
              <Text style={[{ width: "15%" }, s.right]}>Entries</Text>
              <Text style={[{ width: "15%" }, s.right]}>Share</Text>
              <Text style={[{ width: "20%" }, s.right]}>Amount</Text>
            </View>
            {sm.byTag.expense.map((t) => (
              <View key={t.tag_id ?? "untagged"} style={s.tr} wrap={false}>
                <Text style={{ width: "50%" }}>{t.name}</Text>
                <Text style={[{ width: "15%" }, s.right]}>{t.count}</Text>
                <Text style={[{ width: "15%" }, s.right]}>{t.share}%</Text>
                <Text style={[{ width: "20%" }, s.right]}>{money(t.total)}</Text>
              </View>
            ))}
            <View style={s.total}>
              <Text style={{ width: "80%" }}>Total spent</Text>
              <Text style={[{ width: "20%" }, s.right]}>{money(sm.expense)}</Text>
            </View>
          </View>
        )}

        {/* Itemised transactions */}
        <Text style={s.section}>Transactions</Text>
        {transactions.length === 0 ? (
          <Text style={s.muted}>No transactions this month.</Text>
        ) : (
          <View>
            <View style={s.th}>
              <Text style={{ width: COL.date }}>Date</Text>
              <Text style={{ width: COL.desc }}>Description</Text>
              <Text style={{ width: COL.tag }}>Tag</Text>
              <Text style={{ width: COL.method }}>Mode</Text>
              <Text style={[{ width: COL.debit }, s.right]}>Debit</Text>
              <Text style={[{ width: COL.credit }, s.right]}>Credit</Text>
              <Text style={[{ width: COL.bal }, s.right]}>Balance</Text>
            </View>
            {transactions.map((t, i) => (
              <View key={t.id} style={s.tr} wrap={false}>
                <Text style={{ width: COL.date }}>{formatDay(t.occurred_on)}</Text>
                <Text style={{ width: COL.desc }}>{t.title || (t.kind === "income" ? "Income" : "Expense")}</Text>
                <Text style={{ width: COL.tag }}>{t.tag?.name ?? "—"}</Text>
                <Text style={{ width: COL.method, textTransform: "capitalize" }}>{t.method}</Text>
                <Text style={[{ width: COL.debit, color: C.red }, s.right]}>{t.kind === "expense" ? money(t.amount) : ""}</Text>
                <Text style={[{ width: COL.credit, color: C.green }, s.right]}>{t.kind === "income" ? money(t.amount) : ""}</Text>
                <Text style={[{ width: COL.bal }, s.right]}>{signed(runningBalances[i])}</Text>
              </View>
            ))}
            <View style={s.total} wrap={false}>
              <Text style={{ width: "66%" }}>Totals</Text>
              <Text style={[{ width: COL.debit, color: C.red }, s.right]}>{money(totalOut)}</Text>
              <Text style={[{ width: COL.credit, color: C.green }, s.right]}>{money(sm.income)}</Text>
              <Text style={[{ width: COL.bal }, s.right]}>{signed(closing)}</Text>
            </View>
          </View>
        )}

        <Text style={[s.muted, { marginTop: 18, fontSize: 7 }]}>
          Balances reflect only what you have tracked in Nook, not your actual bank account. This is a
          computer-generated statement and needs no signature.
        </Text>

        {/* Footer on every page */}
        <View style={s.footer} fixed>
          <Text>Nook · {statementNo}</Text>
          <Text render={({ pageNumber, totalPages }) => `Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}

export function renderStatement(data: StatementData) {
  return renderToBuffer(<Statement {...data} />);
}
