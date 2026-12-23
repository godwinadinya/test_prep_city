// Logs in as a student (from env vars) and prints the home-page API responses.
// Run:  $env:TPC_ID="<student email or phone>"; $env:TPC_PASSWORD="<password>"; node student-probe.mjs
const API = process.env.TPC_API || "https://api.testprepcity.com";
const ID = process.env.TPC_ID;
const PW = process.env.TPC_PASSWORD;
if (!ID || !PW) {
  console.error("Set TPC_ID and TPC_PASSWORD first.");
  process.exit(1);
}

const HIDE = /token|access|refresh|email|phone|password|name/i;
const clean = (v, key = "") => {
  if (Array.isArray(v)) return v.map((x) => clean(x, key));
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, clean(x, k)]));
  return HIDE.test(key) && typeof v === "string" ? "…hidden…" : v;
};

async function call(path, init = {}, token) {
  const res = await fetch(API + path, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  let body;
  try { body = text ? JSON.parse(text) : null; } catch { body = text.slice(0, 200); }
  return { status: res.status, body };
}

const login = await call("/api/v1/auth/login/", { method: "POST", body: JSON.stringify({ identifier: ID, password: PW }) });
if (login.status !== 200 || !login.body?.access) {
  console.error("Login failed:", login.status, JSON.stringify(clean(login.body)));
  process.exit(1);
}
console.log("Logged in.\n");
const token = login.body.access;

const routes = [
  "/api/v1/me/",
  "/api/v1/students/profile/",
  "/api/v1/students/subjects/",
  "/api/v1/gamification/me/",
  "/api/v1/planner/today/",
  "/api/v1/analytics/overview/",
  "/api/v1/leaderboards/?board=xp&scope=global&period=weekly",
];

for (const r of routes) {
  const out = await call(r, {}, token);
  console.log(`=== GET ${r}  ->  ${out.status}`);
  console.log(JSON.stringify(clean(out.body), null, 2), "\n");
}