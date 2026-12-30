// Small pieces shared by the admin pages, so every page looks the same

export const panel = "overflow-hidden rounded-lg border border-zinc-200 bg-white";
export const input =
  "w-full rounded-md border border-zinc-200 bg-white px-3 py-2 text-sm text-zinc-950 outline-none focus:border-sky-700 focus:ring-[3px] focus:ring-sky-700/15 aria-[invalid=true]:border-bad";
export const btn =
  "inline-flex h-10 items-center justify-center rounded-md border border-primary bg-primary px-4 text-sm font-medium text-white transition hover:bg-primary-darker disabled:opacity-60";
export const btnGhost =
  "inline-flex h-10 items-center justify-center rounded-md border border-zinc-200 bg-white px-4 text-sm font-medium text-zinc-950 transition hover:bg-zinc-100";
export const btnDanger =
  "inline-flex h-10 items-center justify-center rounded-md border border-bad bg-bad px-4 text-sm font-medium text-white transition hover:bg-red-800";

/** The name the public page shows: the admin's edited name if there is one, otherwise the default. */
export const shownName = (component) => component.display_name || component.name;

/** "2026-12-27T06:14:00Z" → "27 December 2026 at 02:14 pm" (Philippine time), same style as IDmeta-Frontend. */
export function formatPht(iso) {
  return new Date(iso).toLocaleDateString("en-GB", {
    timeZone: "Asia/Manila",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/** Page title with an icon, plus a short grey line under it. */
export function PageHeader({ Icon, title, children }) {
  return (
    <>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold leading-none tracking-tight text-zinc-950">
        <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
        {title}
      </h1>
      {children && <p className="mb-5 text-sm text-zinc-500">{children}</p>}
    </>
  );
}

/** A form field: label on top, then the input, then an error (red) and/or a hint (grey). */
export function Field({ label, htmlFor, hint, error, children }) {
  const labelClass = "mb-1.5 block text-sm font-medium text-zinc-950";
  return (
    <div className="mb-[22px]">
      {htmlFor ? (
        <label htmlFor={htmlFor} className={labelClass}>{label}</label>
      ) : (
        <span className={labelClass}>{label}</span>
      )}
      {children}
      {error && <p className="mt-1.5 text-[13px] text-bad">{error}</p>}
      {hint && <p className="mt-1.5 text-[13px] text-zinc-500">{hint}</p>}
    </div>
  );
}
