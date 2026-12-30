import { supabase } from "@/lib/supabase";

/** Everything the admin page shows, read in one go. */
export async function fetchAdminData() {
  const [components, incidents, subscribers] = await Promise.all([
    supabase.from("components").select("plan, group:group_name, name, display_name, status, last_checked_at").order("sort"),
    supabase
      .from("incidents")
      .select("id, plan, name, started_at, resolved_at, message")
      .is("resolved_at", null) // only the ones still open
      .order("started_at", { ascending: false }),
    supabase.from("subscribers").select("email, created_at").order("created_at", { ascending: false }),
  ]);

  const error = components.error || incidents.error || subscribers.error;
  if (error) throw error;

  return { components: components.data, incidents: incidents.data, subscribers: subscribers.data };
}

/** Pencil: saves the public name and the status. Sends no emails. */
export async function updateComponent(component, { name, status }) {
  const changes = { display_name: name === component.name ? null : name };

  if (status !== component.status) {
    changes.status = status;
    changes.since = new Date().toISOString();
  }

  // .select().single() gives an error if no row was changed (for example, the rules blocked it)
  const { error } = await supabase
    .from("components")
    .update(changes)
    .eq("plan", component.plan)
    .select("plan")
    .single();

  if (error) throw error;
}

export async function removeSubscriber(email) {
  const { error } = await supabase.from("subscribers").delete().eq("email", email).select("email").single();
  if (error) throw error;
}

/** Create and resolve go through our own server function, because they also send emails. */
async function postIncident(body) {
  const { data } = await supabase.auth.getSession();

  const response = await fetch("/api/admin/incident", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${data.session?.access_token}`, // proves who is signed in
    },
    body: JSON.stringify(body),
  });

  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message ?? `Request failed (${response.status})`);
  return result; // { emailed: true } or { emailed: false }
}

export const createIncident = (plan, message) => postIncident({ action: "create", plan, message });
export const resolveIncident = (id, message) => postIncident({ action: "resolve", id, message });