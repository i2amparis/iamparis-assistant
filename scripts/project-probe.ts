// Probe: send messages through the assistant (live IAMPARIS API, classifier as configured or none)
// and print the reply kind, text, filters and the first options. Read-only.
//   npx tsx scripts/project-probe.ts [--ollama] "message" ["follow-up" ...]
import { handleTurn } from "../apps/server/src/turn/turn.ts";
import { liveResults } from "../apps/server/src/tools/results.ts";
import { choose, type Choose } from "../apps/server/src/jev/client.ts";
import type { Conversation } from "../apps/server/src/shared/types.ts";

const args = process.argv.slice(2);
const useClassifier = args[0] === "--ollama" ? (args.shift(), true) : false;
const none: Choose = async () => ({});
const api = liveResults();
const conversation: Conversation = { id: "probe", title: "probe", messages: [] };
for (const text of args) {
  const reply = await handleTurn(
    conversation,
    /^#\d+$/.test(text) && conversation.pending
      ? {
          token: conversation.pending.token,
          option: conversation.pending.options[Number(text.slice(1)) - 1].id,
        }
      : { text },
    api,
    useClassifier ? choose : none,
  );
  console.log(
    `\n> ${text}\n[${reply.kind}] ${reply.title ? reply.title + " — " : ""}${reply.text}`,
  );
  if (reply.notice) console.log("notice:", reply.notice);
  if (reply.facts?.length) console.log("facts:", reply.facts.join(" | "));
  if (reply.filters) console.log("filters:", JSON.stringify(reply.filters));
  if (reply.options?.length)
    console.log(
      "options:",
      reply.options
        .slice(0, 8)
        .map((o, i) => `${i + 1}. ${o.label}${o.detail ? ` (${o.detail.slice(0, 50)})` : ""}`)
        .join(" | "),
      reply.options.length > 8 ? `… ${reply.options.length}` : "",
    );
  if (reply.plan)
    console.log(
      "rows:",
      reply.plan.rows.length,
      "years:",
      reply.plan.years.slice(0, 3).join(","),
      "…",
    );
}
