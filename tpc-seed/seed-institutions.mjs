// Loads institutions, courses and each course's required subjects through the admin API.
// One file, nothing else needed. Run from this folder (PowerShell):
//   $env:TPC_ID="admin email"; $env:TPC_PASSWORD="password"
//   node seed-institutions.mjs          (dry run, creates nothing)
//   node seed-institutions.mjs --go     (really creates)
// Optional: $env:TPC_API="https://api.testprepcity.com"
// Safe to re-run: it reads what already exists once and only creates what is missing.

const API = (process.env.TPC_API || "https://api.testprepcity.com").replace(/\/$/, "");
const GO = process.argv.includes("--go");
const CONCURRENCY = 4;

const DATA = {
"institutions":[
{
"name":"Ahmadu Bello University, Zaria",
"short_name":"ABU"
},
{
"name":"Bayero University, Kano",
"short_name":"BUK"
},
{
"name":"University of Maiduguri",
"short_name":"UNIMAID"
},
{
"name":"Usmanu Danfodiyo University, Sokoto",
"short_name":"UDUS"
},
{
"name":"University of Abuja",
"short_name":"UNIABUJA"
},
{
"name":"University of Ilorin",
"short_name":"UNILORIN"
},
{
"name":"University of Jos",
"short_name":"UNIJOS"
},
{
"name":"Federal University of Technology, Minna",
"short_name":"FUTMINNA"
},
{
"name":"Federal University of Technology, Akure",
"short_name":"FUTA"
},
{
"name":"Federal University of Technology, Owerri",
"short_name":"FUTO"
},
{
"name":"Federal University Oye-Ekiti",
"short_name":"FUOYE"
},
{
"name":"Federal University Lokoja",
"short_name":"FULOKOJA"
},
{
"name":"Federal University Lafia",
"short_name":"FULAFIA"
},
{
"name":"Federal University Dutse",
"short_name":"FUD"
},
{
"name":"Federal University Kashere",
"short_name":"FUKASHERE"
},
{
"name":"Federal University Dutsin-Ma",
"short_name":"FUDMA"
},
{
"name":"Federal University Gashua",
"short_name":"FUGASHUA"
},
{
"name":"Federal University Gusau",
"short_name":"FUGUSAU"
},
{
"name":"Federal University Birnin Kebbi",
"short_name":"FUBK"
},
{
"name":"Federal University Wukari",
"short_name":"FUWUKARI"
},
{
"name":"Federal University Otuoke",
"short_name":"FUOTUOKE"
},
{
"name":"Alex Ekwueme Federal University, Ndufu-Alike",
"short_name":"AE-FUNAI"
},
{
"name":"Federal University of Agriculture, Abeokuta",
"short_name":"FUNAAB"
},
{
"name":"Federal University of Agriculture, Makurdi",
"short_name":"FUAM"
},
{
"name":"Michael Okpara University of Agriculture, Umudike",
"short_name":"MOUAU"
},
{
"name":"Federal University of Petroleum Resources, Effurun",
"short_name":"FUPRE"
},
{
"name":"Federal University of Health Sciences, Otukpo",
"short_name":"FUHSO"
},
{
"name":"University of Ibadan",
"short_name":"UI"
},
{
"name":"University of Lagos",
"short_name":"UNILAG"
},
{
"name":"Obafemi Awolowo University, Ile-Ife",
"short_name":"OAU"
},
{
"name":"University of Nigeria, Nsukka",
"short_name":"UNN"
},
{
"name":"University of Benin",
"short_name":"UNIBEN"
},
{
"name":"University of Port Harcourt",
"short_name":"UNIPORT"
},
{
"name":"University of Calabar",
"short_name":"UNICAL"
},
{
"name":"University of Uyo",
"short_name":"UNIUYO"
},
{
"name":"Nnamdi Azikiwe University, Awka",
"short_name":"UNIZIK"
},
{
"name":"Nigerian Defence Academy, Kaduna",
"short_name":"NDA"
},
{
"name":"National Open University of Nigeria",
"short_name":"NOUN"
},
{
"name":"Lagos State University",
"short_name":"LASU"
},
{
"name":"Lagos State University of Science and Technology",
"short_name":"LASUSTECH"
},
{
"name":"Olabisi Onabanjo University",
"short_name":"OOU"
},
{
"name":"Ladoke Akintola University of Technology, Ogbomoso",
"short_name":"LAUTECH"
},
{
"name":"Osun State University",
"short_name":"UNIOSUN"
},
{
"name":"Ekiti State University",
"short_name":"EKSU"
},
{
"name":"Adekunle Ajasin University, Akungba-Akoko",
"short_name":"AAUA"
},
{
"name":"Ambrose Alli University, Ekpoma",
"short_name":"AAU"
},
{
"name":"Delta State University, Abraka",
"short_name":"DELSU"
},
{
"name":"Rivers State University",
"short_name":"RSU"
},
{
"name":"Ebonyi State University",
"short_name":"EBSU"
},
{
"name":"Enugu State University of Science and Technology",
"short_name":"ESUT"
},
{
"name":"Abia State University, Uturu",
"short_name":"ABSU"
},
{
"name":"Imo State University",
"short_name":"IMSU"
},
{
"name":"Chukwuemeka Odumegwu Ojukwu University, Uli",
"short_name":"COOU"
},
{
"name":"Akwa Ibom State University",
"short_name":"AKSU"
},
{
"name":"Cross River University of Technology",
"short_name":"CRUTECH"
},
{
"name":"Benue State University, Makurdi",
"short_name":"BSUM"
},
{
"name":"Prince Abubakar Audu University, Anyigba",
"short_name":"PAAU"
},
{
"name":"Kwara State University",
"short_name":"KWASU"
},
{
"name":"Nasarawa State University, Keffi",
"short_name":"NSUK"
},
{
"name":"Ibrahim Badamasi Babangida University, Lapai",
"short_name":"IBBUL"
},
{
"name":"Gombe State University",
"short_name":"GSU"
},
{
"name":"Adamawa State University, Mubi",
"short_name":"ADSU"
},
{
"name":"Taraba State University",
"short_name":"TASU"
},
{
"name":"Bauchi State University, Gadau",
"short_name":"BASUG"
},
{
"name":"Yobe State University",
"short_name":"YSU"
},
{
"name":"Kebbi State University of Science and Technology, Aliero",
"short_name":"KSUSTA"
},
{
"name":"Sokoto State University",
"short_name":"SSU"
},
{
"name":"Umaru Musa Yar'adua University, Katsina",
"short_name":"UMYU"
},
{
"name":"Kaduna State University",
"short_name":"KASU"
},
{
"name":"Yusuf Maitama Sule University, Kano",
"short_name":"YUMSUK"
},
{
"name":"Niger Delta University, Wilberforce Island",
"short_name":"NDU"
},
{
"name":"Edo State University Uzairue",
"short_name":"EDOUNI"
},
{
"name":"Plateau State University, Bokkos",
"short_name":"PLASU"
},
{
"name":"Covenant University, Ota",
"short_name":"CU"
},
{
"name":"Babcock University, Ilishan-Remo",
"short_name":"BABCOCK"
},
{
"name":"Bowen University, Iwo",
"short_name":"BOWEN"
},
{
"name":"Afe Babalola University, Ado-Ekiti",
"short_name":"ABUAD"
},
{
"name":"Landmark University, Omu-Aran",
"short_name":"LANDMARK"
},
{
"name":"Redeemer's University, Ede",
"short_name":"RUN"
},
{
"name":"Pan-Atlantic University, Lagos",
"short_name":"PAU"
},
{
"name":"American University of Nigeria, Yola",
"short_name":"AUN"
},
{
"name":"Baze University, Abuja",
"short_name":"BAZE"
},
{
"name":"Nile University of Nigeria, Abuja",
"short_name":"NILE"
},
{
"name":"Bingham University, Karu",
"short_name":"BINGHAM"
},
{
"name":"Veritas University, Abuja",
"short_name":"VERITAS"
},
{
"name":"Igbinedion University, Okada",
"short_name":"IUO"
},
{
"name":"Madonna University, Okija",
"short_name":"MADONNA"
},
{
"name":"Benson Idahosa University, Benin City",
"short_name":"BIU"
},
{
"name":"Lead City University, Ibadan",
"short_name":"LCU"
},
{
"name":"Ajayi Crowther University, Oyo",
"short_name":"ACU"
},
{
"name":"Crawford University, Igbesa",
"short_name":"CRAWFORD"
},
{
"name":"Mountain Top University, Prayer City",
"short_name":"MTU"
},
{
"name":"Caleb University, Imota",
"short_name":"CALEB"
},
{
"name":"Elizade University, Ilara-Mokin",
"short_name":"ELIZADE"
},
{
"name":"Achievers University, Owo",
"short_name":"ACHIEVERS"
},
{
"name":"McPherson University, Seriki Sotayo",
"short_name":"MCPHERSON"
},
{
"name":"Godfrey Okoye University, Enugu",
"short_name":"GOUNI"
},
{
"name":"Novena University, Ogume",
"short_name":"NOVENA"
},
{
"name":"Wellspring University, Benin City",
"short_name":"WELLSPRING"
},
{
"name":"Bells University of Technology, Ota",
"short_name":"BELLSTECH"
},
{
"name":"Joseph Ayo Babalola University, Ikeji-Arakeji",
"short_name":"JABU"
},
{
"name":"Al-Hikmah University, Ilorin",
"short_name":"ALHIKMAH"
},
{
"name":"Anchor University, Lagos",
"short_name":"ANCHOR"
},
{
"name":"Augustine University, Ilara-Epe",
"short_name":"AUGUSTINE"
},
{
"name":"Fountain University, Osogbo",
"short_name":"FOUNTAIN"
},
{
"name":"Hallmark University, Ijebi-Itele",
"short_name":"HALLMARK"
},
{
"name":"Salem University, Lokoja",
"short_name":"SALEM"
},
{
"name":"Thomas Adewumi University, Oko-Irese",
"short_name":"TAU"
},
{
"name":"Christopher University, Mowe",
"short_name":"CHRISTOPHER"
},
{
"name":"Paul University, Awka",
"short_name":"PAUL"
},
{
"name":"Tansian University, Umunya",
"short_name":"TANSIAN"
},
{
"name":"Southwestern University, Oku-Owa",
"short_name":"SWU"
},
{
"name":"Rhema University, Aba",
"short_name":"RHEMA"
},
{
"name":"Samuel Adegboyega University, Ogwa",
"short_name":"SAU"
},
{
"name":"Chrisland University, Abeokuta",
"short_name":"CHRISLAND"
},
{
"name":"Greenfield University, Kasarami",
"short_name":"GREENFIELD"
},
{
"name":"Oduduwa University, Ipetumodu",
"short_name":"ODUDUWA"
},
{
"name":"Dominion University, Ibadan",
"short_name":"DOMINION"
}
],
"courses":[
{
"name":"Medicine and Surgery",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Dentistry and Dental Surgery",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Pharmacy",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Nursing Science",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Medical Laboratory Science",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Physiotherapy",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Radiography and Radiation Science",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Optometry",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Public Health",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Anatomy",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Physiology",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Veterinary Medicine",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Biochemistry",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Microbiology",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Biology",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Chemistry",
"required_subjects":[
"Chemistry",
"Physics",
"Mathematics"
]
},
{
"name":"Industrial Chemistry",
"required_subjects":[
"Chemistry",
"Physics",
"Mathematics"
]
},
{
"name":"Geology",
"required_subjects":[
"Chemistry",
"Physics",
"Mathematics"
]
},
{
"name":"Physics",
"required_subjects":[
"Chemistry",
"Physics",
"Mathematics"
]
},
{
"name":"Mathematics",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Computer Science",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Agriculture",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Food Science and Technology",
"required_subjects":[
"Biology",
"Chemistry",
"Physics"
]
},
{
"name":"Civil Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Mechanical Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Electrical/Electronic Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Chemical Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Computer Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Petroleum Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Agricultural and Bioresources Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Industrial and Production Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Metallurgical and Materials Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Mechatronics Engineering",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Architecture",
"required_subjects":[
"Mathematics",
"Physics",
"Chemistry"
]
},
{
"name":"Estate Management",
"required_subjects":[
"Mathematics",
"Economics",
"Commerce"
]
},
{
"name":"Accounting",
"required_subjects":[
"Mathematics",
"Economics",
"Commerce"
]
},
{
"name":"Business Administration",
"required_subjects":[
"Mathematics",
"Economics",
"Commerce"
]
},
{
"name":"Banking and Finance",
"required_subjects":[
"Mathematics",
"Economics",
"Commerce"
]
},
{
"name":"Marketing",
"required_subjects":[
"Mathematics",
"Economics",
"Commerce"
]
},
{
"name":"Insurance",
"required_subjects":[
"Mathematics",
"Economics",
"Commerce"
]
},
{
"name":"Economics",
"required_subjects":[
"Mathematics",
"Economics",
"Government"
]
},
{
"name":"Political Science",
"required_subjects":[
"Government",
"Economics",
"Commerce"
]
},
{
"name":"Public Administration",
"required_subjects":[
"Government",
"Economics",
"Commerce"
]
},
{
"name":"International Relations",
"required_subjects":[
"Government",
"Economics",
"Commerce"
]
},
{
"name":"Sociology",
"required_subjects":[
"Government",
"Economics",
"Commerce"
]
},
{
"name":"Mass Communication",
"required_subjects":[
"Government",
"Economics",
"Commerce"
]
},
{
"name":"Law",
"required_subjects":[
"Government",
"Economics",
"Commerce"
]
}
]
};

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

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function call(path, init = {}, attempt = 1) {
  const res = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
  });
  if ((res.status === 429 || res.status >= 500) && attempt < 4) {
    await sleep(1000 * attempt);
    return call(path, init, attempt + 1);
  }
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

