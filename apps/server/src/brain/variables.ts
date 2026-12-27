import type { Option } from "../shared/types.ts";
import { matchOption, says } from "../tools/catalog.ts";
import { curatedPick } from "../tools/curation.ts";

/**
 * From everyday words to a published variable. A topic is taken apart into what is measured, which
 * gas, which fuel or source and which sector; those parts give the IAMC paths it can mean, best
 * first, and the first one a study publishes is used. Nothing is asked of a model here, so the
 * same words always give the same data.
 */
const gases: [RegExp, string][] = [
  [/\b(ghgs?|greenhouse|kyoto|co2e|co2eq|all gases)\b/, "Kyoto Gases"],
  [/\b(methane|ch4)\b/, "CH4"],
  [/\b(nitrous|n2o)\b/, "N2O"],
  [/\b(f-?gas(es)?|fluorinated)\b/, "F-Gases"],
  [/\b(sulphur|sulfur|so2)\b/, "Sulfur"],
  [/\b(nox|nitrogen oxides)\b/, "NOx"],
  [/\b(black carbon)\b/, "BC"],
];
const sources: [RegExp, string][] = [
  [/\boffshore wind\b/, "Wind|Offshore"],
  [/\bonshore wind\b/, "Wind|Onshore"],
  [/\b(wind|windmills?|wind turbines?)\b/, "Wind"],
  [/\b(solar[- ]pv|pv|photovoltaics?)\b/, "Solar|PV"],
  [/\bsolar\b/, "Solar"],
  [/\bnuclear\b/, "Nuclear"],
  [/\b(hydro|hydropower|hydroelectric\w*)\b/, "Hydro"],
  [/\bgeothermal\b/, "Geothermal"],
  [/\b(biomass|bioenergy|biofuels?|wood)\b/, "Biomass"],
  [/\b(coal|lignite)\b/, "Coal"],
  [/\b(oil|petroleum)\b/, "Oil"],
  [/\b(natural gas|fossil gas|gas|lng)\b/, "Gas"],
  [/\b(renewables?|(clean|green) (energy|electricity|power))\b/, "Non-Biomass Renewables"],
  [/\b(fossil|fossils)\b/, "Fossil"],
];
const sectors: [RegExp, string][] = [
  [/\b(freight|trucks?|lorr(y|ies)|shipping)\b/, "Transportation|Freight"],
  [/\b(passenger|cars?|vehicles?)\b/, "Transportation|Passenger"],
  [/\b(transport\w*|mobility|traffic|aviation)\b/, "Transportation"],
  [/\b(industr\w+|manufacturing|factories)\b/, "Industry"],
  [/\bresidential(,| and| &|[-\/])? ?commercial\b/, "Residential and Commercial"],
  [/\b(residential|households?|homes?|housing)\b/, "Residential and Commercial|Residential"],
  [/\b(commercial|services sector)\b/, "Residential and Commercial|Commercial"],
  [/\b(buildings?|heating)\b/, "Residential and Commercial"],
  [/\b(land[- ]?use|afolu|lulucf|forest\w*|deforestation|farm\w*|agricultur\w*)\b/, "AFOLU"],
  [/\b(waste)\b/, "Waste"],
];
const first = (table: [RegExp, string][], t: string) => table.find(([p]) => p.test(t))?.[1];
/** "Transportation|Freight", then "Transportation". */
const widen = (path: string) => {
  const parts = path.split("|");
  return parts.map((_, i) => parts.slice(0, parts.length - i).join("|"));
};

/**
 * The topic with the sector or measure the message names and the model left out: "final energy
 * consumption in transport" must not become all final energy.
 */
export function enrich(topic: string, text: string): string {
  const [t, said] = [topic.toLowerCase(), text.toLowerCase()];
  const extra: string[] = [];
  const add = (word: RegExp, name: string) => {
    if (word.test(said) && !word.test(t)) extra.push(name);
  };
  if (!first(sectors, t) && candidatePaths(topic).length) {
    const sector = sectors.find(([p]) => p.test(said));
    if (sector) extra.push(sector[0].exec(said)![0]);
  }
  // "Both for transport emissions" is not about the energy transport uses.
  if (candidatePaths(topic).length && !/\b(emissions?|co2|carbon|ghgs?|gases|net[- ]zero|price|sequestration|ccs)\b/.test(t) && /\bemissions?\b/.test(said)) return `${[topic, ...extra].join(" ").replace(/\b(energy )?(use|demand|consumption)\b/i, "").trim()} emissions`;
  if (first(sources, t)) {
    add(/\b(capacity|installed)\b/, "capacity");
    if (extra.at(-1) === "capacity") return `${topic.replace(/\b(electricity )?generation\b/i, "").trim()} ${extra.join(" ")}`;
  }
  return [topic, ...extra].join(" ");
}

