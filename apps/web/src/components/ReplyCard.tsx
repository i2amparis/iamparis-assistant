import { useState } from "react";
import type {
  Plan,
  Reply,
  ResultRow,
  Source,
  TurnInput,
} from "../../../server/src/shared/types.ts";
import { BlockView, hrefOf, site } from "./Blocks.tsx";
import { Icon } from "./Icon.tsx";

const fieldLabels: Record<string, string> = {
  workspace_code: "Study",
  variable: "Variable",
  region: "Region",
  modelName: "Model",
  scenario: "Scenario",
};

function download(content: string, type: string, name: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function csvOf(plan: Plan) {
  const cell = (value: string | number | null) => {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
  };
  const rows = plan.rows.map((r) => [
    r.modelName,
    r.scenario,
    r.region,
    r.variable,
    r.unit,
    ...plan.years.map((y) => r.years[y]),
  ]);
  return [["Model", "Scenario", "Region", "Variable", "Unit", ...plan.years], ...rows]
    .map((row) => row.map(cell).join(","))
    .join("\n");
}

/** Text with its [1] marks linked to the sources they stand for. */
function Cited({ text, sources = [] }: { text: string; sources?: Source[] }) {
  return text.split(/\s*(\[\d+\])/).map((part, i) => {
    const source = sources.find((s) => part === `[${s.n}]`);
    return source ? (
      <a
        key={i}
        className="cite"
        href={hrefOf(source)}
        title={source.title}
        target="_blank"
        rel="noreferrer"
      >
        {source.n}
      </a>
    ) : (
      part
    );
  });
}

/** The current choices: a few suggestions first, the rest behind "Other…" with search. */
function Choices({
  reply,
  active,
  send,
}: {
  reply: Reply;
  active: boolean;
  send: (input: TurnInput) => void;
}) {
  const [search, setSearch] = useState("");
  const [visible, setVisible] = useState(30);
  const [expanded, setExpanded] = useState(false);
  const all = reply.options ?? [];
  if (!all.length) return null;
  // Choices on an older reply have expired: keep what was offered readable, not clickable.
  if (!active)
    return (
      <p className="expired">
        Offered:{" "}
        {all
          .slice(0, 6)
          .map((o) => o.label)
          .join(" · ")}
        {all.length > 6 ? ` · +${all.length - 6} more` : ""}
      </p>
    );
  const featured = reply.featured && !expanded ? reply.featured : undefined;
  const searchable = !featured && all.length > 8;
  const options = all.filter((o) =>
    `${o.label} ${o.detail ?? ""}`.toLowerCase().includes(search.toLowerCase()),
  );
  const limit = featured ?? visible;
  return (
    <div className="choices">
      {searchable && (
        <input
          aria-label="Search available options"
          placeholder={`Search ${all.length} options…`}
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setVisible(30);
          }}
        />
      )}
      <div className="option-list">
        {options.slice(0, limit).map((o) => (
          <button
            key={o.id}
            title={o.detail}
            onClick={() => send({ token: reply.token!, option: o.id })}
          >
            {/* Typing the number picks the option too. */}
            <span className="option-number">{all.indexOf(o) + 1}</span>
            <span className="option-text">
              {o.label}
              {o.detail && <small>{o.detail}</small>}
            </span>
          </button>
        ))}
        {featured && all.length > featured && (
          <button className="option-other" onClick={() => setExpanded(true)}>
            Other… ({all.length - featured})
          </button>
        )}
      </div>
      {!featured && options.length > visible && (
        <button className="text-button" onClick={() => setVisible((n) => n + 50)}>
          Show more ({options.length - visible})
        </button>
      )}
      {!options.length && <small>No matching option. Try a broader search.</small>}
    </div>
  );
}

/**
 * One reply: the answer, its evidence, what it is about, its sources and where to go next. Replies
 * saved before version 2 have no headline or blocks and show their older fields.
 */
