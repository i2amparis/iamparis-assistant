import { createServer, type RequestListener } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it, vi } from "vitest";
import { config } from "../config.ts";
import type { ResultRow } from "../shared/types.ts";
import { canonicalUnit } from "./curation.ts";
import { liveResults, withoutDust, withoutGaps, yearsNotRun } from "./results.ts";

const row = (variable: string, years: Record<string, number | null>, modelName = "TIAM"): ResultRow => ({
  workspace_code: "eu-headed",
  modelName,
  scenario: "S",
  region: "EU",
  variable,
  unit: "EJ/yr",
  years,
});

describe("zeros in years a model did not run", () => {
  const final = row("Final Energy", { "2020": 40, "2025": 0, "2030": 39.7, "2035": 0, "2040": 42.7 });
  const notRun = yearsNotRun([final]);

  it("reads a total of zero, or a zero between two real values, as no value", () => {
    expect(withoutGaps([final])[0].years).toEqual({ "2020": 40, "2025": null, "2030": 39.7, "2035": null, "2040": 42.7 });
  });
  it("drops the same years from the model's other results, even next to another zero", () => {
    const price = row("Price|Carbon", { "2020": 55.6, "2025": 0, "2030": 0, "2035": 0, "2040": 523 });
    expect(withoutGaps([price], notRun)[0].years).toEqual({ "2020": 55.6, "2025": null, "2030": 0, "2035": null, "2040": 523 });
    expect(withoutGaps([{ ...price, modelName: "MUSE" }], notRun)[0].years["2025"]).toBe(0);
  });
  it("keeps a phase-out, a path that starts at zero, and a price that is zero in a year that ran", () => {
    const coal = row("Primary Energy|Coal", { "2020": 5, "2030": 1, "2040": 0, "2050": 0 });
    const ccs = row("Carbon Sequestration|CCS", { "2020": 0, "2030": 3 });
    const price = row("Price|Carbon", { "2040": 8.8, "2050": 0, "2060": 6.1 });
    expect(withoutGaps([coal, ccs, price], notRun)).toEqual([coal, ccs, price]);
  });
});

it("reads spellings of one unit as the same", () => {
  expect(canonicalUnit("billion US$2010/yr OR local currency")).toBe(canonicalUnit("Billion US$2010/yr "));
  expect(canonicalUnit("US$2010/GJ or local currency/GJ")).toBe("US$2010/GJ");
  expect(canonicalUnit("M$2010/tCO2")).toBe(canonicalUnit("US$2010/t CO2"));
  expect(canonicalUnit("GW/yr", "Capacity|Electricity|Wind")).toBe("GW");
  expect(canonicalUnit("GW/yr", "Capacity Additions|Electricity|Wind")).toBe("GW/yr");
  expect(canonicalUnit("Mt CO2/yr")).not.toBe(canonicalUnit("Mt CO2-equiv/yr"));
});

describe("withoutDust", () => {
  it("reads what a solver leaves behind as 0 and keeps small results", () => {
    const row = (unit: string, v: number) => ({ workspace_code: "a", modelName: "m", scenario: "s", region: "DEU", variable: "x", unit, years: { 2050: v } });
    expect(withoutDust([row("EJ/yr", 0.000015), row("EJ/yr", 0.0003), row("million", 0.00001)]).map((r) => r.years[2050])).toEqual([0, 0.0003, 0.00001]);
  });
});

