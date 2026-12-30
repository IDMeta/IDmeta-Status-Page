/** True only if the request comes from a signed-in user who is in the `admins` table. */
export async function isAdmin(supabase, request) {
  const token = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "");
  if (!token) return false;

  const { data, error } = await supabase.auth.getUser(token); // Supabase checks the token is real
  if (error || !data.user) return false;

  const { data: admin } = await supabase.from("admins").select("user_id").eq("user_id", data.user.id).maybeSingle();
  return Boolean(admin);
}
