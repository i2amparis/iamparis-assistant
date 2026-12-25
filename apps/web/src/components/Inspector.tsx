import { useState, type ReactNode } from "react";
import type { Decision, Message, Outcome } from "../../../server/src/shared/types.ts";
import { Icon } from "./Icon.tsx";

/** Replies stored before outcomes were recorded: read one off the choice and error. */
const outcomeOf = (d: Decision): Outcome =>
  d.outcome ?? (d.error ? "error" : d.choice ? "accepted" : "unsure");
const percent = (p?: number) => (p === undefined ? "—" : `${Math.round(p * 100)}%`);
const title = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const subjectOf = (d: Decision) => title(d.subject ?? "decision");
/** "a, b and c" */
const list = (items: string[]) =>
  items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`;

/** Who settled a value, in words a reader without the code understands. */
function sourceBadge(d: Decision): { label: string; tone: string; hint: string } {
  if (d.source === "user")
    return { label: "You chose", tone: "brand", hint: "Picked from the offered options." };
  if (d.source === "match")
    return {
      label: "Your words",
      tone: "success",
      hint: "Found word for word in the message, so the model was not needed.",
    };
  if (d.source === "policy")
    return { label: "Rule", tone: "neutral", hint: "A fixed rule in the assistant's code." };
  const p = d.choice ? d.probabilities[d.choice] : undefined;
  return {
    label: p === undefined ? "Model" : `Model · ${percent(p)}`,
    tone: "info",
    hint: `Read or written by ${d.model ?? "the language model"}, then checked by the assistant's code.`,
  };
}

/** The question, the judged text and every option's score: the evidence behind one decision. */
function Evidence({ decision }: { decision: Decision }) {
  const [all, setAll] = useState(false);
  const scored = Object.keys(decision.probabilities).length > 0;
  const options = [...decision.options].sort(
    (a, b) => (decision.probabilities[b.id] ?? 0) - (decision.probabilities[a.id] ?? 0),
  );
  const gate = decision.thresholds?.confidence;
  const meta = [
    decision.model,
    decision.ms > 0 && `${decision.ms} ms`,
    decision.thresholds &&
      `needs ${percent(decision.thresholds.confidence)} and a ${Math.round(decision.thresholds.margin * 100)}-point lead`,
    decision.offered !== undefined &&
      decision.offered > decision.options.length &&
      `${decision.options.length} closest of ${decision.offered} options asked`,
    decision.tokens && `${decision.tokens.input} + ${decision.tokens.output} tokens`,
  ].filter(Boolean);
  return (
    <div className="evidence">
      <p className="evidence-question">{decision.question}</p>
      {decision.state && <p className="quoted">{decision.state}</p>}
      {scored && decision.options.length > 0 && (
        <div className="bars">
          {(all ? options : options.slice(0, 5)).map((option) => (
            <div
              className={`bar ${option.id === decision.choice ? "chosen" : ""}`}
              key={option.id}
              title={option.detail}
            >
              <div>
                <span>{option.label}</span>
                <small>{percent(decision.probabilities[option.id])}</small>
              </div>
              <div className="track">
                <i style={{ width: percent(decision.probabilities[option.id] ?? 0) }} />
                {gate !== undefined && <b style={{ left: percent(gate) }} />}
              </div>
            </div>
          ))}
          {decision.noneProbability !== undefined && (
            <div className="bar none">
              <div>
                <span>None of these</span>
                <small>{percent(decision.noneProbability)}</small>
              </div>
              <div className="track">
                <i style={{ width: percent(decision.noneProbability) }} />
                {gate !== undefined && <b style={{ left: percent(gate) }} />}
              </div>
            </div>
          )}
          {options.length > 5 && (
            <button className="text-button" onClick={() => setAll((v) => !v)}>
              {all ? "Show fewer" : `Show all ${options.length} options`}
            </button>
          )}
        </div>
      )}
      {meta.length > 0 && <p className="evidence-meta">{meta.join(" · ")}</p>}
    </div>
  );
}

/** One settled value: what it is about, what was picked, who picked it and why. */
function Fact({ decision, open: initial = false }: { decision: Decision; open?: boolean }) {
  const [open, setOpen] = useState(initial);
  const outcome = outcomeOf(decision);
  const badge = sourceBadge(decision);
  const chosen = decision.options.find((o) => o.id === decision.choice);
  const rule = decision.source === "policy";
  // A rule's question already says what it did ("Only one region has data here.").
  const value =
    chosen?.label ??
    decision.choice ??
    (outcome === "overruled"
      ? "Not used"
      : outcome === "unsure"
        ? "No clear winner"
        : rule
          ? (decision.reason ?? decision.question)
          : "—");
  const note = rule
    ? decision.choice
      ? [decision.question, decision.reason].filter(Boolean).join(" ")
      : decision.reason && decision.question
    : (decision.error ?? decision.reason);
  // A rule has nothing behind it but its own sentence.
  const expandable = !rule && (decision.options.length > 0 || Boolean(decision.state));
  return (
    <li className={`fact ${outcome}`}>
      <button
        className="fact-head"
        aria-expanded={expandable ? open : undefined}
        disabled={!expandable}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="fact-main">
          <span className="fact-subject">{subjectOf(decision)}</span>
          <span className={`fact-value ${outcome === "overruled" ? "struck" : ""}`}>{value}</span>
        </span>
        <span className={`badge ${badge.tone}`} title={badge.hint}>
          {badge.label}
        </span>
        {expandable && <Icon name="chevronDown" className={`chevron ${open ? "open" : ""}`} />}
      </button>
      {note && <p className="fact-note">{note}</p>}
      {open && expandable && <Evidence decision={decision} />}
    </li>
  );
}

