"use client";

import type { ReactNode } from "react";

import {
  Bar, BarChart, CartesianGrid, Cell, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { formatINR } from "@/lib/money";
import { formatMonth } from "@/lib/dates";
import type { Summary } from "@/lib/types";

// Charts take rupees (not paise) so axis labels are readable
const rupees = (paise: number) => paise / 100;
const tooltipINR = (v: unknown) => formatINR(Math.round(Number(v) * 100));

export function DashboardCharts({ summary }: { summary: Summary }) {
  const byTag = summary.byTag.expense.map((t) => ({ name: `${t.emoji} ${t.name}`, value: rupees(t.total), color: t.color }));
  const daily = summary.daily.map((d) => ({ day: d.day.slice(8), Spent: rupees(d.expense) }));
  const trend = summary.trend.map((m) => ({
    month: formatMonth(m.month, "short"),
    Income: rupees(m.income),
    Expense: rupees(m.expense),
  }));

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartBox title="Spending by tag">
        {byTag.length === 0 ? (
          <p className="text-sm text-gray-500">No expenses this month.</p>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byTag} layout="vertical" margin={{ left: 10 }}>
              <XAxis type="number" hide />
              <YAxis type="category" dataKey="name" width={120} />
              <Tooltip formatter={tooltipINR} />
              <Bar dataKey="value" name="Spent">
                {byTag.map((t) => <Cell key={t.name} fill={t.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}
      </ChartBox>

      <ChartBox title="Last 6 months">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="month" />
            <YAxis width={60} />
            <Tooltip formatter={tooltipINR} />
            <Legend />
            <Bar dataKey="Income" fill="#16a34a" />
            <Bar dataKey="Expense" fill="#dc2626" />
          </BarChart>
        </ResponsiveContainer>
      </ChartBox>

      <ChartBox title="Daily spending" wide>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={daily}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis dataKey="day" interval="preserveStartEnd" />
            <YAxis width={60} />
            <Tooltip formatter={tooltipINR} labelFormatter={(d) => `Day ${d}`} />
            <Bar dataKey="Spent" fill="#dc2626" />
          </BarChart>
        </ResponsiveContainer>
      </ChartBox>
    </div>
  );
}

function ChartBox({ title, wide, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={`rounded border p-4 ${wide ? "lg:col-span-2" : ""}`}>
      <h2 className="mb-2 font-semibold">{title}</h2>
      <div className="h-64">{children}</div>
    </section>
  );
}
