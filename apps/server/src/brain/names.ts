/**
 * Readable names for everything the results service publishes: variables, scenarios, regions,
 * models and units. Names are composed from the parts of an IAMC path, with a few exceptions, so
 * a variable added tomorrow still reads as English. Nothing here talks to a service or a model.
 */
import { AsyncLocalStorage } from "node:async_hooks";
import { scenarioLabel } from "../tools/curation.ts";
import { regionName } from "../tools/catalog.ts";

export type VariableKind =
  | "emissions"
  | "removal"
  | "energy"
  | "capacity"
  | "price"
  | "money"
  | "people"
  | "other";
export type VariableInfo = {
  /** Mid-sentence name: "solar electricity generation", "the carbon price". */
  name: string;
  /** Whether it takes a plural verb ("emissions fall", "generation falls"). */
  plural: boolean;
  kind: VariableKind;
  /** Measures electricity, so exajoules can also be given in terawatt-hours. */
  electricity: boolean;
  /** Emissions of a gas that can reach net zero. */
  netZero: boolean;
};

const clean = (part: string) =>
  part
    .replace(/^'/, "")
    .replace(/_x005F/g, "")
    .replace(/\bglas\b/g, "glass")
    .replace(/\bgrafik\b/gi, "graphic")
    .replace(/calcinateter conv\./g, "conventional calciner")
    .replace(/calcinator/g, "calciner")
    .replace(/\bconv\./g, "(conventional)")
    .replace(/\bElectricty\b/g, "Electricity")
    .replace(/\bCommerciall\b/g, "Commercial")
    .replace(/\bEnergys\b/g, "Energy")
    .replace(/\bOfice\b/g, "Office")
    .replace(/\bCSS\b/g, "CCS")
    .replace(/\s+/g, " ")
    .trim();

/** Lower the first letter of ordinary words; leave acronyms, formulas and proper names. */
export const lowerFirst = (text: string) =>
  /^[A-Z][a-z]+([ ,.\-/]|$)/.test(text) && !/^(Paris|Russian|Europe|European|EU)\b/.test(text)
    ? text[0].toLowerCase() + text.slice(1)
    : text;
export const upperFirst = (text: string) => (text ? text[0].toUpperCase() + text.slice(1) : text);

/** Words for a part nothing else explains, lower case except acronyms and formulas. */
function plain(part: string) {
  const text = clean(part)
    .replace(/_/g, " ")
    .replace(/^(.+)-(primary|secondary)$/i, "$2 $1")
    .replace(/^Recycling-(.+)$/i, "$1 recycling")
    .replace(/^Single-Use /i, "single-use ")
    .replace(/ & /g, " and ");
  return text
    .split(" ")
    .map((w) => (/^[A-Z][a-z]+(-[A-Z]?[a-z]+)*[,)]?$/.test(w) ? w.toLowerCase() : w))
    .join(" ")
    .replace(/^\((.*)\)$/, "$1");
}

const gases: Record<string, string> = {
  CO2: "CO2",
  "CO2 (w/o bunkers)": "CO2 (without international transport)",
  "CO2-(w/o bunkers)": "CO2 (without international transport)",
  "Kyoto Gases-(w/o bunkers)": "greenhouse gas (without international transport)",
  "CO2 process": "process CO2",
  "CO2 energy": "energy-related CO2",
  CH4: "methane",
  N2O: "nitrous oxide",
  "Kyoto Gases": "greenhouse gas",
  "Kyoto Gases (AR5-GWP100)": "greenhouse gas",
  "Kyoto Gases (AR6-GWP100)": "greenhouse gas (AR6 values)",
  GHG: "greenhouse gas",
  "F-Gases": "fluorinated gas",
  Sulfur: "sulphur",
  BC: "black carbon",
  OC: "organic carbon",
  CO: "carbon monoxide",
  NH3: "ammonia",
  VOC: "volatile organic compound",
};

const industries: Record<string, string> = {
  Cement: "the cement industry",
  Steel: "the steel industry",
  "Iron and Steel": "the iron and steel industry",
  Chemicals: "the chemical industry",
  "Non-ferrous metals": "non-ferrous metals",
  "Non-Ferrous Metals": "non-ferrous metals",
  "Non Ferrous Metals": "non-ferrous metals",
  "Non-metallic minerals": "non-metallic minerals",
  "Non Metallic Minerals": "non-metallic minerals",
  "Pulp and paper": "the pulp and paper industry",
  "Pulp and Paper": "the pulp and paper industry",
  "Paper and Pulp": "the pulp and paper industry",
  Paper: "the paper industry",
  Glass: "the glass industry",
  "Food Drink and Tobacco": "the food and drink industry",
  Textiles: "the textile industry",
  Engineering: "engineering",
  "Ore Extraction": "mining",
  "Other Industrial sectors": "other industries",
  "Energy Intensive": "energy-intensive industry",
  Manufacturing: "manufacturing",
  Ammonia: "ammonia production",
  Methanol: "methanol production",
  "High value chemicals": "high-value chemicals production",
  "Petrochemicals Industry": "the petrochemical industry",
};
/** Sectors, as they read after "in" or "from". */
const sectors: Record<string, string> = {
  Industry: "industry",
  Transportation: "transport",
  Transport: "transport",
  "Transportation (w/ bunkers)": "transport, including international shipping and aviation",
  "Residential and Commercial": "buildings",
  "Residential & Commercial": "buildings",
  "Residential&Commercial": "buildings",
  Buildings: "buildings",
  Residential: "homes",
  Household: "households",
  household: "households",
  Commercial: "commercial buildings",
  Agriculture: "agriculture",
  "Agriculture, Fishing, Forestry": "agriculture, fishing and forestry",
  AFOFI: "agriculture, forestry and fishing",
  "Other Sector": "other sectors",
  "Data Centers": "data centres",
  "Data centers and Networks": "data centres and networks",
  "Carbon Management": "carbon management",
  "Direct Air Capture": "direct air capture",
  Bunkers: "international shipping and aviation",
  "Non-Energy Use": "non-energy uses",
  "Other Industry": "other industry",
};
const transportModes: Record<string, string> = {
  Road: "road",
  Rail: "rail",
  Railways: "rail",
  Aviation: "air",
  Maritime: "sea",
  Navigation: "water",
  "International Shipping": "international sea",
  "International Aviation": "international air",
};
const vehicles: Record<string, string> = {
  LDV: "cars and light vehicles",
  Bus: "buses",
  Car: "cars",
  Cars: "cars",
  "Passenger Cars": "passenger cars",
  "2W": "two-wheelers",
  "3W": "three-wheelers",
  "2W&3W": "two- and three-wheelers",
  "4W": "four-wheelers",
  "Bicycling and Walking": "cycling and walking",
  "Goods Transport - Trucks": "trucks",
  "Goods Transport - Rail": "rail freight",
  "Goods Transport - Inland Navigation": "inland freight shipping",
  "Passenger Transport - Cars": "passenger cars",
  "Passenger Transport - Busses": "buses",
  "Passenger Transport - Rail": "passenger rail",
  "Passenger Transport - Aviation": "passenger aviation",
  "Passenger Transport - Inland Navigation": "passenger ferries",
};
/** What energy is used for inside a building. */
const uses: Record<string, string> = {
  Heating: "heating",
  "Space Heating": "space heating",
  Space: "space heating",
  Water: "hot water",
  "Water Heating": "hot water",
  Cooking: "cooking",
  Cooling: "cooling",
  "Space Cooling": "cooling",
  Lighting: "lighting",
  Appliances: "appliances",
  "White Appliances": "white goods",
  "Black Appliances": "electronics",
  ICT: "ICT",
};
const fuels: Record<string, string> = {
  Electricity: "electricity",
  Hydrogen: "hydrogen",
  H2: "hydrogen",
  Heat: "district heat",
  Gases: "gas",
  Solids: "solid fuels",
  Liquids: "liquid fuels",
  Liquid: "liquid fuels",
  Solid: "solid fuels",
  Gas: "gas",
  "Gas fired": "gas",
  "Gas Fired": "gas",
  "Clean Gas": "clean gas",
  "Natural Gas": "natural gas",
  "Natural gas": "natural gas",
  Coal: "coal",
  "Coal fired": "coal",
  "Coal Fired": "coal",
  Oil: "oil",
  "Oil fired": "oil",
  "Oil Fired": "oil",
  "Crude Oil": "crude oil",
  Biomass: "biomass",
  "Biomass Solid": "solid biomass",
  Bioenergy: "bioenergy",
  Biofuels: "biofuels",
  Biogas: "biogas",
  Fossil: "fossil fuels",
  Fossils: "fossil fuels",
  "Non-fossil": "non-fossil sources",
  Renewable: "renewables",
  Renewables: "renewables",
  "Non-Biomass Renewables": "renewables other than biomass",
  Nuclear: "nuclear",
  Solar: "solar",
  Wind: "wind",
  WindOffshore: "offshore wind",
  WindOnshore: "onshore wind",
  Hydro: "hydropower",
  "Hydro electric": "hydropower",
  "Hydro Electric": "hydropower",
  PumpedHydro: "pumped hydro",
  Geothermal: "geothermal",
  "Geothermal and other renewable sources": "geothermal and other renewables",
  Ocean: "ocean energy",
  FuelCell: "fuel cells",
  Ammonia: "ammonia",
  Battery: "batteries",
  Steam: "steam",
  "Biomass and Waste": "biomass and waste",
  "Coal and Gas": "coal and gas",
  "CCS bio": "biomass with CCS",
  "CCS coal": "coal with CCS",
  "CCS gas": "gas with CCS",
  "CCS Bio": "biomass with CCS",
  "CCS Gas": "gas with CCS",
  "PtG/PtL": "synthetic fuels",
  Waste: "waste",
  "Other Liquids": "other liquid fuels",
  "Other Gases": "other gases",
  "Other Fuel": "other fuels",
  "Liquefied Petroleum Gas": "LPG",
  "Residual Fuel Oil": "heavy fuel oil",
  "Fossil Diesel Oil": "fossil diesel",
  "Fossil Gasoline": "fossil petrol",
  "Fossil Kerosene": "fossil kerosene",
  Biodiesel: "biodiesel",
  Biogasoline: "bio-petrol",
  Biokerosene: "bio-kerosene",
  Lignite: "lignite",
  "Hard Coal, Coke and Other Solids": "hard coal and coke",
  "Crude Oil and Feedstocks": "crude oil and feedstocks",
  "Derived Gases": "derived gases",
};
/** "liquid fuels" before a noun: "liquid fuel use". */
const beforeNoun = (fuel: string) =>
  / from | and other /.test(fuel)
    ? undefined
    : fuel
        .replace(/(fuel|product|source|biofuel|renewable|crop|cell)s$/, "$1")
        .replace(/ gases$/, " gas");