/** CO2 that is caught or put away: the opposite of emissions. */
const takesCarbon = (t: string) => /\b(ccu?s|beccs|captur\w*|sequest\w*|carbon (capture|storage|removals?))\b/.test(t) || (/\b(stor(e[ds]?|age|ing)|buried|underground|removals?)\b/.test(t) && /\b(co2|carbon)\b/.test(t));
/** The noun, not "how do land-use emissions change". */
const landChange = /\bland[- ]use[- ]changes?\b(?!\s+(from|between|over|since|by)\s+(19|20|21)\d\d)|\blulucf\b/;
/** "CO2 without land use" is about everything else. */
const landless = /\b(excl(?:uding|\.)?|without|not counting|leaving out|except|minus)(?: the| any| emissions from)? (land[- ]use(?:[- ]changes?)?|lulucf|afolu)\b/;
const products = /\b(steel|cement|ammonia|aluminium)\b/;
const energyMade = /\benergy (production|output|produced|made|extraction)\b|\b(production|output) of energy\b/;
const plainTopic = (topic: string) => topic.toLowerCase().replace(/₂/g, "2").replace(/carbon dioxide/g, "co2");

/**
 * Whether a variable is something else than the topic names: all CO2 for CO2 stored, the coal burned
 * for the electricity made from it. Read from the parts of both, so it holds for any combination.
 * The idea, that a specific quantity never becomes a wider one, is that of `specific_variable_request`
 * in iam-data-chatbot (canonical_aliases.py).
 */
export function swaps(topic: string, path: string): boolean {
  const t = plainTopic(topic);
  if (t.trim() === path.toLowerCase()) return false;
  const says = (p: RegExp) => p.test(t);
  const lacks = (p: RegExp) => !p.test(path);
  if (says(/\b(price|tax|costs?|investments?|invest\w*|employment|jobs?|gdp|population|temperature|warming|concentrations?|forcing|imports?|exports?|factor|intensity)\b/)) return false;
  const source = first(sources, t.replace(/\b(f-?|fluorinated |greenhouse |kyoto )gas(es)?\b/g, ""));
  const sector = first(sectors, t);
  const gas = first(gases, t);
  const electric = /\b(electric\w*|power)\b/.test(t) || (Boolean(source) && /\b(generat\w+|fired)\b/.test(t));
  if (says(/\bdirect air capture|\bdac+s?\b/)) return lacks(/Direct Air/);
  if (takesCarbon(t)) {
    if (says(/\bbeccs\b/) || (source === "Biomass" && !says(/\bfrom (coal|gas|fossil)/))) return lacks(/Biomass/) || lacks(/CCS|Capture|Removal|Storage/);
    if (says(/\bremov(als?|ed)\b/) && !says(/\bccu?s\b/)) return lacks(/Removal|^Carbon Sequestration$/);
    if (says(/\bstor(e[ds]?|age|ing)\b|\bunderground\b/) && !says(/\bcaptur/)) return lacks(/CCS|Storage/);
    return lacks(/CCS|Capture|Storage/);
  }
  const emissions = Boolean(gas) || says(/\b(emissions?|emit\w*|co2|carbon)\b/);
  if (emissions) {
    if (!/Emission/.test(path)) return !/^(Temperature|Policy|Price|Carbon Intensity)/.test(path);
    if (gas ? !path.includes(gas) : says(/\bco2\b/) && lacks(/CO2/)) return true;
    if (landless.test(t)) return lacks(/Energy and Industrial Processes$/);
    if (landChange.test(t)) return lacks(/Land-Use Change|LULUCF/);
    if (products.test(t) && !says(/\bstud(y|ies)\b/)) return lacks(new RegExp(products.exec(t)![1].slice(0, 5), "i"));
    if (sector) return lacks(sector === "AFOLU" ? /AFOLU|Land|LULUCF|Agricult|Deforest/ : sector === "Waste" ? /Waste/ : sector.startsWith("Residential") ? /Residential|Commercial|Buildings?/ : new RegExp(sector.split("|")[0].slice(0, 7)));
    if (electric || (source && ["Coal", "Gas", "Oil", "Fossil"].includes(source))) return lacks(/Electric|Power|Coal|Gas\b|Oil|Fossil/);
    if (says(/\bindustrial processes\b/)) return lacks(/Industrial Processes/);
    if (says(/\benergy\b/)) return lacks(/Energy/);
    // All CO2 is not the part of it that comes from energy.
    return /\|(Energy|AFOLU|Industrial Processes|Waste|Electricity)\b/.test(path);
  }
  if (says(/\b(additions?|new|added)\b/) && says(/\bcapacity\b/) && lacks(/Additions/)) return true;
  if (says(/\bcapacity\b/) && (source || electric) && lacks(/Capacity/)) return true;
  if (says(/\b(pv|photovoltaics?)\b/) && lacks(/PV/)) return true;
  for (const kind of ["primary", "secondary", "final"]) if (t.includes(`${kind} energy`) && !path.toLowerCase().startsWith(`${kind} energy`)) return true;
  if (energyMade.test(t) && !source && !electric) return lacks(/^Primary Energy\|Production/);
  // "Secondary energy" on its own is all of it.
  const whole = /^(?:total |global |world )?(primary|secondary|final) energy(?: use| demand| supply| consumption)?$/.exec(t.trim())?.[1];
  if (whole) return path.toLowerCase() !== `${whole} energy`;
  if (says(/\b(hydrogen|h2)\b/)) return lacks(/Hydrogen/) || (says(/\b(produc\w+|generat\w+|made|make)\b/) ? /^Final/.test(path) : says(/\b(demand|consum\w*|use)\b/) && /^Secondary/.test(path));
  if (sector && !["AFOLU", "Waste"].includes(sector) && /^(Final|Primary|Secondary) Energy/.test(path))
    return lacks(sector.startsWith("Residential") ? /Residential|Commercial|Buildings?/ : new RegExp(sector.split("|")[0].slice(0, 7))) || (sector === "Residential and Commercial" && /Commercial\|(Residential|Commercial)\b/.test(path) && !says(/\bheating\b/)) || (electric && lacks(/Electric/));
  if (source && /^(Final|Primary|Secondary) Energy/.test(path)) {
    const name = { "Non-Biomass Renewables": /Renewable/, Biomass: /Biomass|Bio/, Fossil: /Fossil/ }[source] ?? new RegExp(source.split("|").at(-1)!);
    if (lacks(name)) return true;
    if (electric) return lacks(/Electricity/);
    // Fuel that is burned is not the electricity some of it turns into.
    return ["Coal", "Oil", "Gas", "Biomass", "Fossil"].includes(source) && /Electricity/.test(path);
  }
  if (electric && says(/\b(demand|consum\w*|use|need)\b/)) return /^Secondary|^Primary/.test(path) || lacks(/Electric/);
  return electric && lacks(/Electric/);
}

