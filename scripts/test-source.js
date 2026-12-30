// Tests ONE source against the real API. Saves nothing and emails nobody.
// Usage: node --env-file=.env.local scripts/test-source.js NDRP
import { SOURCES } from "../api/_lib/status.js";

const source = SOURCES.find((s) => s.code === process.argv[2]);

if (!source) {
  console.log("Pick one of:", SOURCES.map((s) => s.code).join(", "));
  process.exit(1);
}

const startedAt = Date.now();
const response = await fetch(process.env.IDMETA_API_URL.replace(/\/$/, "") + source.endpoint, {
  method: "POST",
  headers: {
    Authorization: `Bearer ${process.env.IDMETA_API_TOKEN}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  },
  body: JSON.stringify(source.testInput),
  signal: AbortSignal.timeout(100_000), // same wait as api/check.js,
});

console.log(source.code, "HTTP", response.status, `${(Date.now() - startedAt) / 1000}s`);
console.log(await response.text());
