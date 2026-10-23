import { ImageResponse } from "next/og";

// iOS home-screen icon: the same nook mark as icon.svg (light theme), full-bleed since iOS rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#161614" }}>
      <svg width="180" height="180" viewBox="0 0 32 32">
        <path d="M9 25.5V15.5a7 7 0 0 1 14 0v10" fill="none" stroke="#ffffff" strokeWidth="3.4" strokeLinecap="round" />
        <circle cx="16" cy="19.75" r="2.9" fill="#e8b445" />
      </svg>
    </div>,
    size
  );
}
