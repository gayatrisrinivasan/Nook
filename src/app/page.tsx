import type { Metadata } from "next";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Icon, type IconName } from "@/components/ui/icon";
import { InsightCard } from "@/components/ui/insight-card";
import { StatCard } from "@/components/ui/stat-card";
import { TransactionRow } from "@/components/ui/transaction-row";

export const metadata: Metadata = {
  title: "Nook — Track money simply",
  description:
    "Log income and expenses in seconds, tag them, see where your month is going, and get plain-language AI insights.",
};

const FEATURES: { icon: IconName; tone: "sage" | "sand" | "lilac" | "sky"; title: string; body: string }[] = [
  {
    icon: "plus",
    tone: "sage",
    title: "Log in seconds",
    body: "Add an expense or income with an amount, a note and whether it was bank or cash. That's it.",
  },
  {
    icon: "tag",
    tone: "sand",
    title: "Smart emoji tags",
    body: "Group spending with your own tags. Nook suggests one from what you type, so “Swiggy” lands in Food.",
  },
  {
    icon: "house",
    tone: "sky",
    title: "Monthly overview",
    body: "Balance, income, spent and saved at a glance, with trends and how each compares to last month.",
  },
  {
    icon: "sparkles",
    tone: "lilac",
    title: "AI insights",
    body: "A short, plain-language read on your month, focused on what you said you care about.",
  },
  {
    icon: "piggy-bank",
    tone: "sage",
    title: "Savings goal",
    body: "Set a monthly target and watch progress fill up as you put money aside.",
  },
  {
    icon: "bell",
    tone: "sand",
    title: "Salary reminders",
    body: "Tell Nook when you get paid — monthly, weekly or custom — and it nudges you to log it.",
  },
  {
    icon: "list",
    tone: "sky",
    title: "Full activity ledger",
    body: "Every entry in one place, filterable by month, tag and type, and editable any time.",
  },
  {
    icon: "download",
    tone: "lilac",
    title: "PDF statements",
    body: "Export a clean monthly statement to keep, print or share with whoever needs it.",
  },
];

const STEPS = [
  {
    title: "Set up in 30 seconds",
    body: "Pick your currency, a savings goal, your payday and what you want help with.",
  },
  {
    title: "Log as you go",
    body: "Add entries when money moves. Tags and reminders keep it quick.",
  },
  {
    title: "See the month clearly",
    body: "Check the overview, read your insight, and export a statement when you need one.",
  },
];