// Runs jobs a few at a time instead of one-by-one or all at once.
async function pool(jobs) {
  let i = 0, done = 0, failed = 0;
  async function worker() {
    while (i < jobs.length) {
      const job = jobs[i++];
      try { await job(); done++; } catch (e) { failed++; console.log("✗", e.message); }
    }
  }
  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  return { done, failed };
}

const key = (s) => s.toLowerCase().replace(/\s+/g, " ").trim();
const subjectKey = (s) => key(s).replace(/ language$/, "");

await login();

const [subjects, institutions, courses, reqs] = await Promise.all([
  all("/api/v1/admin/subjects/"),
  all("/api/v1/admin/institutions/"),
  all("/api/v1/admin/courses/"),
  all("/api/v1/admin/course-requirements/"),
]);
console.log(`Server has ${subjects.length} subjects, ${institutions.length} institutions, ${courses.length} courses, ${reqs.length} course requirements.`);

const subjectByKey = new Map(subjects.map((s) => [subjectKey(s.name), s]));
const instNames = new Set(institutions.map((x) => key(x.name)));
const courseByName = new Map(courses.map((c) => [key(c.name), c]));

// 1. institutions
const newInst = DATA.institutions.filter((x) => !instNames.has(key(x.name)));
console.log(`Institutions: ${newInst.length} to create, ${DATA.institutions.length - newInst.length} already there.`);
if (GO) {
  const r = await pool(newInst.map((x) => () => call("/api/v1/admin/institutions/", { method: "POST", body: JSON.stringify({ name: x.name, short_name: x.short_name || "" }) })));
  console.log(`  created ${r.done}, failed ${r.failed}`);
}

