import { afterEach, describe, expect, it, vi } from "vitest";
import { classifierStatus, providerSettings } from "./provider.ts";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});
const provider = (value: string) => {
  vi.stubEnv("IAM_CLASSIFIER_PROVIDER", value);
  return providerSettings().provider;
};

describe("model settings", () => {
  it.each(["", "ollama", "auto", "typesafe", "local"])("uses Ollama when set to “%s”", (value) => {
    // A key left over from the hosted classifier no longer switches the writing model off.
    vi.stubEnv("TYPESAFE_API_KEY", "left-over");
    expect(provider(value)).toBe("ollama");
  });
  it("can be switched off, and refuses unknown values", () => {
    expect(provider("manual")).toBe("manual");
    expect(() => provider("gpt")).toThrow("Invalid IAM_CLASSIFIER_PROVIDER");
    vi.stubEnv("OLLAMA_TIMEOUT", "0");
    expect(() => provider("ollama")).toThrow("Invalid OLLAMA_TIMEOUT");
  });
  it("reports the model as available only when Ollama has it", async () => {
    vi.stubEnv("IAM_CLASSIFIER_PROVIDER", "ollama");
    vi.stubEnv("OLLAMA_MODEL", "qwen3:4b");
    const has = (name: string) =>
      vi.stubGlobal("fetch", async () => Response.json({ models: [{ name }] }));
    has("qwen3:4b");
    expect(await classifierStatus()).toMatchObject({ classifier: "ready", available: true });
    has("another:1b");
    expect(await classifierStatus()).toMatchObject({ classifier: "unavailable", available: false });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("connection refused")));
    expect(await classifierStatus()).toMatchObject({ classifier: "unavailable", available: false });
  });
});