/** A carrier with its origin: "Liquids|Biomass" is liquid biofuels, not two fuels. */
const carriers: Record<string, string> = {
  "Solids|Biomass": "solid biomass",
  "Solids|Bioenergy": "solid biomass",
  "Solids|Coal": "coal",
  "Solids|Fossil": "coal and other solid fossil fuels",
  "Solids|Fossils": "coal and other solid fossil fuels",
  "Liquids|Biomass": "liquid biofuels",
  "Liquids|Bioenergy": "liquid biofuels",
  "Liquids|Biofuels": "liquid biofuels",
  "Liquids|Oil": "oil products",
  "Liquids|Fossil": "fossil liquid fuels",
  "Liquids|Hydrogen synfuel": "synthetic liquid fuels from hydrogen",
  "Liquids|Fossil synfuel": "synthetic liquid fuels from fossil sources",
  "Liquids|Electricity": "synthetic liquid fuels",
  "Liquids|Coal": "liquid fuels from coal",
  "Liquids|Gas": "liquid fuels from gas",
  "Gases|Biomass": "biogas",
  "Gases|Bioenergy": "biogas",
  "Gases|Fossil": "fossil gas",
  "Gases|Fossils": "fossil gas",
  "Liquids|Fossils": "fossil liquid fuels",
  "Gases|Natural Gas": "natural gas",
  "Gases|Coal": "gas from coal",
  "Gases|Hydrogen synfuel": "synthetic gas from hydrogen",
  "Gases|Fossil synfuel": "synthetic gas from fossil sources",
  "Gases|Electricity": "synthetic gas",
  "Solar|PV": "solar PV",
  "Solar|CSP": "concentrating solar",
  "Solar|Rooftop": "rooftop solar",
  "Solar|Utility": "utility-scale solar",
  "Wind|Onshore": "onshore wind",
  "Wind|Offshore": "offshore wind",
  "Hydro|Small": "small hydropower",
  "Hydro|Large": "large hydropower",
  "Biomass|Traditional": "traditional biomass",
  "Biomass|Modern": "modern biomass",
  "Biomass|Solids": "solid biomass",
  "Biomass|1st Generation": "first-generation biomass",
  "Biomass|Energy Crops": "energy crops",
  "Fossil|Coal": "coal",
  "Fossil|Oil": "oil",
  "Fossil|Gas": "gas",
  "Non-Biomass Renewables|Hydro": "hydropower",
  "Non-Biomass Renewables|Solar": "solar",
  "Non-Biomass Renewables|Wind": "wind",
  "Non-Biomass Renewables|Geothermal": "geothermal",
  "Non-Biomass Renewables|Ocean": "ocean energy",
  "Battery|Rooftop": "rooftop batteries",
  "Battery|Utility": "utility-scale batteries",
};
const modifiers: Record<string, string> = {
  "w/ CCS": "with CCS",
  "w/o CCS": "without CCS",
  CCS: "with CCS",
  "w/o transfers": "without transfers",
};
/** Sources that read well before a noun: "solar capacity", but "coal power capacity". */
const adjectival =
  /^(solar|wind|nuclear|(on|off)shore wind|rooftop solar( PV)?|utility-scale solar( PV)?|solar PV|concentrating solar|geothermal)$/;

type Parsed = { sector?: string; use?: string; fuel?: string; mod?: string; extra: string[] };
/** Sort the parts after a root into sector, use, fuel and modifier, wherever they stand. */
function parse(input: string[]): Parsed {
  const parts = input.map(clean).filter(Boolean);
  const out: Parsed = { extra: [] };
  let transport = false;
  let scope: string | undefined;
  let mode: string | undefined;
  let vehicle: string | undefined;
  let carrier: string | undefined;
  for (const [i, part] of parts.entries()) {
    if (modifiers[part] && (part !== "CCS" || i > 0)) out.mod = modifiers[part];
    else if (part === "Energy" || part === "Total" || part === "Demand") continue;
    else if (/^(Transportation|Transport)( \(w\/ bunkers\))?$/.test(part)) {
      transport = true;
      out.sector = sectors[part];
    } else if (transport && (part === "Freight" || part === "Passenger")) scope = part;
    else if (transportModes[part]) {
      mode = transportModes[part];
      transport = true;
    } else if (vehicles[part]) vehicle = vehicles[part];
    else if (out.sector && !transport && uses[part]) {
      // "Heating|Cooking" files cooking under heating: the narrower use is the one meant.
      out.use = part === "Space" && out.use === "cooling" ? "cooling" : uses[part];
    } else if (
      industries[part] &&
      (out.sector === "industry" || (out.sector === "the chemical industry" && !carrier))
    )
      out.sector = industries[part];
    else if (part === "Services" && out.sector) out.sector = "services";
    else if (sectors[part]) out.sector = sectors[part];
    else if (carrier && carriers[`${carrier}|${part}`]) {
      out.fuel = carriers[`${carrier}|${part}`];
      carrier = part;
    } else if (carrier === "PV" && part === "Rooftop") out.fuel = "rooftop solar PV";
    else if (carrier === "PV" && part === "Utility") out.fuel = "utility-scale solar PV";
    else if (fuels[part] && !out.fuel) {
      out.fuel = fuels[part];
      carrier = part;
    } else if (industries[part] && !out.sector) out.sector = industries[part];
    else out.extra.push(plain(part));
  }
  if (vehicle) out.sector = vehicle;
  else if (transport) {
    const freight = scope === "Freight";
    const nouns: Record<string, string> = {
      air: "aviation",
      sea: "shipping",
      "international sea": "international shipping",
      "international air": "international aviation",
    };
    if (mode && freight) out.sector = mode === "sea" ? "freight shipping" : `${mode} freight`;
    else if (mode)
      out.sector = `${scope === "Passenger" ? "passenger " : ""}${nouns[mode] ?? `${mode} transport`}`;
    else if (scope) out.sector = freight ? "freight transport" : "passenger transport";
  }
  return out;
}
const withExtra = (name: string, extra: string[]) =>
  extra.length ? `${name} (${extra.join(", ")})` : name;
const join = (...words: (string | false | undefined)[]) => words.filter(Boolean).join(" ");
/** Take "other" out of the unexplained parts, and say whether it was there. */
function takeOther(p: Parsed) {
  const index = p.extra.indexOf("other");
  if (index >= 0) p.extra.splice(index, 1);
  return index >= 0;
}

/** "coal power", "solar", "nuclear", "biomass power with CCS". */
function powerSource(p: Parsed) {
  if (!p.fuel) return "power";
  const noun =
    adjectival.test(p.fuel) || /hydro|batter|cells|energy$/.test(p.fuel)
      ? p.fuel
      : `${p.fuel.replace("fossil fuels", "fossil fuel")} power`;
  return join(noun, p.mod);
}

type Named = Omit<VariableInfo, "netZero"> & { netZero?: boolean };
const named = (
  name: string,
  kind: VariableKind = "other",
  plural = false,
  electricity = false,
): Named => ({ name, kind, plural, electricity });