// 2. courses
const newCourses = DATA.courses.filter((c) => !courseByName.has(key(c.name)));
console.log(`Courses: ${newCourses.length} to create, ${DATA.courses.length - newCourses.length} already there.`);
if (GO) {
  const r = await pool(newCourses.map((c) => async () => {
    const made = await call("/api/v1/admin/courses/", { method: "POST", body: JSON.stringify({ name: c.name }) });
    courseByName.set(key(c.name), made);
  }));
  console.log(`  created ${r.done}, failed ${r.failed}`);
}

// 3. required subjects per course
const have = new Set(reqs.map((r) => `${r.course}|${r.subject}`));
const toMake = [];
let unknownSubject = 0;
for (const c of DATA.courses) {
  const course = courseByName.get(key(c.name));
  for (const sn of c.required_subjects) {
    const subject = subjectByKey.get(subjectKey(sn));
    if (!subject) { unknownSubject++; console.log(`✗ No subject on the server called "${sn}" (course: ${c.name})`); continue; }
    if (!course) { toMake.push({ pending: true }); continue; } // dry run: the course does not exist yet
    if (!have.has(`${course.id}|${subject.id}`)) toMake.push({ course: course.id, subject: subject.id });
  }
}
console.log(`Course requirements: ${toMake.length} to create${unknownSubject ? `, ${unknownSubject} skipped (unknown subject)` : ""}.`);
if (GO) {
  const real = toMake.filter((x) => !x.pending);
  const r = await pool(real.map((x) => () => call("/api/v1/admin/course-requirements/", { method: "POST", body: JSON.stringify(x) })));
  console.log(`  created ${r.done}, failed ${r.failed}`);
} else {
  console.log("\nDry run only. Add --go to create them.");
}