/** The variables a topic can mean, best first; empty when no part of it is recognised. The last ones can be wider: `swaps` tells. */
export function candidatePaths(topic: string): string[] {
  const t = topic
    .toLowerCase()
    .replace(/₂/g, "2")
    .replace(/carbon dioxide/g, "co2");
  const gas = first(gases, t);
  // The gas in "F-gas emissions" is no fuel.
  const source = first(sources, t.replace(/\b(f-?|fluorinated |greenhouse |kyoto )gas(es)?\b/g, ""));
  const sector = first(sectors, t);
  // "Coal-fired generation" is electricity made from coal, not the coal.
  const electric = /\b(electric\w*|power)\b/.test(t) || (Boolean(source) && /\b(generat\w+|fired)\b/.test(t));
  const hydrogen = /\b(hydrogen|h2)\b/.test(t);
  const has = (p: RegExp) => p.test(t);

  for (const [use, words] of [["Water", /\b(hot water|water heating)\b/], ["Space", /\bspace heating\b/]] as const)
    if (has(words)) return ["Residential", "Commercial"].flatMap((b) => [`Final Energy|Residential and Commercial|${b}|Heating|${use}`, `Final Energy|${b}|${use} Heating`]);
  // Ratios and other things that share a word with a variable but are not it.
  if (has(/\b(intensity|efficien\w*|per (person|capita|unit)|heat pumps?|water|food|waste heat)\b/) && !has(/\bemissions?\b/)) return [];
  if (has(/\bair (pollution|quality)|pollutants?\b/)) return ["Emissions|Sulfur", "Emissions|NOx", "Emissions|BC"];
  if (has(/\bcosts? of (net[- ]?zero|decarboni\w+|climate|the transition|transition|cutting|reducing)\b/))
    return ["Policy Cost|GDP Loss", "Policy Cost|Consumption Loss", "Investment|Energy Supply", "Investment"];
  if (has(/\bdeforestation\b/)) return ["Emissions|CO2|AFOLU"];
  if (has(/\b(temperature|warming|degrees?|1\.5|2 ?°?c)\b/)) return ["Temperature|Global Mean"];
  if (has(/\b(forcing)\b/)) return ["Forcing"];
  if (has(/\bconcentrations?\b/)) return [`Concentration|${gas && gas !== "Kyoto Gases" ? gas : "CO2"}`];
  if (has(/\bpopulation|inhabitants|(how many|number of) people\b/)) return ["Population"];
  if (has(/\b(direct air capture|dac+s?)\b/)) return ["Carbon Sequestration|Direct Air Capture", "Carbon Capture|Direct Air Capture"];
  if (has(/\b(beccs)\b/)) return ["Carbon Sequestration|CCS|Biomass", "Carbon Capture|Geological Storage|Biomass", "Carbon Sequestration|CCS"];
  if (source === "Biomass" && (takesCarbon(t) || has(/\bremovals?\b/))) return ["Carbon Sequestration|CCS|Biomass", "Carbon Capture|Biomass", "Carbon Capture|Geological Storage|Biomass", "Carbon Sequestration|CCS"];
  if (has(/\bremov(als?|ed)\b/) && !has(/\bccu?s\b/)) return ["Carbon Removal", "Carbon Sequestration", "Carbon Sequestration|CCS"];
  // What is caught can also be used; what is stored cannot.
  if (takesCarbon(t)) return ["Carbon Sequestration|CCS", "Carbon Capture|Geological Storage", "Carbon Capture", "Carbon Sequestration"];
  if (has(/\b(prices?|tax|cost of carbon|carbon cost)\b/)) {
    if (has(/\b(carbon|co2|emissions?|ets)\b/) || has(/\btax\b/)) return ["Price|Carbon"];
    if (source === "Solar|PV") return ["Capital Cost|Electricity|Solar|PV", "Capital Cost|Electricity|Solar"];
    if (source === "Solar" || source === "Wind") return [`Capital Cost|Electricity|${source}`, `Capital Cost|Electricity|${source}|PV`, `Capital Cost|Electricity|${source}|Onshore`];
    if (electric) return ["Price|Secondary Energy|Electricity", "Price|Final Energy|Residential and Commercial|Residential|Electricity"];
    if (hydrogen) return ["Price|Secondary Energy|Hydrogen"];
    if (source) return [`Price|Primary Energy|${source}`, `Price|Secondary Energy|${source}`];
  }
  if (has(/\b(jobs?|employment|employed|unemployment)\b/))
    return [...(sector === "Industry" ? ["Employment|Industry"] : []), "Employment"];
  if (has(/\b(gdp loss|cost of (climate )?(policy|mitigation)|policy costs?)\b/))
    return ["Policy Cost|GDP Loss", "Policy Cost|Consumption Loss", "Policy Cost|Equivalent Variation"];
  if (has(/\b(gdp|gross domestic|economic growth|economy)\b/))
    return has(/\bmer|market\b/) ? ["GDP|MER", "GDP|PPP"] : ["GDP|PPP", "GDP|MER"];
  if (has(/\binvest\w*/))
    return [
      ...(has(/\b(grids?|networks?|transmission)\b/) ? ["Investment|Energy Supply|Electricity|Transmission and Distribution"] : []),
      ...(electric || source ? [`Investment|Energy Supply|Electricity${source ? `|${source}` : ""}`, "Investment|Energy Supply|Electricity"] : []),
      ...(has(/\benergy\b/) ? ["Investment|Energy Supply"] : []),
      "Investment",
      "Investment|Energy Supply",
    ];
  if (sector?.startsWith("Transportation") && has(/\b(activity|(tonne|passenger|vehicle)[- ]?k(m|ilomet\w+)|[ptv]km)\b/)) return widen(sector).map((s) => `Energy Service|${s}`);
  if (has(/\bhouseholds?\b/) && has(/\b(expenditures?|spend\w*)\b/)) return has(/\benergy\b/) ? ["Expenditure|household|Energy", "Expenditure|household"] : ["Expenditure|household"];
  const land = has(/\bforests?\b/) ? "Forest" : has(/\b(cropland|crops?|farmland|fields)\b/) ? "Cropland" : has(/\bpasture|grazing\b/) ? "Pasture" : has(/\bbuilt[- ]up\b/) ? "Built-up Area" : undefined;
  if (land && !has(/\b(emissions?|emit\w*|co2|carbon|capacity)\b/)) return [`Land Cover|${land}`, "Emissions|CO2|AFOLU"];
  // What a study measures of a product: "steel production".
  const product = /\b(steel|cement|plastics?|chemicals?|aluminium|ammonia)\b/.exec(t)?.[1];
  if (product && has(/\b(production|output|produc\w+|made|demand)\b/) && !has(/\bemissions?\b/)) {
    const name = product[0].toUpperCase() + product.slice(1).replace(/s$/, "");
    return [`Production|${name}`, `Production|${name}s`, ...(name === "Cement" ? ["Production|Non-Metallic Minerals|Cement"] : [])];
  }
  if (source && has(/\bcosts?\b/)) return [`Capital Cost|Electricity|${source}`, `Capital Cost|Electricity|${source}|PV`, `Investment|Energy Supply|Electricity|${source}`];
  if (has(/\b(imports?|exports?)\b/) && !has(/\bemission/)) {
    const flow = has(/\bimport/) ? "Import" : "Export";
    return [...(has(/\benergy\b/) || source ? [`${flow}|Energy`] : []), flow];
  }

  const emissions = has(/\b(emissions?|emit\w*|net[- ]?zero|climate neutral\w*|decarboni[sz]\w*|carbon|co2|pollution|footprint)\b/) || Boolean(gas);
  if (emissions && !has(/\bintensity\b/)) {
    const g = gas ?? "CO2";
    if (landless.test(t)) return [`Emissions|${g}|Energy and Industrial Processes`, `Emissions|${g}|Energy`];
    const power = electric || (source && ["Coal", "Gas", "Oil", "Fossil"].includes(source));
    const made = products.exec(t)?.[1];
    if (made) {
      const name = made[0].toUpperCase() + made.slice(1);
      return [`Emissions|${g}|Energy|Demand|Industry|${name}`, `Emissions|${g}|Industry|${name}`, `Emissions|${g}|Energy|Demand|Industry|Iron and ${name}`, `Emissions|${g}|Industrial Processes|${name}`, `Emissions|${g}|Energy|Demand|Industry`];
    }
    if (sector === "AFOLU") return [...(landChange.test(t) ? [`Emissions|${g}|AFOLU|Land|Land Use and Land-Use Change`, `Emissions|${g}|LULUCF`] : []), `Emissions|${g}|AFOLU`];
    if (sector === "Waste") return [`Emissions|${g}|Waste`, "Emissions|CH4|Waste"];
    if (sector)
      return [
        ...widen(sector).map((s) => `Emissions|${g}|Energy|Demand|${s}`),
        ...widen(sector).map((s) => `Emissions|${g}|${s}`),
        ...widen(sector).map((s) => `Emissions|CO2|Energy|Demand|${s}`),
      ];
    if (power) return [`Emissions|${g}|Energy|Supply|Electricity`, `Emissions|${g}|Electricity`];
    if (has(/\bindustrial processes\b/)) return [`Emissions|${g}|Industrial Processes`];
    if (has(/\benergy\b/)) return [`Emissions|${g}|Energy`, `Emissions|${g}|Energy and Industrial Processes`, `Emissions|${g}`];
    return [`Emissions|${g}`, `Emissions|${g}|Energy and Industrial Processes`, `Emissions|${g}|Energy`];
  }

  if (has(/\b(capacity|installed|gigawatts?|gw|plants|power stations?|farms)\b/) && (source || electric))
    return [
      ...(has(/\b(additions?|new|added|build\w*)\b/) && source ? [`Capacity Additions|Electricity|${source}`] : []),
      ...(source ? widen(source).map((s) => `Capacity|Electricity|${s}`) : ["Capacity|Electricity"]),
    ];
  if (hydrogen) {
    if (sector && sector !== "AFOLU") return widen(sector).flatMap((s) => [`Final Energy|${s}|Hydrogen`]);
    if (has(/\b(use|demand|consum\w*|need\w*)\b/)) return ["Final Energy|Hydrogen", "Secondary Energy|Hydrogen"];
    return ["Secondary Energy|Hydrogen", "Final Energy|Hydrogen"];
  }
  if (sector && sector !== "AFOLU" && sector !== "Waste") {
    const fuel = electric ? "Electricity" : source === "Gas" ? "Gases" : source === "Oil" ? "Liquids" : source === "Coal" ? "Solids" : undefined;
    return [
      ...(fuel ? widen(sector).map((s) => `Final Energy|${s}|${fuel}`) : []),
      ...widen(sector).map((s) => `Final Energy|${s}`),
    ];
  }
  if (source) {
    const generated = ["Solar", "Wind", "Nuclear", "Hydro", "Geothermal"].some((s) => source.startsWith(s));
    if (electric || (generated && !has(/\bprimary\b/)))
      return [...widen(source).map((s) => `Secondary Energy|Electricity|${s}`), ...widen(source).map((s) => `Primary Energy|${s}`)];
    if (source === "Non-Biomass Renewables")
      return ["Secondary Energy|Electricity|Non-Biomass Renewables", "Primary Energy|Non-Biomass Renewables"];
    return [`Primary Energy|${source}`, `Secondary Energy|Electricity|${source}`];
  }
  if (electric)
    return has(/\b(demand|consum\w*|use|need)\b/) ? ["Final Energy|Electricity", "Secondary Energy|Electricity"] : ["Secondary Energy|Electricity"];
  if (has(/\bheat\b/)) return ["Final Energy|Heat", "Secondary Energy|Heat"];
  // What a region produces is not what it uses. Primary energy, the nearest, counts net imports as well.
  if (energyMade.test(t)) return ["Primary Energy|Production", "Primary Energy"];
  if (has(/\bsecondary energy\b/)) return ["Secondary Energy"];
  if (has(/\benergy\b/))
    return has(/\bprimary|supply|total\b/) ? ["Primary Energy", "Final Energy"] : ["Final Energy", "Primary Energy"];
  return [];
}

