// Recompute what the assistant said from the published rows, with its own code: nothing is imported from apps/.
//   node evals/truth/check.mjs [run name] [--all]      reads results/<name>.json, writes results/<name>.check.json and .md
// Every sentence is matched against the claim it makes (CLAIMS); a sentence nobody can check is listed as "unread", never as right.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { conversations } from "./questions.mjs";

const name = process.argv[2] ?? "run1";
const here = new URL("./results/", import.meta.url);
const cacheDir = new URL("../.cache/truth/", import.meta.url);
mkdirSync(cacheDir, { recursive: true });
const results = process.env.IAM_RESULTS_URL || "https://api.iamparis.eu";

// ---------- the published rows
const memory = new Map();
async function post(path, body) {
  const file = new URL(`${createHash("sha1").update(path + JSON.stringify(body)).digest("hex")}.json`, cacheDir);
  if (memory.has(file.href)) return memory.get(file.href);
  if (existsSync(file)) { memory.set(file.href, JSON.parse(readFileSync(file, "utf8"))); return memory.get(file.href); }
  const response = await fetch(results + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${path} ${response.status}`);
  const { data } = await response.json();
  writeFileSync(file, JSON.stringify(data));
  return data;
}
const number = (v) => (v === null || v === undefined || String(v).trim() === "" || !Number.isFinite(Number(v)) ? undefined : Number(v));

// ---------- units: what is measured, and how many of the plainest unit one is
const MAG = { thousand: 1e3, million: 1e6, billion: 1e9, trillion: 1e12, quadrillion: 1e15 };
const GAS = [["CO2e", /^CO2-?(eq|ed)/i], ["CO2", /^CO2/i], ["CH4", /^CH4/], ["N2O", /^N2O/], ["SO2", /^SO2/], ["NOx", /^NO2/]];
function published(unit) {
  const u = unit.replace(/["Â]/g, "").replace(/\s+/g, " ").trim().replace(/ ?\/ ?(y|yr|Yr|year)$/, "/yr");
  const mass = /^(Gt|Mt|kt|million t) ?(.*?)(\/yr)?$/i.exec(u);
  if (mass && !/^GTKM/i.test(u) && !/\//.test(mass[2] ?? "")) return { dim: "t", gas: GAS.find(([, p]) => p.test(mass[2] ?? ""))?.[0] ?? mass[2], size: { gt: 1e9, mt: 1e6, "million t": 1e6, kt: 1e3 }[mass[1].toLowerCase()] };
  if (/^EJ(\/yr)?$/.test(u)) return { dim: "EJ", size: 1 };
  if (/^GW(\/yr)?$/.test(u)) return { dim: "GW", size: 1 };
  if (/^(°C|ºC)$/.test(u)) return { dim: "°C", size: 1 };
  if (u === "%") return { dim: "%", size: 1 };
  if (/^Index/.test(u)) return { dim: "index", size: 1 };
  if (u === "ppm") return { dim: "ppm", size: 1 };
  if (/^W\/m2$/.test(u)) return { dim: "W/m²", size: 1 };
  const money = /^(billion |Billion |million |M|k )?(US\$|USD_?|US|\$)(\d{4})?(?: or local currency)?(?: ?\/ ?(.*))?$/i.exec(u.replace(/ or local currency.*$/i, "").replace(/US\$ /, "US$"));
  if (money) {
    const per = (money[4] ?? "").trim();
    const size = { b: 1e9, m: 1e6, k: 1e3 }[(money[1] ?? "").trim()[0]?.toLowerCase()] ?? 1;
    if (/^t ?CO2/i.test(per)) return { dim: "$/t", size: 1 }; // "M$2010/tCO2": a price of millions a tonne is a slip in the label
    return { dim: per === "yr" || !per ? "$" : /^t ?(CO2|$)/i.test(per) ? "$/t" : /^GJ/.test(per) ? "$/GJ" : `$/${per}`, size };
  }
  const count = /^(1000|millions?|billion|bn) ?(.*?)(\/yr)?$/i.exec(u);
  if (count) return { dim: { "": "n", pkm: "pkm", tkm: "tkm", vkm: "vkm", ha: "ha" }[count[2]] ?? count[2], size: /^1000/.test(count[1]) ? 1e3 : /^m/i.test(count[1]) ? 1e6 : 1e9 };
  return { dim: u, size: 1 };
}
/** What follows a number in a sentence: " billion tonnes of CO2", " EJ", " per tonne of CO2". */
function said(before, after) {
  const m = /^ ?(?:(thousand|million|billion|trillion|quadrillion)\b)? ?(.*)$/.exec(after) ?? [];
  const mult = MAG[m[1]] ?? 1;
  const rest = m[2] ?? "";
  if (before === "$" || before === "€") return { mult, dim: /^per tonne(?! of (?!CO2))/.test(rest) ? "$/t" : /^per GJ/.test(rest) ? "$/GJ" : /^per (\S+)/.test(rest) ? `$/${/^per (\S+)/.exec(rest)[1]}` : m[1] || !rest ? "$" : undefined };
  if (/^tonne-kilometres/.test(rest)) return { mult, dim: "tkm" };
  const mass = /^tonnes(?: of (CO2 equivalent|CO2|methane|nitrous oxide|sulphur dioxide|nitrogen oxides|\w+))?/.exec(rest);
  if (mass) return { mult, dim: "t", gas: { "CO2 equivalent": "CO2e", CO2: "CO2", methane: "CH4", "nitrous oxide": "N2O", "sulphur dioxide": "SO2", "nitrogen oxides": "NOx" }[mass[1]] };
  if (/^EJ/.test(rest)) return { mult, dim: "EJ" };
  if (/^TWh/.test(rest)) return { mult: mult / 277.778, dim: "EJ" };
  if (/^GW/.test(rest)) return { mult, dim: "GW" };
  if (/^°C/.test(rest)) return { mult, dim: "°C" };
  if (/^%/.test(rest)) return { mult, dim: "%" };
  if (/^(percentage )?points/.test(rest)) return { mult, dim: "%" };
  if (/^people/.test(rest)) return { mult, dim: "n" };
  if (/^passenger-kilometres/.test(rest)) return { mult, dim: "pkm" };
  if (/^hectares/.test(rest)) return { mult, dim: "ha" };
  if (/^(ppm|parts per million)/.test(rest)) return { mult, dim: "ppm" };
  if (/^W\/m²/.test(rest)) return { mult, dim: "W/m²" };
  return m[1] ? { mult, dim: "n?" } : undefined;
}

// ---------- names, kept here on purpose instead of taken from the assistant
const short = (m) => {
  const k = m.toLowerCase().replace(/[_ ]/g, "-");
  for (const [p, n] of [["e3me", "E3ME"], ["e4sma-eu-times", "EU-TIMES"], ["eu-times", "EU-TIMES"], ["gcam", "GCAM"], ["gemini", "GEMINI-E3"], ["ices", "ICES"], ["muse", "MUSE"], ["nemesis", "NEMESIS"], ["tiam", "TIAM"], ["aladin", "ALADIN"], ["forecast", "FORECAST"], ["prometheus", "PROMETHEUS"], ["gem-e3", "GEM-E3"], ["open-prom", "OPEN-PROM"], ["globiom", "GLOBIOM"], ["primes", "PRIMES"]]) if (k.startsWith(p)) return n;
  return m === "42" ? "Model “42”" : m;
};
const sameModel = (a, b) => a.toUpperCase().replace(/[^A-Z0-9]/g, "") === b.toUpperCase().replace(/[^A-Z0-9]/g, "");
const PLACE = { World: ["World", "WORLD"], EU: ["EU", "EU27", "EU_27", "EU28", "EU27+UK"], India: ["IND", "India", "INDIA"], China: ["CHN", "China", "CHI", "CHA"], USA: ["USA"], Germany: ["DEU", "DE", "Germany"], France: ["FRA", "FR", "France"], Italy: ["ITA", "IT", "Italy"], Spain: ["ESP", "ES", "Spain"], Greece: ["GRC", "GR", "Greece"], Poland: ["POL", "PL", "Poland"], Brazil: ["BRA", "Brazil"], Indonesia: ["IDN", "Indonesia"], Japan: ["JPN", "Japan"], Malta: ["MLT", "Malta"], Estonia: ["EST", "Estonia"], Russia: ["RUS", "Russia"], Pakistan: ["PAK", "Pakistan"], "Saudi Arabia": ["SAU"], Argentina: ["ARG", "Argentina"], Colombia: ["COL", "Colombia"], Turkey: ["TUR"], Czechia: ["CZE", "Czechia"], Netherlands: ["NLD", "Netherlands"], "South Korea": ["KOR", "SKO", "South Korea"], Nigeria: ["NGA"], Iceland: ["ISL"], Latvia: ["LVA", "Latvia"], Denmark: ["DNK", "Denmark"], Croatia: ["HRV", "CRO", "Croatia"], Sweden: ["SWE"], Belgium: ["BEL", "Belgium"], Portugal: ["PRT"], Cyprus: ["CYP", "Cyprus"], Canada: ["CAN", "Canada"], Mexico: ["MEX", "Mexico"], "United Kingdom": ["GBR"], Australia: ["AUS"] };
const EU27 = "AUT BEL BGR CYP CZE DEU DNK ESP EST FIN FRA GRC HRV HUN IRL ITA LTU LUX LVA MLT NLD POL PRT ROU SVK SVN SWE".split(" ");
/** Three capitals that are groups of countries, not countries. */
const GROUPS = /^(AFR|ASI|ATE|CSA|EEU|EUR|FSU|LAM|MAF|MEA|MID|ODA|REF|ROW|WEU|OAS|NEU|CAZ|CIS|EU\d*)$/;
const placeOf = (code) => Object.keys(PLACE).find((p) => PLACE[p].includes(code)) ?? code;
const kindOf = (s) => (/^NZE|^NDC_LT[TS]/.test(s) ? (/^NZE/.test(s) ? "nz" : "ltt") : /NDC/.test(s) ? "ndc" : /CurPol|WWH_CP|^CP_|^WWH/.test(s) ? "cp" : /baseline/i.test(s) ? "base" : s);
const kindSaid = (t) => (/long-term/i.test(t) ? "ltt" : /NDC/.test(t) ? "ndc" : /current policies|where is the world headed/i.test(t) ? "cp" : /baseline/i.test(t) ? "base" : /net[- ]zero/i.test(t) ? "nz" : undefined);

// ---------- arithmetic
const sorted = (a) => [...a].sort((x, y) => x - y);
const mid = (a) => { const s = sorted(a), n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const NUM = "[−-]?[$€]?\\d+(?:,\\d{3})*(?:\\.\\d+)?";
const WORDS = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten"];
const counted = (w) => { const i = WORDS.indexOf(w.toLowerCase()); return i >= 0 ? i : Number(w); };
/** A printed number with the half unit it may be off by; two digits are always meant ("2" for 2.0). */
function printed(text) {
  const neg = /^[−-]/.test(text), t = text.replace(/[−\-$€,]/g, "");
  const v = Number(t), digits = t.replace(".", "").replace(/^0+/, "");
  const sig = Math.max(2, t.includes(".") ? digits.length : digits.replace(/0+$/, "").length);
  const step = v === 0 ? 0.005 : 10 ** (Math.floor(Math.log10(v)) - sig + 1);
  return { v: neg ? -v : v, half: step / 2, money: /[$€]/.exec(text)?.[0] };
}

const data = JSON.parse(readFileSync(new URL(`${name}.json`, here), "utf8"));
const out = [];
let claims = 0, sentences = 0, numbers = 0;

async function check(turn) {
  const faults = [], unread = [];
  const fault = (kind, text) => faults.push({ kind, text });
  const r = turn.reply;
  const say = `${r?.headline ?? ""}`.replace("headed, 2021", "headed");
  if (!r) return { turn, faults: [{ kind: "error", text: turn.error }], unread };
  const f = r.filters;
  if (!f) {
    fault("no-numbers", "answered without data");
    if (/^No study here publishes|no published results/.test(say) && turn.variable.length > 2 && turn.regions[0]) {
      const re = new RegExp(turn.variable);
      for (const w of ["world-headed", "eu-headed", "post-glasgow", "net-zero"]) {
        const vars = (await post("/results/distinct", { column: "variable", workspace_code: [w], region: PLACE[turn.regions[0]] })).filter((v) => re.test(v ?? ""));
        if (vars.length) { fault("not-published", `it is: ${w} has ${vars.slice(0, 3).join(", ")} for ${turn.regions[0]}`); break; }
      }
    }
    return { turn, faults, unread };
  }

  // ----- scope: is this about what was asked?
  const vRe = turn.variable && new RegExp(turn.variable);
  if (vRe && !/^Per person/.test(say) && !f.variable.some((v) => vRe.test(v))) fault("variable", `asked ${turn.variable}, shown ${f.variable.join(", ")}`);
  else if (vRe && f.variable.some((v) => !vRe.test(v))) fault("variable", `also shows ${f.variable.filter((v) => !vRe.test(v)).join(", ")}`);
  const places = f.region.map(placeOf);
  if (turn.regions[0] !== "*") {
    for (const p of turn.regions) if (!places.includes(p)) fault("region", `asked ${p}, shown ${f.region.join(", ")}`);
    if (turn.regions.length) for (const p of places) if (!turn.regions.includes(p)) fault("region", `not asked: ${p}`);
  } else if (places.some((p) => /^(World|EU)$/.test(p) || /rest|other/i.test(p))) fault("region", `not a country: ${places.join(", ")}`);
  const kinds = [...new Set(f.scenario.map(kindOf))];
  for (const s of turn.scenarios) if (!kinds.includes(s)) fault("scenario", `asked ${s}, shown ${f.scenario.join(", ")}`);
  if (turn.scenarios.length === 1 && kindOf(f.scenario[0]) !== turn.scenarios[0]) fault("scenario", `leads with ${f.scenario[0]}`);
  for (const m of turn.models) if (!f.modelName.some((x) => sameModel(short(x), m))) fault("model", `asked ${m}, shown ${f.modelName.join(", ")}`);
  if (turn.models.length) for (const x of f.modelName) if (!turn.models.some((m) => sameModel(short(x), m))) fault("model", `not asked: ${x}`);
  const all = `${say} ${r.text}`;
  for (const y of turn.years) if (!all.includes(String(y))) fault("year", `${y} is not in the reply`);

  // ----- the rows, for every model and scenario of the study, so that "only model" can be tested
  const base = { workspace_code: f.workspace_code, variable: f.variable };
  const sets = (x) => new Map(Object.entries(x.years).map(([k, v]) => [Number(k), number(v)]).filter(([, v]) => v !== undefined));
  let elsewhere = [];
  const codes = [...new Set(f.region.flatMap((x) => PLACE[placeOf(x)] ?? [x]))].sort();
  const raw = (await post("/results/", { ...base, region: codes })).map((x) => ({ m: x.modelName, s: x.scenario, r: placeOf(x.region), code: x.region, v: x.variable, unit: x.unit, y: new Map(Object.entries(x.years).map(([k, v]) => [Number(k), number(v)]).filter(([, v]) => v !== undefined)) })).filter((x) => x.y.size);
  // Some models leave 0 in years they do not run ("2025: 0" between 18 and 24): a gap, not a value.
  const gaps = [];
  for (const x of raw) { const p = [...x.y].sort((a, b) => a[0] - b[0]); p.forEach(([y, v], i) => { const [a, b] = [p[i - 1]?.[1], p[i + 1]?.[1]]; if (v === 0 && a && b && Math.min(Math.abs(a), Math.abs(b)) > 0.02 * Math.max(...p.map((q) => Math.abs(q[1])))) gaps.push({ x, y }); }); }
  // A year in which a total such as final energy is 0 was not run by that model at all.
  const totals = await post("/results/", { workspace_code: f.workspace_code, variable: ["Final Energy", "Primary Energy", "Secondary Energy|Electricity", "Population", "GDP|PPP"], region: ["EU", "World"] });
  const idle = new Set(totals.filter((x) => Object.values(x.years).some((v) => number(v))).flatMap((x) => Object.entries(x.years).filter(([, v]) => number(v) === 0).map(([y]) => `${x.modelName}|${y}`)));
  const hole = gaps.filter((g) => !/^Price\|Carbon/.test(g.x.v) || idle.has(`${g.x.m}|${g.y}`));
  const dropped = [];
  for (const x of raw) for (const [y, v] of [...x.y]) if (v === 0 && (idle.has(`${x.m}|${y}`) || hole.some((g) => g.x === x && g.y === y))) { x.y.delete(y); dropped.push({ x, y }); }
  // What a solver leaves behind ("0.000015 EJ") is nothing, and land-use emissions of 0 in every year mean no land in the model.
  for (const x of raw) { const dust = /^EJ/.test(x.unit) ? 2e-5 : /^(Mt|GW)/.test(x.unit) ? 1e-4 : 0; for (const [y, v] of x.y) if (v && Math.abs(v) < dust) x.y.set(y, 0); }
  const landless = (m) => { const own = raw.filter((x) => x.m === m && f.region.includes(x.code) && f.variable.includes(x.v)); return own.length && own.every((x) => /AFOLU|^Land/.test(x.v) && [...x.y.values()].every((v) => Math.abs(v) < 0.01)); };
  for (let i = raw.length - 1; i >= 0; i--) if (!f.modelName.includes(raw[i].m) && landless(raw[i].m)) raw.splice(i, 1);
  const mine = raw.filter((x) => f.region.includes(x.code) && f.scenario.includes(x.s) && f.modelName.includes(x.m));
  if (/only model that covers|No other model covers/.test(r.text)) elsewhere = (await post("/results/", { variable: f.variable, region: codes })).map((x) => ({ m: x.modelName, w: x.workspace_code, y: sets(x) })).filter((x) => !/^demo/.test(x.w ?? ""));
  if (!mine.length) { fault("rows", "no rows for the stated selection"); return { turn, faults, unread }; }
  const units = new Map();
  for (const x of mine) { const p = published(x.unit), k = `${p.dim}|${p.gas ?? ""}|${p.size}`; units.set(k, [...(units.get(k) ?? []), x]); }
  let rows = [...units.values()].sort((a, b) => new Set(b.map((x) => x.m)).size - new Set(a.map((x) => x.m)).size)[0];
  if (units.size > 1 && f.variable.length === 1) {
    const lost = [...new Set(mine.map((x) => x.m))].filter((m) => !rows.some((x) => x.m === m));
    const unsaid = lost.filter((m) => !(r.notes ?? []).some((n) => n.includes(short(m))));
    if (unsaid.length) fault("unit", `left out without a word, other unit: ${unsaid.join(", ")} (${[...units.keys()].join(" / ")})`);
  }
  if (units.size > 1 && f.variable.length > 1) {
    const dims = new Set(f.variable.map((v) => published(mine.find((x) => x.v === v)?.unit ?? "").dim + (published(mine.find((x) => x.v === v)?.unit ?? "").gas ?? "")));
    if (dims.size > 1) fault("unit", `compares different units: ${[...dims].join(" and ")}`);
  }
  const doubled = new Map();
  for (const x of rows) { const k = [x.m, x.s, x.r, x.v].join("|"); if (doubled.has(k)) { const o = doubled.get(k); for (const [y, v] of x.y) if (o.y.has(y) && Math.abs(o.y.get(y) - v) > Math.abs(v) * 0.03) { fault("duplicate", `${k} has two values in ${y}: ${o.y.get(y)} and ${v}`); break; } } else doubled.set(k, { ...x, y: new Map(x.y) }); }
  rows = [...doubled.values()];
  // A share: the parts over the whole inside each model, read as one series in percent.
  const isShare = /\bmakes? up about \d/.test(say) && f.variable.length > 1;
  if (isShare) {
    const whole = f.variable.find((v) => f.variable.every((w) => w === v || w.startsWith(`${v}|`)));
    const must = f.variable.filter((v) => v !== whole && (f.variable.length === 2 || !/Geothermal|Biomass/.test(v)));
    rows = rows.filter((x) => x.v === whole).flatMap((t) => {
      const own = rows.filter((x) => x.v !== whole && x.m === t.m && x.s === t.s && x.r === t.r);
      const y = new Map([...t.y].filter(([k, v]) => v > 0 && must.every((w) => own.some((x) => x.v === w && x.y.has(k)))).map(([k, v]) => [k, own.reduce((n, x) => n + (x.y.get(k) ?? 0), 0) / v * 100]));
      return y.size ? [{ ...t, unit: "%", y, v: f.variable[0] }] : [];
    });
    if (!rows.length) { fault("rows", "no model has the parts and the whole"); return { turn, faults, unread }; }
  }
  const U = published(rows[0].unit);
  const by = (w = {}) => rows.filter((x) => x.s === (w.s ?? f.scenario[0]) && x.r === (w.r ?? places[0]) && x.v === (w.v ?? f.variable[0]) && (!w.m || x.m === w.m));
  const at = (g, y) => g.filter((x) => x.y.has(y));
  const med = (g, y) => mid(at(g, y).map((x) => x.y.get(y)));
  const range = (g, y) => { const v = at(g, y).map((x) => x.y.get(y)); return [Math.min(...v), Math.max(...v)]; };
  const byName = (g, n) => g.find((x) => sameModel(short(x.m), n) || sameModel(x.m, n));
  const lead = by();
  const show = (v) => `${Number((v).toPrecision(4))} ${rows[0].unit}`;

  // ----- a printed amount against a true one
  const amount = (text, unitText) => {
    if (/%$/.test(text)) { text = text.slice(0, -1); unitText = "%"; }
    const p = printed(text);
    const u = said(p.money, unitText ?? "");
    if (unitText === "%") p.half = Math.max(p.half, /\./.test(text) ? 0.05 : 0.5);
    return { ...p, rest: unitText, text: `${text}${(unitText ?? "").slice(0, 30)}`, u };
  };
  const same = (a, truth, what) => {
    numbers++;
    const twh = /\(([\d.,]+) TWh\)/.exec(a.rest ?? "");
    if (twh && truth !== undefined) { numbers++; const p = printed(twh[1]); if (Math.abs(truth * 277.778 - p.v) > p.half * 1.02) fault("number", `${what}: says ${twh[1]} TWh, is ${(truth * 277.778).toFixed(0)}`); }
    if (truth === undefined || Number.isNaN(truth)) return fault("claim", `${what}: nothing published to compare “${a.text}” with`);
    if (!a.u && a.v === 0) return Math.abs(truth) > 1e-9 ? fault("number", `${what}: says zero, is ${show(truth)}`) : undefined;
    if (!a.u) { if (U.dim !== "index" && !/capita|share/.test(U.dim)) fault("unit", `${what}: “${a.text}” has no unit I know (published ${rows[0].unit})`); a.u = { mult: U.size, dim: U.dim }; }
    if (a.u.dim !== U.dim && !(a.u.dim === "n?" )) return fault("unit", `${what}: “${a.text}” but published in ${rows[0].unit}`);
    if (a.u.gas && U.gas && a.u.gas !== U.gas) fault("unit", `${what}: “${a.text}” is of another gas than ${rows[0].unit}`);
    const want = (truth * U.size) / a.u.mult;
    if (Math.abs(want - a.v) > a.half * 1.02 + 1e-9) return fault("number", `${what}: says ${a.text}, is ${show(truth)}`);
    if (want * a.v < 0) fault("sign", `${what}: says ${a.text}, is ${show(truth)}`);
  };
  const percent = (text, a, b, what, slack = 0.55) => {
    numbers++;
    const p = Number(text), real = Math.abs((b / a - 1) * 100);
    if (!(Math.abs(p - real) <= slack)) fault("number", `${what}: says ${text}%, is ${real.toFixed(1)}% (${show(a)} to ${show(b)})`);
  };
  const times = (text, real, what) => {
    numbers++;
    const p = text === "twice" ? { v: 2, half: 0.051 } : printed(text);
    if (Math.abs(p.v - real) > p.half * 1.02) fault("number", `${what}: says ${text}, is ${real.toFixed(2)} times`);
  };
  /** Up, down or level: under 3% (2% or 0.05 for degrees and shares) is level. */
  const dir = (a, b) => { const size = Math.max(Math.abs(a), Math.abs(b)); const d = Math.abs(b - a); return !d || d < ( /^(%|°C)$/.test(U.dim) ? Math.max(0.05, size * 0.02) : size * 0.0301) ? 0 : b > a ? 1 : -1; };

  // ----- years and models the sentences are about
  const ys = [...say.matchAll(/\b(19|20|21)\d\d\b/g)].map((m) => Number(m[0]));
  const pair = /between (\d{4}) and (\d{4})/.exec(say);
  const known = [...new Set(lead.flatMap((x) => [...x.y.keys()]))].sort((a, b) => a - b);
  const end = pair ? Number(pair[2]) : (ys.at(-1) ?? Number(/In (\d{4}),|for (\d{4}) run/.exec(r.text)?.slice(1).find(Boolean)));
  // The start year is only written in "between A and B" or "than in A"; otherwise it is the one the sentence can be about.
  const stated = pair ? Number(pair[1]) : Number(/(?:than in|as in|In|from|From|the) (\d{4})\b(?=(?: level|\.| the figure| it was|,|;))/.exec(r.text)?.[1]) || undefined;
  const noted = /without values for both (\d{4})/.exec((r.notes ?? []).join(" "))?.[1];
  const full = (y) => lead.filter((x) => x.y.has(end) && x.y.has(y)).length;
  const begin = stated && stated < end ? stated : noted ? Number(noted) : full(2020) >= full(2025) * 0.8 && known.includes(2020) ? 2020 : known.find((y) => y >= 2015 && full(y) >= full(2030) * 0.8);
  if (!pair && begin !== 2020 && / from almost nothing| to almost nothing/.test(say) && !new RegExp(`\\b${begin}\\b`).test(`${say} ${r.text}`)) fault("words", `the start year, ${begin}, is not said`);
  const both = lead.filter((x) => x.y.has(begin) && x.y.has(end));
  const there = at(lead, end);
  const text = r.text.replaceAll("headed, 2021", "headed");

  const phraseAt = (t) => kindSaid(t.replace(/^.*?(?=\b(under|in the .*(scenario|net-zero))\b)/, ""));
  const kindHead = /\b(under|in the [^,]*scenario)/.test(say) ? phraseAt(say) : undefined;
  if (kindHead && f.scenario.length && !/than|to .*(under|in the)/.test(say.split(/under|in the/).slice(1).join(" ")) && kindHead !== kindOf(f.scenario[0]) && !/almost the same under| as under /.test(say) && !/ is (highest|lowest)| are (highest|lowest)/.test(say)) fault("scenario", `headline says ${kindHead}, rows are ${f.scenario[0]}`);

  const headMove = (a, b, t, what) => {
    let m;
    if ((m = /(fall|rise|grow)s? by about half/.exec(t))) { if (Math.abs(b / a - 0.5) > 0.025) fault("number", `${what}: half, is ${(b / a).toFixed(3)}`); }
    else if ((m = /(fall|rise|grow)s? by about ([\d,]+)%/.exec(t))) { percent(m[2].replace(",", ""), a, b, what); if ((m[1] === "fall") !== b < a) fault("sign", `${what}: ${m[1]}, is ${show(a)} to ${show(b)}`); if (a < 0) fault("sign", `${what}: a percentage from a negative value`); }
    else if ((m = /(fall|rise|grow)s? by about ([\d.,]+) (percentage points|°C)/.exec(t))) { same(amount(m[2], ` ${m[3]}`), Math.abs(b - a), what); if ((m[1] === "fall") !== b < a) fault("sign", what); }
    else if ((m = /(more than|roughly) (doubles?|triples?)/.exec(t))) { const w = /doub/.test(m[2]) ? 2 : 3; const q = b / a; if (m[1] === "roughly" ? Math.abs(q - w) > 0.11 : q <= w || q >= w + 1.01) fault("number", `${what}: ${m[0]}, is ${q.toFixed(2)} times`); }
    else if ((m = /(?:rise|grow)s? about (\w+)fold/.exec(t))) { if (Math.abs(b / a - counted(m[1])) > 0.51) fault("number", `${what}: ${m[0]}, is ${(b / a).toFixed(2)} times`); }
    else if (/stays? at zero/.test(t)) { if (a || b) fault("claim", `${what}: at zero, is ${show(a)} to ${show(b)}`); }
    else if (/stays? roughly level/.test(t)) { if (dir(a, b)) fault("claim", `${what}: level, is ${show(a)} to ${show(b)}`); }
    else if ((m = new RegExp(`stays? close to (${NUM})(.*)`).exec(t))) { if (dir(a, b)) fault("claim", `${what}: level, is ${show(a)} to ${show(b)}`); same(amount(m[1], m[2]), b, what); }
    else if (/falls? to just below zero/.test(t)) { if (b >= 0 || Math.abs(b) > Math.abs(a) * 0.021) fault("claim", `${what}: just below zero, is ${show(b)}`); }
    else if ((m = /^\D*?(?:rise|grow)s? (?:about )?(\w+)fold/.exec(t))) { if (Math.abs(b / a - counted(m[1])) > 0.51) fault("number", `${what}: ${m[0]}, is ${(b / a).toFixed(2)} times`); }
    else if (/almost nothing( |$|\.)(by|$|in )/.test(t) && /falls? to almost/.test(t)) { if (Math.abs(b) > Math.abs(a) * 0.021) fault("claim", `${what}: almost nothing, is ${show(a)} to ${show(b)}`); }
    else if ((m = new RegExp(`falls? below zero, to (${NUM})(.*)`).exec(t))) { same(amount(m[1], m[2]), b, what); if (a < 0) fault("claim", `${what}: was below zero already, ${show(a)}`); }
    else if ((m = new RegExp(`from almost nothing to (${NUM})(.*)`).exec(t))) { same(amount(m[1], m[2]), b, what); if (Math.abs(a) > Math.abs(b) * 0.021) fault("claim", `${what}: from almost nothing, is ${show(a)}`); }
    else if ((m = new RegExp(`from below zero to (${NUM})(.*)`).exec(t))) { same(amount(m[1], m[2]), b, what); if (a >= 0) fault("claim", what); }
    else if ((m = new RegExp(`(rise|grow|go|fall)(?:e?s)? from (${NUM})(.*?) to (${NUM}|about zero)(.*)`).exec(t))) {
      if (m[4] !== "about zero") same(amount(m[4], m[5]), b, what);
      const unitOf = m[3].trim() ? m[3] : m[5];
      same(amount(m[2], unitOf), a, `${what} (start)`);
      if (m[1] !== "go" && (m[1] === "fall") !== b < a) fault("sign", what);
    } else return false;
    return true;
  };

  // ----- compared things: medians over the models that have all of them
  const label = { variable: f.variable, region: places };
  const dimension = isShare ? undefined : f.variable.length > 1 ? "v" : places.length > 1 ? "r" : undefined;
  const itemsFor = (d, y) => {
    const vals = d === "v" ? f.variable : d === "r" ? [...new Set(places)] : d === "s" ? f.scenario : [...new Set(lead.map((x) => x.m))];
    let g = vals.map((v) => ({ v, g: at(by({ [d]: v }), y) })).filter((x) => x.g.length);
    if (d !== "m") {
      const common = [...new Set(g.flatMap((x) => x.g.map((z) => z.m)))].filter((m) => g.every((x) => x.g.some((z) => z.m === m)));
      // Three or more places: each has its own median when no one set of models covers them all.
      const most = Math.max(0, ...g.map((x) => x.g.length));
      if (d === "r" && g.length > 2 && most > 2 && common.length < most) common.length = 0;
      if (common.length) g = g.map((x) => ({ ...x, g: x.g.filter((z) => common.includes(z.m)) }));
      g.common = common;
    }
    g.list = g.map((x) => ({ v: x.v, g: x.g, value: med(x.g, y) })).sort((a, b) => b.value - a.value);
    return g;
  };
  const table = r.blocks?.find((b) => b.type === "table");
  const labelOf = (d, v) => {
    if (d === "r") return (t) => ({ USA: "United States", World: "World" }[v] ?? v).toLowerCase() === t.replace(/^the /i, "").toLowerCase() || placeOf(t) === v;
    if (d === "m") return (t) => sameModel(short(v), t);
    if (d === "s") return (t) => kindSaid(t) === kindOf(v);
    const last = v.split("|").at(-1).toLowerCase();
    const words = { "residential and commercial": "building", transportation: "transport", "non-biomass renewables": "renewable", "co2": "co2", ch4: "methane", electricity: "electric", gdp: "gdp", population: "population", "final energy": "final energy", "gdp|mer": "gdp", "ppp": "gdp", "industrial processes": "industr", "afolu": "land" };
    return (t) => t.toLowerCase().includes((words[last] ?? last).replace(/s$/, "")) || last.includes(t.toLowerCase());
  };

  // ----- each sentence as the claim it makes
  const heads = [
    [/^(.*?) makes? up about (\d+)% of (.*) in (\d{4})/, (m) => { const v = med(lead, end); numbers++; if (Math.abs(v - Number(m[2])) > 0.51) fault("number", `share: says ${m[2]}%, is ${v.toFixed(1)}%`); const last = f.variable.filter((x) => f.variable.some((w) => x.startsWith(`${w}|`))); const w = m[1].toLowerCase(); if (last.length === 1 ? !last[0].toLowerCase().includes(w.replace(/power$/, "").slice(0, 5)) : !/renewables|fossil/.test(w)) fault("claim", `share of ${last}`); }],
    [/^(.*?) (falls?|rises?|grows?|stays?|goe?s?|more than \w+|roughly \w+) (.*?)in ((?:Model “42”|[A-Z][\w-]+)) but (.*?) in ((?:Model “42”|[A-Z][\w-]+))(?: between|[ .]|$)/, (m) => { const verb = `${m[2]} `; if (both.length !== 2) fault("count", `${both.length} models`); for (const [t, n] of [[`${verb}${m[3]}`, m[4]], [m[5], m[6]]]) { const x = byName(both, n); if (!x) { fault("model", n); continue; } const own = /^(falls?|rises?|grows?|stays?|goe?s?|more than|roughly) /.test(t) ? t : `${verb}${t}`; if (/just below zero/.test(own)) continue; if (!headMove(x.y.get(begin), x.y.get(end), own.trim(), n)) unread.push(`part: ${own}`); } }],
    [new RegExp(`^(.+?) (?:is|are|has) (?:above|higher) (.*?) in (\\d{4}) in both models: (${NUM}) to (${NUM})(.*?) against (${NUM}) to (${NUM})(.*?)(?= under| in the|\\.$)`), (m) => { const g = itemsOf(dimension); if (g.common.length !== 2) fault("count", `${g.common.length} models have both`); const [a, b] = g.list; if (!labelOf(dimension, a.v)(m[1])) fault("claim", `higher is ${a.v}`); const [l1, h1] = range(a.g, end), [l2, h2] = range(b.g, end); same(amount(m[4], m[6]), l1, "low"); same(amount(m[5], m[6]), h1, "high"); same(amount(m[7], m[9]), l2, "other low"); same(amount(m[8], m[9]), h2, "other high"); for (const c of g.common) if (a.g.find((x) => x.m === c).y.get(end) <= b.g.find((x) => x.m === c).y.get(end)) fault("claim", `not in ${c}`); }],
    [/^(.+?) (?:is|are) above (.+?)(?: on | in | world)(.*) in every published year from (\d{4}) to (\d{4})/, (m) => { const g = cross(end); if (g.some((x) => Math.sign(x.d) !== Math.sign(g.at(-1).d))) fault("claim", `order changes: ${g.map((x) => `${x.y}:${Number(x.d.toPrecision(3))}`).join(" ")}`); const w = g.at(-1).d > 0 ? g.a : g.b; if (!labelOf(dimension, w)(m[1])) fault("claim", `ahead is ${w}, not ${m[1]}`); if (g[0].y !== Number(m[4]) || g.at(-1).y !== Number(m[5])) fault("claim", `years ${g[0].y} to ${g.at(-1).y}`); }],
    [new RegExp(`^(.*) do(?:es)? not (peak|bottom out) by (\\d{4}), but (?:it hardly changes|they hardly change) after (\\d{4}), at about (${NUM})(.*)$`), (m) => { const p = path(Number(m[3])); same(amount(m[5], m[6]), p.at(-1).v, "end"); if (dir(p.at(-2).v, p.at(-1).v)) fault("claim", "it does change"); if (p.at(-2).y !== Number(m[4])) fault("claim", `${p.at(-2).y}`); const v = p.map((x) => x.v); if (p.at(-1).v !== (m[2] === "peak" ? Math.max(...v) : Math.min(...v))) fault("claim", "the extreme is not at the end"); }],
    [/^Per person, /, () => { note("per person: not recomputed here"); }],
    [/^(.*) (?:rises?|grows?) by (\d+) to (\d+)% between (\d{4}) and (\d{4})/, (m) => { const p = both.map((x) => (x.y.get(end) / x.y.get(begin) - 1) * 100); percent(m[2], 100, 100 + Math.min(...p), "smallest rise"); percent(m[3], 100, 100 + Math.max(...p), "largest rise"); if (both.length !== 2) fault("count", `${both.length} models, not two`); }],
    [/^(.*) (?:falls?|fall) by (\d+) to (\d+)% between (\d{4}) and (\d{4})/, (m) => { const p = both.map((x) => (1 - x.y.get(end) / x.y.get(begin)) * 100); percent(m[2], 100, 100 - Math.min(...p), "smallest fall"); percent(m[3], 100, 100 - Math.max(...p), "largest fall"); if (both.length !== 2) fault("count", `${both.length} models, not two`); }],
    [/^Models disagree on whether/, () => { const d = both.map((x) => dir(x.y.get(begin), x.y.get(end))); if (!d.includes(1) || !d.includes(-1)) fault("claim", `models do not disagree: ${d}`); }],
    [new RegExp(`^(.*?) (?:is|are) between (${NUM}) and (${NUM})(.*?) in (\\d{4})`), (m) => { const [lo, hi] = range(lead, end); same(amount(m[2], m[4]), lo, "low"); same(amount(m[3], m[4]), hi, "high"); if (there.length !== 2) fault("count", `${there.length} models, two are meant`); }],
    [new RegExp(`^(.*?) (?:(rise|grow|fall)s? to about|(stay)s? near|(?:is|are) about) (${NUM}|zero)(.*?) (?:by|in) (\\d{4})`), (m) => { const v = med(lead, end); if (m[4] === "zero") { if (Math.abs(v) > 1e-9) fault("number", `zero, is ${show(v)}`); } else { same(amount(m[4], m[5]), v, "median"); } const d = dir(med(there, begin), v); if ((m[2] || m[3]) && at(there, begin).length === there.length && d !== (m[3] ? 0 : m[2] === "fall" ? -1 : 1)) fault("claim", `“${m[2] ?? m[3]}”, but ${show(med(there, begin))} in ${begin} and ${show(v)} in ${end}`); }],
    [/^(No|Yes|Models disagree): |^(No|Yes), /, (m) => { const limit = Number(/(1\.5|2) °C/.exec(say)[1]); const tops = lead.map((x) => Math.max(...x.y.values())); const over = tops.filter((t) => t > limit).length; const w = /all (\d+) models|(\d+) of (\d+)|the one model/.exec(say); if (w[1] && Number(w[1]) !== tops.length) fault("count", `${tops.length} models`); if (w[2] && (Number(w[2]) !== over || Number(w[3]) !== tops.length)) fault("count", `${over} of ${tops.length}`); if (/^No/.test(say) && over !== tops.length) fault("claim", "not all pass"); if (/^Yes/.test(say) && over) fault("claim", "some pass"); const t = /between ([\d.]+) and ([\d.]+) °C/.exec(text); same(amount(t[1], " °C"), Math.min(...tops), "lowest peak"); same(amount(t[2], " °C"), Math.max(...tops), "highest peak"); }],
    [new RegExp(`^(.+?) and (.+?) share the (highest|lowest|most|least) (.*?) in (\\d{4}): (${NUM}|zero)(.*)$`), (m) => { const d = dimension ?? "m"; const l = itemsFor(d, end).list; const top = /highest|most/.test(m[3]) ? l : [...l].reverse(); for (const n of [m[1], m[2]]) if (![top[0], top[1]].some((x) => labelOf(d, x.v)(n))) fault("claim", `first are ${top[0].v} and ${top[1].v}, not ${n}`); same(amount(m[6] === "zero" ? "0" : m[6], m[7]), top[0].value, "top"); }],
    [new RegExp(`^(.+?) (gives|has) the (highest|lowest|most|least) (.*?) in (\\d{4}): (${NUM}|zero)(.*)$`), (m) => rank(m[2] === "gives" ? "m" : "r", m[1], /highest|most/.test(m[3]), m[6], m[7])],
    [new RegExp(`^(.+?) (?:is|are) the (highest|largest) of the (\\w+) (.*?) in (\\d{4}), at (${NUM})(.*?), against (${NUM}) for (.+?)(?= under| in the|\\.)`), (m) => { const d = m[2] === "largest" ? "v" : dimension ?? (/scenario/.test(m[4]) ? "s" : "m"); const l = rank(d, m[1], true, m[6], m[7]); if (counted(m[3]) !== l) fault("count", `of the ${m[3]}, are ${l}`); const low = itemsOf(d).list.at(-1); same(amount(m[8], m[7].replace(/ \(.*?TWh\)/, "")), low.value, "lowest"); if (!labelOf(d, low.v)(m[9])) fault("claim", `lowest is ${low.v}, not ${m[9]}`); }],
    [new RegExp(`^(.+?) (?:is|are) the (largest|smallest|larger|smaller) of the (\\w+) (.*?) in (\\d{4}), at (${NUM}|zero)(.*)$`), (m) => { const l = rank("v", m[1], /larg/.test(m[2]), m[6], m[7]); if (counted(m[3]) !== l) fault("count", `of the ${m[3]}, are ${l}`); }],
    [new RegExp(`^(.+?) in (\\d{4}) (?:is|are) (highest|lowest) (.*), at (${NUM})(.*)$`), (m) => rank("s", m[4], m[3] === "highest", m[5], m[6])],
    [/^(.*) do(?:es)? not (peak|bottom out) by (\d{4}): (it is|they are) still (rising|falling)/, (m) => { const p = path(end); const last = p.at(-1).v, best = m[2] === "peak" ? Math.max(...p.map((x) => x.v)) : Math.min(...p.map((x) => x.v)); if (last !== best) fault("claim", `the extreme is not in ${end}`); if (p.length > 1 && Math.abs(last - p.at(-2).v) <= Math.abs(last) * 0.005) fault("claim", `“still ${m[5]}”, but level from ${p.at(-2).y} (${show(p.at(-2).v)}) to ${end} (${show(last)})`); const later = lead.flatMap((x) => [...x.y.keys()]).filter((y) => y > end); if (later.length) note(`published on to ${Math.max(...later)}`); }],
    [/^(.*) (?:is|are) (highest|lowest) at the start, in (\d{4}), and (lower|higher) from then on/, (m) => { const E = peakEnd(); const p = path(E); const v = p.map((x) => x.v); const ex = m[2] === "highest" ? Math.max(...v) : Math.min(...v); if (p[0].y !== Number(m[3]) || v[0] !== ex) fault("claim", `starts ${p[0]?.y}, extreme ${show(ex)}`); const next = p[1]; if (next && dir(v[0], next.v) === 0) note(`${next.y} is nearly the same: ${show(v[0])}, ${show(next.v)}`); }],
    [new RegExp(`^(.*) (peak|peaks|reach(?:es)? (?:its|their) low point) around (\\d{4}), at about (${NUM})(.*)$`), (m) => { const E = peakEnd(); const p = path(E); const high = /^peak/.test(m[2]); const ex = p.reduce((a, b) => ((high ? b.v > a.v : b.v < a.v) ? b : a)); if (ex.y !== Number(m[3])) fault("claim", `extreme is in ${ex.y}, ${show(ex.v)}`); same(amount(m[4], m[5]), ex.v, "peak"); }],
    [new RegExp(`^(.*) in (\\d{4}) ranges? from (${NUM}) (.*?) to (${NUM})(.*)$`), (m) => { const l = itemsOf("s").list; same(amount(m[5], m[6]), l[0].value, "highest scenario"); same(amount(m[3], m[6]), l.at(-1).value, "lowest scenario"); if (/under|in the/.test(m[4]) && kindSaid(m[4]) !== kindOf(l.at(-1).v)) fault("claim", `lowest is ${l.at(-1).v}`); if (/across the (\w+) scen/.test(m[6]) && counted(/across the (\w+) scen/.exec(m[6])[1]) !== l.length) fault("count", `${l.length} scenarios`); }],
    [/^(.*) in (\d{4}) (?:is|are) (?:almost the same (.*) and (.*)|(twice|[\d.]+ times) as high (.*) as (.*)|(?:about (\d+)% )?(higher|lower) (.*) than (.*))\.$/, (m) => { const g = itemsOf("s"); const get = (t) => g.list.find((x) => kindOf(x.v) === kindSaid(t))?.value; if (m[3]) { if (Math.abs(get(m[3]) - get(m[4])) > Math.max(Math.abs(get(m[3])), Math.abs(get(m[4]))) * 0.031) fault("claim", `not the same: ${show(get(m[3]))}, ${show(get(m[4]))}`); numbers++; } else if (m[5]) times(m[5].replace(" times", ""), get(m[6]) / get(m[7]), "ratio"); else { const a = get(m[11]), b = get(m[10]); if (m[8]) percent(m[8], a, b, "scenario gap"); if ((m[9] === "higher") !== b > a) fault("sign", `${m[9]}: ${show(b)} against ${show(a)}`); } }],
    [new RegExp(`^The two scenarios put (.*) in (\\d{4}) at (${NUM}) and (${NUM})(.*)$`), (m) => { const g = itemsOf("s"); const v = f.scenario.map((s) => g.list.find((x) => x.v === s)?.value).filter((x) => x !== undefined); same(amount(m[3], m[5]), v[0], "first scenario"); same(amount(m[4], m[5]), v[1], "second scenario"); }],
    [/^Models are split on whether (.*) or (.*) (?:is|are) higher/, () => { const d = dimension ?? "m"; const g = itemsOf(d); const [a, b] = g.list; const n = g.common.length, up = g.common.filter((x) => a.g.find((z) => z.m === x).y.get(end) > b.g.find((z) => z.m === x).y.get(end)).length; if (up === n || up === 0) fault("claim", `not split: ${up} of ${n}`); }],
    [new RegExp(`^(.+?) and (.+?) are practically level in (\\d{4})(.*?): (${NUM}) against (${NUM})(.*)$`), (m) => { const l = itemsOf(dimension ?? "m").list; same(amount(m[5], m[7]), l[0].value, "higher"); same(amount(m[6], m[7]), l.at(-1).value, "lower"); if (l[0].value - l.at(-1).value > Math.abs(l[0].value) * 0.031) fault("claim", "not level"); }],
    [new RegExp(`^(.+?) (is|are|has|gives) (.*) in (\\d{4}): (${NUM}) against (${NUM})(.*)$`), (m) => { const d = m[2] === "has" ? "r" : m[2] === "gives" ? "m" : "v"; const l = itemsOf(d).list; const [a, b] = [l[0], l.at(-1)]; same(amount(m[5], m[7]), a.value, "higher"); same(amount(m[6], m[7]), b.value, "lower"); if (!labelOf(d, a.v)(m[1])) fault("claim", `highest is ${a.v}, not ${m[1]}`); if (/\blower\b/.test(m[3]) || /% below/.test(m[3])) fault("sign", "the first has the higher figure"); const than = /(?:than|of|above|as large as) ([^:]+?)(?: in .*)?$/.exec(m[3])?.[1]; if (d !== "v" && than && !labelOf(d, b.v)(than)) fault("claim", `lowest is ${b.v}, not ${than}`); const t = /(twice|[\d.]+ times) (as large as|the)/.exec(m[3]); if (t) times(t[1].replace(" times", ""), a.value / b.value, "ratio"); const p = /(\d+)% above/.exec(m[3]); if (p) percent(p[1], b.value, a.value, "gap"); }],
    [/^(.*) do(?:es)? not overtake (.*?)(?: on | in | world)(.*)by (\d{4})/, (m) => { const g = cross(end); if (g.some((x) => Math.sign(x.d) !== Math.sign(g.at(-1).d))) fault("claim", `order changes: ${g.map((x) => `${x.y}:${Number(x.d.toPrecision(3))}`).join(" ")}`); const w = g.at(-1).d > 0 ? g.a : g.b; if (!labelOf(dimension, w)(m[2])) fault("claim", `ahead is ${w}, not ${m[2]}`); }],
    [/^(.*?) overtakes? (.*?)(?: on | in | world)(.*)between (\d{4}) and (\d{4})/, (m) => { const g = cross(itemEnd() ?? end); const i = g.findIndex((x) => x.y === Number(m[5])); if (i < 1 || Math.sign(g[i].d) === Math.sign(g[i - 1].d)) fault("claim", `no crossing there: ${g.map((x) => `${x.y}:${Number(x.d.toPrecision(3))}`).join(" ")}`); else { const w = g[i].d > 0 ? g.a : g.b; if (!labelOf(dimension, w)(m[1])) fault("claim", `${w} goes ahead, not ${m[1]}`); } }],
    [/reach(es)? /, () => when()],
    [/^(?:.*, )?(?:m|M)odels (agree closely|do not agree|differ|are far apart)|^(?:.*, )?(both|all \w+) models show/i, (m) => agreement()],
    [/^Only (.*) covers (.*) here, so there is no second model/, (m) => { if (!sameModel(short(lead[0].m), m[1]) || (at(lead, end).length !== 1 && lead.length !== 1)) fault("only", `${lead.map((x) => x.m)}`); only(end); }],
    [/./, () => { const a = med(both, begin), b = med(both, end); if (!both.length || !headMove(a, b, say, "headline")) unread.push(say); }],
  ];
  const note = (t) => faults.push({ kind: "note", text: t });
  const path = (E) => { const g = at(lead, E); const y = known.filter((q) => q <= E && g.every((x) => x.y.has(q)) && (turn.years.length < 2 || q >= turn.years[0])); return y.map((q) => ({ y: q, v: med(g, q) })); };
  const itemEnd = () => { const c = table?.columns?.map((x) => Number(x.label)).filter((x) => x > 1900) ?? []; return c.at(-1); };
  const itemsOf = (d) => itemsFor(d, itemEnd() ?? end);
  function rank(d, who, highest, n, u) {
    const l = itemsOf(d).list.filter((x) => d !== "r" || x.v !== "World");
    if (!l.length) { fault("claim", "nothing to rank"); return 0; }
    const best = highest ? l[0] : l.at(-1);
    if (!labelOf(d, best.v)(who)) fault("claim", `${highest ? "highest" : "lowest"} is ${best.v} with ${show(best.value)}, not ${who}`);
    same(amount(n === "zero" ? "0" : n, u), best.value, "first");
    if (d === "m" && highest) { const all = at(raw.filter((x) => x.s === f.scenario[0] && x.r === places[0] && x.v === f.variable[0]), itemEnd() ?? end); const skipped = all.filter((x) => !l.some((z) => z.v === x.m)); if (skipped.length) note(`not ranked: ${skipped.map((x) => `${x.m} ${x.y.get(itemEnd() ?? end)} ${x.unit}`).join("; ")}`); }
    return l.length;
  }
  function cross(E) {
    const [a, b] = dimension === "v" ? f.variable : [...new Set(places)];
    const g = itemsFor(dimension, E);
    const ga = g.find((x) => x.v === a).g, gb = g.find((x) => x.v === b).g;
    const y = [...ga[0].y.keys()].filter((q) => q <= E && [...ga, ...gb].every((x) => x.y.has(q))).sort((p, q) => p - q);
    return Object.assign(y.map((q) => ({ y: q, d: med(ga, q) - med(gb, q) })), { a, b });
  }
  function onlyHere(y) {
    const others = [...new Set(at(raw.filter((x) => x.r === places[0] && x.v === f.variable[0]), y).map((x) => x.m))].filter((m) => !lead.some((x) => x.m === m && x.y.has(y)));
    if (others.length) fault("only", `the study also has it from ${others.join(", ")}`);
  }
  function only(y) {
    const others = [...new Set(at(raw.filter((x) => x.r === places[0] && x.v === f.variable[0]), y).map((x) => x.m))].filter((m) => !lead.some((x) => x.m === m && x.y.has(y)));
    const here = others.filter((m) => raw.some((x) => x.m === m && x.s === f.scenario[0] && x.r === places[0] && x.v === f.variable[0] && x.y.has(y)));
    if (here.length) fault("only", `also has it in the same scenario: ${here.join(", ")}`);
    else if (others.length) fault("only", `also has it under another scenario: ${others.join(", ")}`);
    const else1 = [...new Set(elsewhere.filter((x) => x.y.has(y) && !f.workspace_code.includes(x.w)).map((x) => `${short(x.m)} (${x.w})`))].filter((t) => !lead.some((x) => t.startsWith(short(x.m))));
    if (else1.length) fault("only-in-study", `other studies have it from ${else1.join(", ")}`);
  }
  function when() {
    const level = /(?:net zero|net-zero)/.test(say) ? 0 : (() => { const m = new RegExp(`reach(?:es)? (${NUM})(.*?) for `).exec(say); const p = amount(m[1], m[2]); return (p.v * p.u.mult) / U.size; })();
    const horizon = turn.years.at(-1) ?? Infinity;
    const up = U.dim === "°C"; // a temperature is reached from below
    const cross1 = (x) => { const p = [...x.y].filter(([y]) => y <= horizon).sort((a, b) => a[0] - b[0]); const from = p.findIndex(([y]) => y >= 2020); let i = p.findIndex(([, v], k) => k >= Math.max(0, from) && (up ? v >= level : v <= level)); const back = !up && i >= 0 && p.slice(i).some(([, v]) => v > level + Math.abs(level) * 0.01 + (level ? 0 : Math.max(...p.map((q) => Math.abs(q[1]))) * 0.02)); return { m: x.m, year: i < 0 ? undefined : p[i][0], from: i > 0 ? p[i - 1][0] : undefined, already: i === Math.max(0, from), back, last: p.at(-1) }; };
    const c = lead.map(cross1).filter((x) => x.last);
    const hit = c.filter((x) => x.year);
    const m = /^(None of the|Neither of the|Only one of|All|Both|\w+ of) ?(\w+)? models?/.exec(say.replace(/^.*?: /, ""));
    if (/^(None|Neither)/.test(say) && hit.length) fault("claim", `${hit.map((x) => `${x.m} in ${x.year}`).join(", ")}`);
    const total = /^(?:None of the|Neither of the|Only one of|All|\w+ of) (\w+) models/.exec(say)?.[1];
    if (total && counted(total) !== c.length) fault("count", `${c.length} models, says ${total}`);
    const some = /^(\w+) of (\w+) models reach/.exec(say);
    if (some && some[1] !== "None" && counted(some[1]) !== hit.length) fault("count", `${hit.length} reach it, says ${some[1]}`);
    if (/^Only one/.test(say) && hit.length !== 1) fault("count", `${hit.length} reach it`);
    if (/^(All|Both)/.test(say) && hit.length !== c.length) fault("count", `${hit.length} of ${c.length} reach it`);
    for (const x of hit) if (x.back) fault("claim", `${x.m} reaches it in ${x.year} and goes back above later`);
    for (const x of hit) if (x.already) note(`${x.m} is there from the start (${x.year})`);
    const whole = `${say} ${text}`;
    for (const x of hit.slice(0, 4)) { const s = new RegExp(`${short(x.m)}[^.;,]*?(?:between (\\d{4}) and (\\d{4})|in (\\d{4}))`).exec(whole.replace(/reaches [^.]*?, between/, "between")); if (s) { numbers++; const y = Number(s[2] ?? s[3]); if (y !== x.year) fault("number", `${x.m} reaches it in ${x.year}, says ${y}`); } }
    const one = /^Only one of \w+ models, (.+?), reaches/.exec(say)?.[1] ?? /^(\S+) (?:reaches|does not reach)/.exec(say)?.[1];
    if (one && !/^(None|Neither|Only|All|Both)$/.test(one) && !(/^Only/.test(say) ? hit : c).some((x) => sameModel(short(x.m), one))) fault("claim", `${one} is not the one`);
    const first = /the first by (\d{4}) and the last by (\d{4})/.exec(say);
    if (first) { numbers += 2; const y = sorted(hit.map((x) => x.year)); if (Number(first[1]) !== y[0] || Number(first[2]) !== y.at(-1)) fault("number", `first ${y[0]}, last ${y.at(-1)}`); }
    numbers++;
  }
  /** "All three models show it rising by 2050": no start year is named, so each model starts where it starts. */
  function pool(E) { return /models show .* (rising|falling) by/.test(say) ? at(lead, E) : both; }
  function agreement() {
    const both = pool(end);
    const [lo, hi] = range(both.length ? both : lead, end), v = med(both.length ? both : lead, end);
    const d = both.map((x) => dir(x.y.get(begin) ?? x.y.get(Math.min(...[...x.y.keys()].filter((y) => y >= begin))), x.y.get(end)));
    let m;
    if ((m = /within (\d+)% of each other/.exec(say))) Number(m[1]) === 1 && hi - lo < v * 0.01 ? numbers++ : percent(m[1], v, v + (hi - lo), "spread");
    if ((m = new RegExp(`from (${NUM}) to (${NUM})(.*)$`).exec(say))) { same(amount(m[1], m[3]), lo, "low"); same(amount(m[2], m[3]), hi, "high"); }
    if ((m = /(both|all (\w+)) models show .* (rising|falling)/i.exec(say))) { if (m[2] && counted(m[2]) !== both.length) fault("count", `${both.length} models`); if (d.some((x) => x !== (m[3] === "rising" ? 1 : -1))) fault("claim", `directions ${d}`); }
    if ((m = /(\w+) shows? a rise and (\w+) a fall/.exec(say))) { if (counted(m[1]) !== d.filter((x) => x === 1).length || counted(m[2]) !== d.filter((x) => x === -1).length) fault("count", `directions from ${begin}: ${d}`); }
  }

  const lines = [
    [/^In (\d{4}) it was (zero|(\d+(?:\.\d+)?)%)$/, (m) => { const v = med(there, Number(m[1])); numbers++; if (m[2] === "zero" ? Math.abs(v) > 1e-9 : Math.abs(v - Number(m[3])) > 0.51) fault("number", `in ${m[1]}: says ${m[2]}, is ${show(v)}`); }],
    [/^Both \S+ and \S+ give zero in both years$/, () => { if (both.length !== 2 || both.some((x) => x.y.get(begin) || x.y.get(end))) fault("claim", "not zero"); }],
    [/ with zero in both years$|gives zero in both years$/, () => { for (const x of both) if (x.y.get(begin) || x.y.get(end)) fault("claim", `${x.m} is not zero`); onlyHere(end); }],
    [/^Each share is worked out inside one model$/, () => {}],
    [/^Counted here: (.*)$/, (m) => { const n = m[1].split(/, | and /).length; if (n !== f.variable.length - 1) fault("count", `${f.variable.length - 1} parts`); }],
    [/^No other model in this study has comparable results here\. It goes|^No other model in this study has comparable results/, () => { const o = [...new Set(at(raw.filter((x) => x.s === f.scenario[0] && x.r === places[0] && x.v === f.variable[0] && published(x.unit).dim === U.dim && !lead.some((l) => l.m === x.m)), end).map((x) => x.m))]; if (o.length) fault("only", `comparable: ${o}`); }],
    [/^((?:It|[A-Z][\w-]+(?: “42”)?) is the only model in this study that covers this)(, going (from .*))?$/, (m) => { onlyHere(end); if (m[3]) { const t = new RegExp(`from (almost nothing|${NUM})(.*?) to (${NUM}|zero)(.*)$`).exec(m[3]); const x = both[0]; if (both.length !== 1) fault("count", `${both.length} models`); if (!t) return unread.push(m.input); if (/\d/.test(t[1])) same(amount(t[1], said(printed(t[1]).money, t[2]) && t[2].trim() ? t[2] : t[4]), x.y.get(begin), "start"); same(amount(t[3] === "zero" ? "0" : t[3], t[4]), x.y.get(end), "end"); } }],
    [/^No other model in this study covers this/, () => onlyHere(end)],
    [new RegExp(`^(.*) shows? a (fall|rise) instead, and results for (\\d{4}) run from (${NUM}) \\((.*?)\\) to (${NUM})(.*?) \\((.*?)\\)$`), (m) => { const [lo, hi] = range(both, end); same(amount(m[4], m[7]), lo, "low"); same(amount(m[6], m[7]), hi, "high"); who(m[5], lo); who(m[8], hi); const odd = both.filter((x) => dir(x.y.get(begin), x.y.get(end)) === (m[2] === "fall" ? -1 : 1)).map((x) => short(x.m)); const named = m[1].split(/, | and /); if (odd.length !== named.length || named.some((n) => !odd.some((o) => sameModel(o, n)))) fault("claim", `${m[2]}: ${odd}`); }],
    [/^Each figure is the median of the (?:(\w+) to )?(\w+) models that report the place/, (m) => { const n = itemsOf("r").map((x) => x.g.length); if (counted(m[2]) !== Math.max(...n) || counted(m[1] ?? m[2]) !== Math.min(...n)) fault("count", `${Math.min(...n)} to ${Math.max(...n)} models`); }],
    [/^(\w+) more models? stops? before then/, (m) => { const E = peakEnd(); const n = lead.filter((x) => !x.y.has(E)).length; if (counted(m[1]) !== n) fault("count", `${n} stop before ${E}`); }],
    [/^(.*) (?:comes?) out (higher|lower) still, but fewer than (\d+) models report (?:it|them)$/, () => {}],
    [new RegExp(`^(\\S+) is above zero again in (\\d{4}), at (${NUM})(.*)$`), (m) => { const x = byName(lead, m[1]); same(amount(m[3], m[4]), x?.y.get(Number(m[2])), "again"); }],
    [/^(?:(\S+), the one model that runs to (\d{4}),|Of the (\w+) models that run to (\d{4}), (.*?)) (peaks?|ha(?:s|ve) (?:its|their) low point) (?:around (\d{4})|only after 2050)$/, (m) => { const E = Number(m[2] ?? m[4]); const long = lead.filter((x) => x.y.has(E)); if (long.length !== (m[2] ? 1 : counted(m[3]))) fault("count", `${long.length} run to ${E}`); for (const n of (m[1] ?? m[5]).split(/, | and /)) { const x = byName(long, n); const t = x && extreme(x, E, /^peak/.test(m[6])); if (!t || (m[7] ? t !== Number(m[7]) : t <= 2050)) fault("claim", `${n}: ${t}`); } }],
    [/^It is measured in another unit, so the chart shows/, () => {}],
    [/^I divide the published total|^The chart shows the totals|^In \d{4} it was [\d.]+$/, () => {}],
    [/^Across (\w+) models, the (?:median|middle result) goes from (almost nothing|zero|[−$€\d.,]+)(.*?) to ([−$€\d.,]+)(.*)$/, (m) => { if (counted(m[1]) !== both.length) fault("count", `says ${m[1]} models, ${both.length} have ${begin} and ${end}`); const a = med(both, begin), b = med(both, end); if (/\d/.test(m[2])) same(amount(m[2].replace(/[.,]$/, ""), said(printed(m[2]).money, m[3]) && m[3].trim() ? m[3] : m[5]), a, "median start"); else if (Math.abs(a) > Math.abs(b) * 0.021) fault("claim", `almost nothing: ${show(a)}`); same(amount(m[4], m[5]), b, "median end"); }],
    [/^That is the (?:median|middle result) of (\w+) models(?:, which run from (\S+) \((.*?)\) to (\S+)(.*?) \((.*?)\))?(?:, which all land close to it(?:, from (\S+) to (\S+)(.*))?)?\.?$/, (m) => { const n = pair || /from almost nothing| to .* by /.test(say) && both.length ? both.length : there.length; if (counted(m[1]) !== there.length && counted(m[1]) !== both.length) fault("count", `says ${m[1]}, ${there.length} have ${end}`); const [lo, hi] = range(lead, end); if (m[2]) { same(amount(m[2], m[5]), lo, "low"); same(amount(m[4], m[5]), hi, "high"); who(m[3], lo); who(m[6], hi); } if (/land close/.test(m[0]) && hi - lo > Math.abs(med(lead, end)) * 0.031) fault("claim", "not close"); if (m[7]) { same(amount(m[7], m[9]), lo, "low"); same(amount(m[8], m[9]), hi, "high"); } }],
    [/^That is the (?:median|middle result) of (.*?); one by one, their (highest|lowest) years run from (\d{4}) to (\d{4})/, (m) => { const E = peakEnd(); const g = at(lead, E); const y = sorted(g.map((x) => extreme(x, E, m[2] === "highest"))); numbers += 2; if (y[0] !== Number(m[3]) || y.at(-1) !== Number(m[4])) fault("number", `peak years ${y}`); const n = /^(\w+) models/.exec(m[1]); if (n && counted(n[1]) !== new Set(g.map((x) => x.m)).size) fault("count", `${g.length} models`); }],
    [/^(?:All (\w+)|Both) models put it in (\d{4})/, (m) => { m[1] ??= "two"; const E = peakEnd(); const g = at(lead, E); const high = !/lowest|low point|bottom/.test(say); if (counted(m[1]) !== g.length || g.some((x) => extreme(x, E, high) !== Number(m[2]))) fault("claim", `${g.map((x) => extreme(x, E, high))}`); numbers++; }],
    [new RegExp(`^(\\S+) falls most, by (\\d+)%, and (\\S+) least, by (\\d+)%`), (m) => { const p = both.map((x) => ({ m: x.m, p: (1 - x.y.get(end) / x.y.get(begin)) * 100 })).sort((a, b) => b.p - a.p); percent(m[2], 100, 100 - p[0].p, "largest fall"); percent(m[4], 100, 100 - p.at(-1).p, "smallest fall"); if (!sameModel(short(p[0].m), m[1]) || !sameModel(short(p.at(-1).m), m[3])) fault("claim", `${p[0].m} falls most, ${p.at(-1).m} least`); }],
    [new RegExp(`^Results for (\\d{4}) run from (${NUM}) \\((.*?)\\) to (${NUM})(.*?) \\((.*?)\\)`), (m) => { const E = Number(m[1]), g = / peaks? | highest at | peak by| lowest at |low point|bottom out/.test(say) ? lead : both; const [lo, hi] = range(g, E); same(amount(m[2], m[5]), lo, "low"); same(amount(m[4], m[5]), hi, "high"); who(m[3], lo, E); who(m[6], hi, E); }],
    [new RegExp(`^(.*) shows? a (fall|rise) instead, and results for (\\d{4}) run from (${NUM}) to (${NUM})(.*)$`), (m) => { const [lo, hi] = range(both, end); same(amount(m[4], m[6]), lo, "low"); same(amount(m[5], m[6]), hi, "high"); const odd = both.filter((x) => dir(x.y.get(begin), x.y.get(end)) === (m[2] === "fall" ? -1 : 1)).map((x) => short(x.m)); const named = m[1].split(/, | and /); if (odd.length !== named.length || named.some((n) => !odd.some((o) => sameModel(o, n)))) fault("claim", `${m[2]}: ${odd}`); }],
    [new RegExp(`^(\\w+) shows? a rise and (\\w+) a fall; in (\\d{4}) they run from (${NUM}) \\((.*?)\\) to (${NUM})(.*?) \\((.*?)\\)`), (m) => { const d = both.map((x) => dir(x.y.get(begin), x.y.get(end))); if (counted(m[1]) !== d.filter((x) => x === 1).length || counted(m[2]) !== d.filter((x) => x === -1).length) fault("count", `directions ${d}`); const [lo, hi] = range(both, end); same(amount(m[4], m[7]), lo, "low"); same(amount(m[6], m[7]), hi, "high"); who(m[5], lo); who(m[8], hi); }],
    [/^All of them land close to that/, () => { const [lo, hi] = range(both, end); if (hi - lo > Math.abs(med(both, end)) * 0.031) fault("claim", "not close"); }],
    [new RegExp(`^They land close together in \\d{4}, from (${NUM}) to (${NUM})(.*)$`), (m) => { const [lo, hi] = range(both, end); same(amount(m[1], m[3]), lo, "low"); same(amount(m[2], m[3]), hi, "high"); }],
    [/^The (high|low) point comes earlier, around (\d{4})/, (m) => { numbers++; const y = known.filter((q) => q >= begin && q <= end && both.every((x) => x.y.has(q))); const e = y.map((q) => ({ q, v: med(both, q) })).reduce((a, b) => ((m[1] === "high" ? b.v > a.v : b.v < a.v) ? b : a)); if (e.q !== Number(m[2])) fault("claim", `${m[1]} point in ${e.q}`); if (e.q === end || e.q === begin) fault("claim", "at an end of the period"); }],
    [/^(It is the only model that covers this|\S+ goes|It), ?(?:going )?|^\S+ goes from [^;]*$/, (m) => { const t = new RegExp(`from (almost nothing|${NUM})(.*?) to (${NUM}|zero)(.*)$`).exec(m.input); const x = both[0]; if (/only model/.test(m.input)) only(end); if (both.length !== 1) fault("count", `${both.length} models`); if (t && x) { if (/\d/.test(t[1])) same(amount(t[1], said(printed(t[1]).money, t[2]) && t[2].trim() ? t[2] : t[4]), x.y.get(begin), "start"); same(amount(t[3] === "zero" ? "0" : t[3], t[4]), x.y.get(end), "end"); } }],
    [/^No other model covers this/, () => only(end)],
    [/^This is what (.*) gives/, (m) => { if (!byName(lead, m[1])) fault("model", m[1]); }],
    [new RegExp(`^(\\S+(?: “42”)?) goes from (${NUM}) to (${NUM})(.*?); (\\S+(?: “42”)?) goes from (${NUM}) to (${NUM})(.*)$`), (m) => { for (const [n, a, b, u] of [[m[1], m[2], m[3], m[4]], [m[5], m[6], m[7], m[8]]]) { const x = byName(both, n); if (!x) { fault("model", `${n} has no such line`); continue; } same(amount(a, u), x.y.get(begin), `${n} start`); same(amount(b, u), x.y.get(end), `${n} end`); } if (both.length !== 2) fault("count", `${both.length} models`); }],
    [/^(\S+(?: “42”)?) gives the higher figure and (.*?) the lower/, (m) => { const [lo, hi] = range(lead, end); who(m[1], hi); who(m[2], lo); }],
    [/^(.*) and (.*) agree on this/, () => { const [lo, hi] = range(lead, end); if (hi - lo > Math.abs(hi) * 0.031) fault("claim", "do not agree"); }],
    [/^(?:The (?:median|middle result)|That) is (\d+)% (higher|lower) than in (\d{4})/, (m) => { const a = med(there, Number(m[3])), b = med(there, end); if (at(there, Number(m[3])).length !== there.length) fault("count", `not all have ${m[3]}`); percent(m[1], a, b, "change"); if ((m[2] === "higher") !== b > a) fault("sign", "change"); if (a < 0 || b < 0) fault("sign", `a percentage with negative values: ${show(a)} to ${show(b)}`); }],
    [/^(?:The (?:median|middle result)|That) is (twice|[\d.]+ times) the (\d{4}) level/, (m) => times(m[1].replace(" times", ""), med(there, end) / med(there, Number(m[2])), "level")],
    [/^(?:The (?:median|middle result)|That) is about the same as in (\d{4})/, (m) => { const a = med(there, Number(m[1])), b = med(there, end); if (dir(a, b)) fault("claim", `${show(a)} to ${show(b)}`); }],
    [new RegExp(`^In (\\d{4}) the figure was (${NUM})(.*)$`), (m) => same(amount(m[2], m[3]), med(there, Number(m[1])), "earlier figure")],
    [new RegExp(`^(Under|In the) (.*?) the (?:median|middle result) is (higher|lower), at (${NUM})(.*?) \\(range (${NUM}) to (${NUM})\\)`), (m) => { const g = second(m[2]); if (!g) return; same(amount(m[4], m[5]), med(g, end), "other scenario"); const [lo, hi] = range(g, end); same(amount(m[6], m[5]), lo, "other low"); same(amount(m[7], m[5]), hi, "other high"); const own = med(at(lead, end).filter((x) => g.some((z) => z.m === x.m)), end); if ((m[3] === "higher") !== med(g, end) > own) fault("sign", `other scenario ${show(med(g, end))}, lead ${show(own)}`); const head = med(both.length ? both : lead, end); if ((m[3] === "higher") !== med(g, end) > head) fault("claim", `“${m[3]}” than ${show(own)} for the shared models, but the headline figure is ${show(head)}`); }],
    [new RegExp(`^(Under|In the) (.*?) (?:the two|two models) give (${NUM}) to (${NUM})(.*)$`), (m) => { const g = second(m[2]); if (!g) return; const [lo, hi] = range(g, end); same(amount(m[3], m[5]), lo, "other low"); same(amount(m[4], m[5]), hi, "other high"); if (/the two give/.test(m[0]) !== (there.length === 2)) fault("claim", `“the two”, but the lead has ${there.length} models`); }],
    [new RegExp(`^(Under|In the) (.*?) the (\\d{4}) figure is (higher|lower), at (${NUM})(.*)$`), (m) => { const g = second(m[2]); if (!g) return; same(amount(m[5], m[6]), med(g, Number(m[3])), "other scenario"); const own = med(at(lead, end).filter((x) => g.some((z) => z.m === x.m)), end); if ((m[4] === "higher") !== med(g, end) > own) fault("sign", "other scenario"); if (there.length > 1) fault("claim", `one model (${g.map((x) => x.m)}) set against ${there.length}`); }],
    [/^(Under|In the) (.*?) the picture is almost the same/, (m) => { const g = second(m[2]); if (!g) return; const own = med(at(lead, end).filter((x) => g.some((z) => z.m === x.m)), end); if (Math.abs(med(g, end) - own) > Math.abs(own) * 0.031) fault("claim", `${show(own)} and ${show(med(g, end))}`); }],
    [new RegExp(`^Next (?:is|are) (.*?) with (${NUM}|zero)(.*?)(?:([;,]) (.*))?$`), (m) => { const l = ranked(); const x = l[1]; if (!x) return fault("claim", "no second"); if (!labelOf(l.d, x.v)(m[1])) fault("claim", `second is ${x.v}, not ${m[1]}`); same(amount(m[2] === "zero" ? "0" : m[2], m[3]), x.value, "second"); const g = m[5] ?? ""; const a = l[0].value, b = x.value; const w = /^(.+?) is (?:twice|[\d.,$]+)/.exec(g)?.[1]; if (w && !labelOf(l.d, l[0].v)(w)) fault("claim", `first is ${l[0].v}, not ${w}`); let q; if ((q = /(twice|[\d.]+ times) as high/.exec(g))) times(q[1].replace(" times", ""), Math.max(a / b, b / a), "ratio"); else if ((q = /is (\d+)% (higher|lower)/.exec(g))) { percent(q[1], b, a, "gap"); if ((q[2] === "higher") !== a > b) fault("sign", "gap"); } else if ((q = /^(\d+)% (higher|lower)/.exec(g))) { percent(q[1], a, b, "gap"); if ((q[2] === "higher") !== b > a) fault("sign", "gap"); } else if (/practically level/.test(g) && Math.abs(a - b) > Math.max(Math.abs(a), Math.abs(b)) * 0.032) fault("claim", "not level"); else if ((q = new RegExp(`is (${NUM})(.*) (above|below) that`).exec(g))) same(amount(q[1], q[2]), Math.abs(a - b), "gap"); }],
    [new RegExp(`^The other (\\w+) are between (${NUM}) and (${NUM})(.*)$`), (m) => { const v = ranked().slice(2).map((x) => x.value); if (counted(m[1]) !== v.length) fault("count", `${v.length} others`); same(amount(m[2], m[4]), Math.min(...v), "others low"); same(amount(m[3], m[4]), Math.max(...v), "others high"); }],
    [new RegExp(`^The other (\\w+) are at about (${NUM})(.*)$`), (m) => { const v = ranked().slice(2).map((x) => x.value); same(amount(m[2], m[3]), v[0], "others"); if (counted(m[1]) !== v.length) fault("count", `${v.length} others`); }],
    [new RegExp(`^((?!By |In ).{2,40}) is at (${NUM})(.*)$`), (m) => { const l = ranked(); same(amount(m[2], m[3]), l[2]?.value, "third"); if (l[2] && !labelOf(l.d, l[2].v)(m[1])) fault("claim", `third is ${l[2].v}, not ${m[1]}`); }],
    [new RegExp(`^That makes it an outlier: the (?:median|middle result) of all (\\w+) is (${NUM})(.*)$`), (m) => { const v = ranked().map((x) => x.value); if (counted(m[1]) !== v.length) fault("count", `${v.length}`); same(amount(m[2], m[3]), mid(v), "median of all"); }],
    [/^Their results for \d{4} are practically the same/, () => { const l = ranked(); if (Math.abs(l[0].value - l[1].value) > Math.abs(l[0].value) * 0.051) fault("claim", `${show(l[0].value)}, ${show(l[1].value)}`); }],
    [/^It is also the (highest|lowest) (under|in the) (.*)$/, (m) => { const g = second(m[3]); if (!g) return; const l = sorted(at(g, end).map((x) => x.y.get(end))); const w = ranked()[0].v; const x = g.find((z) => z.m === w)?.y.get(end); if (x !== (m[1] === "highest" ? l.at(-1) : l[0])) fault("claim", `${w} is not`); }],
    [new RegExp(`^(Under|In the) (.*?) it is (\\S+) instead, with (${NUM})(.*)$`), (m) => { const g = second(m[2]); if (!g) return; const high = /highest|most/.test(say); const [lo, hi] = range(g, end); same(amount(m[4], m[5]), high ? hi : lo, "other first"); const x = byName(g, m[3]); if (x?.y.get(end) !== (high ? hi : lo)) fault("claim", `not ${m[3]}`); }],
    [/^Each figure is the (median|middle result|midpoint) of the (?:same )?(\w+) models/, (m) => { const n = itemsOf(dimension ?? "s").common?.length; if (n !== counted(m[2])) fault("count", `${n} models cover all`); }],
    [/^All figures come from (.*)$/, (m) => { const c = itemsOf(dimension ?? "s").common; if (c.length !== 1 || !sameModel(short(c[0]), m[1])) fault("claim", `${c}`); }],
    [new RegExp(`^(By|In) (\\d{4}) (?:it is at|it gives) (${NUM})(.*)$`), (m) => same(amount(m[3], m[4]), med(lead, Number(m[2])), "end value")],
    [new RegExp(`^In (\\d{4}) they give (${NUM}) to (${NUM})(.*)$`), (m) => { const [lo, hi] = range(lead, Number(m[1])); same(amount(m[2], m[4]), lo, "low"); same(amount(m[3], m[4]), hi, "high"); }],
    [/^(Both|All \w+|\w+ of the \w+) (?:models )?gives? the higher figure (for|under|in) ?(.*)$/, (m) => higher(m)],
    [/^(Both|All \w+) models give the higher figure (for|under|in) ?(.*)$/, (m) => higher(m)],
    [new RegExp(`^Across the (\\w+) models that cover both, the (?:median|middle result|midpoint) is (${NUM})(.*?) \\(range (${NUM}) to (${NUM})\\) (for |under |in )(.*?) and (${NUM}) \\((${NUM}) to (${NUM})\\)(.*)$`), (m) => { const d = dimension ?? (f.scenario.length > 1 ? "s" : "m"); const g = itemsOf(d); if (g.common.length !== counted(m[1])) fault("count", `${g.common.length} models cover both`); const E = itemEnd() ?? end; const order = d === "v" ? f.variable : d === "r" ? places : f.scenario; const [a, b] = order.map((v) => g.find((x) => x.v === v)).filter(Boolean); same(amount(m[2], m[3]), med(a.g, E), "first median"); same(amount(m[8], m[3]), med(b.g, E), "second median"); const [l1, h1] = range(a.g, E), [l2, h2] = range(b.g, E); same(amount(m[4], m[3]), l1, "first low"); same(amount(m[5], m[3]), h1, "first high"); same(amount(m[9], m[3]), l2, "second low"); same(amount(m[10], m[3]), h2, "second high"); }],
    [new RegExp(`^Both figures come from (.*?), (${NUM})(.*?) and (${NUM})$`), (m) => { const d = dimension ?? "s"; const g = itemsOf(d); const order = d === "v" ? f.variable : d === "r" ? places : f.scenario; const [a, b] = order.map((v) => g.list.find((x) => x.v === v)).filter(Boolean); same(amount(m[2], m[3]), a.value, "first"); same(amount(m[4], m[3]), b.value, "second"); if (g.common.length !== 1 || !sameModel(short(g.common[0]), m[1])) fault("claim", `both have ${g.common}, not ${m[1]}`); }],
    [/^No single model covers both/, () => { const d = dimension ?? "s"; if (itemsOf(d).common.length) fault("claim", `${itemsOf(d).common} does`); }],
    [new RegExp(`^(?:The lowest is “(.*?)” and the highest “(.*?)”\\. )?In between: (.*)$`), (m) => { const d = dimension ?? (/“/.test(m[3]) ? "s" : "m"); const l = itemsOf(d).list.filter((x) => d !== "r" || x.v !== "World" || turn.regions.includes("World")).slice(1, -1); const got = [...m[3].matchAll(new RegExp(`“?([^,“”]+?)”? at (${NUM})([^,]*?)(?=,| and |$)`, "g"))]; const tail = got.at(-1)?.[3] ?? ""; got.forEach((g, i) => { const x = l[i]; if (!x) return fault("count", "more than there are"); same(amount(g[2], tail), x.value, `between ${i + 1}`); if (!labelOf(d, x.v)(g[1].trim().replace(/^and /, ""))) fault("claim", `${x.v}, not ${g[1]}`); }); }],
    [new RegExp(`^The gap is (${NUM})(.*)$`), (m) => { const l = itemsOf(dimension ?? "m").list; same(amount(m[1], m[2]), l[0].value - l.at(-1).value, "gap"); }],
    [/^Models differ from each other by more than that/, () => { const g = itemsOf(dimension ?? (f.scenario.length > 1 ? "s" : "m")); const E = itemEnd() ?? end; const s = Math.max(...g.map((x) => { const [a, b] = range(x.g, E); return b - a; })); if (s <= g.list[0].value - g.list.at(-1).value) fault("claim", "they do not"); }],
    [new RegExp(`^In (\\d{4}) it was the other way round: (${NUM}) for (.*?) and (${NUM}) for (.*)$`), (m) => { const d = dimension ?? "m"; const g = itemsOf(d); for (const [v, l] of [[m[2], m[3]], [m[4], m[5]]]) { const x = g.find((q) => labelOf(d, q.v)(l)); numbers++; const t = x && med(x.g, Number(m[1])); const p = printed(v); if (t === undefined) fault("claim", `no ${l}`); else { const k = Object.values({ a: 1, ...MAG }).find((q) => Math.abs(t * U.size / q - p.v) <= p.half * 1.02); if (!k) fault("number", `${l} in ${m[1]}: says ${v}, is ${show(t)}`); } } }],
    [/^From (\d{4}), (.*)$/, (m) => { const d = dimension ?? "m"; const g = itemsOf(d); const E = itemEnd() ?? end; const [first, ...rest] = g.list; const lastOne = g.list.at(-1); const cut = (x) => { const label = m[2].split(/ and (?=[^ ]+(?: [^ ]+){0,3} (?:falls?|rises?|grows?|stays?|goes|go|more than|roughly) )/); return label; }; const parts = cut(); for (const p of parts) { const x = g.list.find((q) => { const t = /^(.*?) (?:falls?|rises?|grows?|stays?|goes|go|more than|roughly)\b/.exec(p)?.[1]; return t && labelOf(d, q.v)(t); }); if (!x) { unread.push(`part: ${p}`); continue; } headMove(med(x.g, Number(m[1])), x.value, p.replace(/ by (\d)/, " by about $1").replace(/ by half/, " by about half").replace(/ ([a-z]+)fold/, " about $1fold").replace("about about", "about"), `since ${m[1]}, ${x.v}`) || unread.push(`part: ${p}`); } }],
    [new RegExp(`^In (\\d{4}), (.*?) is lowest at (${NUM})(.*?) and (.*?) highest at (${NUM})(.*?)(?:, (twice|[\\d.]+ times) as much)?$`), (m) => { const E = Number(m[1]), g = pool(E).length ? pool(E) : lead; const [lo, hi] = range(g, E); same(amount(m[3], m[4]), lo, "lowest"); same(amount(m[6], m[7]), hi, "highest"); who(m[2], lo, E); who(m[5], hi, E); if (m[8]) times(m[8].replace(" times", ""), hi / lo, "ratio"); }],
    [new RegExp(`^The (?:median|middle result) of the (\\w+) is (${NUM})(.*)$`), (m) => { const g = pool(end).length ? pool(end) : lead; if (counted(m[1]) !== at(g, end).length) fault("count", `${g.length}`); same(amount(m[2], m[3]), med(g, Number(/In (\d{4}),/.exec(text)?.[1]) || end), "median"); }],
    [/^(\w+) (rise|fall) from (\d{4}); (.*?) (?:goes|go) the other way/, (m) => { const d = both.map((x) => dir(x.y.get(Number(m[3])), x.y.get(end))); if (d.filter((x) => x === (m[2] === "rise" ? 1 : -1)).length !== counted(m[1])) fault("count", `directions ${d}`); }],
    [/^Most move the same way from (\d{4}); (.*?) (?:goes|go) the other way/, (m) => { const d = both.map((x) => ({ m: short(x.m), d: dir(x.y.get(Number(m[1])), x.y.get(end)) })); const up = d.filter((x) => x.d > 0), down = d.filter((x) => x.d < 0); const odd = up.length >= down.length ? down : up; const n = m[2].split(/, | and /); if (n.length !== odd.length || n.some((q) => !odd.some((o) => sameModel(o.m, q)))) fault("claim", JSON.stringify(d)); if (Math.max(up.length, down.length) <= d.length / 2) fault("claim", `“most”: ${up.length} up, ${down.length} down of ${d.length}`); }],
    [/^(.*) shows? hardly any change from (\d{4})/, (m) => { for (const n of m[1].split(/, | and /)) { const x = byName(both, n); if (!x || dir(x.y.get(Number(m[2])), x.y.get(end))) fault("claim", n); } }],
    [new RegExp(`(still emits|stands at) (${NUM})(.*?) in (\\d{4})$`), (m) => { const n = /(?:The closest, |Of the others, )?([^ ,]+(?: “42”)?)(?:,| comes| does)/.exec(m.input)?.[1]; const g = lead.filter((x) => x.y.has(Number(m[4]))); const x = m.input.startsWith("It ") ? lead[0] : byName(g, n); if (!x) return unread.push(m.input); same(amount(m[2], m[3]), x.y.get(Number(m[4])), `${n} last`); if (m[1] === "still emits" && x.y.get(Number(m[4])) < 0) fault("sign", "emits a negative amount"); }],
    [new RegExp(`^(\\S+) is furthest away, at (${NUM})(.*)$`), (m) => { const x = byName(lead, m[1]); const E = Math.min(...lead.map((q) => Math.max(...q.y.keys())), turn.years.at(-1) ?? 9999); if (!x) fault("claim", `no ${m[1]} here`); else { same(amount(m[2], m[3]), x.y.get(E) ?? [...x.y.values()].at(-1), "furthest"); } }],
    [/^Those that run to (\d{4}) do not get there later either/, () => {}],
    [/^(Under|In the) (.*?) (none|it|both|all|\w+ of \w+)(?: \w+)? (?:does|do|gets there)( too| either)?$/, (m) => { const g = second(m[2]); if (!g) return; const n = g.filter((x) => [...x.y].some(([y, v]) => y >= 2020 && v <= 0)).length; if (/net zero/.test(say)) { numbers++; if (m[3] === "none" ? n : /of/.test(m[3]) ? counted(m[3].split(" ")[0]) !== n || counted(m[3].split(" ")[2]) !== g.length : n !== g.length) fault("count", `${n} of ${g.length} reach it`); } }],
    [/^Only the (.*) scenario has results here/, () => { const more = [...new Set(raw.filter((x) => x.r === places[0] && f.variable.includes(x.v) && x.s !== f.scenario[0] && f.modelName.includes(x.m)).map((x) => x.s))]; if (more.length) fault("claim", `“${"only one scenario has results"}”, but these do too: ${more.slice(0, 5).join(", ")}`); if (/^Compare .* and /i.test(turn.q)) fault("asked", "one of the two things to compare is dropped, and the reason given is about scenarios"); }],
    [new RegExp(`^It gives (${NUM})(.*) in (\\d{4})$`), (m) => same(amount(m[1], m[2]), med(lead, Number(m[3])), "its value")],
    [/^\S+ has no results for this, so these are the models that do/, (m) => { if (/^\d{4} /.test(m[0])) fault("words", `a year read as a model: “${m[0]}”`); }],
    [/^I (?:rank|divide)|gets there (between|in) \d{4}|^Results (are published|end|start)|^These are model results|^One model shows|^Models differ because|^“.*” means that|^Their highest warming|^There (is|are) no separate|not (published|reported) (here|separately)|have? no results|not in this data|This study has no/, (m) => { const u = /^Results are published for (\d{4}) and (\d{4}) but not (\d{4}), so this uses (\d{4})/.exec(m.input); if (u) { numbers++; const w = Number(u[3]); const lo = known.filter((y) => y < w).at(-1), hi = known.find((y) => y > w); if (known.includes(w) || lo !== Number(u[1]) || hi !== Number(u[2])) fault("claim", `published ${lo}, ${hi}`); } }],
    [/ (?:between \d{4} and \d{4}|(?:by|in) \d{4})(?: under .*)?(?:; but models differ widely)?$/, (m) => { const other = f.variable.length === 1 && /another unit/.test(text); if (!other) unread.push(m.input); else note(`told in a sentence, not recomputed: ${m.input}`); }],
  ];
  function second(t) { const plain = (x) => x.toLowerCase().replace(/[_|]/g, " "); const s = f.scenario.slice(1).find((x) => (kindSaid(t) && kindOf(x) === kindSaid(t)) || plain(t).includes(plain(x))); if (!s) { fault("scenario", `“${t}” is not among ${f.scenario}`); return; } const g = at(by({ s }), end).filter((x) => (both.length ? both : lead).some((z) => z.m === x.m)); return g.length ? g : at(by({ s }), end); }
  function who(n, value, y = end) { const x = byName(at(lead, y), n); if (!x || Math.abs(x.y.get(y) - value) > Math.abs(value) * 1e-6) fault("claim", `${n} is not the one with ${show(value)}`); }
  function extreme(x, E, high) { return [...x.y].filter(([y]) => y <= E && (turn.years.length < 2 || y >= turn.years[0])).sort((a, b) => a[0] - b[0]).reduce((a, b) => ((high ? b[1] > a[1] : b[1] < a[1]) ? b : a))[0]; }
  function peakEnd() { return Number(/(?:By|In) (\d{4}) (?:it|they)/.exec(text)?.[1] ?? /Results for (\d{4}) run from/.exec(text)?.[1] ?? end); }
  function ranked() { const d = / gives the | and .* share/.test(say) && !dimension ? "m" : / in \d{4} (is|are) (highest|lowest)/.test(say) ? "s" : dimension ?? "m"; const l = itemsOf(d).list.filter((x) => d !== "r" || x.v !== "World"); if (/lowest|least|smallest|smaller/.test(say)) l.reverse(); return Object.assign(l, { d }); }
  function higher(m) { const d = dimension ?? "s"; const g = itemsOf(d); const E = itemEnd() ?? end; const x = g.list.find((q) => labelOf(d, q.v)(d === "s" ? `${m[2]} ${m[3]}` : m[3])); if (!x) return fault("claim", `who is “${m[3]}”`); const o = g.list.find((q) => q !== x); const n = g.common.filter((c) => x.g.find((z) => z.m === c).y.get(E) > o.g.find((z) => z.m === c).y.get(E)).length; const w = /^Both/.test(m[1]) ? 2 : counted(m[1].replace(/^All /, "").split(" ")[0]); numbers++; if (n !== w) fault("count", `${n} of ${g.common.length} give the higher figure`); }

  const run = (list, s) => { sentences++;
    s = s.replace(new RegExp(`( to )(${NUM}(?: [a-z]+)*?) in (Model “42”|[A-Z][A-Z0-9-]+)(?=\\))`, "g"), (_, to, v, n) => { const E = itemEnd() ?? end; const x = rows.filter((q) => sameModel(short(q.m), n) && q.y.has(E)); numbers++; if (!x.length) fault("model", `${n} is not in the range`); else if (!x.some((q) => Object.values({ a: 1, ...MAG }).some((k) => Math.abs(q.y.get(E) * U.size / k - printed(v.split(" ")[0]).v) <= printed(v.split(" ")[0]).half * 1.02))) fault("number", `${n} has no ${v}`); return to + v; });
 for (const [re, f1] of list) { const m = re.exec(s); if (m) { claims++; try { f1(m); } catch (error) { unread.push(`${s}  (${error.message})`); } return; } } unread.push(s); };
  if (say) run(heads, say.replace(/^That does not change the picture: (.)/, (_, c) => c.toUpperCase()));
  // "In between" starts with the extremes in front of it; everything else is one claim per sentence.
  const parts = text.replace(/ \[1\]/g, "").split(/(?<=[\p{L}\d)”%])\.(?:\s+|$)(?=[A-Z“]|$)/u).map((s) => s.trim()).filter(Boolean);
  for (let i = 0; i < parts.length; i++) { if (/^The lowest is “/.test(parts[i]) && parts[i + 1]) { parts[i + 1] = `${parts[i]}. ${parts[i + 1]}`; continue; } run(lines, parts[i].replace(/\.$/, "")); }

  const source = /according to ([^,.]+?)\.?$/.exec(say)?.[1];
  if (source) { const g = [...new Set((both.length ? both : lead).map((x) => x.m))]; if (g.length !== 1 || !sameModel(short(g[0]), source)) fault("model", `according to ${source}, rows are from ${g.join(", ")}`); }
  if (/rises? or rises?|falls? or falls?/.test(say)) fault("words", "rise or rise");
  // ----- what a reader would trip over
  const pct = /by about (\d+)%/.exec(say), ends = new RegExp(`goes from (${NUM}).*? to (${NUM})`).exec(text);
  if (pct && ends) { const p = Math.abs(printed(ends[2]).v / printed(ends[1]).v - 1) * 100; if (Math.abs(p - Number(pct[1])) > Math.max(4, Number(pct[1]) * 0.1) && p < 400) fault("rounding", `headline ${pct[1]}%, the printed ends give ${p.toFixed(0)}%`); }
  const e2 = /from (\S+) to (\S+?)(?:[ ,]|\.(?!\d))/.exec(text); if (e2 && e2[1] === e2[2]) fault("rounding", `“${e2[0]}”`);
  // ----- what the sentences leave out
  const shown = lead.concat(f.scenario[1] ? by({ s: f.scenario[1] }) : [], dimension ? rows : []);
  for (const g of []) if (shown.some((x) => x.m === g.x.m && x.s === g.x.s && x.r === g.x.r && x.v === g.x.v) && (g.y === end || (g.y === begin && (pair || /from |figure was/.test(all)) && !/gives the/.test(say)))) { fault("zero-gap", `${g.x.m} has 0 in ${g.y} between ${[...g.x.y].filter(([y]) => Math.abs(y - g.y) <= 10).map(([y, v]) => `${y}: ${Number(v.toPrecision(3))}`).join(", ")}; counted as a value. Median in ${g.y}: ${show(med(lead, g.y))}, without the gap ${show(mid(at(lead, g.y).filter((x) => !gaps.some((q) => q.y === g.y && q.x.m === x.m && q.x.v === x.v && q.x.s === x.s && q.x.r === x.r)).map((x) => x.y.get(g.y)).concat(at(lead, g.y).length === 1 ? [NaN] : [])) || 0)}`); break; }
  { const low = /(?:low|high) point comes earlier, around (\d{4})/.exec(text); const g = low && dropped.find((q) => q.y === Number(low[1]) && lead.some((x) => x.m === q.x.m && x.s === q.x.s && x.v === q.x.v)); if (g) fault("zero-gap", `the turning point in ${g.y} is made by the 0 that ${g.x.m} has there instead of a value`); }
  if (!turn.models.length && !f.modelName.some((m) => all.includes(`Only ${short(m)}`))) {
    const y = itemEnd() ?? end;
    const peers = raw.filter((x) => x.s === f.scenario[0] && places.includes(x.r) && f.variable.includes(x.v) && x.y.has(y) && !f.modelName.includes(x.m));
    const alike = [...new Set(peers.filter((x) => { const p = published(x.unit); return p.dim === U.dim && p.size === U.size && (p.gas ?? "") === (U.gas ?? ""); }).map((x) => `${short(x.m)} (${x.unit}${f.region.includes(x.code) ? "" : `, code ${x.code}`})`))];
    if (alike.length && !/with the United Kingdom/.test((r.notes ?? []).join(" ")) && !/^(q\d+[b-z])$/.test(turn.id)) fault(alike.every((t) => / code /.test(t)) ? "place-code" : "unit-spelling", `left out although in the same unit and scenario: ${alike.join(", ")}`);
  }
  if (both.length === 2 && pair) { const q = both.map((x) => x.y.get(end) / x.y.get(begin)); if (Math.min(...q) > 0 && Math.max(...q) / Math.min(...q) >= 1.8 && !/disagree|differ| but .* in | by (about )?\d+ to \d+%/.test(say)) fault("two-models", `headline gives the middle of two models that are far apart: ${both.map((x, i) => `${short(x.m)} ×${q[i].toFixed(2)}`).join(", ")}`); }
  if (/not peak by/.test(say) && !/run(s)? to \d{4}/.test(text)) { const g = lead.filter((x) => Math.max(...x.y.keys()) > end); const top = g.map((x) => [...x.y].reduce((a, b) => (b[1] > a[1] ? b : a))[0]); const last = g.map((x) => Math.max(...x.y.keys())); if (g.length && top.every((y, i) => y > end && y < last[i])) fault("horizon", `asked when it peaks: every model that goes on past ${end} peaks later (${g.map((x, i) => `${short(x.m)} ${top[i]}`).join(", ")})`); }
  if (/^Models disagree: /.test(say)) { const limit = Number(/(1\.5|2) °C/.exec(say)[1]); const long = lead.filter((x) => Math.max(...x.y.keys()) >= 2100), shortRun = lead.filter((x) => Math.max(...x.y.keys()) < 2100); if (shortRun.length && long.every((x) => Math.max(...x.y.values()) > limit)) fault("horizon", `all ${long.length} models that run to 2100 pass it; ${shortRun.map((x) => short(x.m)).join(", ")} stop in 2050`); }
  if (turn.regions[0] === "*" && dimension === "r") {
    const y = itemEnd() ?? end;
    const everyone = (await post("/results/", { workspace_code: f.workspace_code, variable: f.variable, scenario: [f.scenario[0]] })).map((x) => ({ m: x.modelName, code: x.region, unit: x.unit, y: sets(x) })).filter((x) => /^[A-Z]{3}$/.test(x.code) && !GROUPS.test(x.code) && x.y.has(y) && published(x.unit).dim === U.dim && (!/\bEU\b/.test(turn.q) || EU27.includes(x.code)));
    const per = [...new Set(everyone.map((x) => x.code))].map((c) => { const g = everyone.filter((x) => x.code === c); return { c, n: g.length, v: med(g, y) }; }).sort((a, b) => (/least|lowest/.test(turn.q) ? a.v - b.v : b.v - a.v));
    const want = per.slice(0, f.region.length).map((x) => x.c);
    const line = per.slice(0, 7).map((x) => `${x.c} ${Number(x.v.toPrecision(3))} (${x.n})`).join(", ");
    const told = `${text} ${(r.notes ?? []).join(" ")}`;
    const spoken = (c) => told.includes(placeOf(c)) || (/and \d+ more (?:come )/.test(told) || / more come/.test(told));
    const named = PLACE[Object.keys(PLACE).find((k) => PLACE[k].includes(itemsOf("r").list.at(/least|lowest/.test(turn.q) ? -1 : 0)?.v) || k === itemsOf("r").list.at(/least|lowest/.test(turn.q) ? -1 : 0)?.v)] ?? [];
    // One model that tells all countries apart, and the reply says so: for the reader of the check.
    const oneModel = /All figures come from/.test(text);
    if (oneModel) note(`ranked by one model; by the median of all: ${line}`);
    else if (!named.includes(want[0]) && !(/ still, but fewer than/.test(text) && spoken(want[0]))) fault("ranking", `first by the median of all models is ${want[0]}: ${line}`);
    const absent = want.filter((c) => !f.region.includes(c) && !spoken(c));
    if (absent.length && !oneModel) fault("ranking", `missing from the list: ${absent.join(", ")}; ${line}`);
    if (!itemsOf("r").common?.length && !/models that report the place/.test(text)) fault("ranking", `the countries are not covered by the same models and the reply does not say so: ${line}`);
  }
  // ----- the question's own words
  if (/\bshare\b|how much of/i.test(turn.q) && !/%/.test(say)) fault("asked", "a share is asked for, no percentage is given");
  if (/which source/i.test(turn.q) && f.variable.length < 2) fault("asked", "asked which source, models are ranked");
  if (/which scenario/i.test(turn.q) && f.scenario.length < 2) fault("asked", "asked which scenario, models are ranked");
  if (/which countr/i.test(turn.q) && f.region.length < 2) fault("asked", "asked which country, models are ranked");
  if (/overtake|versus|^compare/i.test(turn.q) && !turn.scenarios.length && !turn.models.length && f.variable.length < 2 && f.region.length < 2 && !/measured in another unit/.test(text)) fault("asked", "two things are asked about, one is shown");
  const flat = /roughly level/.test(say) && !/ but /.test(say) && new RegExp(`(?:from|goes from) (${NUM}).*? to (${NUM})`).exec(text);
  if (flat && Math.abs(printed(flat[2]).v / printed(flat[1]).v - 1) > 0.045) fault("rounding", `“roughly level”, but the printed ends ${flat[1]} and ${flat[2]} differ by ${(Math.abs(printed(flat[2]).v / printed(flat[1]).v - 1) * 100).toFixed(0)}%`);
  if (/0\.0000\d/.test(all)) fault("rounding", `a number as good as zero is spelled out: ${/0\.0000\d+[^.,;]{0,20}/.exec(all)[0]}`);
  if (dropped.some((g) => g.y === end && lead.some((x) => x.m === g.x.m && x.s === g.x.s)) && new RegExp(`(from|is lowest at|:) \\$?0\\b|: zero`).test(all)) fault("zero-gap", "the 0 of a year that was not run is used");
  const single = [...new Set(rows.map((x) => x.m))]; if (single.length === 1 && !all.toUpperCase().includes(short(single[0]).toUpperCase())) fault("words", `all from ${single[0]}, which is not said`);
  { const g = at(lead, end), v = sorted(g.map((x) => Math.abs(x.y.get(end)))); const top = g.find((x) => Math.abs(x.y.get(end)) === v.at(-1)); if (v.length > 3 && v.at(-1) > 3 * v.at(-2) && !text.includes(short(top.m))) fault("outlier", `${top.m} gives ${show(v.at(-1))}, over three times the next, ${show(v.at(-2))}; the reply does not name it`); }
  if (/In (\d{4}) the figure was 0 (million|billion)|figure was \$0/.test(text) || /\bfor EU\b|gives higher (carbon )?price/.test(all)) fault("words", /[^.]*(figure was \$?0|for EU\b|gives higher (carbon )?price)[^.]*/.exec(all)[0].trim());
  if (pair && begin < 2020 && !turn.years.includes(begin) && both.every((x) => x.y.has(2020))) { const [a, b] = [med(both, 2020), med(both, end)]; fault("start-year", `nobody asked for ${begin}; from 2020 the change is ${((b / a - 1) * 100).toFixed(0)}%, from ${begin} ${((b / med(both, begin) - 1) * 100).toFixed(0)}%`); }
  if (/undefined|NaN|\|| {2}|\ba [aeiou]\w+ (?=share)|the the/.test(all)) fault("words", all.match(/.{0,20}(undefined|NaN|\||the the).{0,20}/)?.[0] ?? "spacing");
  if (say.length > 190) fault("words", `long headline, ${say.length} characters`);
  return { turn, faults, unread, rows: rows.length };
}

const expected = new Map(conversations.flat().map((t) => [t.id, t]));
for (const asked of data.turns) {
  const turn = { ...asked, ...expected.get(asked.id) };
  try { out.push(await check(turn)); } catch (error) { out.push({ turn, faults: [{ kind: "check-broke", text: String(error.stack).slice(0, 300) }], unread: [] }); }
}
// ----- would a wrong reply be noticed? Change one thing at a time in replies that passed, and see whether a claim fails.
if (process.argv.includes("--self-test")) {
  const HARD = new Set(["number", "claim", "count", "sign", "unit", "model", "scenario"]);
  const score = (o) => o.faults.filter((x) => HARD.has(x.kind)).length + o.unread.length;
  const seen = {}, missed = [];
  for (const o of out) {
    const reply = o.turn.reply;
    if (!reply?.filters || score(o)) continue;
    for (const part of ["headline", "text"]) {
      const said = reply[part] ?? "";
      const changes = [];
      for (const m of said.matchAll(/(?<![\p{L}\d.,“\[-])\d+(?:,\d{3})*(?:\.\d+)?(?![\d\]”])/gu)) {
        const v = Number(m[0].replace(/,/g, ""));
        if (/^(19|20|21)\d\d$/.test(m[0]) || v === 0 || /^(CO|CH|N|E|1\.5|2 °C)/.test(said.slice(m.index - 2, m.index)) || /^ (°C (under|C)|models|of \d)/.test(said.slice(m.index + m[0].length))) continue;
        const decimals = (m[0].split(".")[1] ?? "").length;
        const wrong = Number((v * 1.12 + 10 ** -decimals).toFixed(decimals)).toLocaleString("en", { minimumFractionDigits: decimals });
        changes.push(["a number 12% up", said.slice(0, m.index) + wrong + said.slice(m.index + m[0].length)]);
      }
      const swap = (kind, a, b) => { if (new RegExp(`\\b${a}\\b`).test(said)) changes.push([kind, said.replace(new RegExp(`\\b${a}\\b`), b)]); };
      if (!/disagree/.test(said)) swap("direction", "falls?", "rises"); swap("direction", "higher", "lower"); swap("direction", "highest", "lowest"); swap("direction", "largest", "smallest");
      swap("model name", "GCAM", "NEMESIS"); swap("model name", "MUSE", "GCAM"); swap("unit", "billion", "million"); swap("unit", "million", "billion"); swap("unit", "EJ", "GW");
      swap("count", "four", "five"); swap("count", "six", "four");
      for (const [kind, wrong] of changes) {
        const again = await check({ ...o.turn, reply: { ...reply, [part]: wrong } }).catch(() => undefined);
        const caught = !again || score(again) > 0;
        const row = (seen[kind] ??= { tried: 0, caught: 0 });
        row.tried++; if (caught) row.caught++; else missed.push(`${o.turn.id} ${kind}: ${wrong.slice(0, 260)}`);
      }
    }
  }
  writeFileSync(new URL("self-test.json", here), JSON.stringify({ run: name, seen, missed }, null, 1));
  console.log(JSON.stringify(seen, null, 1), missed.length, "missed");
  process.exit(0);
}
const tally = {};
for (const o of out) for (const k of new Set(o.faults.map((x) => x.kind))) tally[k] = (tally[k] ?? 0) + 1;
const summary = { run: name, commit: data.commit, asked: data.started, turns: out.length, withNumbers: out.filter((o) => o.turn.reply?.filters).length, sentences, claims, numbers, unread: out.reduce((n, o) => n + o.unread.length, 0), flagged: out.filter((o) => o.faults.some((x) => x.kind !== "note")).length, tally };
writeFileSync(new URL(`${name}.check.json`, here), JSON.stringify({ ...summary, results: out.map((o) => ({ id: o.turn.id, q: o.turn.q, faults: o.faults, unread: o.unread })) }, null, 1));
const show = process.argv.includes("--all") ? out : out.filter((o) => o.faults.length || o.unread.length);
const md = `# Check of ${name}\n\n${JSON.stringify(summary, null, 1)}\n\n${show.map((o) => `**${o.turn.id} ${o.turn.q}** (${o.turn.line ?? ""})\n\n> ${o.turn.reply?.headline ?? ""}\n>\n> ${(o.turn.reply?.text ?? "").replace(/\n+/g, " / ")}\n\n${o.faults.map((x) => `- ${x.kind}: ${x.text}`).join("\n")}${o.unread.length ? `\n${o.unread.map((x) => `- unread: ${x}`).join("\n")}` : ""}\n`).join("\n")}`;
writeFileSync(new URL(`${name}.check.md`, here), md);
console.log(JSON.stringify(summary, null, 1));
