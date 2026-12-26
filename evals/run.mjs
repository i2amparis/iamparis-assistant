// Ask a running assistant every question of a set and score what comes back. See evals/README.md.
//   node evals/run.mjs [--api http://127.0.0.1:8798/api] [--set dev|heldout] [--only id,prefix]
//                      [--jobs 4] [--name label] [--followups N] [--seed 1] [--strict]
//   node evals/run.mjs --set dev --rescore name   score saved replies again, without asking
//   node evals/run.mjs --set dev --verify         check the question file against the live results
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { record, version } from "./version.mjs";
import { parseArgs } from "node:util";
import { filtersOf, hasChart, isBareMenu, isV2, prose, specific, universal } from "./checks.mjs";

const { values: args } = parseArgs({
  options: {
    api: { type: "string", default: "http://127.0.0.1:8798/api" },
    set: { type: "string", default: "dev" },
    only: { type: "string" },
    jobs: { type: "string", default: "4" },
    name: { type: "string" },
    followups: { type: "string", default: "0" },
    seed: { type: "string", default: "1" },
    strict: { type: "boolean", default: false },
    verify: { type: "boolean", default: false },
    rescore: { type: "string" },
  },
});
const here = (path) => new URL(path, import.meta.url);
for (const dir of ["./.cache/", "./results/"]) mkdirSync(here(dir), { recursive: true });
const file = JSON.parse(readFileSync(here(`./questions/${args.set}.json`), "utf8"));
const cases = [
  ...file.questions.map(({ id, persona, goal, ...turn }) => ({ id, persona, goal, turns: [turn] })),
  ...file.conversations,
].filter((c) => !args.only || args.only.split(",").some((p) => c.id.startsWith(p)));
const name = args.name ?? args.rescore ?? `${args.set}-latest`;

async function pool(items, size, work) {
  const queue = [...items.entries()];
  await Promise.all(
    Array.from({ length: Math.min(size, queue.length) }, async () => {
      for (let next = queue.shift(); next; next = queue.shift()) await work(next[1], next[0]);
    }),
  );
}

