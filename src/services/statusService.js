import { supabase } from "@/lib/supabase";

export async function fetchStatus() {
  const { data, error } = await supabase
    .from("components")
    .select("plan, group:group_name, name, display_name, status, since, last_checked_at")
    .order("sort");

  if (error) throw error;

  // Newest check across all sources (null if nothing has been checked yet)
  const lastCheckedAt = data
    .map((row) => row.last_checked_at)
    .filter(Boolean)
    .sort()
    .at(-1) ?? null;

  // Show the admin's edited name if there is one
  const components = data.map((row) => ({ ...row, name: row.display_name || row.name }));

  return { components, lastCheckedAt };
}

export async function fetchIncidents() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("incidents")
    .select("id, name, started_at, resolved_at, message, resolved_message")
    .gte("started_at", sevenDaysAgo)
    .order("started_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return { incidents: data };
}

export async function subscribe(email) {
  const response = await fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });

  if (!response.ok) throw new Error(`Subscribe failed (${response.status})`);
}

// Our own Vercel function (api/unsubscribe.js) removes the subscriber with this token
export async function unsubscribe(token) {
  const response = await fetch("/api/unsubscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ token }),
  });

  if (!response.ok) throw new Error(`Unsubscribe failed (${response.status})`);
}