const PAGE_URL = (process.env.STATUS_PAGE_URL ?? "").replace(/\/$/, "");

export async function sendSubscriberEmail(subscriber, subject, body, buildHtml) {
  const unsubscribeUrl = `${PAGE_URL}/?unsubscribe=${subscriber.token}`;

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [subscriber.email],
        subject,
        text: `${body}\n\nStatus page: ${PAGE_URL}\nUnsubscribe: ${unsubscribeUrl}`,
        html: buildHtml(unsubscribeUrl),
        headers: { "List-Unsubscribe": `<${unsubscribeUrl}>` },
      }),
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      console.error("[email] Resend rejected the email", response.status, await response.text());
      return false;
    }

    return true;
  } catch (error) {
    // Any error lands here (network, timeout, or a bug in buildHtml), so print the message too
    console.error("[email] Email not sent", error.name, error.message);
    return false;
  }
}