// Public landing page. proxy.ts lets logged-out visitors see it and sends
// logged-in users straight to /dashboard.
export default function Home() {
  return (
    <div className="nook-landing">
      <header className="nook-landing-header">
        <Link
          href="/"
          style={{ fontSize: 22, fontWeight: 700, letterSpacing: "-0.03em", color: "inherit", textDecoration: "none" }}
        >
          Nook
        </Link>
        <nav style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Button href="/login" variant="ghost" size="sm">
            Log in
          </Button>
          <Button href="/signup" size="sm">
            Get started
          </Button>
        </nav>
      </header>

      <main style={{ display: "flex", flexDirection: "column", gap: 96 }}>
        <section className="nook-landing-hero">
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <span
              style={{
                alignSelf: "flex-start",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                height: 30,
                padding: "0 12px",
                borderRadius: "var(--radius-pill)",
                background: "var(--surface-card)",
                boxShadow: "inset 0 0 0 1px var(--border-subtle)",
                fontSize: 13,
                fontWeight: 600,
                color: "var(--text-secondary)",
              }}
            >
              <Icon name="sparkles" size={14} />
              Personal finance, minus the spreadsheet
            </span>
            <h1 className="nook-landing-title">Know where your money goes.</h1>
            <p style={{ margin: 0, fontSize: 18, lineHeight: 1.5, color: "var(--text-secondary)", maxWidth: 480 }}>
              Nook is a calm, simple money tracker. Log what comes in and goes out, tag it, and get a clear picture of
              every month — with an AI insight that tells you what actually changed.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 4 }}>
              <Button href="/signup" size="lg" iconRight="arrow-right">
                Start tracking free
              </Button>
              <Button href="/login" size="lg" variant="outline">
                I have an account
              </Button>
            </div>
          </div>

          <Preview />
        </section>

        <section id="features" style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <SectionTitle
            eyebrow="Features"
            title="Everything you need, nothing you don't"
            sub="Nook keeps the essentials front and centre so tracking never feels like a chore."
          />
          <div className="nook-landing-features">
            {FEATURES.map((f) => (
              <Card key={f.title} padding="md" style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <span
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: "var(--radius-sm)",
                    background: `var(--tint-${f.tone})`,
                    color: `var(--tint-${f.tone}-ink)`,
                    display: "grid",
                    placeItems: "center",
                  }}
                >
                  <Icon name={f.icon} size={20} />
                </span>
                <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: "-0.01em" }}>{f.title}</div>
                <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "var(--text-secondary)" }}>{f.body}</p>
              </Card>
            ))}
          </div>
        </section>

        <section style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <SectionTitle eyebrow="How it works" title="Three steps to a clearer month" />
          <ol className="nook-landing-steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <Card
                  tone="inset"
                  padding="lg"
                  style={{ height: "100%", display: "flex", flexDirection: "column", gap: 10 }}
                >
                  <span
                    style={{
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      background: "var(--surface-inverse)",
                      color: "var(--text-inverse)",
                      display: "grid",
                      placeItems: "center",
                      fontSize: 15,
                      fontWeight: 700,
                    }}
                  >
                    {i + 1}
                  </span>
                  <div style={{ fontSize: 18, fontWeight: 600, letterSpacing: "-0.01em" }}>{s.title}</div>
                  <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5, color: "var(--text-secondary)" }}>{s.body}</p>
                </Card>
              </li>
            ))}
          </ol>
        </section>

        <Card
          tone="inverse"
          padding="lg"
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 16,
            textAlign: "center",
            padding: "56px 24px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: 32, fontWeight: 700, letterSpacing: "-0.03em" }}>
            Start your first month in Nook
          </h2>
          <p style={{ margin: 0, fontSize: 16, color: "var(--text-inverse-secondary)", maxWidth: 440 }}>
            Free to use. Create an account, answer a few quick questions, and log your first entry.
          </p>
          <Button href="/signup" size="lg" variant="secondary" iconRight="arrow-right" style={{ marginTop: 8 }}>
            Create your account
          </Button>
        </Card>
      </main>

      <footer
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          gap: 12,
          padding: "40px 0 8px",
          fontSize: 14,
          color: "var(--text-tertiary)",
        }}
      >
        <span>© {new Date().getFullYear()} Nook</span>
        <span>Track money simply.</span>
      </footer>
    </div>
  );
}

function SectionTitle({ eyebrow, title, sub }: { eyebrow: string; title: string; sub?: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, maxWidth: 560 }}>
      <span
        style={{
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          color: "var(--text-secondary)",
        }}
      >
        {eyebrow}
      </span>
      <h2 style={{ margin: 0, fontSize: 32, fontWeight: 700, letterSpacing: "-0.03em", lineHeight: 1.15 }}>{title}</h2>
      {sub && <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: "var(--text-secondary)" }}>{sub}</p>}
    </div>
  );
}

// A static mock of the dashboard built from the real UI components, so the
// preview always matches what people get after signing up.
function Preview() {
  return (
    <div
      aria-hidden="true"
      style={{
        background: "var(--surface-inset)",
        borderRadius: "var(--radius-card)",
        padding: 16,
        display: "flex",
        flexDirection: "column",
        gap: 12,
        pointerEvents: "none",
      }}
    >
      <div className="nook-landing-preview-stats">
        <StatCard label="Balance" value={42850} tone="inverse" icon={null} trend={[28, 31, 30, 35, 38, 42.8]} />
        <StatCard label="Spent" value={18240} tone="sand" delta="−12%" deltaDirection="up" />
      </div>
      <InsightCard eyebrow="This month">
        <p style={{ margin: 0, fontSize: 15, lineHeight: 1.5 }}>
          Food delivery is down 18% from September — that alone covered half of your savings goal.
        </p>
      </InsightCard>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        <TransactionRow
          title="Groceries"
          subtitle="Food"
          amount={184000}
          kind="expense"
          method="bank"
          emoji="🛒"
          color="#7fa86b"
          meta="Today"
        />
        <TransactionRow
          title="Salary"
          subtitle="Income"
          amount={6500000}
          kind="income"
          method="bank"
          emoji="💼"
          color="#6a8fb0"
          meta="1 Oct"
        />
        <TransactionRow
          title="Auto ride"
          subtitle="Transport"
          amount={12000}
          kind="expense"
          method="cash"
          emoji="🛺"
          color="#c49a5a"
          meta="Yesterday"
        />
      </div>
    </div>
  );
}