// ---- The truth: read from the live results API by the harness, never from the assistant ----
const RESULTS = "https://api.iamparis.eu/results/";
const STUDIES = ["eu-headed", "world-headed", "net-zero", "post-glasgow"];
const known = new Set(
  JSON.parse(readFileSync(here("../data/studies.json"), "utf8")).studies.map((s) => s.code),
);
const inFlight = new Map();
let gate = Promise.resolve();
async function rows(query) {
  const body = JSON.stringify(query);
  const cache = here(`./.cache/${createHash("sha1").update(body).digest("hex")}.json`);
  if (existsSync(cache)) return JSON.parse(readFileSync(cache, "utf8"));
  if (!inFlight.has(body)) {
    // One request at a time, however many questions run.
    const job = gate.then(async () => {
      const response = await fetch(RESULTS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error(`results API: HTTP ${response.status}`);
      const data = (await response.json()).data ?? [];
      const small = data.map(
        ({ workspace_code, variable, region, modelName, scenario, unit, years }) => ({
          workspace_code,
          variable,
          region,
          modelName,
          scenario,
          unit,
          years,
        }),
      );
      writeFileSync(cache, JSON.stringify(small));
      return small;
    });
    gate = job.catch(() => {});
    inFlight.set(body, job);
  }
  return inFlight.get(body);
}
const median = (v) => {
  const s = [...v].sort((a, b) => a - b);
  return s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};
/** "TIAM_Grantham 3.2" is said as "TIAM"; "E4SMA-EU-TIMES 1.0" as "EU-TIMES". */
const modelAliases = (m) => {
  if (/eu[-_]times/i.test(m)) return ["EU-TIMES", "EU_TIMES", "EU TIMES", "E4SMA"];
  if (/gemini/i.test(m)) return ["GEMINI"];
  if (/gem[-_ ]e3/i.test(m)) return ["GEM-E3"];
  return [m.split(/[\s_]|-(?=PR|XPS|PROM)/)[0]];
};
/** Read what `spec` asks about, in the study and scenarios the reply itself says it used. */
async function truth(spec, reply) {
  const used = reply ? filtersOf(reply) : {};
  const own = (used.workspace_code ?? []).filter((c) => known.has(c));
  const items = spec.items ? Object.values(spec.items).flat() : undefined;
  const over = spec.over ?? "modelName";
  const base = {
    variable: spec.op === "rank" && over === "variable" ? items : spec.variable,
    region: spec.op === "rank" && over === "region" ? items : spec.region,
  };
  const all = async (codes) => rows({ workspace_code: codes, ...base });
  let found = own.length ? await all(own) : [];
  if (!found.length) found = await all(spec.workspace ?? STUDIES);
  const narrow = (key, wanted) => {
    if (!wanted?.length) return;
    const kept = found.filter((r) => wanted.some((w) => w.toLowerCase() === r[key]?.toLowerCase()));
    if (kept.length) found = kept;
  };
  if (over !== "scenario") narrow("scenario", spec.scenario ?? used.scenario);
  if (over !== "variable") narrow("variable", used.variable);
  if (over !== "region") narrow("region", used.region);
  if (over !== "modelName" || spec.op !== "rank")
    narrow("modelName", spec.modelName ?? used.modelName);
  const at = (r, year) => (typeof r.years?.[year] === "number" ? r.years[year] : undefined);
  found = found.filter((r) => at(r, spec.year) !== undefined && (!spec.from || at(r, spec.from)));
  const units = Object.entries(Object.groupBy(found, (r) => r.unit)).sort(
    (a, b) => b[1].length - a[1].length,
  );
  if (!units.length) return { values: [] };
  const [unit, kept] = units[0];
  if (spec.op === "rank") {
    const groups = spec.items
      ? Object.entries(spec.items).map(([label, exact]) => [
          label,
          [label, ...(spec.aliases?.[label] ?? [])],
          kept.filter((r) => exact.includes(r[over])),
        ])
      : Object.entries(Object.groupBy(kept, (r) => r[over])).map(([label, g]) => [
          label,
          over === "modelName" ? modelAliases(label) : [label],
          g,
        ]);
    const ranked = groups
      .filter(([, , g]) => g.length)
      .map(([label, aliases, g]) => ({
        label,
        aliases,
        value: median(
          g.map((r) =>
            spec.from
              ? (at(r, spec.year) - at(r, spec.from)) / Math.abs(at(r, spec.from))
              : at(r, spec.year),
          ),
        ),
      }));
    ranked.sort((a, b) => (spec.dir === "min" ? a.value - b.value : b.value - a.value));
    return { ranked, unit };
  }
  return {
    unit,
    values: kept.map((r) => at(r, spec.year)),
    starts: spec.from ? kept.map((r) => at(r, spec.from)) : undefined,
  };
}
const specsOf = (expect) => (expect?.numeric ? [expect.numeric].flat() : []);

if (args.verify) {
  let bad = 0;
  const ids = new Set();
  for (const c of cases) {
    if (ids.has(c.id)) console.log(`duplicate id ${c.id}`, ++bad);
    ids.add(c.id);
    for (const t of c.turns) {
      if (!t.text || !t.want || !t.expect) console.log(`${c.id}: incomplete turn`, ++bad);
      for (const spec of specsOf(t.expect)) {
        const found = await truth(spec);
        const shown = found.ranked
          ? found.ranked.map((x) => `${x.label} ${x.value.toPrecision(3)}`).join(", ")
          : `${found.values.length} lines, ${Math.min(...found.values).toPrecision(4)} to ${Math.max(...found.values).toPrecision(4)} ${found.unit ?? ""}`;
        if (!(found.ranked ?? found.values).length) bad++;
        console.log(
          `${(found.ranked ?? found.values).length ? "ok " : "NONE"} ${c.id} ${t.text.slice(0, 60)} | ${spec.op ?? "value"} ${shown}`,
        );
      }
    }
  }
  console.log(`${cases.length} cases, ${bad} problems`);
  process.exit(bad ? 1 : 0);
}

// ---- Asking ----
async function call(session, path, body) {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(args.api + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-IAMPARIS-Session": session },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(180_000),
    }).catch((error) => ({
      ok: false,
      status: 0,
      json: async () => ({ error: String(error.cause?.code ?? error) }),
    }));
    if (response.status === 429 && attempt < 20) {
      await new Promise((done) => setTimeout(done, 500));
      continue;
    }
    const data = await response.json().catch(() => ({ error: "not JSON" }));
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${data.error}`);
    return data;
  }
}
/** What is kept of a reply: all the user sees, without the trace and long lists of choices. */
const slim = ({ trace, state, options, plan, ...reply }) => ({
  ...reply,
  ...(options && { optionCount: options.length, options: options.slice(0, 8) }),
  ...(plan && {
    plan: {
      filters: plan.filters,
      years: plan.years,
      rows: plan.rows.map(({ modelName, scenario, region, unit, years }) => ({
        modelName,
        scenario,
        region,
        unit,
        years,
      })),
    },
  }),
});
const started = performance.now();
const saved =
  args.rescore && JSON.parse(readFileSync(here(`./results/${args.rescore}.json`), "utf8"));
const runs = saved
  ? saved.cases.filter((c) => cases.some((x) => x.id === c.id))
  : cases.map((c) => ({ id: c.id, persona: c.persona, goal: c.goal, turns: [] }));

if (saved) {
  for (const run of runs) for (const t of run.turns) if (t.reply) t.reply = slim(t.reply);
} else {
  let done = 0;
  await pool(cases, Number(args.jobs), async (c, i) => {
    const run = runs[i];
    for (let attempt = 1; ; attempt++) {
      await ask(c, run);
      // The server restarted under us (it is being worked on): wait for it and ask this case again.
      if (attempt > 3 || !run.turns.some((t) => /ECONN|socket/i.test(t.error ?? ""))) break;
      for (let wait = 0; wait < 60; wait++) {
        await new Promise((ready) => setTimeout(ready, 1000));
        if (
          await fetch(`${args.api}/status`).then(
            (r) => r.ok,
            () => false,
          )
        )
          break;
      }
    }
    if (++done % 25 === 0) console.log(`${done}/${cases.length} asked`);
  });
}
async function ask(c, run) {
  run.session = crypto.randomUUID();
  run.turns = [];
  try {
    run.conversation = (await call(run.session, "/conversations", {})).id;
    for (const turn of c.turns) {
      const from = performance.now();
      const next = await call(run.session, `/conversations/${run.conversation}/turn`, {
        text: turn.text,
        context: turn.context ?? { path: "/" },
      });
      run.turns.push({
        text: turn.text,
        ms: Math.round(performance.now() - from),
        reply: slim(next.messages.at(-1).reply),
      });
    }
  } catch (error) {
    run.turns.push({
      text: c.turns[run.turns.length]?.text,
      error: String(error.message ?? error),
    });
  }
}

// ---- Scoring ----
const v2 = runs.some((r) => r.turns.some((t) => t.reply && isV2(t.reply)));
const byId = new Map(cases.map((c) => [c.id, c]));
for (const run of runs) {
  const c = byId.get(run.id);
  let previous;
  for (const [i, turn] of c.turns.entries()) {
    const got = (run.turns[i] ??= { text: turn.text, error: "not asked: an earlier turn failed" });
    if (got.error) {
      got.problems = [{ id: "no-reply", detail: got.error }];
      got.general = [];
      continue;
    }
    const truths = [];
    for (const spec of specsOf(turn.expect))
      truths.push(await truth(spec, got.reply).catch((e) => ({ error: String(e) })));
    // `problems`: it did not do what was asked. `general`: it broke a rule every reply must keep.
    got.problems = specific(got.reply, turn.expect, truths);
    got.general = universal(got.reply, { question: turn.text, previous, v2 });
    previous = { question: turn.text, reply: got.reply };
  }
}

// ---- Clicking what was offered ----
const clicks = saved?.clicks ?? [];
if (Number(args.followups) && !saved) {
  const offers = [];
  for (const run of runs) {
    const last = run.turns.at(-1);
    if (!last?.reply || last.problems.length) continue;
    const r = last.reply;
    for (const f of r.followups ?? []) offers.push({ run, label: f.label, body: { text: f.text } });
    for (const s of r.scope ?? [])
      for (const f of s.choices ?? [])
        offers.push({ run, label: `${s.label}: ${f.label}`, body: { text: f.text } });
    if (r.token)
      for (const o of (r.options ?? []).slice(0, r.featured ?? 6))
        offers.push({ run, label: o.label, body: { token: r.token, option: o.id }, option: true });
  }
  let state = Number(args.seed);
  const random = () => (state = (state * 48271) % 2147483647) / 2147483647;
  // One click per conversation, so each is made in the state it was offered in.
  const used = new Set();
  for (let i = offers.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [offers[i], offers[j]] = [offers[j], offers[i]];
  }
  const picked = offers
    .filter((o) => !used.has(o.run.id) && used.add(o.run.id))
    .slice(0, Number(args.followups));
  await pool(picked, Number(args.jobs), async ({ run, label, body, option }) => {
    const last = run.turns.at(-1);
    const click = { id: run.id, after: last.text, label, sent: body.text ?? label };
    try {
      const next = await call(run.session, `/conversations/${run.conversation}/turn`, {
        ...body,
        context: { path: "/" },
      });
      click.reply = slim(next.messages.at(-1).reply);
      const r = click.reply;
      click.problems = universal(r, {
        question: click.sent,
        previous: { question: last.text, reply: last.reply },
        v2,
      });
      if (
        /\b(did not understand|didn[’']t understand|not sure what|rephrase|expired)\b/i.test(
          prose(r),
        )
      )
        click.problems.push({ id: "dead-end", detail: prose(r).slice(0, 80) });
      if (!option && isBareMenu(r)) click.problems.push({ id: "dead-end", detail: "a menu" });
    } catch (error) {
      click.problems = [{ id: "no-reply", detail: String(error.message ?? error) }];
    }
    clicks.push(click);
  });
}

// ---- Report ----
const turns = runs.flatMap((run) =>
  run.turns.map((t, i) => ({
    ...t,
    id: run.id,
    n: i + 1,
    of: run.turns.length,
    persona: run.persona,
    goal: byId.get(run.id).turns[i].goal ?? run.goal,
    want: byId.get(run.id).turns[i].want,
  })),
);
const good = (t) => !t.problems.length;
const clean = (t) => good(t) && !t.general.length;
const share = (list, ok) =>
  `${list.filter(ok).length}/${list.length} (${Math.round((100 * list.filter(ok).length) / (list.length || 1))}%)`;
const times = turns
  .filter((t) => t.ms)
  .map((t) => t.ms)
  .sort((a, b) => a - b);
const at = (q) => times[Math.min(times.length - 1, Math.floor(times.length * q))] ?? 0;
const tableBy = (key) =>
  [
    `| ${key} | does what was asked | and keeps every rule | median ms |`,
    "| --- | --- | --- | --- |",
    ...Object.entries(Object.groupBy(turns, (t) => t[key]))
      .sort(
        (a, b) => a[1].filter(good).length / a[1].length - b[1].filter(good).length / b[1].length,
      )
      .map(([k, g]) => {
        const ms = g.map((t) => t.ms ?? 0).sort((a, b) => a - b);
        return `| ${k} | ${share(g, good)} | ${share(g, clean)} | ${ms[ms.length >> 1]} |`;
      }),
  ].join("\n");
const count = (key) => {
  const n = {};
  for (const t of turns)
    for (const id of new Set(t[key].map((p) => p.id))) n[id] = (n[id] ?? 0) + 1;
  return (
    Object.entries(n)
      .sort((a, b) => b[1] - a[1])
      .map(([id, k]) => `${id} ${k}`)
      .join(", ") || "none"
  );
};
const quote = (s, n = 420) => s.replace(/\s*\n\s*/g, " ⏎ ").slice(0, n);
const chats = runs.filter((r) => r.turns.length > 1);
const unanswered = turns.filter((t) => t.error).length;
const failed = turns
  .filter((t) => !clean(t))
  .sort(
    (a, b) => b.problems.length * 3 + b.general.length - (a.problems.length * 3 + a.general.length),
  );
const summary = {
  set: args.set,
  api: saved?.summary.api ?? args.api,
  at: saved?.summary.at ?? new Date().toISOString(),
  code: saved ? saved.summary.code : version(),
  turns: turns.length,
  asked: turns.filter(good).length,
  clean: turns.filter(clean).length,
  conversations: chats.length,
  conversationsAsked: chats.filter((r) => r.turns.every(good)).length,
  medianMs: at(0.5),
  p90Ms: at(0.9),
  clicks: clicks.length,
  clicksOk: clicks.filter((c) => !c.problems.length).length,
};
const report = `# ${name}
${args.set === "heldout" ? "\n**Held-out results. Whoever writes or tunes the assistant reads the totals the runner prints, not this file.**\n" : ""}
Set \`${args.set}\` against ${summary.api}, ${summary.at.slice(0, 16).replace("T", " ")} UTC. ${runs.length} cases, ${turns.length} turns${v2 ? "" : ". The old assistant (no headline): v2-only rules are not applied"}.

| | |
| --- | --- |
| Turns that do what was asked | ${share(turns, good)} |
| ... and keep every rule | ${share(turns, clean)} |
| Conversations where every turn does what was asked | ${share(chats, (r) => r.turns.every(good))} |
| Time per turn | median ${at(0.5)} ms, 90% within ${at(0.9)} ms |
${clicks.length ? `| Follow-ups clicked that led to a real answer | ${share(clicks, (c) => !c.problems.length)} |\n` : ""}${unanswered ? `\n**${unanswered} turns got no reply** (server down or error); they count as failed.\n` : ""}
Not what was asked (turns): ${count("problems")}
Rules broken (turns): ${count("general")}

## By goal

${tableBy("goal")}

## By persona

${tableBy("persona")}

## Failures, worst first
${failed
  .slice(0, args.set === "heldout" ? 400 : 150)
  .map(
    (t) => `
### ${t.id}${t.of > 1 ? ` turn ${t.n}/${t.of}` : ""}: ${quote(t.text ?? "", 200)}

- Wanted: ${t.want}
- Got${t.reply ? ` (${hasChart(t.reply) ? "chart, " : ""}${t.ms} ms)` : ""}: ${t.reply ? quote(prose(t.reply)) : "nothing"}
${[...t.problems, ...t.general].map((p) => `- **${p.id}** ${quote(String(p.detail), 200)}`).join("\n")}`,
  )
  .join("\n")}
${
  clicks.length
    ? `\n## Clicked follow-ups that failed\n${clicks
        .filter((c) => c.problems.length)
        .map(
          (c) =>
            `\n- ${c.id}: “${c.label}” after “${quote(c.after, 100)}”: ${c.problems.map((p) => `${p.id} ${p.detail}`).join("; ")}. Reply: ${quote(c.reply ? prose(c.reply) : "", 200)}`,
        )
        .join("")}\n`
    : ""
}`;
writeFileSync(
  here(`./results/${name}.json`),
  `{"summary":${JSON.stringify(summary)},\n"cases":[\n${runs.map((r) => JSON.stringify(r)).join(",\n")}\n],\n"clicks":[\n${clicks.map((c) => JSON.stringify(c)).join(",\n")}\n]}\n`,
);
writeFileSync(here(`./results/${name}.md`), report);
if (!saved) record(name, { script: "run.mjs", set: args.set });
console.log(report.split("## Failures")[0]);
console.log(
  `${Math.round((performance.now() - started) / 1000)} s. Failures and replies: evals/results/${name}.md and .json`,
);
if (args.strict && (failed.length || clicks.some((c) => c.problems.length))) process.exit(1);