describe("a results service that fails", () => {
  const { resultsUrl, modelsUrl, apiTimeout } = config;
  const stops: (() => void)[] = [];
  afterEach(() => {
    vi.useRealTimers();
    stops.splice(0).forEach((stop) => stop());
    Object.assign(config, { resultsUrl, modelsUrl, apiTimeout });
  });
  async function service(answer: RequestListener) {
    const server = createServer(answer);
    await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
    stops.push(() => (server.closeAllConnections(), server.close()));
    const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    Object.assign(config, { resultsUrl: url, modelsUrl: url, apiTimeout: 200 });
  }
  const asks = [() => liveResults().distinct("variable", {}), () => liveResults().rows({}), () => liveResults().models!()];
  it.each<[string, RequestListener]>([
    ["never answers", () => undefined],
    ["stops half way", (_, r) => void r.write('{"data":["Emis')],
  ])("says it is slow when it %s, within the limit", async (_, answer) => {
    await service(answer);
    for (const ask of asks) await expect(ask()).rejects.toThrow(/^The .+ is taking too long to answer/);
  });
  const later = (ms: number) => vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + ms });
  const good = JSON.stringify({ data: ["Emissions|CO2"] });
  it("is asked once per half minute while it hangs, and again freely once it answers", async () => {
    let asked = 0;
    let well = false;
    await service((_, r) => (asked++, well && r.end(good)));
    const api = liveResults();
    const look = (code: string) => api.distinct("variable", { workspace_code: [code] });
    await expect(look("a")).rejects.toThrow("too long");
    for (const code of ["b", "c"]) await expect(look(code)).rejects.toThrow("too long");
    expect(asked).toBe(1);
    later(31_000);
    // One lookup tries; the others do not wait with it.
    const tries = await Promise.allSettled([look("a"), look("b"), look("c")]);
    expect(tries.map((t) => t.status)).toEqual(["rejected", "rejected", "rejected"]);
    expect(asked).toBe(2);
    well = true;
    later(31_000);
    expect(await look("a")).toEqual(["Emissions|CO2"]);
    expect(await look("b")).toEqual(["Emissions|CO2"]);
    expect(asked).toBe(4);
  });
  it("is still asked when one lookup is slow and others are answered", async () => {
    await service((q, r) => {
      let body = "";
      q.on("data", (d) => (body += d)).on("end", () => body.includes("stuck") || r.end(good));
    });
    const api = liveResults();
    const stuck = expect(api.distinct("variable", { workspace_code: ["stuck"] })).rejects.toThrow("too long");
    await new Promise((ok) => setTimeout(ok, 50));
    await api.distinct("variable", { workspace_code: ["a"] });
    await stuck;
    expect(await api.distinct("variable", { workspace_code: ["b"] })).toEqual(["Emissions|CO2"]);
  });
  it.each([429, 502, 503, 504, 0])("asks once more after %s (0: a broken link), and no more", async (status) => {
    let asked = 0;
    let fails = 1;
    await service((_, r) => (asked++, asked > fails ? void r.end(good) : status ? void r.writeHead(status).end("{}") : void r.destroy()));
    config.apiTimeout = 2000;
    expect(await liveResults().distinct("variable", {})).toEqual(["Emissions|CO2"]);
    expect(asked).toBe(2);
    [asked, fails] = [0, 9];
    await expect(liveResults().distinct("variable", {})).rejects.toThrow("not working right now");
    expect(asked).toBe(2);
  });
  it("is asked no more than six things at once, and answers all of them", async () => {
    let [now, most] = [0, 0];
    await service((_, r) => {
      most = Math.max(most, ++now);
      setTimeout(() => (now--, r.end(good)), 20);
    });
    config.apiTimeout = 2000;
    const api = liveResults();
    const all = await Promise.all(Array.from({ length: 20 }, (_, i) => api.distinct("variable", { workspace_code: [`s${i}`] })));
    expect(all.every((v) => v[0] === "Emissions|CO2")).toBe(true);
    expect(most).toBe(6);
  });
  it("leaves numbers and lists that were read before", async () => {
    let well = true;
    const numbers = [row("GDP", { "2030": 1 })];
    await service((q, r) => void (well && r.end(q.url === "/results/" ? JSON.stringify({ data: numbers }) : good)));
    const api = liveResults();
    const rows = await api.rows({ variable: ["GDP"] });
    await api.distinct("variable", {});
    well = false;
    later(2 * 3600_000);
    const old = vi.fn();
    expect(await api.rows({ variable: ["GDP"] }, old)).toEqual(rows);
    expect(Math.round((Date.now() - old.mock.calls[0]![0]) / 3600_000)).toBe(2);
    expect(await api.distinct("variable", {})).toEqual(["Emissions|CO2"]);
    await expect(api.rows({ variable: ["Population"] })).rejects.toThrow("too long");
    later(25 * 3600_000);
    await expect(api.rows({ variable: ["GDP"] })).rejects.toThrow("too long");
  });
  it.each<[string, RequestListener]>([
    ["returns an error", (_, r) => void r.writeHead(500).end("{}")],
    ["returns a web page", (_, r) => void r.end("<html>Maintenance</html>")],
    ["hangs up", (q) => void q.socket.destroy()],
  ])("says it is not working when it %s", async (_, answer) => {
    await service(answer);
    for (const ask of asks) await expect(ask()).rejects.toThrow(/^The .+ is not working right now/);
  });
});
