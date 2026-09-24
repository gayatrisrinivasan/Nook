"use client";

import { useState, type CSSProperties, type ChangeEvent } from "react";
import { Icon, type IconName } from "./icon";

export function TextField({
  label,
  value,
  defaultValue,
  onChange,
  placeholder,
  type = "text",
  icon,
  hint,
  error,
  multiline,
  rows = 3,
  required,
  min,
  max,
  maxLength,
  autoFocus,
  name,
  inputMode,
  style,
  inputStyle,
}: {
  label?: string;
  value?: string;
  defaultValue?: string;
  onChange?: (value: string, e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
  placeholder?: string;
  type?: string;
  icon?: IconName;
  hint?: string;
  error?: string;
  multiline?: boolean;
  rows?: number;
  required?: boolean;
  min?: number;
  max?: number;
  maxLength?: number;
  autoFocus?: boolean;
  name?: string;
  inputMode?: "text" | "decimal" | "numeric";
  style?: CSSProperties;
  inputStyle?: CSSProperties;
}) {
  const [focus, setFocus] = useState(false);
  const border = error ? "var(--negative)" : focus ? "var(--border-strong)" : "transparent";
  const sharedProps = {
    value,
    defaultValue,
    placeholder,
    required,
    maxLength,
    autoFocus,
    name,
    inputMode,
    onChange: (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange?.(e.target.value, e),
    onFocus: () => setFocus(true),
    onBlur: () => setFocus(false),
    style: {
      flex: 1,
      minWidth: 0,
      border: 0,
      outline: 0,
      background: "transparent",
      resize: "none" as const,
      fontSize: 17,
      lineHeight: 1.4,
      color: "var(--text-primary)",
      fontFamily: "var(--font-sans)",
      ...inputStyle,
    },
  };
  return (
    <label style={{ display: "flex", flexDirection: "column", gap: 8, minWidth: 0, ...style }}>
      {label && <span style={{ fontSize: 13, fontWeight: 500, color: "var(--text-secondary)" }}>{label}</span>}
      <span
        style={{
          display: "flex",
          alignItems: multiline ? "flex-start" : "center",
          gap: 10,
          minHeight: 56,
          padding: multiline ? "14px 16px" : "0 16px",
          borderRadius: "var(--radius-control)",
          background: focus ? "var(--surface-card)" : "var(--surface-inset)",
          boxShadow: `inset 0 0 0 1.5px ${border}`,
          transition: "background var(--dur-fast), box-shadow var(--dur-fast)",
        }}
      >
        {icon && (
          <Icon name={icon} size={20} color="var(--text-tertiary)" style={multiline ? { marginTop: 2 } : undefined} />
        )}
        {multiline ? (
          <textarea rows={rows} {...sharedProps} />
        ) : (
          <input type={type} min={min} max={max} {...sharedProps} />
        )}
      </span>
      {(error || hint) && (
        <span style={{ fontSize: 13, color: error ? "var(--negative)" : "var(--text-tertiary)" }}>{error || hint}</span>
      )}
    </label>
  );
}
