// The map of pathways, written from walks of the running assistant (evals/paths.mjs --map).
import { writeFileSync } from "node:fs";

const areaOf = (path) => {
  const p = path.split(/[?#]/)[0];
  if (/^\/results\/[^/]+\/[^/]+/.test(p)) return "A study";
  if (/^\/results/.test(p)) return "Results list";
  if (/^\/models\/(comparison|sdg)/.test(p)) return "Model comparison and goals";
  if (/^\/models\/\d+/.test(p)) return "A model";
  if (/^\/models/.test(p)) return "Models list";
  if (/^\/application_library/.test(p)) return "Application library";
  if (/^\/(analysis|visualiser)/.test(p)) return "Studio";
  if (/^\/datastories/.test(p)) return "Data stories";
  if (/^\/docs/.test(p)) return "Documentation";
  if (/^\/contact/.test(p)) return "Contact";
  if (/^\/(login|register|scientific_module)/.test(p)) return "Account and workspace";
  if (/^\/privacy/.test(p)) return "Privacy";
  if (p === "/") return "Home";
  return "Projects";
};
// The first path is the main one: the button, else the first source.
const leadsTo = (step) => (step.kind === "result" ? "Numbers with a chart" : step.paths?.length ? areaOf(step.paths[0]) : "Words only, with next steps");
const what = {
  "numbers": "A quantity, with or without a place", "numbers asked": "A question about numbers", "study": "A study by name", "study page": "On a study page",
  "model": "A model by name", "model page": "On a model page", "platform": "The platform itself", "find studies": "Studies on a subject", "find models": "Models for a subject",
  "find tools": "Tools and maps", "pages": "A page of the site", "any page": "Lost, on any page", "who I am": "Says who they are", "vague or outside": "Vague, or not our subject",
};
const cell = (s) => String(s).replace(/\|/g, "\\|").replace(/\s+/g, " ");

const kinds = { result: "Numbers with a chart", studies: "Studies", apps: "Tools", navigation: "Opens a page", help: "Guidance with next steps", answer: "An answer with its source" };

export function writeMap(walks, { studies, models, apps, typed = [] }) {
  const steps = walks.flat();
  const starts = steps.filter((s) => !s.depth);
  const clicks = steps.filter((s) => s.depth);
  const bad = steps.filter((s) => s.problems.length);
  const count = (list, key) => {
    const n = new Map();
    for (const x of list) n.set(key(x), (n.get(key(x)) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  const areas = [...new Set(starts.map((s) => s.area))];
  const ids = new Map();
  const id = (name) => ids.get(name) ?? (ids.set(name, `n${ids.size}`), ids.get(name));
  const edges = areas.flatMap((a) => {
    const mine = starts.filter((s) => s.area === a);
    return count(mine, leadsTo).filter(([, n]) => n / mine.length >= 0.1).slice(0, 4).map(([to, n]) => `  ${id(`q:${a}`)}["${what[a] ?? a}"] -->|${Math.round((n / mine.length) * 100)}%| ${id(to)}(["${to}"])`);
  });
  const out = [
    "# Every way through IAM PARIS with the assistant", "",
    "Generated from walks of the running assistant by `node evals/paths.mjs --map …`; do not edit by hand. A walk asks about everything",
    `the site has (${studies.length} studies, ${models.length} models, ${apps.length} tools, the pages, the guides, 45 quantities in 8 places) and clicks the next steps it is offered.`, "",
    `**${steps.length} steps: ${starts.length} questions and ${clicks.length} offered next steps. ${bad.length ? `${bad.length} (${((bad.length / steps.length) * 100).toFixed(1)}%) had a problem, listed at the end.` : "None had a problem."}**`, "",
    "A step passes when the reply has a headline, something under it, at least one next step, a place to go that exists, no repeat of the",
    "reply before it, and leads where the question belongs. An offered next step may never end in “I could not find that”.", "",
    "## The map", "", "```mermaid", "flowchart LR", ...edges, "```", "",
    "## Which question leads where", "",
  ];
  for (const a of areas) {
    const mine = starts.filter((s) => s.area === a);
    out.push(`### ${what[a] ?? a}`, "", `${mine.length} questions, ${mine.filter((s) => !s.problems.length).length} pass. ${clicks.filter((s) => s.area === a).length} next steps clicked from here.`, "", "| Leads to | Share | For example | Offered next |", "| --- | --- | --- | --- |");
    for (const [to, n] of count(mine, leadsTo)) {
      const some = mine.filter((s) => leadsTo(s) === to);
      const picks = [some[0], some[Math.floor(some.length / 2)], some.at(-1)].filter((s, i, all) => s && all.indexOf(s) === i);
      out.push(`| ${to} | ${Math.round((n / mine.length) * 100)}% | ${picks.map((s) => `“${cell(s.text)}”`).join("<br>")} | ${[...new Set(picks.flatMap((s) => (s.next ?? []).slice(0, 2)))].slice(0, 4).map(cell).join("<br>")} |`);
    }
    out.push("");
  }
  out.push("## After a next step", "", "Where the clicked next steps lead, by where they were offered.", "", "| Started with | Next steps lead to |", "| --- | --- |");
  for (const a of areas) {
    const mine = clicks.filter((s) => s.area === a);
    if (mine.length) out.push(`| ${what[a] ?? a} | ${count(mine, leadsTo).slice(0, 5).map(([to, n]) => `${to} ${Math.round((n / mine.length) * 100)}%`).join(", ")} |`);
  }
  if (typed.length) {
    const states = [...new Set(typed.map((t) => t.state))];
    const wrong = typed.filter((t) => t.problems.length);
    out.push("", "## Follow-ups people type", "", `What people say next in their own words, typed after ${states.length} kinds of answer: ${typed.length} follow-ups, ${wrong.length} with a problem.`,
      "Run by `evals/followups.mjs`; a follow-up passes when the reply is of the right kind or names what was asked, says something new and offers a next step.", "",
      "```mermaid", "flowchart LR",
      ...states.flatMap((st, i) => count(typed.filter((t) => t.state === st), (t) => kinds[t.kind] ?? t.kind).slice(0, 4).map(([to, n]) => `  s${i}["After ${st}"] -->|${n}| ${`k_${to.replace(/\W/g, "")}`}(["${to}"])`)), "```", "");
    for (const st of states) {
      out.push(`### After ${st}`, "", "| They say | They get | Which begins |", "| --- | --- | --- |");
      for (const t of typed.filter((x) => x.state === st)) out.push(`| “${cell(t.text)}” | ${kinds[t.kind] ?? t.kind}${t.problems.length ? ` (problem: ${cell(t.problems.join("; "))})` : ""} | ${cell((t.headline ?? "").slice(0, 150))} |`);
      out.push("");
    }
  }
  if (bad.length) {
    out.push("", "## Problems left", "", "| Asked | After | Problem | Reply |", "| --- | --- | --- | --- |");
    for (const s of bad) out.push(`| ${cell(s.text)} | ${cell(s.trail?.at(-1) ?? "")} | ${cell(s.problems.join("; "))} | ${cell(s.headline ?? "")} |`);
  }
  writeFileSync(new URL("../docs/assistant-v2/PATHWAYS.md", import.meta.url), `${out.join("\n")}\n`);
  console.log(`docs/assistant-v2/PATHWAYS.md: ${steps.length} steps, ${bad.length} problems`);
}
