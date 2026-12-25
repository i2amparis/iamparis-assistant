/** Opaque per-browser session id; the server only returns conversations created with it. */
function session() {
  const key = "iamparis-assistant-session";
  try {
    const saved = localStorage.getItem(key);
    if (saved) return saved;
    const created = crypto.randomUUID();
    localStorage.setItem(key, created);
    return created;
  } catch {
    return (memory ??= crypto.randomUUID());
  }
}
let memory: string | undefined;

/** Send a same-origin API request and surface the server's bounded error message. */
export async function request<T>(path: string, body?: unknown): Promise<T> {
  const headers = { "X-IAMPARIS-Session": session() };
  const response = await fetch(
    `/api${path}`,
    body === undefined
      ? { headers }
      : {
          method: "POST",
          headers: { ...headers, "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "The request failed.");
  return data as T;
}

/** What a turn says while it is being worked out; the finished conversation replaces all of it. */
export type TurnEvents = {
  status: (text: string) => void;
  headline: (text: string) => void;
  delta: (text: string) => void;
};

/** Send a turn and follow it as server-sent events (docs/assistant-v2/CONTRACT.md). */
export async function streamTurn<T>(path: string, body: unknown, on: TurnEvents): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: "POST",
    headers: {
      "X-IAMPARIS-Session": session(),
      "Content-Type": "application/json",
      Accept: "text/event-stream",
    },
    body: JSON.stringify(body),
  });
  // Refused before it started: the error is plain JSON.
  if (!response.ok || !response.body) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || "The request failed.");
  }
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) throw new Error("The connection was lost. Send the question again.");
    buffer += value;
    const events = buffer.split("\n\n");
    buffer = events.pop()!;
    for (const event of events) {
      const name = /^event: (.+)$/m.exec(event)?.[1];
      const data = JSON.parse(/^data: (.*)$/m.exec(event)?.[1] ?? "null");
      if (name === "done") return data as T;
      if (name === "error") throw new Error(data.error);
      if (name === "status" || name === "headline" || name === "delta") on[name](data.text);
    }
  }
}
