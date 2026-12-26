import type { z } from "zod";
import type { Results } from "../../tools/results.ts";
import type { ChartContext, Conversation, Decision, Focus, PageContext, Reply, Source } from "../../shared/types.ts";
import type { Complete, CompleteJson } from "../llm.ts";
import type { Request } from "../understand.ts";

/** A piece of the site that may answer a question, whatever kind of page it comes from. */
export type Evidence = {
  id: string;
  kind: Source["kind"];
  title: string;
  heading?: string;
  text: string;
  path?: string;
  url?: string;
  study?: string;
  model?: string;
  project?: string;
  /** Library id of a tool. */
  app?: string;
  /** 0 to 1: how much of the question it covers. Comparable between questions, unlike a BM25 score. */
  cover: number;
  /** Order after fusion, best first; only for sorting. */
  rank: number;
};
export type RetrieveOptions = {
  limit?: number;
  kinds?: Source["kind"][];
  study?: string;
  model?: string;
  project?: string;
  signal?: AbortSignal;
};
/** One search over studies, stories, models, tools, help, glossary, concepts and stored answers. Never rejects. */
export type Retrieve = (query: string, options?: RetrieveOptions) => Promise<Evidence[]>;

/** The answer the code before the agent gives to a full question asked on its own. */
export type NativeAnswer = {
  reply: Omit<Reply, "trace">;
  last?: Conversation["last"];
  draft?: Conversation["draft"];
};
export type AgentInput = {
  /** The message, spelling corrected and greeting removed. */
  text: string;
  /** Without the present message. Read only: changes are returned in the outcome. */
  conversation: Readonly<Conversation>;
  context?: PageContext;
  chart?: ChartContext;
  api: Results;
  ask: CompleteJson;
  write?: Complete;
  retrieve: Retrieve;
  status: (text: string) => void;
  delta?: (text: string, headline?: boolean) => void;
  trace: Decision[];
  /**
   * Today's pipeline on a clean copy of the conversation. With `request` the reading is given and
   * only the act is carried out; numbers are always worded there, by code, from the rows.
   */
  native: (question: string, request?: Request) => Promise<NativeAnswer | undefined>;
};
export type AgentOutcome = NativeAnswer & { focus?: Focus };
/** `undefined`: the agent has nothing better, today's pipeline answers. */
export type RunAgent = (input: AgentInput) => Promise<AgentOutcome | undefined>;

/** Something the agent can do. `args` is also the grammar the model writes in. */
export type Tool<A extends z.ZodType = z.ZodType> = {
  name: string;
  description: string;
  args: A;
  run: (args: z.infer<A>, input: AgentInput) => Promise<ToolResult>;
};
export type ToolResult = {
  status: "ok" | "partial" | "empty" | "error";
  /** A finished reply (numbers, a list, a citation). */
  reply?: NativeAnswer;
  /** Passages a written answer may use. */
  evidence?: Evidence[];
  /** What was asked and is not there, in words. */
  missing?: string[];
  focus?: Focus;
};

/** Whether a reply is about the question it answers. */
export type Verdict = {
  verdict: "same" | "nearby" | "none";
  /** What was asked and is not shown, in words for the reader. */
  missing: string[];
  reason: string;
};
