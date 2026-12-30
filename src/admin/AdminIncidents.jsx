import { useState } from "react";
import { TriangleAlert, ChevronRight, CircleCheck } from "lucide-react";
import { PageHeader, Field, panel, input, btn, btnGhost, shownName, formatPht } from "./AdminShared";

const DEFAULT_MESSAGE = "We are currently investigating this issue.";

/** Incidents: a Create / Resolve switch on top, and the matching panel below. */
export default function AdminIncidents({ components, incidents, onCreate, onResolve }) {
  const [tab, setTab] = useState("create");
  const openIncidents = incidents.filter((incident) => !incident.resolved_at);

  // Name shown for an incident: the source's current public name
  const nameOf = (plan) => {
    const component = components.find((c) => c.plan === plan);
    return component ? shownName(component) : plan;
  };

  return (
    <>
      <PageHeader Icon={TriangleAlert} title="Incidents">Report an outage or resolve an ongoing one.</PageHeader>

      <div role="tablist" aria-label="Incident action" className="mb-5 inline-flex rounded-[10px] bg-zinc-100 p-1">
        {["create", "resolve"].map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`inline-flex h-9 items-center rounded-[7px] px-5 text-sm font-medium ${
              tab === id ? "bg-white text-primary shadow-sm" : "text-zinc-500 hover:text-zinc-950"
            }`}
          >
            {id === "create" ? "Create" : "Resolve"}
            {id === "resolve" && openIncidents.length > 0 && (
              <span className="ml-1.5 inline-grid h-5 min-w-[20px] place-items-center rounded-full bg-bad-soft px-1.5 text-xs text-bad">
                {openIncidents.length}
              </span>
            )}
          </button>
        ))}
      </div>

      {tab === "create" ? (
        <CreateIncident components={components} openIncidents={openIncidents} nameOf={nameOf} onCreate={onCreate} />
      ) : (
        <ResolveIncidents openIncidents={openIncidents} nameOf={nameOf} onResolve={onResolve} />
      )}
    </>
  );
}

/** Create tab: pick a source, write a message, see what subscribers will get. */
function CreateIncident({ components, openIncidents, nameOf, onCreate }) {
  const [plan, setPlan] = useState("");
  const [message, setMessage] = useState(DEFAULT_MESSAGE);
  const [errors, setErrors] = useState({ plan: false, message: false });
  const busyPlans = new Set(openIncidents.map((incident) => incident.plan)); // sources that already have an open incident

  async function handleSubmit(event) {
    event.preventDefault();
    const next = { plan: !plan, message: !message.trim() };
    setErrors(next);
    if (next.plan || next.message) return;

    if (!(await onCreate(plan, message.trim()))) return; // failed: keep what was typed
    setPlan("");
    setMessage(DEFAULT_MESSAGE);
  }

  return (
    <form onSubmit={handleSubmit} noValidate className={`${panel} p-7`}>
      <Field
        label="Component affected"
        htmlFor="c-comp"
        hint="Components with an ongoing incident can't be picked."
        error={errors.plan && "Choose a component."}
      >
        <select
          id="c-comp"
          value={plan}
          onChange={(event) => {
            setPlan(event.target.value);
            setErrors((e) => ({ ...e, plan: false }));
          }}
          aria-invalid={errors.plan}
          className={`${input} h-10`}
        >
          <option value="">Select a component</option>
          {components.map((c) => (
            <option key={c.plan} value={c.plan} disabled={busyPlans.has(c.plan)}>
              {shownName(c)}
              {busyPlans.has(c.plan) ? " (ongoing incident)" : ""}
            </option>
          ))}
        </select>
      </Field>

      <Field label="Message" htmlFor="c-msg" error={errors.message && "Enter a message."}>
        <textarea
          id="c-msg"
          maxLength={500}
          value={message}
          onChange={(event) => {
            setMessage(event.target.value);
            setErrors((e) => ({ ...e, message: false }));
          }}
          aria-invalid={errors.message}
          className={`${input} min-h-[120px] resize-y`}
        />
      </Field>

      <Field label="Subscribers will see">
        <div className="rounded-lg border border-dashed border-zinc-300 bg-page px-4 py-3.5">
          <p className="font-semibold text-bad">{plan ? `${nameOf(plan)} unavailable` : "Choose a component"}</p>
          <p className="mt-0.5 text-sm text-zinc-500">{message.trim()}</p>
        </div>
      </Field>

      <div className="flex flex-wrap items-center gap-2.5">
        <button type="submit" className={btn}>Create incident</button>
        <span className="text-[13px] text-zinc-500">Sets the component to Outage and emails subscribers.</span>
      </div>
    </form>
  );
}