export function ReplyCard({
  reply,
  active,
  send,
}: {
  reply: Reply;
  active: boolean;
  send: (input: TurnInput) => void;
}) {
  const assumed = reply.state?.draft?.assumed ?? [];
  const evidence = Boolean(reply.blocks?.length);
  // Label rows by whatever differs between them (models, scenarios, …).
  const varying = (["modelName", "scenario", "region", "variable"] as const).filter(
    (field) => new Set(reply.plan?.rows.map((row: ResultRow) => row[field])).size > 1,
  );
  const rowFields = varying.length ? varying : (["scenario"] as const);
  const pages = (reply.actions ?? []).flatMap((a) => (a.type === "navigate" ? [a] : []));
  return (
    <>
      {(reply.headline ?? reply.title) && <h3>{reply.headline ?? reply.title}</h3>}
      {reply.text && (
        <p className={`reply-text ${reply.kind === "error" ? "notice" : ""}`}>
          <Cited text={reply.text} sources={reply.sources} />
        </p>
      )}
      {reply.blocks?.map((block, i) => (
        <BlockView key={i} block={block} />
      ))}
      {reply.scope && reply.scope.length > 0 && (
        <div className="selection" aria-label="What the numbers are about">
          {reply.scope.map((chip) => (
            <span
              key={chip.key}
              title={[chip.assumed && "Assumed: you did not say this", ...(chip.exact ?? [])]
                .filter(Boolean)
                .join("\n")}
            >
              <em>{chip.label}</em>
              {chip.value}
              {chip.assumed && " (assumed)"}
            </span>
          ))}
        </div>
      )}
      {reply.notes?.map((note) => (
        <small className="source" key={note}>
          {note}
        </small>
      ))}
      {!evidence && reply.selection && reply.selection.length > 0 && (
        <div className="selection" aria-label="Active filters">
          {reply.selection.map((facet) => (
            <span key={facet.key}>
              <em>{facet.label}</em>
              {facet.values.map((v) => v.label).join(" or ")}
            </span>
          ))}
        </div>
      )}
      {evidence ? null : reply.studies ? (
        <div className="studies">
          {reply.studies.map((study) => (
            <a className="study" key={study.code} href={study.url} target="_blank" rel="noreferrer">
              <span className="study-project">
                {study.projects.join(" · ")}
                {study.status && <em>{study.status}</em>}
              </span>
              <strong>{study.title}</strong>
              <p>{study.summary}</p>
              {study.question && <p className="study-question">{study.question}</p>}
              <span className="chips">
                {study.facets.slice(0, 7).map((f) => (
                  <span key={`${f.key}:${f.id}`} className={f.matched ? "matched" : ""}>
                    {f.label}
                  </span>
                ))}
                {study.facets.length > 7 && <span>+{study.facets.length - 7}</span>}
              </span>
            </a>
          ))}
        </div>
      ) : reply.apps ? (
        <div className="studies">
          {reply.apps.map((app) => (
            // Two destinations per tool, so the card itself is not one link.
            <div className="study" key={app.id}>
              <span className="study-project">
                {[app.project, app.creator, app.year].filter(Boolean).join(" · ") ||
                  "Application Library"}
              </span>
              <strong>{app.title}</strong>
              <p>{app.summary}</p>
              <span className="chips">
                {app.chips.slice(0, 6).map((chip) => (
                  <span key={`${chip.key}:${chip.label}`} className={chip.matched ? "matched" : ""}>
                    {chip.label}
                  </span>
                ))}
                {app.chips.length > 6 && <span>+{app.chips.length - 6}</span>}
              </span>
              <span className="app-links">
                <a href={app.url} target="_blank" rel="noreferrer">
                  Library page <Icon name="openInNew" />
                </a>
                {app.link && (
                  <a href={app.link} target="_blank" rel="noreferrer">
                    Open the tool <Icon name="openInNew" />
                  </a>
                )}
              </span>
            </div>
          ))}
        </div>
      ) : (
        reply.facts &&
        reply.facts.length > 0 && (
          <ul className="facts">
            {reply.facts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        )
      )}
      {!reply.scope && reply.filters && Object.keys(reply.filters).length > 0 && (
        <dl className="filters">
          {Object.entries(reply.filters).map(([key, values]) => (
            <div key={key}>
              <dt>{fieldLabels[key] ?? key}</dt>
              <dd>
                {values?.join(" · ")}
                {assumed.includes(key as never) && <em>assumed</em>}
              </dd>
            </div>
          ))}
          <div>
            <dt>Years</dt>
            <dd>
              {reply.years?.length
                ? `${reply.years[0]}${reply.years.length > 1 ? ` – ${reply.years.at(-1)}` : ""}`
                : "All published years"}
            </dd>
          </div>
        </dl>
      )}
      <div className="links">
        {pages.map((action) => (
          <a
            className="link-button"
            key={action.path}
            href={`${site}${action.path}`}
            target="_blank"
            rel="noreferrer"
          >
            {action.label} <Icon name="arrowRight" />
          </a>
        ))}
        {!pages.length && reply.url && (
          <a className="link-button" href={reply.url} target="_blank" rel="noreferrer">
            {reply.plan ? "Open the Studio" : "Open the page"} <Icon name="arrowRight" />
          </a>
        )}
      </div>
      {reply.plan && (
        <details className="numbers">
          <summary>All numbers</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>{rowFields.map((f) => fieldLabels[f]).join(" · ")}</th>
                  {reply.plan.years.map((y) => (
                    <th key={y}>{y}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reply.plan.rows.slice(0, 40).map((r, i) => (
                  <tr key={i}>
                    <td>{rowFields.map((f) => r[f]).join(" · ")}</td>
                    {reply.plan!.years.map((y) => (
                      <td key={y}>
                        {r.years[y] === null
                          ? "—"
                          : (r.years[y]?.toLocaleString(undefined, { maximumFractionDigits: 3 }) ??
                            "—")}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <small className="source">
            {reply.plan.rows[0]?.unit} · {reply.plan.rows.length} series · {reply.plan.years.length}{" "}
            published years · validated {new Date(reply.plan.validatedAt).toLocaleString()}
            {reply.plan.rows.length > 40 && " · first 40 shown, the download has all"}
          </small>
        </details>
      )}
      {reply.plan && (
        <div className="export-actions">
          <button onClick={() => download(csvOf(reply.plan!), "text/csv", "iamparis-data.csv")}>
            <Icon name="download" /> Download
          </button>
          <button
            onClick={() =>
              download(
                JSON.stringify(reply.plan!.graphConfig, null, 2),
                "application/json",
                "iamparis-analysis.json",
              )
            }
          >
            <Icon name="download" /> Studio configuration
          </button>
        </div>
      )}
      {reply.source && <small className="source">Source: {reply.source}</small>}
      {reply.sources && reply.sources.length > 0 && (
        <ol className="source-list" aria-label="Sources">
          {reply.sources.map((source) => (
            <li key={source.n} value={source.n}>
              {hrefOf(source) ? (
                <a href={hrefOf(source)} target="_blank" rel="noreferrer">
                  {source.title}
                </a>
              ) : (
                source.title
              )}
            </li>
          ))}
        </ol>
      )}
      {reply.token && <Choices reply={reply} active={active} send={send} />}
      {active && reply.followups && reply.followups.length > 0 && (
        <div className="option-list followups" aria-label="Next questions">
          {reply.followups.map((next) => (
            <button key={next.text} title={next.text} onClick={() => send({ text: next.text })}>
              {next.label}
            </button>
          ))}
        </div>
      )}
    </>
  );
}
