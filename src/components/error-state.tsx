import type { ReactNode } from "react";

/** Centered message used by the 404 and error pages. */
export function ErrorState({
  code,
  title,
  body,
  children,
}: {
  code: string;
  title: string;
  body: string;
  children?: ReactNode;
}) {
  return (
    <div
      style={{
        flex: 1,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 12,
        textAlign: "center",
        padding: "64px var(--gutter-mobile)",
        minHeight: "60vh",
      }}
    >
      <span
        style={{
          fontSize: 12,
          fontWeight: 600,
          letterSpacing: "0.04em",
          textTransform: "uppercase",
          color: "var(--text-secondary)",
        }}
      >
        {code}
      </span>
      <h1 style={{ margin: 0, fontSize: 32, fontWeight: 700, letterSpacing: "-0.03em" }}>{title}</h1>
      <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5, color: "var(--text-secondary)", maxWidth: 400 }}>{body}</p>
      <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 12, marginTop: 12 }}>
        {children}
      </div>
    </div>
  );
}
