import { createClient } from "@supabase/supabase-js";
import { sendSubscriberEmail } from "./_lib/email.js";

const PAGE_URL = (process.env.STATUS_PAGE_URL ?? "").replace(/\/$/, "");
const WELCOME_SUBJECT = "You’re subscribed to IDmeta status updates";
const WELCOME_BODY =
  "Thanks for subscribing.\n\n" +
  "We’ll email you when IDMeta updates any API statuses.\n\n" +
  "If you didn’t sign up, use the unsubscribe link below and you won’t hear from us again.";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** The designed version of the welcome email. Tables + inline styles, because Gmail/Outlook ignore modern CSS. */
function welcomeEmailHtml(unsubscribeUrl) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${WELCOME_SUBJECT}</title>
</head>
<body style="margin:0;padding:0;background:#f3f3f3;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f3f3;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;font-family:Roboto,Arial,sans-serif;color:#333333;">
          <tr>
            <td align="center" style="padding:32px 25px 0;">
              <img src="${PAGE_URL}/idmeta-logo.png" alt="IDmeta" width="160" style="display:block;width:160px;height:auto;border:0;">
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:36px 25px 0;">
              <p style="margin:0 0 10px;font-size:18px;font-weight:500;">You’re now subscribed to</p>
              <p style="margin:0 0 18px;font-size:28px;font-weight:700;color:#000000;">IDmeta Status Updates</p>
              <p style="margin:0 0 26px;font-size:15px;line-height:1.6;">"We’ll email you when IDMeta updates any API statuses.</p>
              <a href="${PAGE_URL}" style="display:inline-block;padding:12px 24px;border-radius:6px;background:#00004a;color:#ffffff;font-size:15px;font-weight:500;text-decoration:none;">View status page</a>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 25px 0;">
              <div style="height:1px;line-height:1px;font-size:1px;background:#dddddd;">&nbsp;</div>
            </td>
          </tr>
          <tr>
            <td align="center" style="padding:22px 25px 32px;font-size:13px;line-height:1.6;color:#444444;">
              <p style="margin:0 0 10px;">You’re receiving this because this address was subscribed to IDmeta status updates. If you didn’t sign up, <a href="${unsubscribeUrl}" style="color:#0369a1;">unsubscribe here</a> and you won’t hear from us again.</p>
              <p style="margin:0;">© ${new Date().getFullYear()} IDmeta Pty Ltd. All rights reserved.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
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