const etsPrice = named("the carbon price in the EU emissions trading system", "price");
const nonEtsPrice = named("the carbon price outside the EU ETS", "price");
const exceptions: Record<string, Named> = {
  "Final Energy": named("final energy use", "energy"),
  "Final Energy (w/o bunkers)": named("final energy use without international transport", "energy"),
  "Final Energy w/o bunkers": named("final energy use without international transport", "energy"),
  "Primary Energy": named("primary energy supply", "energy"),
  "Secondary Energy": named("secondary energy production", "energy"),
  "Gross Inland Consumption": named("gross inland energy consumption", "energy"),
  "Consumption|Steel": named("steel consumption"),
  Consumption: named("household consumption", "money"),
  "Household Consumption": named("household consumption", "money"),
  "Government Consumption": named("government consumption", "money"),
  "GDP|MER": named("GDP", "money"),
  "GDP|PPP": named("GDP at purchasing power parity", "money"),
  GDP: named("GDP", "money"),
  "GDP|Inventories": named("the change in inventories", "money"),
  Population: named("population", "people"),
  "Population|Working Age": named("the working-age population", "people"),
  "Population|Female": named("the female population", "people"),
  "Population|Male": named("the male population", "people"),
  "Population|Tertiary education": named("the population with higher education", "people"),
  "Price|Carbon": named("the carbon price", "price"),
  "Price|Carbon|EUETS": etsPrice,
  "Price|Carbon|EU ETS": etsPrice,
  "Price|Carbon|Non EUETS": nonEtsPrice,
  "Price|Carbon|non EUETS": nonEtsPrice,
  "Price|Carbon|Non EU ETS": nonEtsPrice,
  "Price|Carbon|TOTCO2": named("the carbon price on all CO2", "price"),
  "Temperature|Global Mean": named("global mean temperature"),
  "Temperature Increase": named("the temperature increase"),
  "Concentration|CO2": named("the CO2 concentration in the atmosphere"),
  Forcing: named("radiative forcing"),
  "Capital Formation": named("capital formation", "money"),
  "Capital Stock": named("the capital stock", "money"),
  "Interest Rate|Real": named("the real interest rate"),
  "Interest Rate": named("the interest rate"),
  "Interest rate": named("the interest rate"),
  "Discount rate|Industry": named("the discount rate in industry"),
  "Unemployment|Rate": named("the unemployment rate"),
  "Unemployment Rate": named("the unemployment rate"),
  Unemployment: named("unemployment", "people"),
  "Labor Force": named("the labour force", "people"),
  "Labour Force": named("the labour force", "people"),
  "Labor Force|Unemployed": named("the number of unemployed people", "people"),
  "Labor Force|Unemployment [Rate]": named("the unemployment rate"),
  "Emissions per capita|CO2|Energy": named(
    "energy-related CO2 emissions per person",
    "other",
    true,
  ),
  "Emissions/GDP|CO2|Energy": named("energy-related CO2 emissions per unit of GDP", "other", true),
  "Carbon Intensity|Production|Steel": named("the carbon intensity of steel production"),
  "Specific Energy Consumption|Production|Steel": named("energy use per tonne of steel"),
  "Recycled material consumption|Steel scrap": named("the use of steel scrap"),
  "Intensity|Final Energy": named("the energy intensity of the economy"),
  "Carbon footprint|CO2|Energy|Supply|Electricity": named("the carbon footprint of electricity"),
  "Cost of Capital": named("the cost of capital"),
  "Wages and salaries": named("wages and salaries", "money", true),
  "Renewable energy development": named("renewable energy development", "energy"),
  "Biodiversity|Conservation Costs": named("biodiversity conservation costs", "money", true),
  "Biodiversity|Potentially Disappeared Fraction of species": named(
    "the share of species potentially lost",
  ),
  "Flood Risk|Adaptation Investments": named("investment in adapting to flood risk", "money"),
  "Flood Risk|Damages": named("flood damage", "money"),
  "Investments|Mitigation Investments": named("investment in cutting emissions", "money"),
  "Housing Electricity Demand": named("household electricity demand", "energy", false, true),
  "Mobility Electricity Demand": named("electricity demand for mobility", "energy", false, true),
  "Expenditure|household": named("household spending", "money"),
  "Expenditure|household|Energy": named("household spending on energy", "money"),
  "Policy Cost|GDP Loss": named("the GDP loss from climate policy", "money"),
  "Policy Cost|GDP Loss|w/o transfers": named(
    "the GDP loss from climate policy, before transfers",
    "money",
  ),
  "Policy Cost|Consumption Loss": named("the consumption loss from climate policy", "money"),
  "Policy Cost|Equivalent Variation": named("the welfare cost of climate policy", "money"),
  "CO2 emissions cuts|Absolute": named("CO2 emissions cuts", "other", true),
  "CO2 emissions cuts|Relative": named("relative CO2 emissions cuts", "other", true),
  "Emissions avoided|CO2|Residential and Commercial|Residential": named(
    "avoided CO2 emissions in homes",
    "other",
    true,
  ),
  "Agricultural Production": named("agricultural production"),
  "Agricultural Demand": named("demand for crops and livestock products"),
  "Agricultural Demand|Livestock": named("demand for livestock products"),
  "Agricultural Demand|Crops": named("demand for crops"),
  "Land Cover": named("total land area"),
  "Employment|Service": named("jobs in services", "people", true),
  "Employment|Unskilled|Rate": named("the employment rate of unskilled workers"),
};

/** Roots whose remaining parts are products or processes: noun, joining word, kind, plural. */
const lists: Record<string, [string, string, VariableKind, boolean?]> = {
  "Agricultural Demand": ["agricultural demand", "for", "other"],
  Production: ["production", "of", "other"],
  "Plastics Production": ["production", "of", "other"],
  Demand: ["demand", "for", "other"],
  "Final Demand": ["final demand", "for", "other"],
  Exports: ["exports", "of", "other", true],
  Export: ["exports", "of", "money", true],
  Imports: ["imports", "of", "other", true],
  Import: ["imports", "of", "money", true],
  "Net Imports": ["net imports", "of", "other", true],
  "Material Exports": ["material exports", "from", "other", true],
  "By-Product Exports": ["by-product exports", "from", "other", true],
  "Energy Exports": ["energy exports", "from", "energy", true],
  Investments: ["investment", "in", "money"],
  Expenditure: ["spending", "on", "money"],
  "Waste Generation": ["waste", "from", "other"],
  "Primary Polymer Demand": ["demand for virgin polymer", "for", "other"],
  "Secondary Polymer Demand": ["demand for recycled polymer", "for", "other"],
  "Additions to In-Use Stock": ["additions to the stock", "of", "other", true],
  "Recycling Input": ["recycling input", "of", "other"],
  "Recycling Losses": ["recycling losses", "of", "other", true],
  "Recyclate Balance": ["the recyclate balance", "of", "other"],
  "Recyclate Output": ["recyclate output", "of", "other"],
  "Recyclate to Polymer Market": ["recyclate sold to the polymer market", "from", "other"],
  "Reuse Returns to Stock": ["products returned for reuse", "from", "other", true],
  "Waste to Reuse": ["waste sent to reuse", "from", "other"],
  "Waste to Sorting": ["waste sent to sorting", "from", "other"],
  Availability: ["the availability", "of", "other"],
  "Minimum Use": ["the minimum use", "of", "other"],
  "Lower Heating Value": ["the heating value", "of", "other"],
  "Subsidy Rate": ["the subsidy rate", "for", "other"],
  "Tax Rate": ["the tax rate", "on", "other"],
  "Emission Factor": ["the emission factor", "of", "other"],
  "Feedstock Demand": ["feedstock demand", "for", "other"],
  "Material Purchases": ["material purchases", "for", "other", true],
  "Energy Purchases": ["energy purchases", "for", "energy", true],
  "Energy Demand": ["energy demand", "for", "energy"],
  "Energy Production": ["on-site energy production", "for", "energy"],
  "By-Product Production": ["by-product output", "from", "other"],
  "By-Product Purchases": ["by-product purchases", "for", "other", true],
  "By-Product Feedstock Demand": ["by-product feedstock demand", "for", "other"],
  "Annuity on Investment": ["annual investment costs", "for", "money", true],
  "Production Cost": ["production costs", "for", "money", true],
  OPEX: ["operating costs", "for", "money", true],
  Taxes: ["taxes", "on", "money", true],
  Subsidies: ["subsidies", "for", "money", true],
  "Emission Cost": ["emission costs", "for", "money", true],
  "Energy Purchase Cost": ["energy costs", "for", "money", true],
  "Material Purchase Cost": ["material costs", "for", "money", true],
  "By-Product Purchase Cost": ["by-product costs", "for", "money", true],
  "Energy Sell Gain": ["income from selling energy", "for", "money"],
  "Material Sell Gain": ["income from selling materials", "for", "money"],
  "By-Product Sell Gain": ["income from selling by-products", "for", "money"],
  "Pipeline Cost": ["pipeline costs", "for", "money", true],
  "Saving from Captured Emissions": ["savings from captured emissions", "for", "money", true],
  "Process Activity": ["output", "of", "other"],
  "Metal Extraction": ["extraction", "of", "other"],
  "Annual Refurbishment Rate": ["the yearly refurbishment rate", "of", "other"],
  "Annual Replacement Rate": ["the yearly replacement rate", "of", "other"],
  "Total Energy System Cost": ["energy system costs", "for", "money", true],
  Savings: ["savings", "for", "money", true],
  "Net Present Value": ["the net present value", "of", "money"],
  "Power Generation Technologies": ["the share of power generation", "from", "other"],
  "Resource Use": ["resource use", "of", "other"],
};
const polymerForms: [RegExp, string][] = [
  [/^Primary, Not Reused$/, "virgin material"],
  [/^Secondary, Not Reused$/, "recycled material"],
  [/^Reused$/, "reused items"],
];
const lifeCycle: Record<string, string> = {
  Acidification: "acidification",
  Ecotoxicity: "ecotoxicity",
  Eutrophication: "eutrophication",
  "GWP100 Excluding Biogenic CO2": "the climate impact without biogenic CO2",
  "GWP100 Including Biogenic CO2 and SLCFs":
    "the climate impact with biogenic CO2 and short-lived pollutants",
  "Human Toxicity": "human toxicity",
  "Particulate Matter": "particulate matter",
};

