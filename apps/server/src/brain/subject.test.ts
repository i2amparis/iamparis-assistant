import { describe, expect, it } from "vitest";
import {
  missingName,
  modelStep,
  modelSubject,
  pageWords,
  factAsked,
  sharesSubject,
  pageFact,
  scopeWords,
  subjectWords,
  toolInstead,
  toolNamed,
  toolStep,
  toolWanted,
  uncovered,
  unstated,
  yesHolds,
} from "./subject.ts";

describe("toolNamed", () => {
  it.each([
    ["What is the Climate Action Tracker?", "Climate Action Tracker"],
    ["What is the NGFS Scenarios Portal?", "NGFS Scenarios Portal"],
    ["Tell me about the Atlas of Climate Policy Barriers", "Atlas of Climate Policy Barriers"],
    ["What is pyam?", "pyam – Analysis and Visualization"],
  ])("%s", (question, title) => {
    expect(toolNamed(question)?.app.title).toBe(title);
    expect(toolNamed(question)?.whole).toBe(true);
  });
  it.each([
    "What is GCAM?",
    "What is the EU?",
    "What is a scenario?",
    "CO2 emissions in the EU",
    "How does GCAM compare with MUSE?",
  ])("names no tool: %s", (question) => expect(toolNamed(question)).toBeUndefined());
});

describe("toolWanted", () => {
  it("looks for the subject, not for what a tool does", () => {
    expect(toolWanted("Which tool tracks deforestation?")).toBe("forest");
    expect(toolWanted("Where can I see which countries have emissions trading?")).toBe(
      "emissions trading",
    );
  });
  it.each([
    "Where can I see CO2 emissions in the EU?",
    "Where can I download the results?",
    "Which model covers land use?",
  ])("is no wish for a tool: %s", (question) => expect(toolWanted(question)).toBeUndefined());
});

describe("follow-ups on a tool or a model", () => {
  it.each([
    ["How do I open it?", "open"],
    ["Is that the same data as here?", "same"],
    ["Which countries does it cover?", "countries"],
    ["Is it for banks?", "audience"],
    ["Who runs it?", "more"],
    ["Do I need to know Python?", "more"],
    ["CO2 emissions in Greece", undefined],
  ])("tool: %s", (question, step) => expect(toolStep(question)).toBe(step));
  it("reads another subject for the same wish", () => {
    expect(toolInstead("And wind?")).toBe("wind");
    expect(toolInstead("What about it?")).toBeUndefined();
  });
  it.each([
    ["Does it cover transport?", "covers"],
    ["What are its limitations?", "limits"],
    ["Which regions does it cover?", "regions"],
    ["Which industries does it cover?", "covers"],
    ["Who would use it?", "users"],
    ["What does it say about emissions in 2050?", undefined],
    ["Which studies used it?", undefined],
  ])("model: %s", (question, step) => expect(modelStep(question)).toBe(step));
  it("keeps the words of the subject", () =>
    expect(scopeWords("Does it cover employment?")).toEqual(["employment"]));
});

describe("a yes or a no", () => {
  const passage = (id: string, text: string) => ({
    id,
    kind: "study" as const,
    title: "A study",
    text,
    path: "/results/a",
  });
  it("does not stand on a text that states no result", () => {
    const open = passage(
      "s:checked-1",
      "The study tests cheaper loans. Its text does not say how much they help.",
    );
    expect(unstated("Do cheaper loans help?", [open])).toBe(open);
    expect(unstated("What did the study test?", [open])).toBeUndefined();
    expect(unstated("Do cheaper loans help?", [passage("s:finding-1", open.text)])).toBeUndefined();
  });
  it("needs a passage about the thing asked", () => {
    const steel = [passage("s:f", "Hydrogen lowers emissions from steel plants.")];
    expect(
      yesHolds("Does hydrogen lower emissions from steel plants?", "Yes, it does.", steel),
    ).toBe(true);
    expect(
      yesHolds("Does cycling improve childrens health outcomes?", "Yes, it does.", steel),
    ).toBe(false);
    expect(
      yesHolds("Does cycling improve childrens health outcomes?", "Health is not covered.", steel),
    ).toBe(true);
  });
});

it("takes only words a coverage list knows for the subject of a list of models", () => {
  const lists = ["Buildings measures", "Transportation", "General Equilibrium", "Land use change"];
  for (const filler of [
    "where are the",
    "is this a normal",
    "guide for",
    "simple",
    "you got",
    "have in common",
  ])
    expect(subjectWords(filler.split(" "), lists), filler).toEqual([]);
  expect(subjectWords(["transport"], lists)).toEqual(["transport"]);
});

describe("names the site does not have", () => {
  it("says which models are missing, with the nearest here", () => {
    const near = (q: string) => missingName(q)?.near.map((m) => m.name);
    expect(near("What is the IMAGE model?")).toEqual(["GLOBIO"]);
    expect(near("Tell me about GLOBIOM")).toEqual(["GLOBIO"]);
    expect(near("What is REMIND used for?")).toEqual(["REMIND-MFA"]);
    expect(missingName("what is the witch model")).toMatchObject({ name: "WITCH", near: [] });
    expect(missingName("Tell me about the ZORBA project")).toMatchObject({ what: "project" });
  });
  it.each([
    "What is NEMESIS?",
    "What is REMIND-MFA?",
    "What is the TIMES model?",
    "What does the ENTICE project do?",
    "Tell me about the EU project",
    "Show me the image of the chart",
    "I got an error MESSAGE",
    "remind me what NDC means",
  ])("leaves alone: %s", (q) => expect(missingName(q)).toBeUndefined());
});

it("knows what a question names that a chart does not have", () => {
  const q = "Will heat pumps lower the energy use of homes in Greece?";
  const lacking = uncovered(q, "Final Energy|Residential Energy use of homes Greece");
  expect(lacking).toEqual(["heat", "pumps"]);
  expect(uncovered("Will hydrogen be green?", "Hydrogen greenhouse")).toEqual(["green"]);
  expect(uncovered("CO2 emissions in the EU in 2050", "Emissions|CO2 EU")).toEqual([]);
});

it("puts everyday words in the words of the model pages", () => {
  expect(modelSubject("good for studying jobs")).toBe("employment");
  expect(modelSubject("farming")).toBe("agriculture");
  expect(pageWords("How detailed is PROMETHEUS in time?")).toContain("annually");
  expect(pageWords("What is PROMETHEUS?")).toBe("");
});

describe("sharesSubject", () => {
  it.each([
    ["Do heat pumps take over in Europe's buildings?", "Circular measures take up to 13% of the steel out of Europe's cars", false],
    ["Do heat pumps take over in Europe's buildings?", "Final energy, residential: energy use in homes", true],
    ["How much do circular economy measures cut steel demand?", "GDP GDP at purchasing power parity", false],
    ["How expensive is it to electrify glass furnaces?", "Electricity generation", false],
    ["How do emissions change worldwide?", "Emissions CO2", true],
  ])("%s / %s", (question, shown, shares) => expect(sharesSubject(question, shown)).toBe(shares));
});

it("reads time steps and horizon from a model's page", () => {
  expect(factAsked("What time steps does TIAM use?")).toBe("steps");
  expect(factAsked("How far into the future does it run?")).toBe("horizon");
  expect(factAsked("Which countries emit the most?")).toBeUndefined();
  expect(pageFact("59", "steps")?.text).toContain("ten-year periods");
});