function Section({
  heading,
  count,
  children,
}: {
  heading: string;
  count?: number;
  children: ReactNode;
}) {
  return (
    <section className="pane-section">
      <h4>
        {heading}
        {count !== undefined && <span>{count}</span>}
      </h4>
      {children}
    </section>
  );
}

/**
 * How one reply came about, sorted by what a reader wants to know: what went wrong, what was
 * understood from the message, what rules filled in and what was not mentioned. Each understood value opens to show its evidence.
 */
export function Inspector({
  message,
  input,
  onClose,
}: {
  message?: Message;
  input?: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const reply = message?.reply;
  const trace = reply?.trace ?? [];
  const errors = trace.filter((d) => outcomeOf(d) === "error");
  const doubts = trace.filter((d) => ["unsure", "overruled"].includes(outcomeOf(d)));
  const understood = trace.filter(
    (d) => d.source !== "policy" && outcomeOf(d) === "accepted" && d.choice,
  );
  const rules = trace.filter((d) => d.source === "policy" && outcomeOf(d) === "accepted");
  // A subject can be asked twice in one turn (say, model before and after a study switch).
  const unmentioned = [
    ...new Map(trace.filter((d) => outcomeOf(d) === "none").map((d) => [subjectOf(d), d] as const)),
  ];
  const model = trace.find((d) => d.model)?.model;
  // Errors usually share one cause (the model is down), so they read as one line.
  const errorGroups = new Map<string, Decision[]>();
  for (const d of errors) {
    const key = d.error ?? "No valid answer came back.";
    errorGroups.set(key, [...(errorGroups.get(key) ?? []), d]);
  }
  return (
    <aside className="inspector" aria-label="Behind this answer">
      <div className="pane-head">
        <h2>Behind this answer</h2>
        {reply && (
          <button
            className="icon-button"
            title="Copy the reply as JSON"
            aria-label="Copy the reply as JSON"
            onClick={() => {
              void navigator.clipboard
                ?.writeText(JSON.stringify({ input, ...reply }, null, 2))
                .then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                });
            }}
          >
            <Icon name={copied ? "check" : "copy"} />
          </button>
        )}
        <button className="icon-button" title="Close" aria-label="Close panel" onClick={onClose}>
          <Icon name="close" />
        </button>
      </div>
      {!reply ? (
        <div className="pane-empty">
          <Icon name="sparkle" />
          <p>Nothing to show yet</p>
          <small>
            Send a message. This panel then explains how the reply was put together: what was
            understood, what was assumed, and why.
          </small>
        </div>
      ) : (
        <div className="pane-body">
          <section className="pane-intro">
            {input && (
              <>
                <span className="pane-label">You asked</span>
                <p className="quoted">{input}</p>
              </>
            )}
            <p className="pane-meta">
              {[`${understood.length} understood`, `${rules.length} by rule`]
                .concat(
                  errors.length + doubts.length ? `${errors.length + doubts.length} unclear` : [],
                )
                .join(" · ")}
              {reply.ms !== undefined && ` · ${reply.ms} ms`}
            </p>
          </section>

          {(errors.length > 0 || doubts.length > 0) && (
            <Section heading="Needs a look" count={errors.length + doubts.length}>
              {[...errorGroups].map(([error, group]) => (
                <div className="alert" key={error}>
                  <Icon name="alert" />
                  <p>
                    <strong>
                      This went wrong: {list(group.map((d) => d.subject ?? "decision"))}.
                    </strong>
                    <small>{error}</small>
                  </p>
                </div>
              ))}
              {doubts.length > 0 && (
                <ul className="fact-list">
                  {doubts.map((d, i) => (
                    <Fact key={`${message!.id}-doubt-${i}`} decision={d} open />
                  ))}
                </ul>
              )}
            </Section>
          )}

          <Section heading="Understood from your message" count={understood.length}>
            {understood.length ? (
              <ul className="fact-list">
                {understood.map((d, i) => (
                  <Fact key={`${message!.id}-fact-${i}`} decision={d} />
                ))}
              </ul>
            ) : (
              <p className="pane-muted">Nothing was read from the message itself.</p>
            )}
          </Section>

          {rules.length > 0 && (
            <Section heading="Filled in by rules" count={rules.length}>
              <ul className="fact-list">
                {rules.map((d, i) => (
                  <Fact key={`${message!.id}-rule-${i}`} decision={d} />
                ))}
              </ul>
            </Section>
          )}

          {unmentioned.length > 0 && (
            <Section heading="Not mentioned">
              <div className="chips">
                {unmentioned.map(([subject, d]) => (
                  <span key={subject} title={d.reason}>
                    {subject}
                  </span>
                ))}
              </div>
            </Section>
          )}

          <p className="pane-foot">
            Numbers are read and worded by code from the published results.{" "}
            {model
              ? `The language model (${model}) reads questions and writes answers to open ones; each sentence is checked against its source.`
              : "No language model was used for this reply."}
          </p>
        </div>
      )}
    </aside>
  );
}