const emissionSources: Record<string, string> = {
  Energy: "energy",
  "Energy|Demand": "energy end use",
  "Energy|Supply": "energy supply",
  "Energy and Industrial Processes": "energy and industry",
  "Energy & Industrial Processes": "energy and industry",
  "Industrial Processes": "industrial processes",
  AFOLU: "agriculture and land use",
  LULUCF: "land use and forestry",
  "AFOLU|Land": "land use",
  "Land Use": "land use",
  Waste: "waste",
  Other: "other sources",
  "Energy|Supply|Electricity": "electricity generation",
  "Energy|Supply|Heat": "heat production",
  "Energy|Supply|Electricity and Heat": "electricity and heat production",
  "Energy|Supply|Liquids": "liquid fuel production",
  "Energy|Supply|Gases": "gas production",
  "Energy|Supply|Solids": "solid fuel production",
  "Energy|Supply|Hydrogen": "hydrogen production",
  "Energy|Supply|Other": "other energy supply",
  "Energy|Demand|Industry and Industrial Processes": "industry, including processes",
  "Energy|Demand|Other Sector": "other sectors",
};
const productDetails = ["Energy", "Non-Energy", "Material", "By-Product"];
/** Emissions, gross or captured: "CO2 emissions from road freight". */
function emissions(parts: string[], gross: boolean): Named {
  const [gas = "", ...rest] = parts.map(clean);
  const fluor = /^(HFC|PFC|SF6|C\dF\d+|CF4)/.test(gas);
  const gasName = gases[gas] ?? (fluor && rest[0] ? rest.shift()! : gas ? gas : "greenhouse gas");
  const head = `${gross ? "gross " : ""}${gasName} emissions`;
  const done = (source?: string, extra: string[] = [], lead = ""): Named => ({
    ...named(
      withExtra(`${lead}${head}${source ? ` from ${source}` : ""}`, extra),
      "emissions",
      true,
    ),
    netZero: !gross && /^(CO2|greenhouse gas)/.test(gasName),
  });
  if (!rest.length) return done();
  const scope = rest[0];
  if (["Direct", "Upstream", "Captured", "From Energy Production"].includes(scope)) {
    const [, product, ...detail] = rest;
    const source = product ? (industries[product] ?? plain(product)) : "industry";
    const kind = detail[0];
    if (scope === "Captured")
      return named(withExtra(`${gasName} captured in ${source}`, detail.map(plain)), "removal");
    const more = detail.slice(productDetails.includes(kind) ? 1 : 0).map(plain);
    const lead = scope === "Upstream" ? "upstream " : scope === "Direct" ? "direct " : "";
    const place: Record<string, string> = {
      Energy: `energy use in ${source}`,
      "Non-Energy": `processes in ${source}`,
      Material: `materials for ${source}`,
      "By-Product": `by-products in ${source}`,
    };
    return done(
      scope === "From Energy Production"
        ? `on-site energy production in ${source}`
        : (place[kind] ?? source),
      more,
      lead,
    );
  }
  const known = emissionSources[rest.join("|")];
  if (known) return done(known);
  if (rest[0] === "AFOLU" && rest.length === 2 && /^Agriculture$/.test(rest[1]))
    return done("agriculture");
  if (rest[0] === "AFOLU") return done("land use", rest.slice(1).map(plain));
  if (rest[0] === "Industrial Processes")
    return done("industrial processes", rest.slice(1).map(plain));
  const supply = rest.indexOf("Supply");
  if (supply >= 0) {
    const p = parse(rest.slice(supply + 1));
    return done(p.fuel ? `the supply of ${join(p.fuel, p.mod)}` : "energy supply", p.extra);
  }
  const p = parse(rest);
  const place = p.use ? join(p.use, p.sector && `in ${p.sector}`) : p.sector;
  const source = p.fuel ? join(p.fuel, p.mod, place && `in ${place}`) : place;
  return source ? done(source, p.extra) : done(p.extra.shift(), p.extra);
}

function finalEnergy(parts: string[], note = ""): Named {
  const p = parse(parts);
  const other = takeOther(p);
  const fuel = p.fuel ?? "energy";
  p.extra = p.extra.filter((e) => !/^non-energy use/i.test(e));
  const noun = beforeNoun(fuel);
  const name = join(
    !p.sector && !p.use && "final",
    noun ? `${adjectival.test(noun) ? `${noun} energy` : noun} use` : `use of ${fuel}`,
    p.mod,
    p.use ? `for ${p.use}` : other && "for other purposes",
    p.sector && `in ${p.sector}`,
  );
  return named(withExtra(name + note, p.extra), "energy", false, p.fuel === "electricity");
}

function price(parts: string[]): Named {
  let rest = parts.map(clean);
  const index = rest.at(-1) === "Index";
  if (index) rest = rest.slice(0, -1);
  const done = (what: string, extra: string[] = []) =>
    named(withExtra(`the price ${index ? "index " : ""}of ${what}`, extra), "price");
  if (rest[0] === "Carbon") {
    const p = parse(rest.slice(1));
    const where = p.sector ?? (rest[1] === "Supply" ? "energy supply" : p.extra.join(", "));
    return named(`the carbon price${where ? ` in ${where}` : ""}`, "price");
  }
  if (rest[0] === "Purchase" || rest[0] === "Sell") {
    const what = rest.slice(2).map(plain).join(", ") || plain(rest[1] ?? "goods");
    return named(`the ${rest[0] === "Sell" ? "selling" : "purchase"} price of ${what}`, "price");
  }
  if (/^(Final|Secondary|Primary) Energy$/.test(rest[0] ?? "")) {
    const p = parse(rest.slice(1));
    const what = join(p.fuel ?? "energy", p.mod);
    if (p.sector || p.use)
      return done(join(what, p.use && `for ${p.use}`, p.sector && `in ${p.sector}`), p.extra);
    const level =
      rest[0] === "Final Energy" ? "end-user " : rest[0] === "Secondary Energy" ? "wholesale " : "";
    return named(
      withExtra(`the ${level}price ${index ? "index " : ""}of ${what}`, p.extra),
      "price",
    );
  }
  if (rest[0] === "Agriculture" && rest.length > 1)
    return done(rest.slice(1).map(plain).join(", "));
  if (/^(Imports|Exports)$/.test(rest[1] ?? ""))
    return done(
      `${rest[1] === "Imports" ? "imported" : "exported"} ${[...rest.slice(2), rest[0]].map(plain).join(" ")}`,
    );
  return done(rest.map(plain).join(", ") || "goods");
}

const supplyOutputs: Record<string, string> = {
  Electricity: "electricity generation",
  Hydrogen: "hydrogen production",
  Liquids: "liquid fuel production",
  Gases: "gas production",
  Heat: "heat production",
  Solids: "solid fuel production",
  Other: "other energy supply",
};
function carbonStorage(root: string, parts: string[]): Named {
  const rest = parts.map(clean);
  const removal = (name: string, extra: string[] = []) => named(withExtra(name, extra), "removal");
  if (/Direct Air Capture|DACCS/.test(rest[0] ?? "")) return removal("CO2 captured from the air");
  if (root !== "Carbon Capture") {
    if (!rest.length)
      return removal(root === "Carbon Removal" ? "CO2 removal" : "CO2 captured or stored");
    if (rest[0] === "Land Use")
      return removal(
        `CO2 taken up by ${rest.slice(1).map(plain).join(", ") || "land and forests"}`,
      );
    if (rest[0] === "Enhanced Weathering") return removal("CO2 removed by enhanced weathering");
    if (rest[0] === "Geological Storage")
      return removal(`CO2 stored underground${rest[1] ? ` from ${plain(rest[1])}` : ""}`);
    if (rest[0] !== "CCS") return removal("CO2 captured or stored", rest.map(plain));
    rest.shift();
    if (!rest.length) return removal("CO2 captured and stored with CCS");
  } else if (!rest.length) return removal("CO2 captured");
  else if (rest[0] === "Geological Storage" && rest.length < 2) return removal("CO2 captured and stored underground");
  const origin = /^(Biomass|Fossil)$/.test(rest[0])
    ? rest.shift()
    : /^(Biomass|Fossil)$/.test(rest.at(-1) ?? "")
      ? rest.pop()
      : undefined;
  const from =
    origin === "Biomass" ? " from biomass" : origin === "Fossil" ? " from fossil fuels" : "";
  const supply = rest.indexOf("Supply");
  if (supply >= 0)
    return removal(`CO2 captured${from} in ${supplyOutputs[rest[supply + 1]] ?? "energy supply"}`);
  const p = parse(rest);
  const where =
    p.sector ??
    (rest.includes("Industrial Processes")
      ? "industrial processes"
      : rest.includes("Demand")
        ? "energy end use"
        : rest[0] === "Energy"
          ? "the energy system"
          : undefined);
  return removal(
    `CO2 captured${from}${where ? ` in ${where}` : ""}`,
    p.extra.filter((e) => e !== "industrial processes"),
  );
}

