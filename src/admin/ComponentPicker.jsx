import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { input, shownName } from "./AdminShared";

/** Dropdown for picking one component: A to Z, with a search box. `busyPlans` can't be picked. */
export default function ComponentPicker({ id, components, busyPlans, value, onChange, invalid }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [active, setActive] = useState(0); // position of the highlighted row (arrow keys or mouse)
  const triggerRef = useRef(null);
  const listRef = useRef(null);

  const selected = components.find((c) => c.plan === value);
  const matches = components
    .filter((c) => shownName(c).toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => shownName(a).localeCompare(shownName(b)));

  // Keep the highlighted row in view when moving with the arrow keys
  useEffect(() => {
    if (open) listRef.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  function toggle() {
    setSearch("");
    setActive(0);
    setOpen(!open);
  }

  function close() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  function pick(component) {
    if (!component || busyPlans.has(component.plan)) return;
    onChange(component.plan);
    close();
  }

  function handleKeyDown(event) {
    if (event.key === "ArrowDown") setActive(Math.min(active + 1, matches.length - 1));
    else if (event.key === "ArrowUp") setActive(Math.max(active - 1, 0));
    else if (event.key === "Enter") pick(matches[active]);
    else if (event.key === "Escape") close();
    else return; // any other key: type as normal
    event.preventDefault(); // stop Enter from submitting the form
  }

  return (
    // Close when the focus moves outside, for example a click somewhere else
    <div className="relative" onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        onClick={toggle}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-invalid={invalid}
        className={`${input} flex h-10 items-center justify-between gap-2 text-left`}
      >
        <span className={`truncate ${selected ? "" : "text-zinc-500"}`}>
          {selected ? shownName(selected) : "Select a verification type"}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
      </button>

      {open && (
        <div className="absolute inset-x-0 top-full z-30 mt-1 overflow-hidden rounded-md border border-zinc-200 bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-zinc-200 px-3">
            <Search className="h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
            <input
              autoFocus
              role="combobox"
              aria-label="Search components"
              aria-expanded="true"
              aria-controls={`${id}-list`}
              aria-activedescendant={matches[active] && `${id}-${matches[active].plan}`}
              placeholder="Search..."
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setActive(0);
              }}
              onKeyDown={handleKeyDown}
              className="h-11 w-full bg-transparent text-sm outline-none placeholder:text-zinc-500"
            />
          </div>

          {/* onMouseDown: keep the cursor in the search box while clicking in the list */}
          <ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            aria-label="Components"
            onMouseDown={(event) => event.preventDefault()}
            className="max-h-64 overflow-y-auto p-1"
          >
            {matches.map((c, index) => {
              const busy = busyPlans.has(c.plan);
              return (
                <li
                  key={c.plan}
                  id={`${id}-${c.plan}`}
                  role="option"
                  aria-selected={c.plan === value}
                  aria-disabled={busy}
                  onMouseMove={() => setActive(index)}
                  onClick={() => pick(c)}
                  className={`flex min-h-[36px] items-center justify-between gap-2 rounded px-2 py-1.5 text-sm ${
                    index === active ? "bg-zinc-100" : ""
                  } ${busy ? "cursor-not-allowed text-zinc-500" : "cursor-pointer text-zinc-950"}`}
                >
                  <span>
                    {shownName(c)}
                    {busy && " (ongoing incident)"}
                  </span>
                  {c.plan === value && <Check className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />}
                </li>
              );
            })}
          </ul>
          {matches.length === 0 && <p className="px-3 pb-4 pt-2 text-sm text-zinc-500">No results found.</p>}
        </div>
      )}
    </div>
  );
}
