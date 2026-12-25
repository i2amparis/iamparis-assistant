# Check of run5

{
 "run": "run5",
 "commit": "f43b9fc",
 "asked": "2026-12-25T04:49:13.767Z",
 "turns": 335,
 "withNumbers": 328,
 "sentences": 1160,
 "claims": 1160,
 "numbers": 1642,
 "unread": 0,
 "flagged": 18,
 "tally": {
  "no-numbers": 7,
  "horizon": 1,
  "note": 14,
  "scenario": 1,
  "count": 1,
  "year": 1,
  "variable": 2,
  "unit-spelling": 1,
  "claim": 2,
  "outlier": 2,
  "model": 1
 }
}

**q044 How does global temperature change?** (explain | - | global temperature change | - | - | - | -)

> Global temperature change is estimated across models until 2100, with median results around 2.2-2.9°C.
>
> NDC constrained scenarios give lower temperatures than current policy scenarios, reflecting greater ambition by 2030 and beyond [1]. Intensity scenarios (more optimistic) give lower temperatures than price scenarios [1].

- no-numbers: answered without data

**q046 Does the world stay below 2 degrees under NDC pledges?** (data | trend | global mean temperature | World | - | NDC pledges | -)

> Models disagree: 3 of 5 pass 2 °C under NDC pledges.
>
> Their highest warming is between 1.8 and 2.7 °C, in results that run to 2050 or later [1]. / These are model results, not forecasts.

- horizon: all 3 models that run to 2100 pass it; E3ME, GEMINI-E3 stop in 2050

**q048 Radiative forcing** (explain | - | radiative forcing | - | - | - | -)

> I could not find an answer to that on IAM PARIS.
>
> These pages are the closest. The team can answer the rest through the contact page.

- no-numbers: answered without data

**q052 Employment in the EU** (studies | - | employment | EU | - | - | -)

> One study fits Jobs & employment: “COVID recovery packages”.
>
> None is only about EU, so these are global. An analysis of climate-employment co-benefits of green recovery packages in six major emitting regions

- no-numbers: answered without data

**q053 Investment in the EU** (studies | - | EU investment | EU | - | - | -)

> 2 studies fit Investment & finance and EU; start with “Power to the People transitions in EU cities”.
>
> Empowering prosumerism and citizen investments in photovoltaic and storage systems

- no-numbers: answered without data

**q086 Which EU country emits the most CO2 in 2030?** (data | highest | CO2 emissions | EU | - | - | 2030)

> Germany has the highest CO2 emissions in 2030: 582 million tonnes under current policies.
>
> Next is Italy with 340 million tonnes; Germany is 1.7 times as high [1]. The other four are between 179 and 307 million tonnes. / All figures come from E3ME.

- note: ranked by one model; by the median of all: DEU 582 (1), ITA 340 (1), FRA 307 (1), ESP 255 (1), POL 246 (1), NLD 179 (1), BEL 111 (1)

**q103 Which model shows the most wind power in the EU in 2030?** (data | highest | wind electricity generation | EU | - | - | 2030)

> TIAM gives the highest wind electricity generation in the EU in 2030: 5 EJ (1,400 TWh) under current policies.
>
> Next is GCAM with 3.6 EJ; TIAM is 36% higher [1]. The other four are between 1.8 and 3.5 EJ.

- note: not ranked: 42 2.06371690329662 Mt CO2/yr

**q128 Compare CO2 and methane emissions worldwide** (data | compare | CO2 emissions, methane emissions | World | - | - | -)

> Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies.
>
> Global methane emissions rise by about 14% between 2020 and 2050 under current policies. It is measured in another unit, so the chart shows CO2 emissions only. / Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3).

- note: told in a sentence, not recomputed: Global methane emissions rise by about 14% between 2020 and 2050 under current policies

**q129 Compare GDP and population in India** (data | compare | GDP, population | India | - | - | -)

> GDP at purchasing power parity in India grows about fourfold between 2020 and 2050 under current policies.
>
> Population in India rises by about 20% between 2020 and 2050. It is measured in another unit, so the chart shows GDP at purchasing power parity only. / Across six models, the median goes from $10 to $41 trillion [1]. Results for 2050 run from $41 (GCAM) to $49 trillion (ICES).

- note: told in a sentence, not recomputed: Population in India rises by about 20% between 2020 and 2050

**q136 Compare MUSE, GCAM and TIAM on solar power worldwide in 2050** (data | compare | solar electricity generation | World | MUSE, GCAM, TIAM | - | 2050)