/** Describe a power, hydrogen or vehicle capacity-like variable. */
function capacity(root: string, parts: string[]): Named {
  const [what = "", ...rest] = parts.map(clean);
  const additions = /addition/i.test(root);
  const lead = additions ? (/^net/i.test(root) ? "net new " : "new ") : "";
  if (what === "Passenger Cars") {
    const drive = rest[0];
    const cars = !drive
      ? "passenger cars"
      : drive === "EVs"
        ? "electric cars"
        : /^Fuel Cells/.test(drive)
          ? "hydrogen cars"
          : `${plain(drive.replace(/^ICE /, "").replace(/^Conventional /, ""))} cars`;
    return named(`${additions ? "new" : "the number of"} ${cars}`, "other", additions);
  }
  if (what === "Electricity Storage")
    return named(`${lead}electricity storage capacity`, "capacity");
  const p = parse(what === "Electricity" ? rest : parts.slice(1));
  if (what === "Hydrogen" || what === "Electrolyser")
    return named(
      withExtra(
        `${lead}${what === "Electrolyser" ? "electrolyser" : "hydrogen production"} capacity${p.fuel ? ` from ${join(p.fuel, p.mod)}` : ""}`,
        p.extra,
      ),
      "capacity",
    );
  if (what !== "Electricity")
    return named(
      withExtra(`${lead}${what ? plain(what) : "power generation"} capacity`, rest.map(plain)),
      "capacity",
    );
  if (takeOther(p) && !p.fuel) return named(`${lead}capacity of other power sources`, "capacity");
  const bare = p.fuel ? powerSource({ ...p, mod: undefined }) : "power generation";
  return named(withExtra(join(`${lead}${bare} capacity`, p.mod), p.extra), "capacity");
}

function secondary(parts: string[]): Named {
  const [carrier = "", ...rest] = parts.map(clean);
  const p = parse(rest);
  if (takeOther(p) && !p.fuel) p.fuel = "other sources";
  const source =
    p.fuel && adjectival.test(p.fuel) && carrier !== "Electricity" ? `${p.fuel} power` : p.fuel;
  const from = source ? ` from ${join(source, p.mod)}` : p.mod ? ` ${p.mod}` : "";
  if (carrier === "Electricity") {
    const name = !p.fuel
      ? "electricity generation"
      : /hydropower$/.test(p.fuel)
        ? `${p.fuel} generation`
        : adjectival.test(p.fuel)
          ? `${p.fuel} electricity generation`
          : `electricity generation${from}`;
    return named(withExtra(name, p.extra), "energy", false, true);
  }
  const noun =
    carrier === "Heat"
      ? "district heat production"
      : carrier === "Other Carrier"
        ? "production of other energy carriers"
        : (supplyOutputs[carrier] ?? `${plain(carrier)} production`);
  return named(withExtra(`${noun}${from}`, p.extra), "energy");
}

function primary(parts: string[]): Named {
  const rest = parts.map(clean);
  // "Coal|Electricity": coal burnt to make electricity.
  const [source, into, ...more] = rest;
  if (into && into !== "Other" && supplyOutputs[into] && source !== "Non-Biomass Renewables") {
    const p = parse(more);
    return named(
      withExtra(
        join(fuels[source] ?? plain(source), "used for", supplyOutputs[into], p.mod),
        p.extra,
      ),
      "energy",
    );
  }
  const p = parse(rest);
  const other = takeOther(p) && !p.fuel;
  return named(
    withExtra(
      `primary energy from ${other ? "other sources" : join(p.fuel ?? "all sources", p.mod)}`,
      p.extra,
    ),
    "energy",
  );
}

/** Investment and cost variables about the energy supply. */
function investment(parts: string[], lead: string): Named {
  const rest = parts.map(clean);
  const alone = lead.replace(/ (in|of)$/, "");
  const plural = /costs/.test(lead);
  const done = (what: string, extra: string[] = []) =>
    named(withExtra(`${lead} ${what}`, extra), "money", plural);
  if (!rest.length) return named(alone, "money", plural);
  if (rest[0] !== "Energy Supply") {
    if (/^(Public|Private)$/.test(rest[0])) return named(`${plain(rest[0])} ${alone}`, "money");
    if (/^(RnD|R&D)$/.test(rest[0])) return done("research and development");
    const p = parse(rest.slice(0, 1));
    return done(p.sector ?? p.fuel ?? p.extra.join(", "), rest.slice(1).map(plain));
  }
  const [, carrier, ...more] = rest;
  if (!carrier) return done("energy supply");
  if (/transmission and distribution/i.test(more[0] ?? "")) return done("electricity grids");
  if (carrier === "CO2 Transport and Storage") return done("CO2 transport and storage");
  if (/storage/i.test(more[0] ?? "")) return done("electricity storage");
  const p = parse(more);
  if (carrier === "Extraction")
    return done(p.fuel ? `${p.fuel} extraction` : "fossil fuel extraction", p.extra);
  const other = takeOther(p) && !p.fuel;
  if (carrier === "Electricity")
    return done(
      p.fuel ? powerSource(p) : other ? "other power sources" : "power generation",
      p.extra,
    );
  return done(
    join(supplyOutputs[carrier] ?? plain(carrier), p.fuel && `from ${p.fuel}`, p.mod),
    p.extra,
  );
}

const landNames: Record<string, string> = {
  "Built-up Area": "built-up land",
  Cropland: "cropland",
  "Cropland|Energy Crops": "cropland for energy crops",
  Forest: "forest area",
  "Forest|Managed": "managed forest area",
  "Forest|Natural Forest": "natural forest area",
  Pasture: "pasture",
  "Other Land": "other land",
};
const decompositionFactors: Record<string, string> = {
  "PtG/PtL": "synthetic fuels",
  Renewables: "renewables",
  Heat: "district heat",
  Population: "population growth",
  GDP: "economic growth",
  CCS: "CCS",
};
const costMeasures: Record<string, string> = {
  "Capital Cost": "the capital cost",
  "OM Cost": "the fixed running cost",
  Efficiency: "the efficiency",
  Lifetime: "the lifetime",
};

