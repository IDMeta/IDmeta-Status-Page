import { useEffect, useState } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, RotateCw, Shield } from "lucide-react";
import background from "@/assets/login-background.webp";
import logo from "@/assets/idmeta-logo-stacked.png";
import { supabase } from "@/lib/supabase";

// Same look as the IDmeta portal's login page (IDmeta-Frontend/src/pages/auth/Login.jsx)
const input =
  "h-10 w-full rounded-md border border-slate-500 bg-white/75 px-10 text-sm text-gray-900 shadow-sm outline-none transition placeholder:text-gray-600 focus:border-blue-500 focus:ring-1 focus:ring-blue-500";
const fieldIcon = "pointer-events-none absolute left-3 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-gray-600";
const button =
  "flex h-10 w-full items-center justify-center gap-2 rounded-md text-sm font-medium shadow-md transition hover:shadow-lg";

/** Stands in front of the admin page: shows the login form until an admin has signed in. */
export default function AdminLogin({ children }) {
  const [user, setUser] = useState(undefined); // undefined = still checking, null = signed out
  const [access, setAccess] = useState("checking"); // "checking" | "allowed" | "denied" | "error"

  // Runs on page load, sign in and sign out
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  // Signed in: is this person in the `admins` table?
  const userId = user?.id;
  useEffect(() => {
    setAccess("checking");
    if (!userId) return;

    let ignore = false; // true if the user changed before the answer came back
    supabase
      .from("admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!ignore) setAccess(error ? "error" : data ? "allowed" : "denied");
      });
    return () => {
      ignore = true;
    };
  }, [userId]);

  if (user === null) return <LoginForm />;
  if (user && access === "allowed") return children;

  if (user && access !== "checking") {
    return (
      <Card
        title={access === "denied" ? "No admin access" : "Something went wrong"}
        subtitle={
          access === "denied"
            ? `${user.email} is not an admin.`
            : "Couldn’t check your access. Refresh the page to try again."
        }
      >
        <button
          type="button"
          onClick={() => supabase.auth.signOut()}
          className={`${button} border border-gray-300 bg-white text-gray-800 hover:bg-gray-50`}
        >
          Sign out
        </button>
      </Card>
    );
  }

  return <p className="py-20 text-center text-sm text-zinc-500">Loading…</p>;
}

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page
    setSaving(true);
    setError("");

    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });

    // On success, AdminLogin notices the sign-in by itself and replaces this form
    if (error) {
      setError(error.code === "invalid_credentials" ? "Wrong email or password." : "Couldn’t sign in. Please try again.");
      setSaving(false);
    }
  }

  return (
    <Card title="Sign in to your account" subtitle="Enter your credentials to access the status admin">
      {error && (
        <p role="alert" className="flex items-center gap-3 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="relative">
          <Mail className={fieldIcon} aria-hidden="true" />
          <input
            id="l-email"
            type="email"
            aria-label="Email"
            placeholder="name@example.com"
            required
            autoComplete="username"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={input}
          />
        </div>

        <div className="relative">
          <Lock className={fieldIcon} aria-hidden="true" />
          <input
            id="l-password"
            type={showPassword ? "text" : "password"}
            aria-label="Password"
            placeholder="••••••••"
            required
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className={input}
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-gray-600 hover:text-gray-800"
          >
            {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
          </button>
        </div>

        <button type="submit" disabled={saving} className={`${button} bg-primary text-white hover:bg-primary-darker disabled:opacity-70`}>
          {saving ? (
            <>
              <RotateCw className="h-4 w-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            <>
              Sign In
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </>
          )}
        </button>
      </form>
    </Card>
  );
}

/** The large see-through panel over the background, with the logo and title on top. */
function Card({ title, subtitle, children }) {
  return (
    <main
      className="flex min-h-screen items-center justify-center bg-cover bg-center"
      style={{ backgroundImage: `url(${background})` }}
    >
      <section className="flex min-h-screen w-full items-center justify-center bg-white/50 p-8 backdrop-blur-sm md:min-h-[680px] md:max-w-7xl md:p-12 md:shadow-2xl">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <img src={logo} alt="IDmeta" className="mx-auto h-16 w-auto" />
            <h1 className="mt-6 text-[28px] font-bold leading-9 text-gray-800 md:text-3xl">{title}</h1>
            <p className="mt-2 text-sm text-gray-800 [overflow-wrap:anywhere]">{subtitle}</p>
          </div>

          {children}

          <div className="space-y-8 text-center">
            <a href="/" className="text-sm text-primary underline underline-offset-4">View status page</a>
            <p className="flex items-center justify-center gap-2 text-xs text-gray-800">
              <Shield className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
              Protected by industry-leading security protocols
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
