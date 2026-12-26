import type { RunAgent } from "./types.ts";
import type { CompleteJson } from "../llm.ts";

export const runAgent: RunAgent = async () => undefined;
/** Evaluate the agent's fixed prompt once, so the first visitor does not wait for it. */
export const warmAgent = async (_ask: CompleteJson): Promise<void> => undefined;
