import type { Hono } from "hono";
import type { StartTurn } from "./app.ts";

/** The AG-UI way to ask a question, beside POST /api/conversations/:id/turn. */
export function registerAgui(
  _app: Hono<{ Variables: { session: string; arrived: Request } }>,
  _startTurn: StartTurn,
) {}
