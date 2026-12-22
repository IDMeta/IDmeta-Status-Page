/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: "var(--primary-color)", darker: "var(--primary-darker)" },
        secondary: { DEFAULT: "var(--secondary-color)" },
        page: "var(--page-bg)",
        surface: "var(--surface)",
        line: { DEFAULT: "var(--border)", soft: "var(--divider)" },
        ink: { DEFAULT: "var(--text)", muted: "var(--muted)", subtle: "var(--subtle)" },
        link: "var(--link)",
        ok: { DEFAULT: "var(--ok)", soft: "var(--ok-soft)", line: "var(--ok-line)", dot: "var(--ok-dot)" },
        bad: { DEFAULT: "var(--bad)", soft: "var(--bad-soft)", line: "var(--bad-line)", dot: "var(--bad-dot)", wash: "var(--bad-wash)" },
        stale: { DEFAULT: "var(--stale)", soft: "var(--stale-soft)", line: "var(--stale-line)" },
        tile: { from: "var(--tile-from)", to: "var(--tile-to)", line: "var(--tile-line)" },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "ui-monospace", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,16,51,.04), 0 12px 32px -20px rgba(11,16,51,.18)",
        orb: "0 12px 28px -14px rgba(11,16,51,.25)",
      },
      maxWidth: { page: "800px" },
    },
  },
  plugins: [],
};