const narrower: [RegExp, RegExp, string][] = [
  [/\b(cars?|vehicles?|evs?)\b/i, /Passenger|Car|Vehicle/i, "cars"],
  [/\b(aviation|flights?|flying|planes?)\b/i, /Aviation|Air/i, "aviation"],
  [/\bshipping|ships?\b/i, /Shipping|Maritime|Navigation/i, "shipping"],
  [/\b(trucks?|lorr(y|ies)|freight)\b/i, /Freight|Truck/i, "freight"],
  [/\b(heating)\b/i, /Heating/i, "heating"],
  [/\b(households?|homes?|housing|residential)\b/i, /Commercial\|Residential|household/i, "households"],
  [/\boffshore\b/i, /Offshore/i, "offshore wind"],
  [/\b(steel)\b/i, /Steel/i, "steel"],
  [/\b(cement)\b/i, /Cement|Minerals/i, "cement"],
  [/\bdeforestation\b/i, /Deforest/i, "deforestation"],
];
/** What the topic names that the variable found only contains ("aviation" in all of transport). */
export const onlyPartOf = (topic: string, variable: string) =>
  narrower.find(([said, path]) => said.test(topic) && !path.test(variable) && !(/\bresidential(,| and| &)? commercial\b/i.test(topic) && /Residential and Commercial/.test(variable)))?.[2];

