"use client";

import type { ReactNode } from "react";

import {
  Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatMoney } from "@/lib/money";
import { useCurrency } from "@/lib/currency-context";
import { formatMonth } from "@/lib/dates";
import type { Summary } from "@/lib/types";
import { Card } from "@/components/ui/card";

// Charts take major units (not minor) so axis labels are readable
const major = (minor: number) => minor / 100;

const AXIS = { fill: "var(--text-secondary)", fontSize: 12 };
const TOOLTIP = {
  background: "var(--surface-inverse)",
  color: "var(--text-inverse)",
  border: 0,
  borderRadius: "var(--radius-sm)",
  fontSize: 13,
};

export function DashboardCharts({ summary }: { summary: Summary }) {
  const currency = useCurrency();
  const tip = (v: unknown) => formatMoney(Math.round(Number(v) * 100), currency.code);
  const byTag = summary.byTag.expense.map((t) => ({ name: `${t.emoji} ${t.name}`, value: major(t.total), color: t.color }));
  const daily = summary.daily.map((d) => ({ day: d.day.slice(8), Spent: major(d.expense) }));
  const trend = summary.trend.map((m) => ({
    month: formatMonth(m.month, "short"),
    Income: major(m.income),
    Expense: major(m.expense),
  }));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      <ChartBox title="Spending by tag">
        {byTag.length === 0 ? (
          <p style={{ margin: 0, fontSize: 14, color: "var(--text-secondary)" }}>No expenses this month.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byTag} layout="vertical" margin={{ left: 10 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={120} tick={AXIS} axisLine={false} tickLine={false} />
              <Tooltip formatter={tip} contentStyle={TOOLTIP} cursor={{ fill: "var(--surface-inset)" }} />
              <Bar dataKey="value" name="Spent" radius={[0, 6, 6, 0]}>
                {byTag.map((t) => <Cell key={t.name} fill={t.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartBox>

      <ChartBox title="Last 6 months">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
            <XAxis dataKey="month" tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis width={60} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip formatter={tip} contentStyle={TOOLTIP} cursor={{ fill: "var(--surface-inset)" }} />
            <Legend wrapperStyle={{ fontSize: 13 }} />
            <Bar dataKey="Income" fill="var(--positive)" radius={[6, 6, 0, 0]} />
            <Bar dataKey="Expense" fill="var(--stone-400)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartBox>

      <ChartBox title="Daily spending">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={daily}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--border-subtle)" />
            <XAxis dataKey="day" interval="preserveStartEnd" tick={AXIS} axisLine={false} tickLine={false} />
            <YAxis width={60} tick={AXIS} axisLine={false} tickLine={false} />
            <Tooltip
              formatter={tip}
              labelFormatter={(d) => `Day ${d}`}
              contentStyle={TOOLTIP}
              cursor={{ fill: "var(--surface-inset)" }}
            />
            <Bar dataKey="Spent" fill="var(--surface-inverse)" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </ChartBox>
    </div>
  );
}

function ChartBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card padding="lg" style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <h2 style={{ margin: 0, fontSize: 17, fontWeight: 600 }}>{title}</h2>
      <div style={{ height: 256 }}>{children}</div>
    </Card>
  );
}
