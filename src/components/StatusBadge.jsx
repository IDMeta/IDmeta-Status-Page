const STYLES = {
  operational: { label: "Operational", className: "border-ok-line bg-ok-soft font-medium text-ok" },
  outage: { label: "Outage", className: "border-bad-line bg-bad-soft font-semibold text-bad" },
  unknown: { label: "Not checked yet", className: "border-stale-line bg-stale-soft font-medium text-stale" },
};

/** Coloured status pill, used by the public page and the admin page. */
export default function StatusBadge({ status }) {
  const { label, className } = STYLES[status] ?? STYLES.unknown;
  return (
    <span className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[13px] ${className}`}>
      {label}
    </span>
  );
}
