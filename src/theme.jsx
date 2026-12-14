// Dark theme tuned for readability: brighter secondary text, larger sizes,
// a clean sans-serif font, and numbers that line up (tabular figures).
export const T = {
  bg: "#0e0e10",
  surface: "#18181b",
  surface2: "#202024",
  border: "#33333a",
  borderSoft: "#27272c",
  text: "#f4f4f5",
  text2: "#c2c2c8",   // secondary text (names, labels)
  text3: "#8e8e96",   // hints
  gold: "#d4af37",
  danger: "#ff5a5a",
  font: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
  radius: "14px",
};

export const num = { fontVariantNumeric: "tabular-nums", fontFeatureSettings: "'tnum'" };

export const btn = (onClick, label, bg, color, extra = {}) => (
  <button onClick={onClick} style={{
    background: bg, color, border: "none", borderRadius: "10px",
    padding: "0.7rem 1.1rem", minHeight: "44px", fontSize: "0.9rem", fontWeight: 700,
    letterSpacing: "0.02em", cursor: "pointer", fontFamily: T.font,
    ...extra
  }}>{label}</button>
);

export const label = (text, color = T.text2, extra = {}) => (
  <div style={{ fontSize: "0.8rem", fontWeight: 600, color, marginBottom: "0.4rem", ...extra }}>{text}</div>
);
