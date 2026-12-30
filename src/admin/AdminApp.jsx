import { useCallback, useEffect, useState } from "react";
import { LayoutDashboard, TriangleAlert, Users, ExternalLink, LogOut } from "lucide-react";
import Swal from "sweetalert2";
import logo from "@/assets/idmeta-icon.png";
import { supabase } from "@/lib/supabase";
import AdminDashboard from "./AdminDashboard";
import AdminIncidents from "./AdminIncidents";
import AdminSubscribers from "./AdminSubscribers";
import { fetchAdminData, updateComponent, removeSubscriber, createIncident, resolveIncident, runScheduler } from "@/services/adminService";
import { subscribe } from "@/services/statusService";

const signOut = () => supabase.auth.signOut({ scope: "local" }); // this browser only

// The popup after every action, same as IDmeta-Frontend.
// Success closes by itself after 1.5 seconds; a warning, an error or `stay` waits until OK is clicked.
function showPopup({ icon = "success", title, text, stay = icon !== "success" }) {
  Swal.fire({
    icon,
    title,
    text,
    showConfirmButton: stay,
    timer: stay ? undefined : 1500,
    confirmButtonText: "OK",
    confirmButtonColor: "#00004a",
    customClass: { popup: "!w-[min(448px,calc(100vw-32px))] !rounded-xl", title: "!text-lg !text-ink", htmlContainer: "!pt-1 !text-sm !text-ink-muted" },
  });
}

// What the popup says after "Run Scheduler"
function checkSummary({ saved, results }) {
  if (!saved) {
    return { icon: "warning", title: "Check finished, but not saved", text: "Only the live site saves check results." };
  }

  const namesWith = (status) => results.filter((r) => r.status === status).map((r) => r.name).join(", ");
  const down = namesWith("outage");
  const skipped = namesWith("skipped");
  if (!down && !skipped) {
    return { title: "Scheduled check finished", text: `All ${results.length} sources are operational.`, stay: true };
  }

  const text = [down && `Outage: ${down}.`, skipped && `Could not be checked: ${skipped}.`].filter(Boolean).join(" ");
  return { icon: "warning", title: "Scheduled check finished", text };
}