const sectorPaths = ["Emissions|CO2|Energy|Supply|Electricity", "Emissions|CO2|Energy|Demand|Transportation", "Emissions|CO2|Energy|Demand|Industry", "Emissions|CO2|Energy|Demand|Residential and Commercial"];
const mixSources = ["Coal", "Gas", "Oil", "Nuclear", "Hydro", "Biomass", "Wind", "Solar"];
/** "Energy mix", "electricity by source": the variables that make up the whole. */
export function mixOf(topic: string, available: string[]): string[] | undefined {
  if (/\bsectors?\b/i.test(topic) && !/\b(transport|industr\w+|buildings?|power|electricity|residential) sectors?\b/i.test(topic) && /\b(which|what|by|per|each|emissions?|biggest|most|least)\b/i.test(topic)) {
    const found = sectorPaths.filter((v) => available.includes(v));
    return found.length >= 3 ? found : undefined;
  }
  if (!/\b(mix|(which|what) (energy |power |electricity )?(sources?|fuels?|technolog(y|ies))|by (source|fuel|technology)|(biggest|main|largest|top) sources?|sources of|source of (electricity|power|energy)|breakdown|shares? of|centrali[sz]ed|what replaces)\b/i.test(topic)) return undefined;
  const root = /\b(electric\w*|power|generation)\b/i.test(topic) ? "Secondary Energy|Electricity" : "Primary Energy";
  const found = mixSources.map((s) => `${root}|${s}`).filter((v) => available.includes(v));
  return found.length >= 3 ? found : undefined;
}

