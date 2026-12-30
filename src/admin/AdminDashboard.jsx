import { useState } from "react";
import { LayoutDashboard, Pencil, ChevronLeft, LoaderCircle } from "lucide-react";
import StatusBadge from "@/components/StatusBadge";
import { PageHeader, Field, panel, input, btn, btnGhost, shownName, formatPht } from "./AdminShared";

/** Dashboard: the list of sources, or the edit form when the pencil is clicked. */
export default function AdminDashboard({ components, onSave, checking, onRunScheduler }) {
  const lastCheckedAt = components.map((c) => c.last_checked_at).filter(Boolean).sort().at(-1); // newest check
  const groups = [...new Set(components.map((c) => c.group))]; // each category once, in order
  const [editingPlan, setEditingPlan] = useState(null); // which source is being edited (null = show the list)
  const editing = components.find((c) => c.plan === editingPlan);

  if (editing) {
    return (
      <EditComponent
        component={editing}
        onCancel={() => setEditingPlan(null)}
        onSave={async (changes) => {
          if (await onSave(editing, changes)) setEditingPlan(null); // stay on the form if saving failed
        }}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div>
          <PageHeader Icon={LayoutDashboard} title="Dashboard">
            What the public status page shows right now. Use the pencil to change a name or status.
          </PageHeader>
        </div>

        <div className="mb-5 flex shrink-0 gap-2.5">
          <button type="button" onClick={onRunScheduler} disabled={checking} className={`${btn} gap-2`}>
            {checking && <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {checking ? "Running…" : "Run Scheduler"}
          </button>
        </div>
      </div>

      <p className="mx-0.5 mb-2.5 text-right text-[13px] text-zinc-500">{lastCheckedAt ? `Last checked ${formatPht(lastCheckedAt)} PHT` : "Not checked yet"}</p>

      <div className="flex flex-col gap-4">
        {groups.map((group) => (
          <div key={group} className={panel}>
            <div className="border-b border-zinc-100 p-4 text-sm font-semibold text-zinc-950">{group}</div>
            <div>
              {components
                .filter((c) => c.group === group)
                .map((c) => (
                  <div key={c.plan} className="flex min-h-[53px] items-center gap-3 border-t border-zinc-100 py-2 pl-4 pr-3 first:border-t-0">
                    <span className="flex-1 text-zinc-950">{shownName(c)}</span>
                    <StatusBadge status={c.status} />
                    <button
                      type="button"
                      onClick={() => setEditingPlan(c.plan)}
                      aria-label={`Edit ${shownName(c)}`}
                      title="Edit"
                      className="grid h-9 w-9 place-items-center rounded-lg border border-transparent text-zinc-500 hover:border-zinc-200 hover:bg-zinc-100 hover:text-primary"
                    >
                      <Pencil className="h-[18px] w-[18px]" aria-hidden="true" />
                    </button>
                  </div>
                ))}
            </div>
          </div>
        ))}
      </div>

      <p className="mx-0.5 mt-3.5 text-[13px] text-zinc-500">
        Only Philippine sources are checked automatically, so their status may change again. Update the others by hand.
      </p>
    </>
  );
}

/** Edit form: change the name shown on the public page and the status. */
function EditComponent({ component, onCancel, onSave }) {
  const [name, setName] = useState(shownName(component));
  const [status, setStatus] = useState(component.status);
  const [showError, setShowError] = useState(false);

  function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page
    if (!name.trim()) {
      setShowError(true);
      return;
    }
    onSave({ name: name.trim(), status });
  }

  return (
    <>
      <button type="button" onClick={onCancel} className="mb-4 inline-flex items-center gap-1.5 font-medium text-link hover:underline">
        <ChevronLeft className="h-[18px] w-[18px]" aria-hidden="true" />
        Back to dashboard
      </button>

      <PageHeader Icon={Pencil} title="Edit component">{component.group}</PageHeader>

      <form onSubmit={handleSubmit} noValidate className={`${panel} p-7`}>
        <Field
          label="Component name"
          htmlFor="e-name"
          hint={`Shown on the public status page. Default: ${component.name}`}
          error={showError && "Enter a name."}
        >
          <input
            id="e-name"
            type="text"
            maxLength={80}
            autoComplete="off"
            autoFocus
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              setShowError(false);
            }}
            aria-invalid={showError}
            className={`${input} h-10`}
          />
        </Field>

        <Field label="Status" hint="For Philippine sources, the next automatic check may change this again.">
          <div role="radiogroup" aria-label="Status" className="grid gap-2.5 sm:grid-cols-2">
            {["operational", "outage"].map((value) => (
              <label
                key={value}
                className={`flex h-11 cursor-pointer items-center gap-2.5 rounded-md border px-3.5 ${
                  status === value ? "border-primary bg-[#f7f8ff] shadow-[inset_0_0_0_1px_var(--primary-color)]" : "border-zinc-200"
                }`}
              >
                <input
                  type="radio"
                  name="status"
                  value={value}
                  checked={status === value}
                  onChange={() => setStatus(value)}
                  className="h-4 w-4 accent-primary"
                />
                <StatusBadge status={value} />
              </label>
            ))}
          </div>
        </Field>

        <div className="flex flex-wrap items-center gap-2.5">
          <button type="submit" className={btn}>Save changes</button>
          <button type="button" onClick={onCancel} className={btnGhost}>Cancel</button>
        </div>
      </form>
    </>
  );
}