/** Resolve tab: every open incident (automatic or created by an admin); click one to resolve it. */
function ResolveIncidents({ openIncidents, nameOf, onResolve }) {
  const [expandedId, setExpandedId] = useState(null);

  if (openIncidents.length === 0) {
    return (
      <div className={`${panel} px-5 py-12 text-center text-zinc-500`}>
        <CircleCheck className="mx-auto mb-2 h-7 w-7 text-ok-dot" aria-hidden="true" />
        <p className="font-semibold text-zinc-950">No ongoing incidents</p>
        <p className="text-[13px]">Everything on the status page is resolved.</p>
      </div>
    );
  }

  return (
    <div className={panel}>
      {openIncidents.map((incident) => (
        <ResolveRow
          key={incident.id}
          incident={incident}
          name={nameOf(incident.plan)}
          isOpen={expandedId === incident.id}
          onToggle={() => setExpandedId(expandedId === incident.id ? null : incident.id)}
          onResolve={async (message) => {
            if (await onResolve(incident.id, message)) setExpandedId(null);
          }}
        />
      ))}
    </div>
  );
}

/** One open incident: a clickable summary row that opens a resolution form under it. */
function ResolveRow({ incident, name, isOpen, onToggle, onResolve }) {
  const [message, setMessage] = useState(`This issue has been resolved. ${name} is working normally.`);
  const [showError, setShowError] = useState(false);

  function handleSubmit(event) {
    event.preventDefault();
    if (!message.trim()) {
      setShowError(true);
      return;
    }
    onResolve(message.trim());
  }

  return (
    <div className="border-b border-zinc-100 last:border-b-0">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="grid w-full grid-cols-[minmax(0,1fr)_auto_20px] items-center gap-4 px-4 py-3.5 text-left hover:bg-[#fafbfe]"
      >
        <div>
          <p className="text-sm font-semibold text-bad">{name} unavailable</p>
          <p className="text-[13px] text-zinc-500">
            Since {formatPht(incident.started_at)}
            {incident.message ? ` · ${incident.message}` : ""}
          </p>
        </div>
        <span className="whitespace-nowrap rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-600">
          {incident.message ? "Created by admin" : "Automatic check"}
        </span>
        <ChevronRight className={`h-[18px] w-[18px] text-zinc-500 transition-transform ${isOpen ? "rotate-90" : ""}`} aria-hidden="true" />
      </button>

      {isOpen && (
        <form onSubmit={handleSubmit} noValidate className="px-4 pb-4">
          <Field label="Resolution message" htmlFor={`r-${incident.id}`} error={showError && "Enter a message."}>
            <textarea
              id={`r-${incident.id}`}
              maxLength={500}
              autoFocus
              value={message}
              onChange={(event) => {
                setMessage(event.target.value);
                setShowError(false);
              }}
              aria-invalid={showError}
              className={`${input} min-h-[120px] resize-y`}
            />
          </Field>
          <div className="flex flex-wrap items-center gap-2.5">
            <button type="submit" className={btn}>Resolve incident</button>
            <button type="button" onClick={onToggle} className={btnGhost}>Cancel</button>
            <span className="text-[13px] text-zinc-500">Sets {name} to Operational and emails subscribers.</span>
          </div>
        </form>
      )}
    </div>
  );
}
