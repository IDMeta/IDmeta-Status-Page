const PAGE_URL = (process.env.STATUS_PAGE_URL ?? "").replace(/\/$/, "");

/** Sends one request to Resend. Returns true if Resend accepted it. */
async function callResend(path, payload) {
  try {
    const response = await fetch(`https://api.resend.com${path}`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      console.error(`[email] Resend rejected ${path}`, response.status, await response.text());
      return false;
    }

    return true;
  } catch (error) {
    // Any error lands here (network, timeout, or a bug in buildHtml), so print the message too
    console.error(`[email] Email not sent (${path})`, error.name, error.message);
    return false;
  }
}

/** One subscriber's email: plain text + designed HTML + their own unsubscribe link. */
function subscriberMessage(subscriber, subject, body, buildHtml) {
  const unsubscribeUrl = `${PAGE_URL}/?unsubscribe=${subscriber.token}`;

  return {
    from: process.env.EMAIL_FROM,
    to: [subscriber.email],
    subject,
    text: `${body}\n\nStatus page: ${PAGE_URL}\nUnsubscribe: ${unsubscribeUrl}`,
    html: buildHtml(unsubscribeUrl),
    headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
  };
}

/** Welcome email: one subscriber. */
export async function sendSubscriberEmail(subscriber, subject, body, buildHtml) {
  return callResend("/emails", subscriberMessage(subscriber, subject, body, buildHtml));
}

/** Outage/recovery email: every subscriber, 100 per request (Resend's batch limit). True if all batches were accepted. */
export async function sendSubscriberEmails(subscribers, subject, body, buildHtml) {
  let allSent = true;

  for (let i = 0; i < subscribers.length; i += 100) {
    const batch = subscribers.slice(i, i + 100).map((s) => subscriberMessage(s, subject, body, buildHtml));
    const sent = await callResend("/emails/batch", batch);
    allSent = allSent && sent;
  }

  return allSent;
}

/** Shared layout for every subscriber email. Tables + inline styles, because Gmail/Outlook ignore modern CSS. */
export function statusEmailHtml({ intro, title, message, unsubscribeUrl }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${intro} ${title}</title>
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
              <p style="margin:0 0 10px;font-size:18px;font-weight:500;">${intro}</p>
              <p style="margin:0 0 18px;font-size:28px;font-weight:700;color:#000000;">${title}</p>
              <p style="margin:0 0 26px;font-size:15px;line-height:1.6;">${message}</p>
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
              <p style="margin:0 0 10px;">You’re receiving this because this address was subscribed to IDmeta status updates. If you no longer want these emails, <a href="${unsubscribeUrl}" style="color:#0369a1;">unsubscribe here</a>.</p>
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