const qualifiers: [RegExp, RegExp][] = [
  [/\bcapacity additions?\b|\b(new|added) capacity\b/i, /\b(additions?|new|added)\b/i],
  [/\b(freight|passenger|transport)( transport)? activity\b/i, /\bactivity\b/i],
  [/\bhouseholds? (expenditures?|spending)\b/i, /\b(expenditures?|spending)\b/i],
];
/** A word that changes what is measured and that the topic lost: "additions", "activity", "with biomass", "greenhouse gas". */
export function restore(topic: string, text: string): string {
  // A published path is exact as it is.
  if (topic.includes("|") || /^(Primary|Secondary|Final) Energy$/.test(topic)) return topic;
  const [said, own] = [plainTopic(text), plainTopic(topic)];
  const single = splitTopics(topic).length < 2;
  if (single && takesCarbon(said) && !takesCarbon(own) && /\b(co2|carbon)\b/.test(own) && !/\bemi(t|ss)|\bprice|\btax\b/.test(said)) return /\bremov/.test(said) ? "carbon removal" : /\bstor(e[ds]?|age|ing)\b|\bunderground\b/.test(said) && !/\bcaptur/.test(said) ? "CO2 stored" : "CO2 captured";
  if (single && /\b(emissions?|co2|emit\w*)\b/.test(own)) {
    const power = /\b(power|electricity)[- ](sector|generation|production|plants?|stations?)\b/.test(said) && /\b(emissions?|co2|emit\w*)\b/.test(said);
    if (power && !/\b(power|electric\w*)\b/.test(own) && !first(sectors, own)) return `${topic} from the power sector`;
    if (landless.test(said) && !landless.test(own)) return `${topic.replace(/\s*\b(land[- ]use|afolu|lulucf)\b/i, "")} without land use`;
    if (landChange.test(said) && !landChange.test(own)) return "CO2 emissions from land-use change";
  }
  if (single && !/\b(electric\w*|power|generat\w+|capacity|emissions?|co2)\b/.test(own)) {
    const fuel = /\b(coal|gas|oil|biomass)(?:[- ]fired)? (?:power |electricity )?generation\b|\b(?:generation|electricity) from (coal|gas|oil|biomass)\b/.exec(said);
    if (fuel && first(sources, own)) return `electricity generation from ${fuel[1] ?? fuel[2]}`;
  }
  const both = /\bresidential(?:,| and| &)? commercial\b/;
  if (both.test(said) && !both.test(own)) return /\b(residential|commercial|buildings?|homes?)\b/.test(own) ? topic.replace(/\b(residential|commercial|buildings?|homes?)\b/i, "residential and commercial") : `residential and commercial ${topic}`;
  if (/\b(pv|photovoltaics?)\b/.test(said) && /\bsolar\b/.test(own) && !/\b(pv|photovoltaics?)\b/.test(own)) return topic.replace(/\bsolar\b/i, "solar PV");
  if (energyMade.test(said) && /^(final |total |primary )?energy( use| demand| consumption| supply)?$/.test(own.trim()) && !/\b(final|primary) energy\b/.test(said)) return "energy production";
  const kind = /\b(primary|final|secondary) energy\b/.exec(said)?.[1];
  if (single && kind && /\benergy\b/.test(own) && !/\b(primary|final|secondary) energy\b/.test(own)) return topic.replace(/\benergy\b/i, `${kind} energy`);
  for (const [said, kept] of qualifiers) {
    const phrase = said.exec(text)?.[0];
    if (phrase && !kept.test(topic)) return /additions|new|added/i.test(phrase) ? `${topic.replace(/\b(capacity|generation)\b/gi, "").trim()} capacity additions` : phrase;
  }
  if (/\b(captur\w+|ccs)\b[^?]*\b(biomass|bioenergy)\b/i.test(text) && !/\b(biomass|bioenergy|beccs)\b/i.test(topic)) return `${topic} with biomass`;
  if (/\b(ghgs?|greenhouse)\b/i.test(text) && !/\b(co2|carbon dioxide)\b/i.test(text) && /\bco2\b/i.test(topic)) return topic.replace(/\bco2\b/i, "greenhouse gas");
  return topic;
}

