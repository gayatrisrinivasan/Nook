import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

// Link-preview card for shares on LinkedIn, Slack, WhatsApp etc. Rendered once at build time.
export const alt = "Nook — know where your money goes";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const FONT_DIR = path.join(process.cwd(), "src/assets/fonts");

export default async function OpengraphImage() {
  const [regular, bold] = await Promise.all([
    readFile(path.join(FONT_DIR, "NotoSans-Regular.ttf")),
    readFile(path.join(FONT_DIR, "NotoSans-Bold.ttf")),
  ]);

  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 64,
        padding: "72px 80px",
        background: "#f6f5f2",
        color: "#161614",
        fontFamily: "Noto Sans",
      }}
    >
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 28 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <svg width="56" height="56" viewBox="0 0 32 32">
            <rect width="32" height="32" rx="7.5" fill="#161614" />
            <path
              d="M9 25.5V15.5a7 7 0 0 1 14 0v10"
              fill="none"
              stroke="#ffffff"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
            <circle cx="16" cy="19.75" r="2.9" fill="#e8b445" />
          </svg>
          <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-0.03em" }}>Nook</span>
        </div>
        <div style={{ fontSize: 76, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1.05 }}>
          Know where your money goes.
        </div>
        <div style={{ fontSize: 30, color: "#77746d", lineHeight: 1.4 }}>
          Log spending, tag it, and get a plain-language AI read on your month.
        </div>
      </div>

      <div style={{ width: 340, display: "flex", flexDirection: "column", gap: 16 }}>
        {[
          { label: "Balance", value: "₹42,850", bg: "#161614", fg: "#ffffff", sub: "#b5b2aa" },
          { label: "Income", value: "₹65,000", bg: "#e4ede2", fg: "#161614", sub: "#3f5e3f" },
          { label: "Spent", value: "₹18,240", bg: "#efe9de", fg: "#161614", sub: "#6e5b3a" },
        ].map((s) => (
          <div
            key={s.label}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 6,
              padding: "22px 26px",
              borderRadius: 24,
              background: s.bg,
              color: s.fg,
            }}
          >
            <span style={{ fontSize: 22, color: s.sub }}>{s.label}</span>
            <span style={{ fontSize: 40, fontWeight: 700, letterSpacing: "-0.02em" }}>{s.value}</span>
          </div>
        ))}
      </div>
    </div>,
    {
      ...size,
      fonts: [
        { name: "Noto Sans", data: regular, weight: 400, style: "normal" },
        { name: "Noto Sans", data: bold, weight: 700, style: "normal" },
      ],
    }
  );
}
