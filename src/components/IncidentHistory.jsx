import { useEffect, useState } from "react";
import { fetchIncidents } from "@/services/statusService";
import { format } from "date-fns";

const DAYS = 7;

// "2026-12-22": used to match an event to a day (in Philippine time)
// "2026-12-22": used to match an event to a day
function dayKey(date) {
    return format(new Date(date), "yyyy-MM-dd");
}

// "22 December 2026"
function dayLabel(date) {
    return format(new Date(date), "dd MMMM yyyy");
}

// "11:09 AM GMT+8"
function timeLabel(iso) {
    return format(new Date(iso), "h:mm a O");
}

// "45 min" or "2 hr 5 min"
function duration(startIso, endIso) {
    const minutes = Math.round((new Date(endIso) - new Date(startIso)) / 60000);
    return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr ${minutes % 60} min`;
}

// [today, yesterday, ... 6 days ago]
function lastDays(count) {
    return Array.from({ length: count }, (_, i) => new Date(Date.now() - i * 24 * 60 * 60 * 1000));
}

// One incident → an "outage" event, plus a "resolved" event if it recovered. Newest first.
function toEvents(incidents) {
    const events = [];

    incidents.forEach((incident) => {
        events.push({
            id: `${incident.id}-outage`,
            incidentId: incident.id,
            type: "outage",
            name: incident.name,
            time: incident.started_at,
            ongoing: !incident.resolved_at,
            message: incident.message,
        });

        if (incident.resolved_at) {
            events.push({
                id: `${incident.id}-resolved`,
                incidentId: incident.id,
                type: "resolved",
                name: incident.name,
                time: incident.resolved_at,
                ongoing: false,
                message: incident.resolved_message,
                lasted: duration(incident.started_at, incident.resolved_at),
            });
        }
    });

    return events.sort((a, b) => new Date(b.time) - new Date(a.time));
}

// One day's events → one block per outage: { id, name, ongoing, events: [newest first] }
function groupByIncident(events) {
    const groups = new Map();

    events.forEach((event) => {
        const group = groups.get(event.incidentId) ?? {
            id: event.incidentId,
            name: event.name,
            ongoing: event.ongoing,
            events: [],
        };
        group.events.push(event);
        groups.set(event.incidentId, group);
    });

    return [...groups.values()];
}

// The sentence after "Resolved –" / "Outage –"
function eventMessage(event) {
    if (event.message) return event.message; // written by an admin

    return event.type === "resolved"
        ? `${event.name} has been working normally again. The outage lasted ${event.lasted}.`
        : `${event.name} requests through IDmeta are not completing. Verifications may return "Government site down". This page updates automatically when it recovers.`;
}

export default function IncidentHistory() {
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        fetchIncidents()
            .then((data) => setIncidents(data.incidents))
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return <p className="py-10 text-center text-sm text-ink-muted">Loading incidents…</p>;
    }

    if (error) {
        return <p className="py-10 text-center text-sm text-bad">Couldn’t load incident history right now.</p>;
    }

        const events = toEvents(incidents);

    return (
        <div className="flex flex-col gap-5">
            {lastDays(DAYS).map((day) => {
                const key = dayKey(day);
                const dayIncidents = groupByIncident(events.filter((event) => dayKey(event.time) === key));

                return (
                    <section key={key} className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
                        <h2 className="border-b border-line px-6 py-4 font-semibold text-primary-darker">{dayLabel(day)}</h2>

                        {dayIncidents.length === 0 ? (
                            <p className="px-6 py-4 text-sm text-ink-muted">No incidents reported.</p>
                        ) : (
                            <div className="divide-y divide-line-soft">
                                {dayIncidents.map((incident) => (
                                    <article key={incident.id} className="px-6 py-5">
                                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                                            <h3 className={`text-lg font-semibold leading-snug ${incident.ongoing ? "text-bad" : "text-ok"}`}>
                                                {incident.ongoing ? `${incident.name} unavailable` : `${incident.name} incident resolved`}
                                            </h3>

                                            {incident.ongoing ? (
                                                <span className="rounded-full border border-bad-line bg-bad-soft px-2.5 py-1 text-[13px] font-semibold text-bad">
                                                    Ongoing
                                                </span>
                                            ) : (
                                                <span className="rounded-full border border-ok-line bg-ok-soft px-2.5 py-1 text-[13px] font-medium text-ok">
                                                    Resolved
                                                </span>
                                            )}
                                        </div>

                                        <ol className="mt-3 flex flex-col gap-4">
                                            {incident.events.map((event) => (
                                                <li key={event.id}>
                                                    <p className="text-[15px] leading-relaxed text-ink">
                                                        <span className={event.type === "resolved" ? "font-semibold text-ok" : "font-semibold text-bad"}>
                                                            {event.type === "resolved" ? "Resolved" : "Outage"}
                                                        </span>
                                                        {" – "}
                                                        {eventMessage(event)}
                                                    </p>
                                                    <p className="mt-0.5 text-[13px] text-ink-subtle">{timeLabel(event.time)}</p>
                                                </li>
                                            ))}
                                        </ol>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>
                );
            })}
        </div>
    );
}