import { createClient } from "@supabase/supabase-js";

// Tokens are UUIDs, e.g. f8e4400e-60b5-486e-b4b8-4bae4ccb705a
const TOKEN_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Status page "Unsubscribe" button: removes the subscriber whose token is in their email link. */
export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const token = String(body.token ?? "");

  if (!TOKEN_PATTERN.test(token)) {
    return Response.json({ message: "This unsubscribe link is not valid." }, { status: 400 });
  }

  const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  const { error } = await supabase.from("subscribers").delete().eq("token", token);

  if (error) {
    console.error("[unsubscribe] Supabase delete failed", error.message);
    return Response.json({ message: "Could not unsubscribe right now. Please try again." }, { status: 503 });
  }

  // Same answer even if the token was already removed, so clicking twice is fine
  return Response.json({ unsubscribed: true });
}
