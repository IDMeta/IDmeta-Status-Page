import { createClient } from "@supabase/supabase-js";
import { SOURCES } from "./_lib/status.js";
import { sendSubscriberEmails, statusEmailHtml } from "./_lib/email.js";
import { isAdmin } from "./_lib/admin.js";

const TIMEOUT_MS = 100_000; // how long to wait for an answer (NBI is slow)
const RETRY_AFTER_MS = 10_000; // pause before trying a failed source again

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function runCheck(source) {

    if (Object.values(source.testInput).some((value) => value === undefined || value === null)) {
        return { skipped: true, reason: "missing test input" };
    }

    try {
        const response = await fetch(process.env.IDMETA_API_URL.replace(/\/$/, "") + source.endpoint, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${process.env.IDMETA_API_TOKEN}`,
                Accept: "application/json",
                "Content-Type": "application/json",
            },
            body: JSON.stringify(source.testInput),
            signal: AbortSignal.timeout(TIMEOUT_MS),
        });

        const json = await response.json().catch(() => ({}));

        // Some sources can only answer our fake input with a known error. That still proves they're up.
        // transactionId is empty when the API rejected the input itself, without asking the source.
        const expectedError = Boolean(source.expectedError && json.transactionId && json.errors?.[source.expectedError]);

        return {
            success: json.success === true || expectedError,
            httpStatus: response.status,
            errorCode: json.code ?? null,
        };
    } catch (error) {
        return { success: false, httpStatus: null, errorCode: null, reason: error.name };
    }
}

function classify(check) {
    if (check.skipped) return { ...check, result: "skipped" };
    if (check.success) return { ...check, result: "ok" };

    if ([401, 402, 403].includes(check.httpStatus)) {
        return { ...check, result: "skipped", reason: "monitor account rejected" };
    }

    // 404 = this API doesn't have the endpoint (yet), 429 = we called too often. Neither says anything about the source.
    if ([404, 429].includes(check.httpStatus)) {
        return { ...check, result: "skipped", reason: `API answered ${check.httpStatus}` };
    }

    if (check.errorCode === "VALIDATION_FAILED") {
        return { ...check, result: "skipped", reason: "test input failed validation" };
    }

    if (check.httpStatus >= 400 && check.httpStatus < 500 && check.errorCode === null) {
        return { ...check, result: "ok" };
    }
    return { ...check, result: "failed" };
}

async function checkAll() {
    const autoSources = SOURCES.filter((source) => source.auto); // the others are updated by an admin

    // All at the same time, so the whole run takes as long as the slowest source, not all of them added up
    let results = await Promise.all(autoSources.map(async (source) => ({ source, ...classify(await runCheck(source)) })));

    if (results.some((r) => r.result === "failed")) {
        await sleep(RETRY_AFTER_MS);
        results = await Promise.all(
            results.map(async (r) => (r.result === "failed" ? { source: r.source, ...classify(await runCheck(r.source)) } : r))
        );
    }

    return results;
}

/** Emails every subscriber once per source that changed this run (UTC times). */
async function notifySubscribers(supabase, changes) {
    if (changes.length === 0) return; // nothing changed: no emails, no subscriber read

    const { data: subscribers, error } = await supabase.from("subscribers").select("email, token");
    if (error) {
        console.error("[check] read subscribers failed", error.message);
        return;
    }

    for (const row of changes) {
        const down = row.status === "outage";
        const time = row.since.slice(11, 16); // "2026-12-24T09:10:55.123Z" → "09:10"

        const subject = down ? `[Outage] ${row.name} unavailable` : `[Recovered] ${row.name} recovered`;
        const body = down
            ? `${row.name} is currently unavailable (since ${time} UTC). Verification requests for it may fail until it recovers. We will email you again when it is back.`
            : `${row.name} is working normally again (since ${time} UTC).`;

        const buildHtml = (unsubscribeUrl) =>
            statusEmailHtml({
                intro: down ? "Service disruption" : "Service restored",
                title: down ? `${row.name} is unavailable` : `${row.name} has recovered`,
                message: body,
                unsubscribeUrl,
            });

        const sent = await sendSubscriberEmails(subscribers, subject, body, buildHtml);
        if (!sent) console.error(`[check] subscriber emails for ${row.plan} not fully sent`);
    }
}

/** Writes each result to Supabase `components`, which the status page reads. */
async function save(results) {
    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false },
    });

    const { data: previous, error: readError } = await supabase.from("components").select("plan, status, since");
    if (readError) throw new Error(`Supabase read failed: ${readError.message}`);

    const before = Object.fromEntries(previous.map((row) => [row.plan, row]));
    const now = new Date().toISOString();

    // Incidents created by an admin (they have a message) stay open until an admin resolves them
    const { data: held, error: heldError } = await supabase
        .from("incidents")
        .select("plan")
        .is("resolved_at", null)
        .not("message", "is", null);
    if (heldError) throw new Error(`Supabase read failed: ${heldError.message}`);
    const heldPlans = new Set(held.map((incident) => incident.plan));

    const rows = results
        .filter((r) => r.result !== "skipped") // skipped = we learned nothing, leave the row alone
        .filter((r) => !heldPlans.has(r.source.plan)) // an admin is handling this one
        .map((r) => {
            const status = r.result === "ok" ? "operational" : "outage";
            const old = before[r.source.plan];
            const changed = old?.status !== status;

            return {
                plan: r.source.plan,
                group_name: r.source.group,
                name: r.source.name,
                status,
                since: changed || !old?.since ? now : old.since, // only moves when the status changes
                last_checked_at: now,
                sort: SOURCES.indexOf(r.source),
            };
        });

    const { error: writeError } = await supabase.from("components").upsert(rows, { onConflict: "plan" });
    if (writeError) throw new Error(`Supabase write failed: ${writeError.message}`);

    // Manual sources (ID, AU): save their row without calling their endpoint. An existing status is kept.
    const manualRows = SOURCES.filter((source) => !source.auto).map((source) => {
        const old = before[source.plan];

        return {
            plan: source.plan,
            group_name: source.group,
            name: source.name,
            status: old?.status ?? "operational",
            since: old?.since ?? now,
            sort: SOURCES.indexOf(source),
        };
    });

    const { error: manualError } = await supabase.from("components").upsert(manualRows, { onConflict: "plan" });
    if (manualError) console.error("[check] save manual sources failed", manualError.message);

    // Sources whose status flipped this run (a brand-new source counts as previously operational)
    const changes = rows.filter((row) => (before[row.plan]?.status ?? "operational") !== row.status);

    for (const row of changes) {
        if (row.status === "outage") {
            // Went down: open an incident (shows in Incident History)
            const { error } = await supabase
                .from("incidents")
                .insert({ plan: row.plan, name: row.name, started_at: now });
            if (error) console.error(`[check] open incident ${row.plan} failed`, error.message);
        } else {
            // Recovered: close this source's open incident
            const { error } = await supabase
                .from("incidents")
                .update({ resolved_at: now })
                .eq("plan", row.plan)
                .is("resolved_at", null);
            if (error) console.error(`[check] resolve incident ${row.plan} failed`, error.message);
        }
    }

    await notifySubscribers(supabase, changes);

    return changes;
}

/** Who may start a check: Vercel's scheduler (it sends CRON_SECRET) or an admin (the Run Scheduler button). */
async function isAllowed(request) {
    if (process.env.CRON_SECRET && request.headers.get("authorization") === `Bearer ${process.env.CRON_SECRET}`) return true;

    const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
        auth: { persistSession: false },
    });
    return isAdmin(supabase, request);
}

export async function POST(request) {
    if (!(await isAllowed(request))) {
        return new Response("Unauthorized", { status: 401 });
    }

    const shouldSave =
        process.env.VERCEL_ENV === "production" && new URL(request.url).searchParams.get("save") !== "0";
    const results = await checkAll();

    try {
        if (shouldSave) await save(results);
    } catch (error) {
        return Response.json({ saved: false, error: error.message }, { status: 500 });
    }

    return Response.json({
        checkedAt: new Date().toISOString(),
        saved: shouldSave,
        results: results.map((r) => ({
            source: r.source.code,
            name: r.source.name,
            status: r.result === "ok" ? "operational" : r.result === "failed" ? "outage" : "skipped",
            httpStatus: r.httpStatus ?? null,
            errorCode: r.errorCode ?? null,
            reason: r.reason ?? null,
        })),
    });
}