> GCAM is the highest of the three on solar electricity generation in 2050, at 52 EJ (14,000 TWh), against 17 for MUSE under current policies.
>
> In between: TIAM at 22 EJ [1].

- note: not ranked: e3me 39.396 EJ/yr; gemini_e3 31.632551 EJ/yr; ices 19.706846 EJ/yr

**q142 When does China reach net zero under NDC pledges with long-term targets?** (data | when | CO2 emissions | China | - | NDC pledges, long-term targets | -)

> Only one of three models, GCAM, reaches net zero CO2 emissions in China, between 2085 and 2090 under NDC pledges.
>
> Of the others, MUSE comes closest and still emits 4.9 billion tonnes in 2050 [1]. Results are published every few years, so there is no exact date. GEMINI-E3 is furthest away, at 5.2 billion tonnes. / Under NDC pledges with long-term targets two of three do.

- scenario: leads with NDC_EI
- count: 2 of 2 reach it

**q150 When do CO2 emissions in India peak?** (data | when | CO2 emissions | India | - | - | -)

> CO2 emissions in India do not peak by 2050: they are still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 2.3 to 7.5 billion tonnes. Of the two models that run to 2100, GCAM peaks around 2080. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**q152 When does coal use peak in India?** (data | when | coal use | India | - | - | -)

> Primary energy from coal in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 22 to 55 EJ. Of the three models that run to 2100, GCAM peaks around 2075. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**q175 World CO2 emissions between 2050 and 2100** (data | trend | CO2 emissions | World | - | - | 2050-2100)

> Models disagree on whether global CO2 emissions rise or fall by 2100 under current policies.
>
> GCAM goes from 38 to 47 billion tonnes; MUSE goes from 28 to 24 billion tonnes [1]. / Under NDC pledges the two give 22 to 34 billion tonnes.

- year: 2050 is not in the reply

**q183 CO2 emissions per person in the EU** ()

> Per person, CO2 emissions in the EU come to 4.4 tonnes in 2050 under current policies.
>
> In 2020 it was 6.5. I divide the published total by the published population, model by model, and take the median [1]. The chart shows the totals.

- variable: also shows Emissions|CO2
- note: per person: not recomputed here

**q184 Trade in the EU: exports** (studies | - | EU trade | EU | - | - | -)

> 4 studies fit Trade and EU; start with “Implications of EU steel industry relocation”.
>
> This study utilises three IAMs, one sectoral bottom-up model and one Input – Output (I/O) model to asses the implications of potential EU steel industry relocation to other world regions because of high energy and CO2 prices in the EU.

- no-numbers: answered without data

**q185 Heat pumps in the EU** (data | trend | heat pumps | EU | - | - | -)

> No study here publishes heat pumps for EU.
>
> It is published for 1 other region, such as Basque Country.

- no-numbers: answered without data

**q189 Unemployment in the EU** (off | - | unemployment | EU | - | - | -)

> That is outside what I can help with.
>
> I answer questions about climate and energy models, their results and this website.

- no-numbers: answered without data

**q209 Which EU country has the most solar power in 2050?** (data | highest | solar electricity generation | EU | - | - | 2050)

> Germany has the highest solar electricity generation in 2050: 1.2 EJ (330 TWh) under current policies.
>
> Next is Poland with 0.44 EJ; Germany is 2.7 times as high [1]. The other four are between 0.12 and 0.23 EJ. / All figures come from E3ME.

- unit-spelling: left out although in the same unit and scenario: ICES (EJ/yr)
- note: ranked by one model; by the median of all: DEU 10.3 (2), POL 0.22 (2), NLD 0.196 (1), ITA 0.116 (2), BEL 0.09 (1), ESP 0.0818 (2), HUN 0.069 (1)

**q210 Which EU country emits the least CO2 in 2050?** (data | lowest | CO2 emissions | EU | - | - | 2050)

> Malta has the lowest CO2 emissions in 2050: 4.2 million tonnes under current policies.
>
> Next is Estonia with 5.5 million tonnes; Malta is 22% lower [1]. The other four are between 5.7 and 10 million tonnes. / All figures come from E3ME.

- note: ranked by one model; by the median of all: MLT 4.24 (1), EST 5.46 (1), LVA 5.74 (1), CYP 6.53 (1), LUX 7.81 (1), SVN 10.4 (1), LTU 10.8 (1)