/** "The largest source" and "what replaces coal" are about the mix; "X overtakes Y" and "X versus Y" about two things. */
export function pairOf(text: string): string[] | undefined {
  const t = text.replace(/[?!.]+\s*$/, "").replace(/\s+/g, " ").trim();
  const found =
    /\b(?:when|what year|which year|year|does|do|will|did)\b (?:does |do |will |did |is |are )?(.+?) (?:overtakes?|pass(?:es)?|exceeds?|outgrows?|replaces?|beats?|surpass(?:es)?|(?:is |are |be |become |becomes )?(?:higher|larger|bigger|more) than) (.+)$/i.exec(t) ??
    /^(?:(?:please |can you |now )?compare |show(?: me)? |what about )?(?:the )?(.+?) (?:versus|vs\.?|against|compared (?:with|to)) (.+)$/i.exec(t) ??
    /\bcompare (?:the )?(.+?) (?:and|with|to) (.+)$/i.exec(t);
  if (!found) return undefined;
  const plain = (s: string) => s.replace(/\b(worldwide|globally|over time|in the world)\b.*$/i, "").replace(/ (in|for|by|until|between|under|from) (?=(the )?([A-Z]|\d|world)).*$/, "").replace(/^the /i, "").trim();
  const [a, b] = [plain(found[1]), plain(found[2])];
  if (!a || !b) return undefined;
  const parts = splitTopics(`${a} and ${b}`);
  if (parts.length !== 2) return undefined;
  const [first, second] = parts.map((p) => candidatePaths(p)[0]);
  return first && second && first !== second ? parts : undefined;
}
/** Set like against like: "solar" is electricity, so "coal" next to it is electricity from coal. */
export function alike(variables: string[], available: string[], text: string): string[] {
  const power = "Secondary Energy|Electricity|";
  if (/\bprimary\b/i.test(text)) return variables;
  if (variables.some((v) => v.startsWith(power)) && variables.some((v) => v.startsWith("Primary Energy|"))) {
    const same = variables.map((v) => v.replace(/^Primary Energy\|/, power));
    if (same.every((v) => available.includes(v))) return same;
  }
  // Electricity next to final energy is the electricity that is used.
  if (variables.includes("Final Energy") && variables.includes("Secondary Energy|Electricity") && available.includes("Final Energy|Electricity") && !/\bgenerat/i.test(text))
    return variables.map((v) => (v === "Secondary Energy|Electricity" ? "Final Energy|Electricity" : v));
  return variables;
}

export const asksShare = /\b(shares?|percentage|per ?cent|proportion|fraction|how much of|what part of|part of)\b|%/i;
const renewable = ["Wind", "Solar", "Hydro", "Biomass", "Geothermal"];
/** "What share of electricity is solar?": the total first, then the parts of it. */
export function shareOf(text: string, topic: string, available: string[]): string[] | undefined {
  if (!asksShare.test(text) || /\b(change|increase|decrease|grow\w*|cuts?|reduc\w*|higher|lower|per year|largest|biggest|each|every)\b/i.test(text)) return undefined;
  const t = `${text} ${topic}`.toLowerCase();
  const source = first(sources, t.replace(/\b(greenhouse|natural) gas(es)?\b/g, (m) => (m.startsWith("green") ? "" : m)));
  const sector = first(sectors, t);
  const whole = /\bemissions?\b/.test(t)
    ? "Emissions|CO2"
    : /\bfinal energy\b/.test(t)
      ? "Final Energy"
      : /\b(electric\w*|power)\b/.test(t)
        ? "Secondary Energy|Electricity"
        : /\benergy\b/.test(t)
          ? "Primary Energy"
          : undefined;
  if (!whole) return undefined;
  const parts =
    whole === "Emissions|CO2"
      ? sector && sector !== "AFOLU" ? [`${whole}|Energy|Demand|${sector}`] : sector ? [`${whole}|AFOLU`] : /\b(electric\w*|power)\b/.test(t) ? [`${whole}|Energy|Supply|Electricity`] : []
      : whole === "Final Energy"
        ? sector ? [`${whole}|${sector}`] : /\belectric\w*/.test(t) ? [`${whole}|Electricity`] : /\bhydrogen\b/.test(t) ? [`${whole}|Hydrogen`] : []
        : source === "Non-Biomass Renewables"
          ? renewable.map((s) => `${whole}|${s}`)
          : source === "Fossil"
            ? ["Coal", "Gas", "Oil"].map((s) => `${whole}|${s}`)
            : source ? [`${whole}|${source}`] : [];
  const found = parts.filter((v) => available.includes(v));
  return available.includes(whole) && found.length && (parts.length === 1 || found.length >= 3) ? [whole, ...found] : undefined;
}

/** "Which country cuts CO2 the most?" is about the change, not about who has the lowest figure. */
export function changeAsked(text: string): { down: boolean; percent: boolean } | undefined {
  const verb = /\b(cuts?|cutting|reduc\w+|lowers?|decreas\w+|falls?|drops?|declin\w+|shrinks?|grows?|growing|growth|increas\w+|raises?|rises?|rising|expands?|adds?|scales? up)\b/i.exec(text)?.[1];
  if (!verb || !/\b(most|fastest|quickest|largest|biggest|highest|strongest|steepest|quickly|fast)\b/i.test(text)) return undefined;
  return { down: /^(cut|reduc|lower|decreas|fall|drop|declin|shrink)/i.test(verb), percent: /\b(fastest|quickest|quickly|fast|steepest|percent\w*|per cent|relative\w*|proportion\w*)\b|%/i.test(text) };
}
/** "What share of global CO2 comes from China?": the place that is the whole, when the parts are places. */
export function wholeOf(text: string): "World" | "EU" | undefined {
  if (!asksShare.test(text) || first(sectors, text.toLowerCase())) return undefined;
  const m = /\b(?:of|in) (?:the )?(?:total )?(global|world(?:'s|wide)?|eu(?:'s)?|european|europe's)\b/i.exec(text) ?? /\b(global|world(?:'s|wide)?)\b/i.exec(text);
  return m ? (/^(global|world)/i.test(m[1]) ? "World" : "EU") : undefined;
}

