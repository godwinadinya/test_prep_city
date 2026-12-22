// Loads the 64 syllabus topics through the admin API. One file, no topics.json needed.
// Usage (PowerShell):  $env:TPC_ID="admin email"; $env:TPC_PASSWORD="password"; node seed-topics.mjs          (dry run)
//                      same two lines, then: node seed-topics.mjs --go                                        (really create)
// Optional: $env:TPC_API="https://api.testprepcity.com"

const API = (process.env.TPC_API || "https://api.testprepcity.com").replace(/\/$/, "");
const GO = process.argv.includes("--go");

// Logs in itself, so there is no token to copy. Set TPC_ID and TPC_PASSWORD in your terminal.
let TOKEN = "";
async function login() {
  const id = process.env.TPC_ID, pw = process.env.TPC_PASSWORD;
  if (!id || !pw) { console.error("Set TPC_ID and TPC_PASSWORD (the super admin login) first."); process.exit(1); }
  const res = await fetch(API + "/api/v1/auth/login/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: id, password: pw }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body?.access) { console.error("Login failed:", res.status, JSON.stringify(body)); process.exit(1); }
  TOKEN = body.access;
  console.log("Logged in.");
}
await login();

const RAW = [
  ["english", "English Language", ["Comprehension", "Lexis and Structure", "Synonyms and Antonyms", "Sentence Interpretation", "Oral Forms", "Concord", "Register and Idioms", "Summary Writing"]],
  ["mathematics", "Mathematics", ["Number and Numeration", "Indices and Logarithms", "Algebraic Equations", "Sequences and Series", "Geometry and Mensuration", "Trigonometry", "Calculus", "Statistics and Probability"]],
  ["physics", "Physics", ["Measurements and Units", "Motion", "Work, Energy and Power", "Heat Energy", "Waves and Sound", "Light and Optics", "Electricity and Magnetism", "Modern Physics"]],
  ["chemistry", "Chemistry", ["Separation Techniques", "Atomic Structure", "Chemical Bonding", "Mole Concept", "Acids, Bases and Salts", "Redox and Electrolysis", "Rates and Equilibrium", "Organic Chemistry"]],
  ["biology", "Biology", ["Cell Biology", "Nutrition", "Transport Systems", "Respiration and Excretion", "Reproduction", "Genetics and Variation", "Ecology", "Microorganisms and Disease"]],
  ["economics", "Economics", ["Basic Economic Problems", "Demand and Supply", "Theory of Production", "Market Structures", "National Income", "Money and Inflation", "Public Finance", "International Trade"]],
  ["commerce", "Commerce", ["Nature of Commerce", "Trade and Middlemen", "Business Units", "Finance and Banking", "Insurance", "Transport and Warehousing", "Marketing and Advertising", "Business Documents"]],
  ["government", "Government", ["Basic Concepts of Government", "Political Ideologies", "Arms of Government", "Constitutions", "Electoral Systems", "Political Parties", "Nigerian Constitutional Development", "International Organisations"]]
];
const seed = RAW.map(([code, name, titles]) => ({
  subject_code: code,
  subject_name: name,
  topics: titles.map((title, i) => ({ title, syllabus_ref: `${code.slice(0, 3).toUpperCase()}-${String(i + 1).padStart(2, "0")}`, sort_order: i + 1, is_active: true })),
}));

async function call(path, init = {}) {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json", ...(init.headers || {}) },
  });
  const text = await res.text();
  let body; try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!res.ok) throw new Error(`${init.method || "GET"} ${path} -> ${res.status} ${JSON.stringify(body)}`);
  return body;
}

async function all(path) {
  const rows = [];
  let url = path + (path.includes("?") ? "&" : "?") + "page_size=200";
  while (url) {
    const page = await call(url.replace(API, ""));
    rows.push(...page.results);
    url = page.next ? page.next.replace(API, "") : null;
  }
  return rows;
}

const norm = (s) => s.toLowerCase().replace(/\s+language$/, "").trim();

const subjects = await all("/api/v1/admin/subjects/");
const topics = await all("/api/v1/admin/topics/");
console.log(`Server has ${subjects.length} subjects and ${topics.length} topics.`);

let made = 0, skipped = 0, missing = 0;
for (const s of seed) {
  const match = subjects.find((x) => x.code === s.subject_code) || subjects.find((x) => norm(x.name) === norm(s.subject_name));
  if (!match) { console.log(`✗ No subject on the server for "${s.subject_name}" - skipped its topics.`); missing += s.topics.length; continue; }
  for (const t of s.topics) {
    const exists = topics.some((x) => x.subject === match.id && (x.syllabus_ref === t.syllabus_ref || x.title.toLowerCase() === t.title.toLowerCase()));
    if (exists) { skipped++; continue; }
    if (!GO) { console.log(`would create: ${match.name} / ${t.syllabus_ref} ${t.title}`); made++; continue; }
    await call("/api/v1/admin/topics/", { method: "POST", body: JSON.stringify({ ...t, subject: match.id }) });
    console.log(`created: ${match.name} / ${t.syllabus_ref} ${t.title}`);
    made++;
  }
}
console.log(`\n${GO ? "Created" : "Would create"} ${made}, already there ${skipped}, no matching subject ${missing}.`);
if (!GO) console.log("Dry run only. Add --go to create them.");
