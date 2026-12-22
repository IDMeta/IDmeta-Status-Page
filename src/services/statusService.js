import { supabase } from "@/lib/supabase";

export async function fetchStatus() {
  const { data, error } = await supabase
    .from("components")
    .select("plan, group:group_name, name, status, since, last_checked_at")
    .order("sort");

  if (error) throw error;

  // Newest check across all sources (null if nothing has been checked yet)
  const lastCheckedAt = data
    .map((row) => row.last_checked_at)
    .filter(Boolean)
    .sort()
    .at(-1) ?? null;

  return { components: data, lastCheckedAt };
}

export async function fetchIncidents() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await supabase
    .from("incidents")
    .select("id, name, started_at, resolved_at")
    .gte("started_at", sevenDaysAgo)
    .order("started_at", { ascending: false })
    .limit(100);

  if (error) throw error;
  return { incidents: data };
}

// Goes through the IDmeta API (not Supabase directly) so the welcome email is sent right away
export async function subscribe(email) {
  const response = await fetch(`${import.meta.env.VITE_API_URL}/api/status/subscribe`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ email: email.trim().toLowerCase() }),
  });

  if (!response.ok) throw new Error(`Subscribe failed (${response.status})`);
}