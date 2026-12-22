import { useEffect, useState } from "react";
import { fetchStatus } from "@/services/statusService";

// Older than this = the checker may have stopped (same 90 min as the API's stale_after_minutes)
const STALE_AFTER_MS = 90 * 60 * 1000;

// "10:00 AM", always in Philippine time, whatever the visitor's own timezone
function phtTime(iso) {
  return new Date(iso).toLocaleTimeString("en-US", { timeZone: "Asia/Manila", hour: "2-digit", minute: "2-digit" });
}

// "just now", "12 min ago", "2 hr ago", "3 days ago"
function ago(iso) {
  const minutes = Math.floor((Date.now() - new Date(iso)) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} hr ago`;
  const days = Math.floor(minutes / 1440);
  return `${days} ${days === 1 ? "day" : "days"} ago`;
}

export default function VerificationStatus() {
  const [verifications, setVerifications] = useState([]);
  const [lastCheckedAt, setLastCheckedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchStatus()
      .then((data) => {
        setVerifications(data.components);
        setLastCheckedAt(data.lastCheckedAt);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <p className="py-10 text-center text-sm text-ink-muted">Loading status…</p>;
  }

  if (error) {
    return <p className="py-10 text-center text-sm text-bad">Couldn’t load the status right now.</p>;
  }

  const stale = lastCheckedAt && Date.now() - new Date(lastCheckedAt) > STALE_AFTER_MS;

  return (
    <div className="flex flex-col gap-3">
      {lastCheckedAt ? (
        <p className={`self-end px-1 text-right text-[13px] ${stale ? "font-medium text-bad" : "text-ink-subtle"}`}>
          Last checked <span className='font-mono'>{phtTime(lastCheckedAt)} PHT</span>
          {" · "}
          {ago(lastCheckedAt)}
          {stale && " · Checks may be delayed"}
        </p>
      ) : (
        <p className="self-end px-1 text-right text-[13px] text-ink-subtle">Not checked yet</p>
      )}

      <section className="rounded-2xl border border-line bg-surface shadow-card">
        <h2 className="border-b border-line-soft px-5 py-4 font-semibold text-primary-darker">
          Philippine government sources
        </h2>

        <ul>
          {verifications.map((v) => (
            <li key={v.plan} className="flex items-center gap-4 border-t border-line-soft px-5 py-4 first:border-t-0">
              <div className="flex-1">
                <p className="font-medium text-ink">{v.name}</p>
              </div>

              {v.status === "operational" && (
                <span className="rounded-full border border-ok-line bg-ok-soft px-2.5 py-1 text-[13px] font-medium text-ok">
                  Operational
                </span>
              )}
              {v.status === "outage" && (
                <span className="rounded-full border border-bad-line bg-bad-soft px-2.5 py-1 text-[13px] font-semibold text-bad">
                  Outage
                </span>
              )}
              {v.status === "unknown" && (
                <span className="rounded-full border border-stale-line bg-stale-soft px-2.5 py-1 text-[13px] font-medium text-stale">
                  Not checked yet
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}