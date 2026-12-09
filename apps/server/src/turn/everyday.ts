/**
 * Plain-English names for common quantities: "coal use", "oil and gas demand", "emissions",
 * "temperature rise". Read only when every word is understood, so a message with anything else
 * in it ("coal prices", "emission factors") is left to the usual question. `note` says how an
 * ambiguous name was read. GDP is left out on purpose: MER or PPP is the user's choice.
 */
export type Everyday = { variables: string[]; note?: string; /** Clear by itself, not only as a follow-up word. */ full: boolean };

const fuels: Record<string, string> = {
  coal: "Coal", oil: "Oil", petroleum: "Oil", gas: "Gas", biomass: "Biomass", bioenergy: "Biomass", fossil: "Fossil",
  solar: "Solar", wind: "Wind", hydro: "Hydro", hydropower: "Hydro", nuclear: "Nuclear", geothermal: "Geothermal",
};
/** Sources people mean as a fuel that is used up; the others are known by the electricity they make. */
const burned = new Set(["Coal", "Oil", "Gas", "Biomass", "Fossil"]);
type Aspect = "use" | "make" | "supply" | "capacity" | "electricity" | "emissions" | "co2" | "energy" | "hydrogen" | "temperature" | "buildings";
const aspects: [RegExp, Aspect][] = [
  [/^(use[sd]?|using|usage|consum(e|es|ed|ing|ption)|demands?|burn(s|ed|t|ing)?|needs?)$/, "use"],
  [/^(produc(e|es|ed|ing|tion)|generat(e|es|ed|ing|ion)|output)$/, "make"],
  [/^(supply|supplies)$/, "supply"],
  [/^(capacity|capacities)$/, "capacity"],
  [/^(electricity|power)$/, "electricity"],
  [/^(emissions?|emits?|emitted|emitting)$/, "emissions"],
  [/^(co2|carbon|dioxide)$/, "co2"],
  [/^energy$/, "energy"],
  [/^(hydrogen|h2)$/, "hydrogen"],
  [/^(temperatures?|warming)$/, "temperature"],
  [/^buildings?$/, "buildings"],
];
const filler = new Set(
  ("a an the of in for from by to at on and or vs versus with between until till up since per me us it its i we you my our is are was be been will would does do did can could should has have had there what what's how much many show give tell see want need please plot draw chart graph display compare comparison make " +
    "data values numbers figures results level levels amount total trend trends pathway pathways projection projections projected outlook future evolution over time year years yearly annual annually now today next decade decades century " +
    "change changes changing rise rises rising increase increases increasing grow grows growing growth drop drops dropping fall falls falling decline declines decrease decreases reduce reduction go down " +
    "instead only just same also add include then ok too biggest largest smallest when which peak peaks highest lowest higher lower most least maximum minimum model models scenario scenarios under policies policy current existing ndc ndcs pledges baseline bau business as usual reference net zero net-zero " +
    "s according about if meet meets their continue continues develop develops evolve evolves happen happens shows say says " +
    "share shares percent percentage average mean median cumulative capita person installed natural fuel fuels world's global worldwide country countries region regions sector burning").split(" "),
);
const electric = (source: string) => `Secondary Energy|Electricity|${source}`;

const qualifiers: [RegExp, RegExp][] = [
  [/\boffshore\b/i, /offshore/i], [/\bonshore\b/i, /onshore/i], [/\bsolar\b/i, /solar/i], [/\bwind\b/i, /wind/i], [/\bnuclear\b/i, /nuclear/i],
  [/\bcoal\b/i, /coal|solid/i], [/\b(?:oil|petroleum)\b/i, /oil|liquid/i], [/(?<!greenhouse[ -])(?<!kyoto )\bgas\b(?! emissions)/i, /gas/i],
  [/\bhydro(?:power)?\b/i, /hydro(?!gen)/i], [/\bhydrogen\b/i, /hydrogen/i], [/\b(?:biomass|bioenergy)\b/i, /bio/i], [/\bgeothermal\b/i, /geothermal/i],
];
/** A fuel or technology the text asks about that no chosen variable is limited to: "offshore". */
export const uncovered = (text: string, variables: string[]) =>
  qualifiers.flatMap(([said, covers]) => (variables.some((v) => covers.test(v)) ? [] : (said.exec(text)?.[0] ?? [])))[0];

