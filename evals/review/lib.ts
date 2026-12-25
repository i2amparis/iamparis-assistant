// Shared by the review scripts: one turn straight through the brain, with the live results API or a stand-in, and no server.
import { randomUUID } from "node:crypto";
import { answerTurn } from "../../apps/server/src/brain/answer.ts";
import { liveResults, type Results } from "../../apps/server/src/tools/results.ts";
import type { Complete } from "../../apps/server/src/brain/llm.ts";
import type { Conversation } from "../../apps/server/src/shared/types.ts";

export const live = liveResults();
export const fresh = (): Conversation => ({ id: randomUUID(), session: randomUUID(), title: "", messages: [] });
/** Send one message and keep the conversation as the server does. */
export async function turn(c: Conversation, text: string, more: { api?: Results; write?: Complete; context?: any; events?: string[] } = {}) {
  const reply = await answerTurn(c, { text, context: more.context } as any, {
    api: more.api ?? live,
    write: more.write,
    status: (t) => more.events?.push(`status ${t}`),
    delta: (t, h) => more.events?.push(`${h ? "headline" : "delta"} ${t}`),
  });
  c.messages.push({ id: randomUUID(), role: "user", text }, { id: randomUUID(), role: "assistant", text: `${reply.headline ?? ""}\n\n${reply.text}`, reply });
  return reply;
}
export const show = (r: any) => `[${r.kind}] ${r.headline ?? ""} || ${(r.text ?? "").replace(/\n+/g, " ").slice(0, 160)}`;