function compose(path: string): Named {
  const parts = path
    .replace(/ (w\/o? CCS)$/, "|$1")
    .split("|")
    .map(clean)
    .filter((p, i) => p || i === 0);
  const [root, ...rest] = parts;
  const known = exceptions[parts.join("|")];
  if (known) return known;
  switch (root) {
    case "Emissions":
      return emissions(rest, false);
    case "Gross Emissions":
      return emissions(rest, true);
    case "Final Energy":
      return finalEnergy(rest);
    case "Final Energy (excl. feedstocks)":
      return finalEnergy(rest, ", without feedstocks");
    case "Secondary Energy":
      return secondary(rest);
    case "Primary Energy":
      return primary(rest);
    case "Gross Inland Consumption": {
      const p = parse(rest);
      return named(`gross inland consumption of ${p.fuel ?? rest.map(plain).join(", ")}`, "energy");
    }
    case "Price":
    case "Prices":
      return price(rest);
    case "Carbon Sequestration":
    case "Carbon Capture":
    case "Carbon Removal":
      return carbonStorage(root, rest);
    case "Carbon Utilization":
      return named("captured CO2 used in industry", "removal");
    case "Capacity":
    case "Capacity Additions":
    case "Capacity additions":
    case "Net Capacity Additions":
      return capacity(root, rest);
    case "Investment":
      return investment(rest, "investment in");
    case "Average Annual Investment":
      return investment(rest, "average yearly investment in");
    case "Capital Investment":
      return investment(rest, "capital investment in");
    case "Fixed Operating Cost":
      return investment(rest, "fixed operating costs of");
    case "Variable Operating Cost":
      return investment(rest, "variable operating costs of");
    case "Emissions Penalty":
      return named("the cost of emissions in energy supply", "money");
    case "Capital Cost":
    case "OM Cost":
    case "Efficiency":
    case "Lifetime": {
      const p = parse(rest.filter((r) => r !== "Fixed" && r !== "Electricity"));
      const what = rest[0] === "Final Energy" ? "final energy use" : powerSource(p);
      return named(
        withExtra(`${costMeasures[root]} of ${what}`, rest[0] === "Final Energy" ? [] : p.extra),
      );
    }
    case "Energy Service": {
      if (rest.at(-1) === "Floor Space")
        return named(`floor space in ${parse(rest.slice(0, -1)).sector ?? "buildings"}`);
      const p = parse(rest);
      const sector = p.sector ?? "transport";
      const passenger: Record<string, string> = {
        "passenger transport": "passenger travel",
        "passenger aviation": "passenger air travel",
        "passenger rail transport": "passenger rail travel",
        "passenger road transport": "passenger road travel",
      };
      return named(
        withExtra(
          passenger[sector] ?? (rest.includes("Passenger") ? `travel by ${sector}` : sector),
          p.extra,
        ),
      );
    }
    case "Employment": {
      const p = parse(rest);
      const [other] = p.extra;
      const name = p.sector
        ? `jobs in ${p.sector}`
        : /skilled$/.test(other ?? "")
          ? `${other} jobs`
          : other
            ? `jobs (${p.extra.join(", ")})`
            : "employment";
      return named(name, "people", name !== "employment");
    }
    case "Land Cover":
      return named(landNames[rest.join("|")] ?? `land used for ${rest.map(plain).join(", ")}`);
    case "Trade": {
      const p = parse(rest.filter((r) => !/^((Primary|Secondary) Energy.*|Volume|Value)$/.test(r)));
      return named(`net trade in ${p.fuel ?? (rest.length ? "energy" : "goods")}`, "energy");
    }
    case "Value Added":
      return named(`value added in ${parse(rest).sector ?? "the economy"}`, "money");
    case "Policy Cost":
      return named(withExtra("the cost of climate policy", rest.map(plain)), "money");
    case "IDA": {
      const factor = rest.at(-1) ?? "";
      const target = emissions(rest.slice(1, -1), false).name;
      if (/^Emission end level/.test(factor)) return named(`the 2050 level of ${target}`);
      return named(`the effect of ${decompositionFactors[factor] ?? plain(factor)} on ${target}`);
    }
    case "Change as Percentage of Baseline GDP": {
      const [flow = "output", ...what] = rest;
      const text = what.map(plain).join(", ");
      return named(
        `the change in ${plain(flow)}${text ? ` ${flow === "Demand" ? "for" : "of"} ${text}` : ""}`,
      );
    }
    case "Benchmarking": {
      const [sector = "", measure = "performance"] = rest;
      return named(`${plain(measure)} in ${sectors[sector] ?? plain(sector)}`);
    }
    case "Technology": {
      const [measure = "value", ...what] = rest;
      return named(`the ${plain(measure)} of ${what.map(plain).join(", ") || "the technology"}`);
    }
    case "Economy": {
      const last = plain(rest.at(-1) ?? "");
      const where = parse(rest.slice(0, 1)).sector ?? "the economy";
      if (last === "number of buildings")
        return named(
          where === "commercial buildings"
            ? "the number of commercial buildings"
            : "the number of buildings",
        );
      if (/^number of/.test(last)) return named(`the ${last}`);
      if (last === "population") return named("population", "people");
      return named(`${last} in ${where}`, "money");
    }
    case "Revenue": {
      const where =
        parse(rest.slice(3)).sector ?? (rest.includes("Supply") ? "energy supply" : undefined);
      return named(`government revenue from carbon pricing${where ? ` in ${where}` : ""}`, "money");
    }
    case "Energy Jobs 2025":
    case "Energy Jobs 2030":
      return named(`energy jobs in ${root.slice(-4)}`, "people", true);
  }
  const share = root.match(/^(.*) Investment Share$/)?.[1];
  if (share)
    return named(
      `the share of investment going to ${share === "PV" ? "solar PV" : lowerFirst(share)}`,
    );
  if (lifeCycle[root])
    return named(`${lifeCycle[root]}${rest.length ? ` of ${rest.map(plain).join(", ")}` : ""}`);
  const list = lists[root];
  if (!list) return named(withExtra(plain(root), rest.map(plain)));
  const [noun, preposition, kind, plural] = list;
  if (!rest.length) return named(noun, kind, plural);
  const p = parse(rest);
  if (root === "Demand" && rest[0] === "Transportation")
    return named(`travel by ${p.extra.at(-1) ?? p.sector ?? "road"}`);
  if (["Investments", "Exports", "Imports"].includes(root) && p.fuel && !p.extra.length)
    return named(
      `${noun} ${preposition} ${root === "Investments" ? powerSource(p) : p.fuel}`,
      kind,
      plural,
    );
  const polymer = root.endsWith("Polymer Demand");
  let form: string | undefined;
  const [first = "", ...detail] = rest
    .filter((r) => r !== "Plastics" && !(r === "Industry" && rest.length > 1))
    .filter((r) => {
      const hit = polymerForms.find(([pattern]) => pattern.test(r));
      if (hit && !polymer) form = hit[1];
      return !hit;
    })
    .map(plain);
  // "cement production" reads better than "production of cement".
  const name =
    /Production$/.test(root) && noun === "production"
      ? `${first} production`
      : `${noun} ${preposition} ${first}`;
  return named(withExtra(name, form ? [...detail, form] : detail), kind, plural);
}

const cache = new Map<string, VariableInfo>();
/** Everything a sentence needs to know about a variable. */
export function describeVariable(path: string): VariableInfo {
  let info = cache.get(path);
  if (!info) {
    const found = compose(path);
    info = {
      ...found,
      netZero: found.netZero ?? false,
      name: found.name.replace(/\s+/g, " ").trim(),
    };
    if (cache.size > 10000) cache.clear();
    cache.set(path, info);
  }
  return info;
}
/** "Secondary Energy|Electricity|Solar" → "solar electricity generation". */
export const variableName = (path: string) => describeVariable(path).name;

/**
 * What several variables have in common and what sets each apart: solar and wind generation are
 * "solar" and "wind" within "electricity generation". Nothing when they are different things.
 */
export function variableParts(
  paths: string[],
): { variable: string; parts: Map<string, string> } | undefined {
  if (paths.length < 2) return undefined;
  const split = paths.map((p) => p.split("|"));
  let depth = 0;
  while (split.every((s) => s.length > depth + 1 && s[depth] === split[0][depth])) depth++;
  if (!depth) return undefined;
  const parts = new Map<string, string>();
  for (const [i, path] of paths.entries()) {
    const rest = split[i].slice(depth);
    // "Transportation|Road" keeps its parents' meaning; "Solar" needs only itself.
    const p = parse(rest);
    const main = p.fuel
      ? join(p.fuel, p.mod, p.sector && `in ${p.sector}`)
      : (p.sector ?? p.extra.shift());
    if (!main || p.mod === main) return undefined;
    parts.set(path, withExtra(main, p.extra));
  }
  if (new Set(parts.values()).size < paths.length) return undefined;
  return { variable: split[0].slice(0, depth).join("|"), parts };
}

const regionLabels: Record<string, string> = {
  World: "the world",
  WORLD: "the world",
  EU: "the EU",
  EUR: "Europe",
  "EU-12": "the 12 newer EU members",
  "EU-15": "the EU-15",
  EU27: "the EU27",
  "EU-27": "the EU27",
  EU_27: "the EU27",
  EU28: "the EU28",
  "EU27+UK": "the EU27 and the UK",
  EU_UK: "the EU and the UK",
  EU27noUK: "the EU27",
  RoEU: "the rest of the EU",
  USA: "the United States",
  US: "the United States",
  "United States": "the United States",
  United_States: "the United States",
  GBR: "the UK",
  UK: "the UK",
  GB: "the UK",
  UAE: "the United Arab Emirates",
  ARE: "the United Arab Emirates",
  "United Arab Emirates": "the United Arab Emirates",
  NLD: "the Netherlands",
  NL: "the Netherlands",
  Netherlands: "the Netherlands",
  THE_NETHERLANDS: "the Netherlands",
  CZE: "Czechia",
  CZ: "Czechia",
  TUR: "Türkiye",
  Turkiye: "Türkiye",
  MID: "the Middle East",
  "Middle East": "the Middle East",
  MEA: "the Middle East and Africa",
  ROW: "the rest of the world",
  RoW: "the rest of the world",
  RESTW: "the rest of the world",
  "Rest of World": "the rest of the world",
  "Rest of the World": "the rest of the world",
  CIS: "the Commonwealth of Independent States",
  FSU: "the former Soviet Union",
  Columbia: "Colombia",
  "Russian Federation": "Russia",
  ASEAN: "ASEAN countries",
  "Rest of ASEAN": "other ASEAN countries",
  "Rest of EU countries": "the rest of the EU",
  R5ASIA: "Asia (R5 region)",
  R5LAM: "Latin America (R5 region)",
  R5MAF: "the Middle East and Africa (R5 region)",
  "R5OECD90+EU": "the OECD and the EU (R5 region)",
  R5REF: "the reforming economies (R5 region)",
  R5ROWO: "the rest of the world (R5 region)",
  Europe_Non_EU: "European countries outside the EU",
  Australia_NZ: "Australia and New Zealand",
  "European Free Trade Association": "the EFTA countries",
  BE_LU_NL: "Belgium, Luxembourg and the Netherlands",
  DENMARK_AALBORG: "Aalborg",
  DENMARK_COPENHAGEN: "Copenhagen",
  FRANCE_MARSEILLE: "Marseille",
  FRANCE_PARIS: "Paris",
  GREECE_ATHENS: "Athens",
  GREECE_THESSALONIKI: "Thessaloniki",
  "Port of Rotterdam": "the Port of Rotterdam",
  "Basque Country": "the Basque Country",
  ZAF: "South Africa",
  OAFR: "other African countries",
  OCSA: "other Central and South American countries",
  ODA: "other developing Asia",
  "Rest of OPEC ex venezuala": "the rest of OPEC without Venezuela",
  "Rest of energy producting countries": "other energy-producing countries",
  // REMIND's regions.
  CAZ: "Canada, Australia and New Zealand",
  CHA: "China",
  LAM: "Latin America",
  NEU: "European countries outside the EU",
  OAS: "other Asian countries",
  REF: "the reforming economies",
  SSA: "Sub-Saharan Africa",
};
/** A region as it reads after "in": "the EU", "India", "the world". */
export function regionLabel(code: string): string {
  const key = code.trim().replace(/_x005F/g, "");
  if (regionLabels[key]) return regionLabels[key];
  const known = regionName(key);
  if (known) return known;
  const compass = key.match(/^(.+)_(Eastern|Northern|Southern|Western)$/);
  if (compass) return `${compass[2]} ${compass[1]}`;
  const words = key.replace(/_/g, " ");
  if (/^[A-Z ]{6,}$/.test(words))
    return words.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase());
  return words.replace(/^Rest of /, "the rest of ");
}
export const isWorld = (code: string) => /^world$/i.test(code.trim());
/** "global CO2 emissions", "CO2 emissions in the EU", "the carbon price worldwide". */
export function variableIn(variable: string, region: string): string {
  const { name } = describeVariable(variable);
  if (!isWorld(region)) return `${name} in ${regionLabel(region)}`;
  if (/^global /.test(name)) return name;
  return /^(the |CO2 (captured|stored|taken|removed))| in /.test(name)
    ? `${name} worldwide`
    : `global ${name}`;
}

