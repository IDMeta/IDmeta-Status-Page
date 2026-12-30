import { useCallback, useEffect, useState } from "react";
import { LayoutDashboard, TriangleAlert, Users, ExternalLink, CircleAlert, CircleCheck } from "lucide-react";
import logo from "@/assets/idmeta-logo.png";
import { supabase } from "@/lib/supabase";
import AdminDashboard from "./AdminDashboard";
import AdminIncidents from "./AdminIncidents";
import AdminSubscribers from "./AdminSubscribers";
import { fetchAdminData, updateComponent, removeSubscriber, createIncident, resolveIncident } from "@/services/adminService";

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

/** The admin console: top bar, sidebar, and the page picked in the sidebar. */
export default function AdminApp() {
  const [page, setPage] = useState(pageFromHash);

  const [data, setData] = useState(null); // { components, incidents, subscribers }, null until loaded
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null); // { text, failed }: short message at the bottom after an action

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

  // Hide the toast after 3.2 seconds
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Runs one change, reloads the data, then shows a message. Returns true if the change worked.
  async function run(change, fallbackError) {
    setSaving(true);
    let worked = true;
    try {
      setToast({ text: await change(), failed: false });
    } catch (error) {
      console.error("[admin] change failed", error);
      setToast({ text: fallbackError ?? error.message, failed: true });
      worked = false;
    }
    await load();
    setSaving(false);
    return worked;
  }

  const saveComponent = (component, changes) =>
    run(async () => {
      await updateComponent(component, changes);
      return `${changes.name} saved`;
    }, "Couldn’t save. Please try again.");

  const addIncident = (plan, message) =>
    run(async () => {
      const { emailed } = await createIncident(plan, message);
      return emailed ? "Incident created and subscribers emailed" : "Incident created, but not all emails were sent";
    });

  const closeIncident = (id, message) =>
    run(async () => {
      const { emailed } = await resolveIncident(id, message);
      return emailed ? "Incident resolved and subscribers emailed" : "Incident resolved, but not all emails were sent";
    });

  const deleteSubscriber = (email) =>
    run(async () => {
      await removeSubscriber(email);
      return `${email} removed`;
    }, "Couldn’t remove this subscriber. Please try again.");

  return (
    <div className="min-h-screen bg-page text-sm text-zinc-950">
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-zinc-200 bg-white px-5 shadow-[0_1px_2px_rgba(11,16,51,.04)]">
        <img src={logo} alt="IDmeta" className="h-6 w-auto" />
        <span className="text-zinc-500">Status admin</span>
        <button type="button" onClick={() => supabase.auth.signOut()} className="ml-auto h-9 rounded-lg px-3 font-medium text-zinc-600 hover:bg-zinc-100">
          Sign out
        </button>
      </header>

      <div className="grid min-h-[calc(100vh-3.5rem)] grid-cols-1 content-start md:grid-cols-[228px_minmax(0,1fr)] md:content-stretch">
        {/* Sidebar (becomes a row of tabs on small screens) */}
        <aside className="border-b border-zinc-200 bg-white p-2 md:border-b-0 md:border-r md:px-2.5 md:py-4">
          <p className="hidden px-3 pb-2 text-xs font-medium text-zinc-500 md:block">Manage</p>
          <nav aria-label="Admin" className="flex gap-0.5 overflow-x-auto [scrollbar-width:none] md:flex-col">
            {PAGES.map(({ id, label, Icon }) => (
              <a
                key={id}
                href={`#${id}`}
                aria-current={page === id ? "page" : undefined}
                className={`flex h-11 flex-1 shrink-0 items-center justify-center gap-2 rounded-lg px-2 font-medium hover:no-underline md:flex-none md:justify-start md:gap-2.5 md:px-3 ${
                  page === id
                    ? "bg-[#eef0ff] text-primary shadow-[inset_3px_0_0_var(--primary-color)]"
                    : "text-zinc-950 hover:bg-zinc-100"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                {label}
              </a>
            ))}
          </nav>
          <hr className="mx-1 my-4 hidden border-zinc-200 md:block" />
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="hidden h-11 items-center justify-between rounded-lg px-3 text-zinc-950 hover:bg-zinc-100 hover:no-underline md:flex"
          >
            View status page
            <ExternalLink className="h-[18px] w-[18px]" aria-hidden="true" />
          </a>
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
                {page === "dashboard" && <AdminDashboard components={data.components} onSave={saveComponent} />}
                {page === "incidents" && (
                  <AdminIncidents
                    components={data.components}
                    incidents={data.incidents}
                    onCreate={addIncident}
                    onResolve={closeIncident}
                  />
                )}
                {page === "subscribers" && <AdminSubscribers subscribers={data.subscribers} onRemove={deleteSubscriber} />}
              </fieldset>
            )}
          </section>
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-6 left-1/2 z-50 flex max-w-[calc(100vw-32px)] -translate-x-1/2 items-center gap-2.5 rounded-[10px] bg-ink px-[18px] py-3 font-medium text-white"
        >
          {toast.failed ? (
            <CircleAlert className="h-[18px] w-[18px] shrink-0 text-red-300" aria-hidden="true" />
          ) : (
            <CircleCheck className="h-[18px] w-[18px] shrink-0 text-emerald-300" aria-hidden="true" />
          )}
          {toast.text}
        </div>
      )}
    </div>
  );
}
