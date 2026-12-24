import { createClient } from "@supabase/supabase-js";
import { GROUP, SOURCES } from "./_lib/status.js";

const TIMEOUT_MS = 45_000;    
const RETRY_AFTER_MS = 10_000;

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

        return { success: json.success === true, httpStatus: response.status, errorCode: json.code ?? null };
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

    if (check.errorCode === "VALIDATION_FAILED") {
        return { ...check, result: "skipped", reason: "test input failed validation" };
    }

    if (check.httpStatus >= 400 && check.httpStatus < 500 && check.errorCode === null) {
        return { ...check, result: "ok" };
    }
    return { ...check, result: "failed" };
}

async function checkAll() {
    // All 7 at the same time, so the whole run takes ~1 minute, not ~7
    let results = await Promise.all(SOURCES.map(async (source) => ({ source, ...classify(await runCheck(source)) })));

    if (results.some((r) => r.result === "failed")) {
        await sleep(RETRY_AFTER_MS);
        results = await Promise.all(
            results.map(async (r) => (r.result === "failed" ? { source: r.source, ...classify(await runCheck(r.source)) } : r))
        );
    }

    return results;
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

    const rows = results
        .filter((r) => r.result !== "skipped") // skipped = we learned nothing, leave the row alone
        .map((r) => {
            const status = r.result === "ok" ? "operational" : "outage";
            const old = before[r.source.plan];
            const changed = old?.status !== status;

            return {
                plan: r.source.plan,
                group_name: GROUP,
                name: r.source.name,
                status,
                since: changed || !old?.since ? now : old.since, // only moves when the status changes
                last_checked_at: now,
                sort: SOURCES.indexOf(r.source),
            };
        });

    const { error: writeError } = await supabase.from("components").upsert(rows, { onConflict: "plan" });
    if (writeError) throw new Error(`Supabase write failed: ${writeError.message}`);
}

export async function POST(request) {
    if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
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
            status: r.result === "ok" ? "operational" : r.result === "failed" ? "outage" : "skipped",
            httpStatus: r.httpStatus ?? null,
            errorCode: r.errorCode ?? null,
            reason: r.reason ?? null,
        })),
    });
}