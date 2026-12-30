import { createClient } from "@supabase/supabase-js";
import { sendSubscriberEmails, statusEmailHtml } from "../_lib/email.js";

const fail = (status, message) => Response.json({ message }, { status });

// Admins type the name and message, so "<" must be shown as text, not treated as HTML
const escapeHtml = (text) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br>");

/** True only if the request comes from a signed-in user who is in the `admins` table. */
async function isAdmin(supabase, request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!token) return false;

  const { data, error } = await supabase.auth.getUser(token); // Supabase checks the token is real
  if (error || !data.user) return false;

  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return Boolean(admin);
}

/** Emails every subscriber. Returns false if the emails could not all be sent. */
async function emailSubscribers(supabase, { subject, intro, title, message }) {
  const { data: subscribers, error } = await supabase.from("subscribers").select("email, token");
  if (error) {
    console.error("[incident] read subscribers failed", error.message);
    return false;
  }

  const buildHtml = (unsubscribeUrl) =>
    statusEmailHtml({ intro, title: escapeHtml(title), message: escapeHtml(message), unsubscribeUrl });

  return sendSubscriberEmails(subscribers, subject, message, buildHtml);
}

async function createIncident(supabase, plan, message) {
  const { data: component } = await supabase
    .from("components")
    .select("plan, name, display_name")
    .eq("plan", plan)
    .maybeSingle();
  if (!component) return fail(404, "Component not found.");

  const { data: open, error: openError } = await supabase
    .from("incidents")
    .select("id")
    .eq("plan", plan)
    .is("resolved_at", null)
    .limit(1);
  if (openError) return fail(503, "Could not create the incident. Please try again.");
  if (open.length > 0) return fail(409, "This component already has an ongoing incident.");

  const name = component.display_name || component.name;
  const now = new Date().toISOString();

  const { error: insertError } = await supabase.from("incidents").insert({ plan, name, started_at: now, message });
  if (insertError) {
    console.error("[incident] create failed", insertError.message);
    return fail(503, "Could not create the incident. Please try again.");
  }

  const { error: statusError } = await supabase
    .from("components")
    .update({ status: "outage", since: now })
    .eq("plan", plan);
  if (statusError) {
    console.error("[incident] set outage failed", statusError.message);
    return fail(503, "Incident created, but the status did not change and no emails were sent. Use the pencil to set it to Outage.");
  }

  const emailed = await emailSubscribers(supabase, {
    subject: `[Outage] ${name} unavailable`,
    intro: "Service disruption",
    title: `${name} is unavailable`,
    message,
  });
  return Response.json({ emailed });
}

async function resolveIncident(supabase, id, message) {
  const now = new Date().toISOString();

  // Only changes the row if it is still open, so resolving twice can't send two emails
  const { data: incident, error } = await supabase
    .from("incidents")
    .update({ resolved_at: now, resolved_message: message })
    .eq("id", id)
    .is("resolved_at", null)
    .select("plan, name")
    .maybeSingle();
  if (error) {
    console.error("[incident] resolve failed", error.message);
    return fail(503, "Could not resolve the incident. Please try again.");
  }
  if (!incident) return fail(409, "This incident is already resolved.");

  const { error: statusError } = await supabase
    .from("components")
    .update({ status: "operational", since: now })
    .eq("plan", incident.plan);
  if (statusError) {
    console.error("[incident] set operational failed", statusError.message);
    return fail(503, "Incident resolved, but the status did not change and no emails were sent. Use the pencil to set it to Operational.");
  }

  const emailed = await emailSubscribers(supabase, {
    subject: `[Recovered] ${incident.name} recovered`,
    intro: "Service restored",
    title: `${incident.name} has recovered`,
    message,
  });
  return Response.json({ emailed });
}

export async function POST(request) {
  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  if (!(await isAdmin(supabase, request))) return fail(401, "Please sign in as an admin.");

  const body = await request.json().catch(() => ({}));
  const message = String(body.message ?? "").trim();
  if (!message || message.length > 500) return fail(422, "Enter a message of up to 500 characters.");

  if (body.action === "create") return createIncident(supabase, String(body.plan ?? ""), message);
  if (body.action === "resolve" && Number.isInteger(body.id)) return resolveIncident(supabase, body.id, message);
  return fail(400, "Unknown action.");
}