/** `text` has no place, model or year in it. Only published variables are returned. */
export function everydayVariables(text: string, available: string[]): Everyday | undefined {
  // "Instead of solar show nuclear" names one thing to leave out.
  if (/\b(instead of|rather than)\b/i.test(text)) return undefined;
  // "I need hydropower data": a wish, not energy needs.
  const typed = text.toLowerCase().replace(/\b(i|we) (?:also |would )?need\b/g, "$1 want").match(/[\p{L}\p{N}][\p{L}\p{N}'’-]*/gu) ?? [];
  const sources: string[] = [];
  const said = new Set<Aspect>();
  for (const raw of typed) {
    const word = raw.replace(/['’]s$/, "");
    const aspect = aspects.find(([pattern]) => pattern.test(word))?.[1];
    if (Object.hasOwn(fuels, word)) { if (!sources.includes(fuels[word])) sources.push(fuels[word]); }
    else if (aspect) said.add(aspect);
    else if (!filler.has(word) && !filler.has(raw)) return undefined;
    if (word === "hydropower") said.add("electricity");
  }
  const only = (...allowed: Aspect[]) => [...said].every((a) => allowed.includes(a));
  const has = (a: Aspect) => said.has(a);
  const result = (variables: string[], note?: string, full = true): Everyday | undefined =>
    variables.length && variables.every((v) => available.includes(v)) ? { variables, note, full } : undefined;

  if (sources.length) {
    if (has("capacity")) return only("capacity", "electricity") ? result(sources.map((s) => `Capacity|Electricity|${s}`)) : undefined;
    if (has("electricity")) return only("electricity", "make") ? result(sources.map(electric)) : undefined;
    const fuel = sources.every((s) => burned.has(s));
    if (!fuel && sources.some((s) => burned.has(s))) return undefined;
    if (fuel)
      return only("use", "supply", "energy")
        ? result(sources.map((s) => `Primary Energy|${s}`), "This is primary energy: all use of the fuel, including to make electricity.", said.size > 0)
        : undefined;
    return only("use", "make", "energy") ? result(sources.map(electric), "This is the electricity generated.", has("make")) : undefined;
  }
  if (has("hydrogen")) {
    if (has("use") && only("hydrogen", "use")) return result(["Final Energy|Hydrogen"]);
    return said.size > 1 && only("hydrogen", "make", "supply") ? result(["Secondary Energy|Hydrogen"]) : undefined;
  }
  if (has("temperature")) return only("temperature") ? result(["Temperature|Global Mean"]) : undefined;
  if (has("buildings")) return has("emissions") && only("buildings", "emissions", "co2") ? result(["Emissions|CO2|Energy|Demand|Residential and Commercial"], has("co2") ? undefined : "This is CO2 only.") : undefined;
  if (has("co2")) return only("co2", "emissions") ? result(["Emissions|CO2"]) : undefined;
  if (has("emissions")) return only("emissions") ? result(["Emissions|CO2"], "“Emissions” is read as CO2. Type “greenhouse gas emissions” for all gases.") : undefined;
  if (has("electricity")) {
    if (has("capacity")) return only("electricity", "capacity") ? result(["Capacity|Electricity"]) : undefined;
    if (has("use")) return only("electricity", "use") ? result(["Final Energy|Electricity"]) : undefined;
    return only("electricity", "make", "supply") ? result(["Secondary Energy|Electricity"], has("make") ? undefined : "This is electricity generated. Type “electricity demand” for use.", said.size > 1) : undefined;
  }
  if (has("energy")) {
    if (has("use")) return only("energy", "use") ? result(["Final Energy"]) : undefined;
    return has("supply") && only("energy", "supply") ? result(["Primary Energy"]) : undefined;
  }
  return undefined;
}
