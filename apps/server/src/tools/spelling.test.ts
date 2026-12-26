import { expect, test } from "vitest";
import { correctSpelling } from "./spelling.ts";

test("hurried typing is repaired", () => {
  expect(correctSpelling("co2 emisions in germny").text).toBe("co2 emissions in germany");
});
test("a repair never turns the meaning round", () => {
  expect(correctSpelling("how dependent is Europe on gas imports").text).toBe("how dependent is Europe on gas imports");
});
