/**
 * scripts/local-stack.sh reuses a running instance only if it was started with the same launch
 * configuration, and never stops one that differs. Runs against a dummy process and a temporary
 * run directory: no real service is started, stopped or touched.
 */
import { spawn, spawnSync, type ChildProcess } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const script = join(__dirname, "local-stack.sh");
let run: string;
let dummy: ChildProcess;

const alive = (pid: number) => { try { process.kill(pid, 0); return true; } catch { return false; } };
const lstart = (pid: number) => spawnSync("ps", ["-p", String(pid), "-o", "lstart="], { encoding: "utf8" }).stdout.trim().replace(/\s+/g, " ");
function stack(args: string[], env: Record<string, string>) {
  return spawnSync("bash", [script, ...args], {
    encoding: "utf8",
    env: { PATH: process.env.PATH ?? "", HOME: process.env.HOME ?? "", IAM_STACK_RUN_DIR: run, IAM_PYTHON_PORT: "18999", ...env },
  });
}
const config = (repo: string, started: string) => `repo=${repo}\nbin=/py/bin/python\nport=18999\nstarted=${started}\n`;

beforeEach(async () => {
  run = mkdtempSync(join(tmpdir(), "local-stack-test-"));
  // A process whose command line looks like the Python service.
  dummy = spawn("bash", ["-c", 'exec -a "python -m uvicorn fastapi_app:app" sleep 30'], { stdio: "ignore" });
  await new Promise((r) => setTimeout(r, 200));
  writeFileSync(join(run, "python.pid"), `${dummy.pid}\n`);
});
afterEach(() => {
  dummy.kill();
  rmSync(run, { recursive: true, force: true });
});

describe("local-stack.sh instance reuse", () => {
  it("reuses an instance started with the same configuration", () => {
    writeFileSync(join(run, "python.config"), config("/repo/a", lstart(dummy.pid!)));
    const r = stack(["start-python"], { IAM_PYTHON_REPO: "/repo/a", IAM_PYTHON_BIN: "/py/bin/python" });
    expect(r.status).toBe(0);
    expect(r.stdout).toContain("python: already running with this configuration");
  });
  it("refuses another repository and leaves the process running", () => {
    writeFileSync(join(run, "python.config"), config("/repo/a", lstart(dummy.pid!)));
    const r = stack(["start-python"], { IAM_PYTHON_REPO: "/repo/b", IAM_PYTHON_BIN: "/py/bin/python" });
    expect(r.status).toBe(1);
    expect(r.stderr).toContain("different or unrecorded configuration");
    expect(r.stderr).toContain("running: repo=/repo/a");
    expect(r.stderr).toContain("wanted:  repo=/repo/b");
    expect(alive(dummy.pid!)).toBe(true);
    expect(readFileSync(join(run, "python.pid"), "utf8").trim()).toBe(String(dummy.pid));
  });
  it("refuses an instance with no recorded configuration (started by an older launcher)", () => {
    const r = stack(["start-python"], { IAM_PYTHON_REPO: "/repo/a", IAM_PYTHON_BIN: "/py/bin/python" });
    expect(r.status).toBe(1);
    expect(alive(dummy.pid!)).toBe(true);
  });
  it("does not trust a pid whose start time differs (pid reuse)", () => {
    writeFileSync(join(run, "python.config"), config("/repo/a", "Thu Jan  1 00:00:00 1970"));
    const r = stack(["status"], { IAM_PYTHON_REPO: "/repo/a", IAM_PYTHON_BIN: "/py/bin/python" });
    expect(r.stdout).toContain("python: not running");
    const s = stack(["stop-python"], { IAM_PYTHON_REPO: "/repo/a" });
    expect(s.stdout).toContain("not running (from this script)");
    expect(alive(dummy.pid!)).toBe(true);
  });
  it("prints no key", () => {
    writeFileSync(join(run, "discovery.key"), "synthetic-secret-value\n");
    const r = stack(["status"], { IAM_PYTHON_REPO: "/repo/a", IAM_PYTHON_BIN: "/py/bin/python" });
    expect(r.stdout + r.stderr).not.toContain("synthetic-secret-value");
  });
});