const PAGES = [
  { id: "dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { id: "incidents", label: "Incidents", Icon: TriangleAlert },
  { id: "subscribers", label: "Subscribers", Icon: Users },
];

// "/admin#incidents" → "incidents"; anything unknown → "dashboard"
function pageFromHash() {
  const id = window.location.hash.slice(1);
  return PAGES.some((p) => p.id === id) ? id : "dashboard";
}

// Sidebar pieces, copied from IDmeta-Frontend's look
const navItem = "group h-11 shrink-0 items-center rounded-md font-medium transition-all duration-150 hover:no-underline";

/** Small blue heading, then a line that fades out. */
function SectionTitle({ children }) {
  return (
    <p className="mb-2 hidden items-center text-xs font-semibold uppercase tracking-wider text-secondary md:flex">
      {children}
      <span className="ml-2 h-px flex-grow bg-gradient-to-r from-blue-500/30 to-transparent" />
    </p>
  );
}

/** Small navy bar on the right of a menu item while the mouse is over it. */
function HoverBar() {
  return <span className="ml-auto hidden h-5 w-1 rounded-full bg-primary md:group-hover:block" />;
}

/** The admin console: sidebar and the page picked in the sidebar. */
export default function AdminApp() {
  const [page, setPage] = useState(pageFromHash);

  const [data, setData] = useState(null); // { components, incidents, subscribers }, null until loaded
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [checking, setChecking] = useState(false); // true while Run Scheduler is running

  // Reads everything from Supabase: once when the page opens, then again after every change
  const load = useCallback(async () => {
    try {
      setData(await fetchAdminData());
      setLoadError(false);
    } catch (error) {
      console.error("[admin] load failed", error);
      setLoadError(true);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Sidebar links change the #hash; follow it
  useEffect(() => {
    const onHashChange = () => setPage(pageFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  // Runs one change, reloads the data, then shows the popup. Returns true if the change worked.
  async function run(change, fallbackError) {
    setSaving(true);
    let popup;
    let worked = true;
    try {
      popup = await change();
    } catch (error) {
      console.error("[admin] change failed", error);
      popup = { icon: "error", title: "Something went wrong", text: fallbackError ?? error.message };
      worked = false;
    }
    await load();
    setSaving(false);
    showPopup(popup);
    return worked;
  }

  // Can take a few minutes, so unlike run() it doesn't lock the rest of the page
  async function startCheck() {
    setChecking(true);
    let popup;
    try {
      popup = checkSummary(await runScheduler());
    } catch (error) {
      console.error("[admin] run scheduler failed", error);
      popup = { icon: "error", title: "Something went wrong", text: "The check didn’t finish. Please try again." };
    }
    await load();
    setChecking(false);
    showPopup(popup);
  }

  const saveComponent = (component, changes) =>
    run(async () => {
      await updateComponent(component, changes);
      return { title: "Changes saved successfully", text: `${changes.name} has been updated.` };
    }, "Couldn’t save. Please try again.");

  const addIncident = (plan, message) =>
    run(async () => {
      const { emailed } = await createIncident(plan, message);
      return emailed
        ? { title: "Incident created successfully", text: "Subscribers have been emailed." }
        : { icon: "warning", title: "Incident created", text: "Not all subscriber emails were sent." };
    });

  const closeIncident = (id, message) =>
    run(async () => {
      const { emailed } = await resolveIncident(id, message);
      return emailed
        ? { title: "Incident resolved successfully", text: "Subscribers have been emailed." }
        : { icon: "warning", title: "Incident resolved", text: "Not all subscriber emails were sent." };
    });

  async function addSubscriber(email) {
    await subscribe(email);
    await load();
    showPopup({ title: "Subscriber added successfully", text: `${email} will get status emails.` });
  }

  const deleteSubscriber = (email) =>
    run(async () => {
      await removeSubscriber(email);
      return { title: "Subscriber removed successfully", text: `${email} will stop receiving status emails.` };
    }, "Couldn’t remove this subscriber. Please try again.");

  return (
    <div className="min-h-screen bg-page text-sm text-zinc-950">
      <div className="grid min-h-screen grid-cols-1 content-start md:grid-cols-[256px_minmax(0,1fr)] md:content-stretch">
        {/* Sidebar, same look as IDmeta-Frontend (on small screens: logo and sign out, then a row of tabs) */}
        <aside className="border-b border-zinc-200 bg-white md:sticky md:top-0 md:flex md:h-screen md:flex-col md:border-b-0 md:border-r md:shadow-lg">
          <div className="flex h-16 shrink-0 items-center justify-between px-4 md:border-b md:border-zinc-200">
            <div className="flex items-center gap-2 text-base font-semibold">
              <img src={logo} alt="" className="h-6 w-6" />
              IDmeta
            </div>
            <button type="button" onClick={signOut} className="h-11 rounded-lg px-3 font-medium text-zinc-600 hover:bg-zinc-100 hover:text-bad md:hidden">
              Sign out
            </button>
          </div>

          <div className="px-2 pb-2 md:flex-1 md:overflow-y-auto md:px-3 md:py-4">
            <SectionTitle>Manage</SectionTitle>
            <nav aria-label="Admin" className="flex gap-1 overflow-x-auto [scrollbar-width:none] md:mb-6 md:flex-col md:gap-2 md:overflow-visible">
              {PAGES.map(({ id, label, Icon }) => {
                const active = page === id;
                return (
                  <a
                    key={id}
                    href={`#${id}`}
                    aria-current={active ? "page" : undefined}
                    className={`${navItem} flex flex-1 justify-center gap-2 px-2 md:flex-none md:justify-start md:gap-3 md:px-3 ${
                      active ? "bg-primary text-white md:shadow-lg md:shadow-blue-500/20" : "text-primary hover:shadow-sm"
                    }`}
                  >
                    <Icon className={`h-5 w-5 shrink-0 ${active ? "" : "text-gray-600 group-hover:text-gray-800"}`} aria-hidden="true" />
                    <span className="relative">
                      {label}
                      {active && <span className="absolute -bottom-1 left-0 right-0 hidden h-0.5 bg-gradient-to-r from-white/70 to-white/30 md:block" />}
                    </span>
                    {!active && <HoverBar />}
                  </a>
                );
              })}
            </nav>

            <SectionTitle>Public page</SectionTitle>
            <a href="/" target="_blank" rel="noreferrer" className={`${navItem} hidden gap-3 px-3 text-primary hover:shadow-sm md:flex`}>
              <ExternalLink className="h-5 w-5 shrink-0 text-gray-600 group-hover:text-gray-800" aria-hidden="true" />
              View status page
              <HoverBar />
            </a>
          </div>

          <div className="hidden shrink-0 border-t border-zinc-200 p-3 md:block">
            <button
              type="button"
              onClick={signOut}
              className="flex h-11 w-full items-center gap-3 rounded-md px-3 font-medium text-zinc-600 hover:bg-zinc-100 hover:text-bad"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        </aside>

        {/* Page */}
        <main className="p-4 md:px-6 md:pb-10 md:pt-6">
          <section className="rounded-xl border border-zinc-200 bg-white p-4 shadow-[0_1px_3px_rgba(9,9,11,.06),0_8px_24px_-12px_rgba(9,9,11,.12)] md:p-6">
            {!data ? (
              <p className="py-10 text-center text-zinc-500">
                {loadError ? "Couldn’t load the data. Refresh the page to try again." : "Loading…"}
              </p>
            ) : (
              // While something is saving, every button and input in here is switched off
              <fieldset disabled={saving} className="contents">
                {page === "dashboard" && (
                  <AdminDashboard components={data.components} onSave={saveComponent} checking={checking} onRunScheduler={startCheck} />
                )}
                {page === "incidents" && (
                  <AdminIncidents
                    components={data.components}
                    incidents={data.incidents}
                    onCreate={addIncident}
                    onResolve={closeIncident}
                  />
                )}
                {page === "subscribers" && (
                  <AdminSubscribers subscribers={data.subscribers} onAdd={addSubscriber} onRemove={deleteSubscriber} />
                )}
              </fieldset>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