const modelLabels: Record<string, string> = {
  aladin: "ALADIN",
  e3me: "E3ME",
  eu_times: "EU-TIMES",
  "e4sma-eu-times": "EU-TIMES",
  forecast: "FORECAST",
  gcam: "GCAM",
  "gcam-pr": "GCAM",
  gemini_e3: "GEMINI-E3",
  "gemini-e3": "GEMINI-E3",
  ices: "ICES",
  "ices-xps": "ICES",
  muse: "MUSE",
  nemesis: "NEMESIS",
  tiam: "TIAM",
  tiam_grantham: "TIAM",
  "42": "Model “42”",
};
/** The models this turn is about by name: they are called by their exact name, so that no two versions are confused. */
export const exactNames = new AsyncLocalStorage<Set<string>>();
/** A model's name without its version: "TIAM_Grantham 3.2" → "TIAM"; the exact one where the visitor named it. */
export function modelLabel(name: string): string {
  const label = familyLabel(name);
  if (!exactNames.getStore()?.has(name)) return label;
  const flat = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  return flat(label) === flat(name) ? label : name.trim().replace(/(?<=\d)_(?=\d)/g, ".");
}
function familyLabel(name: string): string {
  const base = name
    .trim()
    .replace(/[ _]?v\d+(\.\d+)*$/i, "")
    .replace(/ \d+[._]\d+(\.\d+)*$/, "")
    .trim();
  return modelLabels[base.toLowerCase()] ?? (base.replace(/_/g, " ") || name);
}

const scenarioFamilies: Record<string, string> = {
  baseline: "Baseline",
  CP_EI: "Current policies",
  NDC_EI: "NDC pledges",
  NDC_LTT: "NDC pledges with long-term targets",
  NDC_LTS: "NDC pledges with long-term strategies",
  "NDC-LTT": "NDC pledges with long-term targets",
  BAU: "Business as usual",
  WWH: "Where is the world headed",
  NZE_Bench_H: "Net zero benchmark, high",
  NZE_Bench_M: "Net zero benchmark, medium",
  NZE_Bench_L: "Net zero benchmark, low",
  EUCHN_Baseline_V3: "Baseline",
  CP_EI_baseWACC: "Current policies, base cost of capital",
  NDC_EI_baseWACC: "NDC pledges, base cost of capital",
  CBAM: "Carbon border adjustment (CBAM)",
  INDEPENDENCE: "Energy independence",
};
const scenarioVariants: [RegExp, string][] = [
  [/^lim_?bio$/i, "limited bioenergy"],
  [/^lim_?ccs$/i, "limited CCS"],
  [/^lim_?res$/i, "limited renewables"],
  [/^no_?rus(imp)?$/i, "no Russian imports"],
  [/^LED$/, "LED variant"],
  [/^LIFE$/, "LIFE variant"],
  [/^TRANS$/, "TRANS variant"],
  [/^High_Adapt$/, "high adaptation"],
  [/^High_Adapt_Biod$/, "high adaptation with biodiversity protection"],
  [/^Low_Adapt$/, "low adaptation"],
];
/** The readable name of a scenario: the curated label, else a cleaned code. */
export function scenarioName(code: string): string {
  const curated = scenarioLabel(code) ?? scenarioFamilies[code];
  if (curated) return curated;
  const versus = code.split(" vs ");
  if (versus.length === 2)
    return `${scenarioName(versus[0])} compared with ${lowerFirst(scenarioName(versus[1]))}`;
  const harmonised = code.match(/^(.+)\|Harmonized$/);
  if (harmonised) return `${scenarioName(harmonised[1])} (harmonised)`;
  for (const base of ["NDC_LTT", "NDC_LTS", "Baseline"])
    if (code.startsWith(`${base}_`)) {
      const rest = code.slice(base.length + 1);
      const variant = scenarioVariants.find(([pattern]) => pattern.test(rest));
      if (variant) return `${scenarioFamilies[base] ?? base}, ${variant[1]}`;
    }
  return upperFirst(code.replace(/_/g, " ").replace(/\s+/g, " ").trim());
}
/** The scenario as an adverbial: "under current policies", "in the baseline scenario". */
export function scenarioPhrase(code: string): string {
  const name = scenarioName(code);
  if (/compared with/.test(name)) return `in the comparison “${name}”`;
  if (/^Current policies/.test(name)) return `under ${lowerFirst(name)}`;
  if (/^NDC(s| pledges)/.test(name)) return `under ${name}`;
  if (/^(Baseline|Reference)$/i.test(name)) return `in the ${name.toLowerCase()} scenario`;
  if (name === "Net zero") return "in the net-zero scenario";
  if (name === "Business as usual") return "under business as usual";
  return `in the “${name}” scenario`;
}
/** One clause on what a scenario assumes, where the curation or the glossary supports it. */
export function scenarioMeaning(code: string): string | undefined {
  const name = scenarioName(code);
  if (/compared with|benchmark/.test(name)) return undefined;
  if (/^Current policies/.test(name)) return "climate policies already in place continue";
  if (/^NDCs? .*long-term/.test(name))
    return "countries meet their Paris Agreement pledges and then their long-term targets";
  if (/^NDC pledges/.test(name))
    return "countries deliver their climate pledges under the Paris Agreement";
  if (/^Baseline/.test(name)) return "no further climate policy is added";
  if (/^Net zero/.test(name)) return "remaining emissions are balanced by removals";
  return undefined;
}

/** Three significant digits at most, never a false decimal: "19.5", "2,360", "0.0053". */
export function formatValue(value: number, digits = 3): string {
  if (!Number.isFinite(value)) return "no value";
  const rounded = Number(value.toPrecision(digits));
  const size = Math.abs(rounded);
  if (size < 1e-6) return "0";
  const decimals = Math.min(8, Math.max(0, digits - 1 - Math.floor(Math.log10(size))));
  const text = size.toLocaleString("en", { maximumFractionDigits: decimals });
  return `${rounded < 0 ? "−" : ""}${text}`;
}