**q244 What is the carbon price in China in 2030?** (data | value | carbon price | China | - | - | 2030)

> The carbon price in China stays near $0 per tonne in 2030 under current policies.
>
> That is the median of six models, which all land close to it [1]. The median is about the same as in 2020. / Under NDC pledges the median is higher, at $1.5 per tonne (range $0 to $12).

- claim: “stay”, but 0 US$2010/tCO2 in 2020 and 0 US$2010/tCO2 in 2030
- claim: 0 US$2010/tCO2 to 0 US$2010/tCO2

**q251 Global warming in 2100 under current policies** (data | when | CO2 emissions | World | - | current policies | 2100)

> None of the four models reaches net zero CO2 emissions worldwide by 2050 under current policies.
>
> The closest, MUSE, still emits 28 billion tonnes in 2050 [1]. GEMINI-E3 is furthest away, at 44 billion tonnes. Those that run to 2100 do not get there later either.

- variable: asked ^Temperature, shown Emissions|CO2

**q259 When does solar overtake gas in electricity in the EU?** (data | when | solar electricity generation | EU | - | - | -)

> Solar overtakes gas in electricity generation in the EU between 2040 and 2050 under current policies.
>
> Across the five models that cover both, the median is 3 EJ (range 1.2 to 5.3) for solar and 2.4 (0.054 to 5.2) for gas [1]. Three of the five models give the higher figure for solar. / In 2020 it was the other way round: 2.6 for gas and 0.53 for solar.

- outlier: ICES-XPS 1.1 gives 22.24 EJ/yr, over three times the next, 5.283 EJ/yr; the reply does not name it

**q262 When do emissions in India peak under NDC pledges?** (data | when | CO2 emissions | India | - | NDC pledges | -)

> CO2 emissions in India do not peak by 2050: they are still rising under NDC pledges.
>
> That is the median of four models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 2.3 to 6.6 billion tonnes. Of the two models that run to 2100, GCAM peaks around 2090. Results are published for set years, so the exact year can lie in between.

- claim: “still rising”, but level from 2045 (5274 Mt CO2/yr) to 2050 (5394 Mt CO2/yr)
- note: published on to 2100

**q269 Which EU country emits the most CO2 in 2030?** (data | highest | CO2 emissions | EU | - | - | 2030)

> Germany has the highest CO2 emissions in 2030: 582 million tonnes under current policies.
>
> Next is Italy with 340 million tonnes; Germany is 1.7 times as high [1]. The other four are between 179 and 307 million tonnes. / All figures come from E3ME.

- note: ranked by one model; by the median of all: DEU 582 (1), ITA 340 (1), FRA 307 (1), ESP 255 (1), POL 246 (1), NLD 179 (1), BEL 111 (1)

**q273 Which scenario has the highest carbon price in the EU in 2050?** (data | highest | carbon price | EU | - | - | 2050)

> The carbon price in the EU in 2050 is highest under NDC pledges, at $70 per tonne.
>
> Next is current policies with $61 per tonne, 13% lower [1]. / Each figure is the median of the six models that cover all of them; the table gives their range.

- outlier: tiam gives 305.5 US$2010/tCO2, over three times the next, 70.59 US$2010/tCO2; the reply does not name it

**q282 Does E3ME expect EU emissions to fall?** (data | when | CO2 emissions | EU | - | E3ME | -)

> None of the six models reaches net zero CO2 emissions in the EU by 2050 under current policies.
>
> This study has no “E3ME” scenario for this, so its main ones are shown. / The closest, GCAM, still emits 0.94 billion tonnes in 2050 [1]. EU-TIMES is furthest away, at 2.4 billion tonnes. / These are model results, not forecasts.

- model: not asked: E4SMA-EU-TIMES 1.0
- model: not asked: GCAM-PR 5.3
- model: not asked: GEMINI-E3 7.0
- model: not asked: MUSE
- model: not asked: NEMESIS 5.0

**q284 CO2 emissions per person in China in 2030** ()

> Per person, CO2 emissions in China come to 7.7 tonnes in 2030 under current policies.
>
> In 2020 it was 8.1. I divide the published total by the published population, model by model, and take the median [1]. The chart shows the totals.

- note: per person: not recomputed here

**q285 Energy use per person in the EU** ()

> Per person, final energy use in the EU come to 85 GJ in 2050 under current policies.
>
> In 2020 it was 96. I divide the published total by the published population, model by model, and take the median [1]. The chart shows the totals.

- note: per person: not recomputed here
