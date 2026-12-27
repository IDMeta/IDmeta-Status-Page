import { createClient } from "@supabase/supabase-js";
import { sendSubscriberEmail, statusEmailHtml } from "./_lib/email.js";

const WELCOME_SUBJECT = "You’re subscribed to IDmeta status updates";
const WELCOME_BODY =
  "Thanks for subscribing.\n\n" +
  "We’ll email you when IDMeta updates any API statuses.\n\n" +
  "If you didn’t sign up, use the unsubscribe link below and you won’t hear from us again.";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Welcome email: fills in the shared layout from email.js. */
function welcomeEmailHtml(unsubscribeUrl) {
  return statusEmailHtml({
    intro: "You’re now subscribed to",
    title: "IDmeta Status Updates",
    message: "We’ll email you when IDMeta updates any API statuses.",
    unsubscribeUrl,
  });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const email = String(body.email ?? "").trim().toLowerCase();

  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return Response.json({ message: "Please enter a valid email address." }, { status: 422 });
  }

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  // Supabase fills in token and created_at; we get the new row back
  const { data: subscriber, error } = await supabase
    .from("subscribers")
    .insert({ email })
    .select("email, token")
    .single();

  // 23505 = email already on the list: answer the same, send no second welcome
  if (error?.code === "23505") {
    return Response.json({ subscribed: true });
  }

  if (error) {
    console.error("[subscribe] Supabase insert failed", error.message);
    return Response.json({ message: "Could not subscribe right now. Please try again." }, { status: 503 });
  }

  const sent = await sendSubscriberEmail(subscriber, WELCOME_SUBJECT, WELCOME_BODY, welcomeEmailHtml);

  if (sent) {
    await supabase.from("subscribers").update({ welcomed_at: new Date().toISOString() }).eq("token", subscriber.token);
  }

  // Same answer for new and existing emails, so the form can't be used to check who's subscribed
  return Response.json({ subscribed: true });
}