export type UnitInfo = {
  /** "billion tonnes of CO2 a year": the unit written out. */
  long: string;
  /** "Gt CO2/yr": for an axis. */
  short: string;
  /** Multiply published values by this. */
  scale: number;
  /** Printed before and after a number in a sentence: "$" and " per tonne of CO2". */
  before: string;
  after: string;
  /** Changes read as points or degrees, not percent. */
  absolute?: boolean;
  /** The price year or index base, for a note. */
  note?: string;
};
const massNames: [RegExp, string, string][] = [
  [/^CO2-?(equiv|eq|ed)/i, "CO2 equivalent", "CO2e"],
  [/^CO2/i, "CO2", "CO2"],
  [/^CH4/, "methane", "CH4"],
  [/^N2O/, "nitrous oxide", "N2O"],
  [/^NO2/, "nitrogen oxides", "NO2"],
  [/^SO2/, "sulphur dioxide", "SO2"],
  [/^NH3/, "ammonia", "NH3"],
  [/^VOC/, "volatile organic compounds", "VOC"],
  [/^BC/, "black carbon", "BC"],
  [/^OC/, "organic carbon", "OC"],
  [/^CO$/, "carbon monoxide", "CO"],
  [/^DM$/, "dry matter", "DM"],
  [/^crude steel$/i, "crude steel", "steel"],
  [/^cement$/i, "cement", "cement"],
  [/^clinker$/i, "clinker", "clinker"],
];
const moneyPer: [RegExp, string][] = [
  [/^yr$/, " a year"],
  [/^tn? ?CO2$/i, " per tonne of CO2"],
  [/^GJ/, " per GJ"],
  [/^kW\/yr/, " per kW a year"],
  [/^kW/, " per kW"],
  [/^cap(ita)?(\/yr)?$/, " per person"],
  [/^(ton steel|t finished steel.*)$/, " per tonne of steel"],
  [/^toe$/, " per tonne of oil equivalent"],
  [/^Mtoe$/, " per million tonnes of oil equivalent"],
  [/^t$/, " per tonne"],
];
const countNouns: [RegExp, string, string][] = [
  [/^pkm$/i, "passenger-kilometres", "pkm"],
  [/^tkm$/i, "tonne-kilometres", "tkm"],
  [/^vkm$/i, "vehicle-kilometres", "vkm"],
  [/^ha$/, "hectares", "ha"],
  [/^m2$/, "square metres", "m²"],
  [/^passengers carried$/, "passengers", "passengers"],
];
/** Written out, short form, and what follows a number when that differs. */
const plainUnits: Record<string, [string, string, string?]> = {
  "EJ/yr": ["exajoules a year", "EJ/yr", " EJ"],
  EJ: ["exajoules", "EJ", " EJ"],
  "PJ/yr": ["petajoules a year", "PJ/yr", " PJ"],
  PJ: ["petajoules", "PJ", " PJ"],
  "TJ/yr": ["terajoules a year", "TJ/yr", " TJ"],
  TWh: ["terawatt-hours", "TWh", " TWh"],
  ktoe: ["thousand tonnes of oil equivalent", "ktoe", " ktoe"],
  Mtoe: ["million tonnes of oil equivalent", "Mtoe", " Mtoe"],
  GW: ["gigawatts", "GW", " GW"],
  "GW/yr": ["gigawatts a year", "GW/yr", " GW"],
  "MW/yr": ["megawatts a year", "MW/yr", " MW"],
  ppm: ["parts per million", "ppm", " ppm"],
  "W/m2": ["watts per square metre", "W/m²", " W/m²"],
  years: ["years", "years"],
  year: ["year", "year", ""],
  "1": ["share", "share", ""],
  "GJ/capita": ["gigajoules per person", "GJ/person"],
  "tCO2 pc": ["tonnes of CO2 per person", "t CO2/person"],
  "m²": ["square metres", "m²"],
  "gCO2/km": ["grams of CO2 per kilometre", "g CO2/km"],
  "Mt CO2/EJ": ["million tonnes of CO2 per exajoule", "Mt CO2/EJ"],
  "MJ/US$2010": ["megajoules per US dollar", "MJ/$"],
  "tCO2/$PPPP2010": ["tonnes of CO2 per US dollar", "t CO2/$"],
  "EJ/billion USD_2010": ["exajoules per billion US dollars", "EJ/$ billion"],
  "Mt CO2/Mt": ["tonnes of CO2 per tonne", "t CO2/t"],
  "MJ/t": ["megajoules per tonne", "MJ/t"],
  "GJ/t": ["gigajoules per tonne", "GJ/t"],
  "km/vehicle": ["kilometres per vehicle", "km/vehicle"],
  "t CO2/t": ["tonnes of CO2 per tonne", "t CO2/t"],
  "t CO2/GJ": ["tonnes of CO2 per gigajoule", "t CO2/GJ"],
  "t CO2/count": ["tonnes of CO2 per item", "t CO2/item"],
  "disease incidence/yr": ["cases of disease a year", "cases/yr"],
};
const magnitudes = ["", "thousand", "million", "billion", "trillion", "quadrillion"];
/** How many thousands to move up so the largest value stays under 1,000. */
function step(base: number, largest: number) {
  let shift = 0;
  while (largest >= 1000 && base + shift < magnitudes.length - 1) {
    largest /= 1000;
    shift++;
  }
  return shift;
}
/**
 * How to say a unit. `largest` (in the published unit) picks the magnitude, so 38,000 Mt reads
 * as 38 billion tonnes. `variable` tells what a bare "million" counts.
 */
export function unitName(unit: string, largest = 0, variable = ""): UnitInfo {
  const raw = unit
    .replace(/["Â]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/ ?\/ ?(yr?|year)$/i, "/yr");
  const size = Math.abs(largest);
  const known = plainUnits[raw];
  if (known)
    return {
      long: known[0],
      short: known[1],
      scale: 1,
      before: "",
      after: known[2] ?? ` ${known[0]}`,
    };
  // Mass, a year or in total: Mt CO2/yr, kt HFC125/yr, million t DM/yr, Gt CO2.
  const mass = raw.match(/^(Gt|Mt|kt|t|million t)(?: ?((?:CO2|CH4|HFC|[A-Z])[\w -]*))?(\/yr)?$/i);
  if (mass && !/^(G?tkm|toe)/i.test(raw)) {
    const base = { gt: 3, mt: 2, "million t": 2, kt: 1, t: 0 }[mass[1].toLowerCase()]!;
    const token = (mass[2] ?? "").trim();
    const gas = massNames.find(([pattern]) => pattern.test(token));
    const what = gas?.[1] ?? token.replace(/-equiv$/, " equivalent");
    const shift = step(base, size);
    const words = magnitudes[base + shift];
    const long = `${words ? `${words} ` : ""}tonnes${what ? ` of ${what}` : ""}`;
    const symbol = ["t", "kt", "Mt", "Gt", "Tt", "Pt"][base + shift];
    const yearly = Boolean(mass[3]);
    return {
      long: `${long}${yearly ? " a year" : ""}`,
      short: `${symbol}${what ? ` ${gas?.[2] ?? token}` : ""}${yearly ? "/yr" : ""}`,
      scale: 1000 ** -shift,
      before: "",
      after: ` ${long}`,
    };
  }
  if (raw.startsWith("%")) {
    const of = raw.slice(1).trim();
    const long = /housing stock/.test(of)
      ? "% of the housing stock"
      : /species/.test(of)
        ? "% of species lost"
        : of === "change"
          ? "% change"
          : /^Shares/.test(of)
            ? "% of power generation"
            : "%";
    return { long, short: long, scale: 1, before: "", after: "%", absolute: true };
  }
  if (/^(°C|ºC|Degrees)$/.test(raw))
    return {
      long: "degrees Celsius",
      short: "°C",
      scale: 1,
      before: "",
      after: " °C",
      absolute: true,
    };
  const index = raw.match(/^Index \((\d{4}) = (\d+)\)$/);
  if (index)
    return {
      long: `index, ${index[1]} = ${index[2]}`,
      short: `${index[1]} = ${index[2]}`,
      scale: 1,
      before: "",
      after: "",
      note: `Values are an index where ${index[1]} is ${index[2]}.`,
    };
  // Money: an amount, a flow a year, or a price per something, with its price year.
  const money = raw
    .replace(/ or local currency.*$/i, "")
    .match(
      /^(million |billion |bn |M|k ?|1000 )?(BUSD|MUSD|BEUR|US\$|USD|US|\$|EUR|euros|€)[ _]?(\d{4})?(?: ?\/ ?(.+))?$/i,
    );
  if (money) {
    const euro = /EUR|€/i.test(money[2]);
    const lead = (money[1] ?? "").trim().toLowerCase();
    const base =
      /^B/i.test(money[2]) || lead.startsWith("b")
        ? 3
        : /^MUSD/i.test(money[2]) || lead.startsWith("m")
          ? 2
          : lead
            ? 1
            : 0;
    const per = (money[4] ?? "").trim();
    const shift = !per || per === "yr" || base ? step(base, size) : 0;
    const words = magnitudes[base + shift];
    const suffix = per
      ? (moneyPer.find(([pattern]) => pattern.test(per))?.[1] ?? ` per ${per}`)
      : "";
    const name = euro ? "euros" : "US dollars";
    const symbol = euro ? "€" : "$";
    return {
      long: `${words ? `${words} ` : ""}${name}${suffix}`,
      short: `${symbol}${words ? ` ${words}` : ""}${per ? `/${per.replace(/^tn? ?CO2$/i, "t CO2")}` : ""}`,
      scale: 1000 ** -shift,
      before: symbol,
      after: `${words ? ` ${words}` : ""}${per === "yr" ? "" : suffix}`,
      note: money[3] ? `Money is in ${money[3]} ${name}.` : undefined,
    };
  }
  // Counts and distances: million, billion pkm/yr, GTKM, million vehicles.
  const count = raw.match(/^(1000|millions?|billion|bn|G(?=[PT]KM))\s*(.*?)(\/yr)?$/i);
  if (count) {
    const lead = count[1].toLowerCase();
    const base = lead === "1000" ? 1 : lead.startsWith("m") ? 2 : 3;
    const noun = countNouns.find(([pattern]) => pattern.test(count[2]));
    const what = noun?.[1] ?? (count[2] || (/^Popul/.test(variable) ? "people" : ""));
    const shift = step(base, size);
    const words = magnitudes[base + shift];
    const long = `${words}${what ? ` ${what}` : ""}`;
    return {
      long: `${long}${count[3] ? " a year" : ""}`,
      short: `${words}${what ? ` ${noun?.[2] ?? what}` : ""}${count[3] ? "/yr" : ""}`,
      scale: 1000 ** -shift,
      before: "",
      after: ` ${long}`,
    };
  }
  return { long: raw, short: raw, scale: 1, before: "", after: ` ${raw}` };
}