const filler = new Set(
  "the and for with from what does about how much many will change total level levels data results numbers value values future expected needed need use used using amount trend number share".split(" "),
);
/** Published variables whose own words carry every distinctive word of the topic. */
function byWords(topic: string, available: string[]): string | undefined {
  const wanted = (topic.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter((w) => w.length > 2 && !filler.has(w));
  if (!wanted.length) return undefined;
  // Only by the path itself, and not deep inside one: "…|Heating|Water" is not about water.
  const hits = available
    .filter((v) => v.split("|").length <= wanted.length + 2 && wanted.every((w) => says(v.replace(/\|/g, " "), w)))
    .sort((a, b) => a.split("|").length - b.split("|").length || a.length - b.length);
  return hits[0];
}
/** The variable a topic means among those a study publishes. */
export function resolveVariable(topic: string, available: string[], study?: string): string | undefined {
  const exact = available.find((v) => v.toLowerCase() === topic.trim().toLowerCase());
  if (exact) return exact;
  const has = new Set(available);
  const options: Option[] = available.map((v) => ({ id: v, label: v }));
  const same = (v?: string) => (v && !swaps(topic, v) ? v : undefined);
  const found = candidatePaths(topic).find((v) => has.has(v) && same(v));
  // "Steel" is published on its own inside industry here: then that is what is meant.
  const inner = found && narrower.find(([said, path]) => said.test(topic) && !path.test(found))?.[1];
  const own = inner && available.filter((v) => v.startsWith(`${found}|`) && v.split("|").length === found.split("|").length + 1 && inner.test(v.split("|").at(-1)!) && !/other|excl/i.test(v));
  if (own?.length === 1) return own[0];
  return found ?? same(curatedPick("variable", options, topic, study)?.id) ?? same(matchOption(options, topic)?.id) ?? same(byWords(topic, available));
}

/** What comes nearest when the quantity itself is not published: always named in the reply, never shown as the quantity. */
export function nearestPaths(topic: string): string[] {
  const list = candidatePaths(topic);
  const t = plainTopic(topic);
  // Nobody adds the renewables up: the largest of them, each on its own.
  if (/\brenewables?\b/.test(t) && /\bcapacity\b/.test(t)) return ["Solar", "Wind", "Hydro"].map((s) => `Capacity|Electricity|${s}`);
  const wider = takesCarbon(t)
    ? ["Carbon Sequestration|CCS", "Carbon Capture"]
    : /\b(emissions?|co2|carbon)\b/.test(t)
      ? first(sectors, t) || /\b(electric\w*|power)\b/.test(t) ? ["Emissions|CO2|Energy", "Emissions|CO2|Energy and Industrial Processes", "Emissions|CO2"] : ["Emissions|CO2|Energy and Industrial Processes", "Emissions|CO2|Energy", "Emissions|CO2"]
      : list.flatMap((v) => (/^(Final|Primary|Secondary) Energy|^Capacity/.test(v) ? [v.split("|").slice(0, -1).join("|")] : [])).filter((v) => v && v !== "Capacity");
  return [...new Set([...list.filter((v) => swaps(topic, v)), ...wider])];
}

/** Several topics in one ("solar and wind electricity generation"), each a full topic. */
export function splitTopics(topic: string): string[] {
  // A published path names one variable, whatever words it holds.
  if (topic.includes("|")) return topic.split(/\s+and\s+(?=[A-Z][\w ]*\|)(?!Commercial\|)/);
  // "Residential and commercial" is one sector, "agriculture, forestry and land use" as well.
  const one = /\bresidential(,| and| &)? commercial\b|\b(agriculture|forestry)(, forestry)?,? and (other )?(land[- ]use|forestry)\b|\benergy and industrial processes\b|\b(iron and steel|pulp and paper|capture and storage|transmission and distribution)\b/i.exec(topic)?.[0];
  if (one) {
    const parts = splitTopics(topic.replace(one, "\u0001"));
    const back = parts.map((p) => p.replace("\u0001", one));
    return back.length > 1 && back.every((p) => candidatePaths(p).length) ? back : [topic];
  }
  const parts = topic.split(/\s+(?:and|vs\.?|versus|or|compared (?:to|with))\s+|\s*[,/]\s*/i).filter(Boolean);
  if (parts.length < 2 || parts.length > 5) return [topic];
  // "solar and wind electricity generation": the tail belongs to every part.
  const tail = parts.at(-1)!.trim().split(/\s+/).slice(1).join(" ");
  const full = parts.map((p, i) => (i < parts.length - 1 && p.trim().split(/\s+/).length === 1 && tail ? `${p} ${tail}` : p).trim());
  return full.every((p) => candidatePaths(p).length) ? full : [topic];
}
