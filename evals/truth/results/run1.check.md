# Check of run1

{
 "run": "run1",
 "commit": "9672842",
 "asked": "2026-12-25T04:15:59.597Z",
 "turns": 223,
 "withNumbers": 214,
 "sentences": 732,
 "claims": 732,
 "numbers": 1026,
 "unread": 0,
 "flagged": 85,
 "tally": {
  "only-in-study": 16,
  "no-numbers": 9,
  "not-published": 1,
  "words": 9,
  "rounding": 3,
  "zero-gap": 6,
  "outlier": 6,
  "two-models": 4,
  "unit-spelling": 10,
  "horizon": 2,
  "variable": 8,
  "only": 2,
  "ranking": 5,
  "region": 2,
  "asked": 14,
  "note": 8,
  "claim": 3,
  "scenario": 1,
  "place-code": 2,
  "year": 1
 }
}

**q005 How do CO2 emissions in Germany change?** (data | trend | CO2 emissions | Germany | - | - | -)

> CO2 emissions in Germany fall by about 38% between 2020 and 2050 under current policies, according to E3ME.
>
> It is the only model that covers this, going from 693 to 433 million tonnes a year [1]. / Under NDC pledges the 2050 figure is lower, at 350 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q005b Same for France** ()

> CO2 emissions in France fall by about 35% between 2020 and 2050 under current policies, according to E3ME.
>
> It is the only model that covers this, going from 336 to 218 million tonnes a year [1]. / Under NDC pledges the 2050 figure is lower, at 186 million tonnes.

- only-in-study: other studies have it from EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q006 CO2 emissions in Greece over time** (data | trend | CO2 emissions | Greece | - | - | -)

> CO2 emissions in Greece fall by about 34% between 2020 and 2050 under current policies, according to E3ME.
>
> It is the only model that covers this, going from 74 to 49 million tonnes a year [1]. / Under NDC pledges the 2050 figure is lower, at 43 million tonnes.

- only-in-study: other studies have it from EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q006b in 2030** (data | value | CO2 emissions | Greece | - | - | 2030)

> CO2 emissions in Greece fall to about 62 million tonnes by 2030 under current policies, according to E3ME.
>
> No other model covers this [1]. That is 17% lower than in 2020. / Under NDC pledges the 2030 figure is lower, at 60 million tonnes.

- only-in-study: other studies have it from EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q011 Global greenhouse gas emissions until 2100** (data | trend | global greenhouse gas emissions | World | - | - | 2000-2100)

> Global greenhouse gas emissions rise by about 50% between 2005 and 2100 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 44 to 67 billion tonnes of CO2 equivalent a year [1]. / Under NDC pledges the 2100 figure is lower, at 49 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q013 F-gas emissions in the EU** (data | trend | F-gas emissions | EU | - | - | -)

> No study here publishes F-gas emissions for EU.
>
> It is published for 1 other region, such as Basque Country.

- no-numbers: answered without data
- not-published: it is: world-headed has Emissions|F-Gases for EU

**q014 Sulphur emissions worldwide** (data | trend | sulphur emissions | World | - | - | -)

> Global sulphur emissions fall by about 29% between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 90 to 64 million tonnes of sulphur dioxide a year [1]. / Under NDC pledges the 2050 figure is lower, at 60 million tonnes of sulphur dioxide.

- only-in-study: other studies have it from GEMINI-E3 (post-glasgow), MUSE (post-glasgow), TIAM (post-glasgow)

**q019 Land use emissions worldwide** (data | trend | land use emissions | World | - | - | -)

> Global CO2 emissions from agriculture and land use fall below zero, to −0.26 billion tonnes by 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 0.73 to −0.26 billion tonnes a year [1]. The low point comes earlier, around 2040. / Under NDC pledges the 2050 figure is lower, at −0.33 billion tonnes.

- only-in-study: other studies have it from GEMINI-E3 (post-glasgow), MUSE (post-glasgow), TIAM (post-glasgow), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q019c Same for the EU** ()

> CO2 emissions from agriculture and land use in the EU go from −120 to −64 million tonnes between 2020 and 2050 under current policies.
>
> It is the only model that covers this, going from −120 to −64 million tonnes a year [1]. The low point comes earlier, around 2025. / Under NDC pledges the 2050 figure is lower, at −77 million tonnes.

- only-in-study: other studies have it from NEMESIS (eu-headed), NEMESIS (net-zero)
- words: all from gcam, which is not said

**q020 What are EU land use emissions in 2050?** (data | value | EU land use emissions | EU | - | - | 2050)

> CO2 emissions from agriculture and land use in the EU are between −63 and 0.000021 million tonnes in 2050 under current policies.
>
> NEMESIS gives the higher figure and GCAM the lower [1].

- rounding: a number as good as zero is spelled out: 0.000021 million tonnes in 2

**q023 Nuclear power in the EU over time** (data | trend | nuclear power | EU | - | - | -)

> Models disagree on whether nuclear electricity generation in the EU rises or falls by 2050 under current policies.
>
> Across six models, the median goes from 2.9 to 3.1 EJ a year [1]. Three show a rise and two a fall; in 2050 they run from 1.4 (TIAM) to 6.8 EJ (GCAM). The low point comes earlier, around 2025.

- zero-gap: the turning point in 2025 is made by the 0 that TIAM_Grantham 3.2 has there instead of a value

**q023b Only TIAM** ()

> Nuclear electricity generation in the EU falls by about 48% between 2020 and 2050 under current policies, according to TIAM.
>
> It goes from 2.7 to 1.4 EJ a year [1]. The low point comes earlier, around 2025.

- zero-gap: the turning point in 2025 is made by the 0 that TIAM_Grantham 3.2 has there instead of a value

**q026 Hydropower generation in the world** (data | trend | hydropower generation | World | - | - | -)

> Global hydropower generation grows by about 20% between 2020 and 2050 under current policies, but models differ widely.
>
> Across six models, the median goes from 16 to 19 EJ a year [1]. E3ME shows a fall instead, and results for 2050 run from 8.6 to 163 EJ. / Under NDC pledges the picture is almost the same.

- outlier: ices gives 162.5 EJ/yr, over three times the next, 23.71 EJ/yr; the reply does not name it

**q029 Electricity generation in Greece** (data | trend | electricity generation | Greece | - | - | -)

> Electricity generation in Greece roughly triples between 2020 and 2050 under current policies.
>
> E3ME goes from 0.21 to 0.27 EJ; ICES goes from 0.063 to 0.53 EJ [1]. / Under NDC pledges the two give 0.22 to 0.53 EJ.

- two-models: headline gives the middle of two models that are far apart: E3ME ×1.27, ICES ×8.46

**q033 Final energy in buildings in the EU between 2025 and 2045** (data | trend | final energy use in buildings | EU | - | - | 2025-2045)

> Energy use in buildings in the EU stays roughly level between 2025 and 2045 under current policies, but models differ widely.
>
> Across five models, the median goes from 17 to 16 EJ a year [1]. Results for 2045 run from 0 (TIAM) to 21 EJ (ICES). The high point comes earlier, around 2040.

- zero-gap: TIAM_Grantham 3.2 has 0 in 2025 between 2015: 20.3, 2020: 20.9, 2025: 0, 2030: 17.7, 2035: 0; counted as a value. Median in 2025: 16.98 EJ/yr, without the gap 17.44 EJ/yr
- rounding: “roughly level”, but the printed ends 17 and 16 differ by 6%

**q038 Hydrogen production in the EU** (data | trend | hydrogen production | EU | - | - | -)

> Hydrogen production in the EU grows from almost nothing to 1.3 EJ by 2050 under current policies.
>
> That is the median of three models [1]. Results for 2050 run from 0.81 (TIAM) to 1.4 EJ (EU-TIMES).

- words: the start year, 2025, is not said
- zero-gap: TIAM_Grantham 3.2 has 0 in 2025 between 2015: 0, 2020: 0.176, 2025: 0, 2030: 0.176, 2035: 0; counted as a value. Median in 2025: 0.01917 EJ/yr, without the gap 0.1354 EJ/yr

**q038b in 2050** (data | value | hydrogen production | EU | - | - | 2050)

> Hydrogen production in the EU grows to about 1.3 EJ by 2050 under current policies.
>
> That is the median of three models, which run from 0.81 (TIAM) to 1.4 EJ (EU-TIMES) [1]. In 2025 the figure was 0.019 EJ.

- zero-gap: TIAM_Grantham 3.2 has 0 in 2025 between 2015: 0, 2020: 0.176, 2025: 0, 2030: 0.176, 2035: 0; counted as a value. Median in 2025: 0.01917 EJ/yr, without the gap 0.1354 EJ/yr

**q040 World carbon price until 2050** (data | trend | carbon price | World | - | - | 2000-2050)

> The carbon price worldwide grows from almost nothing to $5.6 per tonne by 2050 under current policies, but models differ widely.
>
> That is the median of five models [1]. Results for 2050 run from $3 (ICES) to $42 per tonne (MUSE). / Under NDC pledges the median is higher, at $25 per tonne (range $4.9 to $81).

- words: the start year, 2015, is not said

**q041 GDP of the EU until 2050** (data | trend | GDP | EU | - | - | 2000-2050)

> GDP at purchasing power parity in the EU grows by about 65% between 2015 and 2050 under current policies.
>
> Across five models, the median goes from $18 to $30 trillion [1]. Results for 2050 run from $24 (ICES) to $39 trillion (NEMESIS).

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**q042 GDP of India** (data | trend | GDP | India | - | - | -)

> GDP at purchasing power parity in India grows about fourfold between 2020 and 2050 under current policies.
>
> Across four models, the median goes from $11 to $42 trillion [1]. Results for 2050 run from $41 (TIAM) to $49 trillion (ICES). / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**q043b in 2100** ()

> Most results run to 2050 and some to 2100.
>
> Several studies start from 2005 or 2010. The early years are there to anchor the models, so for past emissions use an official statistic. A study's page gives its own span.

- no-numbers: answered without data

**q044 How does global temperature change?** (explain | - | global temperature change | - | - | - | -)

> Global temperature change is estimated by models to be around 2.2-2.9°C by 2100 across all scenarios.
>
> This range includes both current policy scenarios and more ambitious NDC scenarios [1]. Intensity scenarios (more optimistic) give lower temperature estimates than price scenarios [1].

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

**q049b in 2050** (data | value | carbon capture and storage | EU | - | - | 2050)

> CO2 captured with CCS in the EU rises to about 324 million tonnes by 2050 under current policies.
>
> That is the median of six models, which run from 0 (GEMINI-E3) to 871 million tonnes (GCAM) [1]. In 2020 the figure was 0 million tonnes.

- words: In 2020 the figure was 0 million tonnes

**q051 Direct air capture worldwide** (data | trend | direct air capture | World | - | - | -)

> CO2 captured from the air worldwide grows from almost nothing to 21 million tonnes by 2050 under current policies, according to TIAM.
>
> It is the only model that covers this, going from almost nothing to 21 million tonnes a year [1]. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from GCAM (study-1), MUSE (post-glasgow)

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

**q054 Solar capacity in the EU in 2030** (data | value | solar capacity | EU | - | - | 2030)

> Solar capacity in the EU is between 304 and 1,050 GW in 2030 under current policies.
>
> GCAM gives the higher figure and EU-TIMES the lower [1].

- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)

**q055 Wind capacity in the EU until 2050** (data | trend | wind capacity | EU | - | - | 2000-2050)

> Wind capacity in the EU grows about ninefold between 2010 and 2050 under current policies.
>
> EU-TIMES goes from 84 to 344 GW; GCAM goes from 53 to 838 GW [1].

- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)
- two-models: headline gives the middle of two models that are far apart: EU-TIMES ×4.07, GCAM ×15.80

**q057 Solar capacity additions in the EU** (data | trend | solar capacity | EU | - | - | -)

> Solar capacity in the EU grows about eightfold between 2020 and 2050 under current policies.
>
> EU-TIMES goes from 114 to 351 GW; GCAM goes from 221 to 2,270 GW [1].

- variable: asked ^Capacity Additions\|Electricity\|Solar, shown Capacity|Electricity|Solar
- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)
- two-models: headline gives the middle of two models that are far apart: EU-TIMES ×3.08, GCAM ×10.26

**q058 Electricity price in the EU** (data | trend | electricity price | EU | - | - | -)

> The wholesale price of electricity in the EU rises by about 14% between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from $23 to $26 per GJ [1].

- only: also has it in the same scenario: NEMESIS 5.0
- only-in-study: other studies have it from NEMESIS (net-zero), PRIMES (eu_china_baseline)
- unit-spelling: left out although in the same unit and scenario: NEMESIS (US$2010/GJ)

**q061 Cropland worldwide** (data | trend | cropland | World | - | - | -)

> Global cropland stays roughly level between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 1.6 to 1.7 billion hectares [1]. / Under NDC pledges the picture is almost the same.

- rounding: “roughly level”, but the printed ends 1.6 and 1.7 differ by 6%

**q062 Freight transport activity in the EU** (data | trend | freight transport activity | EU | - | - | -)

> Models disagree on whether energy use in freight transport in the EU rises or falls by 2050 under current policies.
>
> Across three models, the median goes from 6.8 to 5 EJ a year [1]. One shows a rise and two a fall; in 2050 they run from 4.3 (GCAM) to 7.1 EJ (EU-TIMES).

- variable: asked ^Energy Service.*Freight, shown Final Energy|Transportation|Freight

**q063 Passenger transport activity in the EU** (data | trend | passenger transport activity | EU | - | - | -)

> Energy use in passenger transport in the EU falls by about 21% between 2020 and 2050 under current policies, but models differ widely.
>
> Across three models, the median goes from 8.9 to 7 EJ a year [1]. TIAM falls most, by 62%, and GCAM least, by 12%.

- variable: asked ^Energy Service.*Passenger, shown Final Energy|Transportation|Passenger

**q065 Household expenditure in the EU** (data | trend | household expenditure | EU | - | - | -)

> Models disagree on whether energy use in homes in the EU rises or falls by 2050 under current policies.
>
> Across three models, the median goes from 11 to 10 EJ a year [1]. One shows a rise and two a fall; in 2050 they run from 8.8 (MUSE) to 14 EJ (NEMESIS).

- variable: asked (Expenditure\|household|Consumption), shown Final Energy|Residential and Commercial|Residential

**q069 CO2 emissions in Poland in 2035** (data | value | CO2 emissions | Poland | - | - | 2035)

> CO2 emissions in Poland fall to about 229 million tonnes by 2035 under current policies, according to E3ME.
>
> No other model covers this [1]. That is 19% lower than in 2020. / Under NDC pledges the 2035 figure is lower, at 212 million tonnes.

- only-in-study: other studies have it from NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q070 CO2 emissions in Spain in 2050** (data | value | CO2 emissions | Spain | - | - | 2050)

> CO2 emissions in Spain fall to about 197 million tonnes by 2050 under current policies, according to E3ME.
>
> No other model covers this [1]. That is 34% lower than in 2020. / Under NDC pledges the 2050 figure is lower, at 176 million tonnes.

- only-in-study: other studies have it from EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**q079 What is the carbon price in China in 2050?** (data | value | carbon price | China | - | - | 2050)

> The carbon price in China rises to about $5.5 per tonne by 2050 under current policies.
>
> That is the median of six models, which run from $0.052 (ICES) to $63 per tonne (MUSE) [1]. In 2020 the figure was $0 per tonne. / Under NDC pledges the median is higher, at $11 per tonne (range $0 to $82).

- zero-gap: tiam has 0 in 2050 between 2040: 8.76, 2050: 0, 2060: 6.14; counted as a value. Median in 2050: 5.456 US$2010/tCO2, without the gap 5.456 US$2010/tCO2
- words: In 2020 the figure was $0 per tonne

**q084 Which country emits the most CO2 in 2050?** (data | highest | CO2 emissions | - | - | - | 2050)

> India has the highest CO2 emissions in 2050: 7.5 billion tonnes under current policies.
>
> Next is China with 7.4 billion tonnes; the two are practically level [1]. The other four are between 1 and 3.9 billion tonnes. / All figures come from E3ME.

- ranking: first by the median of all models is CHN: CHN 8070 (4), IND 6370 (4), USA 3850 (4), RUS 1830 (4), IDN 1140 (2), SAU 998 (1), JPN 820 (3)

**q084b and in 2030?** (data | highest | CO2 emissions | - | - | - | 2030)

> GEMINI-E3 and MUSE share the highest global CO2 emissions in 2030: 38.7 billion tonnes under current policies.
>
> Their results for 2030 are practically the same [1]. The other two are between 37 and 38 billion tonnes. / Under NDC pledges it is MUSE instead, with 37 billion tonnes.

- region: not a country: World

**q086 Which EU country emits the most CO2 in 2030?** (data | highest | CO2 emissions | EU | - | - | 2030)

> Germany has the highest CO2 emissions in 2030: 582 million tonnes under current policies.
>
> Next is France with 307 million tonnes; Germany is 1.9 times as high [1]. The other four are between 62 and 255 million tonnes. / All figures come from E3ME.

- ranking: missing from the list: ITA; DEU 582 (1), ITA 340 (1), FRA 307 (1), ESP 255 (1), POL 246 (1), NLD 179 (1), BEL 111 (1)

**q088 Which country has the most solar power in 2050?** (data | highest | solar electricity generation | - | - | - | 2050)

> Germany has the highest solar electricity generation in 2050: 10 EJ (2,900 TWh) under current policies.
>
> Next is China with 6.2 EJ; Germany is 1.7 times as high [1]. The other four are between 0.87 and 3.8 EJ.

- ranking: the countries are not covered by the same models and the reply does not say so: DEU 10.3 (2), CHN 6.2 (6), USA 3.77 (6), PAK 1.21 (1), JPN 0.934 (5), IND 0.869 (6), KOR 0.548 (5)

**q091 Which country has the highest GDP in 2050?** (data | highest | GDP | - | - | - | 2050)

> China has the highest GDP at purchasing power parity in 2050: $53 trillion under current policies.
>
> Next is India with $46 trillion; China is 16% higher [1]. The other four are between $5.4 and $29 trillion. / Each figure is the midpoint of the two models that cover all of them; the table gives their range.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**q092 Which country has the largest population in 2050?** (data | highest | population | - | - | - | 2050)

> India has the highest population in 2050: 1.7 billion people.
>
> Next is China with 1.4 billion people; India is 22% higher [1]. The other four are between 0.32 and 0.4 billion people.

- ranking: the countries are not covered by the same models and the reply does not say so: IND 1660 (5), CHN 1360 (5), USA 401 (5), NGA 385 (1), PAK 318 (1), IDN 318 (2), BRA 236 (4)

**q093 Which countries use the most coal in 2030?** (data | highest | coal | - | 2030 | - | 2030)

> ICES gives the highest global primary energy from coal in 2030: 189 EJ under current policies.
>
> 2030 has no results for this, so these are the models that do. / Next is MUSE with 177 EJ; ICES is 6% higher [1]. The other four are between 160 and 167 EJ. / It is also the highest under NDC pledges.

- region: not a country: World
- words: a year read as a model: “2030 has no results for this, so these are the models that do”
- asked: asked which country, models are ranked

**q094 Which country has the most nuclear power in 2050?** (data | highest | nuclear electricity generation | - | - | - | 2050)

> The United States has the highest nuclear electricity generation in 2050: 5 EJ (1,400 TWh) under current policies.
>
> Next is China with 3 EJ; the United States is 1.6 times as high [1]. The other four are between 1 and 2.7 EJ. / Each figure is the midpoint of the two models that cover all of them; the table gives their range.

- ranking: first by the median of all models is CHN: CHN 4.26 (6), USA 2.8 (6), FRA 1.16 (2), RUS 1.01 (5), KOR 0.917 (5), JPN 0.849 (5), IND 0.729 (6)

**q098 Which model gives the highest carbon price in the EU in 2050?** (data | highest | carbon price | EU | - | - | 2050)

> ICES gives the highest carbon price in the EU in 2050: $669 per tonne under current policies.
>
> Next is MUSE with $132 per tonne; ICES is 5.1 times as high [1]. The other three are between $56 and $120 per tonne. That makes it an outlier: the median of all five is $120 per tonne.

- note: not ranked: TIAM_Grantham 3.2 655.5868904828026 M$2010/tCO2

**q103 Which model shows the most wind power in the EU in 2030?** (data | highest | wind electricity generation | EU | - | - | 2030)

> TIAM gives the highest wind electricity generation in the EU in 2030: 5 EJ (1,400 TWh) under current policies.
>
> Next is GCAM with 3.6 EJ; TIAM is 36% higher [1]. The other four are between 1.8 and 3.5 EJ.

- note: not ranked: 42 2.06371690329662 Mt CO2/yr

**q105 Which scenario gives the lowest EU CO2 emissions in 2050?** (data | lowest | CO2 emissions | EU | - | - | 2050)

> GCAM gives the lowest CO2 emissions in the EU in 2050: 0.94 billion tonnes under current policies.
>
> Next is MUSE with 1.1 billion tonnes; GCAM is 12% lower [1]. The other four are between 2.2 and 2.4 billion tonnes.

- asked: asked which scenario, models are ranked

**q109 Compare current policies and NDC pledges for the carbon price in the EU** (data | compare | carbon price | EU | - | current policies, NDC pledges | -)

> The carbon price in the EU in 2050 is about 15% higher under NDC pledges than under current policies.
>
> Across the six models that cover both, the median is $61 per tonne (range $39 to $305) under current policies and $70 ($29 to $398) under NDC pledges [1]. Four of the six models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- outlier: tiam gives 305.5 US$2010/tCO2, over three times the next, 70.59 US$2010/tCO2; the reply does not name it

**q115 Compare Germany, France and Italy on CO2 emissions in 2050** (data | compare | CO2 emissions | Germany, France, Italy | - | - | 2050)

> Germany is the highest of the three on CO2 emissions in 2050, at 433 million tonnes, against 218 for France under current policies.
>
> In between: Italy at 282 million tonnes [1].

- words: all from e3me, which is not said

**q119 Compare the carbon price in the EU and the USA in 2050** (data | compare | carbon price | EU, the United States | - | - | 2050)

> The EU has 6.2 times the carbon price of the United States in 2050: $61 against $9.9 per tonne under current policies.
>
> Across the six models that cover both, the median is $61 per tonne (range $39 to $305) for the EU and $9.9 ($0 to $38) for the United States [1]. All six models give the higher figure for the EU. / Models differ from each other by more than that, so read the difference with care.

- outlier: tiam gives 305.5 US$2010/tCO2, over three times the next, 70.59 US$2010/tCO2; the reply does not name it

**q122 Compare GDP in China and the USA in 2050** (data | compare | GDP | China, the United States | - | - | 2050)

> China has 1.9 times the GDP at purchasing power parity of the United States in 2050: $57 against $29 trillion under current policies.
>
> Across the four models that cover both, the median is $57 trillion (range $50 to $57) for China and $29 ($29 to $30) for the United States [1]. All four models give the higher figure for China. / From 2020, China more than doubles and the United States grows by 57%.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**q123 Compare solar and wind power in the EU** (data | compare | solar electricity generation, wind electricity generation | EU | - | - | -)

> Models are split on whether wind or solar is higher in electricity generation in the EU in 2050 under current policies.
>
> Across the six models that cover both, the median is 3.9 EJ (range 1.2 to 22) for solar and 4 (2.1 to 13) for wind [1]. / From 2020, wind more than doubles and solar grows about eightfold.

- outlier: ICES-XPS 1.1 gives 22.24 EJ/yr, over three times the next, 5.283 EJ/yr; the reply does not name it

**q124 Solar versus nuclear in the EU in 2050** (data | compare | solar electricity generation, nuclear electricity generation | EU | - | - | 2050)

> Models are split on whether solar or nuclear is higher in electricity generation in the EU in 2050 under current policies.
>
> Across the six models that cover both, the median is 3.9 EJ (range 1.2 to 22) for solar and 3.1 (1.4 to 6.8) for nuclear [1]. Three of the six models give the higher figure for solar. / In 2020 it was the other way round: 2.9 for nuclear and 0.52 for solar.

- outlier: ICES-XPS 1.1 gives 22.24 EJ/yr, over three times the next, 5.283 EJ/yr; the reply does not name it

**q126 Compare transport and industry CO2 emissions in the EU** (data | compare | CO2 emissions transport | EU | - | transport, industry | -)

> CO2 emissions from transport in the EU in 2050 are about 69% lower under NDC pledges than under current policies.
>
> This study has no “transport” or “industry” scenario for this, so its main ones are shown. / No single model covers both, so part of the gap may come from the models themselves [1].

- asked: two things are asked about, one is shown

**q127 Compare electricity and final energy in the EU in 2050** (data | compare | electricity use | EU | - | - | 2050)

> Final electricity use in the EU grows by about 42% between 2020 and 2050 under current policies.
>
> Only the current policies scenario has results here, so there is nothing to set it against. Across seven models, the median goes from 11 to 16 EJ a year [1]. Results for 2050 run from 12 (NEMESIS) to 26 EJ (TIAM).

- asked: one of the two things to compare is dropped, and the reason given is about scenarios
- asked: two things are asked about, one is shown

**q128 Compare CO2 and methane emissions worldwide** (data | compare | CO2 emissions, methane emissions | World | - | - | -)

> Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies.
>
> Only the current policies scenario has results here, so there is nothing to set it against. Across four models, the median goes from 37 to 39 billion tonnes a year [1]. MUSE shows a fall instead, and results for 2050 run from 28 to 44 billion tonnes.

- claim: “only one scenario has results”, but these do too: PR_Baseline, PR_CurPol_EI, PR_NDC_CP, PR_NDC_EI, Unharmonised baseline
- asked: one of the two things to compare is dropped, and the reason given is about scenarios
- asked: two things are asked about, one is shown

**q129 Compare GDP and population in India** (data | compare | GDP, population | India | - | - | -)

> Population in India rises by about 20% between 2020 and 2050.
>
> Only the current policies scenario has results here, so there is nothing to set it against. Across five models, the median goes from 1.4 to 1.7 billion people [1]. All of them land close to that.

- claim: “only one scenario has results”, but these do too: PR_Baseline, PR_CurPol_CPO, PR_CurPol_EI, PR_NDC_CP, PR_NDC_CPO
- asked: one of the two things to compare is dropped, and the reason given is about scenarios
- asked: two things are asked about, one is shown

**q130 When does solar overtake wind in the EU?** (data | when | solar electricity generation | EU | - | - | -)

> Solar electricity generation in the EU grows about eightfold between 2020 and 2050 under current policies, but models differ widely.
>
> Across six models, the median goes from 0.52 to 3.9 EJ a year [1]. Results for 2050 run from 1.2 (NEMESIS) to 22 EJ (ICES).

- asked: two things are asked about, one is shown

**q131 When does solar overtake coal worldwide?** (data | when | solar electricity generation | World | - | - | -)

> Global solar electricity generation grows about ninefold between 2020 and 2050 under current policies, but models differ widely.
>
> Across six models, the median goes from 3 to 27 EJ a year [1]. Results for 2050 run from 17 (MUSE) to 52 EJ (GCAM). / Under NDC pledges the median is higher, at 28 EJ (range 16 to 55).

- asked: two things are asked about, one is shown

**q135 GEMINI-E3 versus GCAM on the carbon price in the EU in 2050** (data | compare | carbon price | EU | GCAM, GEMINI | - | 2050)

> GCAM gives higher carbon price in the EU than GEMINI-E3 in 2050: $80 against $56 per tonne under current policies.
>
> The gap is $24 per tonne [1]. / From 2020, GCAM rises from $6.4 to $80 per tonne and GEMINI-E3 rises about tenfold.

- words: GCAM gives higher carbon price in the EU than GEMINI-E3 in 2050: $80 against $56 per tonne under current policies

**q136 Compare MUSE, GCAM and TIAM on solar power worldwide in 2050** (data | compare | solar electricity generation | World | MUSE, GCAM, TIAM | - | 2050)

> GCAM is the highest of the three on solar electricity generation in 2050, at 52 EJ (14,000 TWh), against 17 for MUSE under current policies.
>
> In between: TIAM at 22 EJ [1].

- note: not ranked: e3me 39.396 EJ/yr; gemini_e3 31.632551 EJ/yr; ices 19.706846 EJ/yr

**q142 When does China reach net zero under NDC pledges with long-term targets?** (data | when | CO2 emissions | China | - | NDC pledges, long-term targets | -)

> GEMINI-E3 does not reach net zero CO2 emissions in China by 2050 under NDC pledges.
>
> It still emits 5.2 billion tonnes in 2050 [1]. / Under NDC pledges with long-term targets none gets there either.

- scenario: leads with NDC_EI
- place-code: left out although in the same unit and scenario: GCAM (Mt CO2/yr, code China), MUSE (Mt CO2/yr, code CHN)

**q144 When do greenhouse gas emissions in the EU reach net zero?** (data | when | CO2 emissions | EU | - | current policies | -)

> None of the six models reaches net zero CO2 emissions in the EU by 2050 under current policies.
>
> The closest, GCAM, still emits 0.94 billion tonnes in 2050 [1]. EU-TIMES is furthest away, at 2.4 billion tonnes.

- variable: asked ^Emissions\|Kyoto, shown Emissions|CO2

**q148 When do global emissions peak?** (data | when | CO2 emissions | World | - | - | -)

> Global CO2 emissions do not peak by 2050: they are still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2030 to 2050 [1]. In 2050 they give 28 to 44 billion tonnes. Results are published for set years, so the exact year can lie in between.

- claim: “still rising”, but level from 2045 (38930 Mt CO2/yr) to 2050 (39220 Mt CO2/yr)
- note: published on to 2100

**q150 When do CO2 emissions in India peak?** (data | when | CO2 emissions | India | - | - | -)

> CO2 emissions in India do not peak by 2050: they are still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 2.3 to 7.5 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**q152 When does coal use peak in India?** (data | when | coal use | India | - | - | -)

> Primary energy from coal in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 22 to 55 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**q154 When does world population peak?** (data | when | world population | World | - | - | -)

> Global population does not peak by 2050: it is still rising.
>
> All five models put it in 2050 [1]. In 2050 they give 9.3 to 9.4 billion people. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2070, MUSE 2070, TIAM 2070)

**q155 When is the carbon price in the EU highest?** (data | highest | carbon price | EU | - | - | -)

> The carbon price in the EU does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2045 to 2050 [1]. In 2050 they give $56 to $669 per tonne. Results are published for set years, so the exact year can lie in between.

- outlier: ICES-XPS 1.1 gives 668.6 US$2010/t CO2, over three times the next, 132 US$2010/t CO2; the reply does not name it

**q160 Which source gives the most electricity in the EU in 2040?** (data | highest | electricity generation | EU | - | - | 2040)

> ICES gives the highest electricity generation in the EU in 2040: 46 EJ (13,000 TWh) under current policies.
>
> Next is GCAM with 20 EJ; ICES is 2.3 times as high [1]. The other four are between 14 and 19 EJ. That makes it an outlier: the median of all six is 17 EJ.

- note: not ranked: 42 -11.4883546314345 Mt CO2/yr
- asked: asked which source, models are ranked

**q161 Which source gives the least electricity worldwide in 2050?** (data | lowest | electricity generation | World | - | - | 2050)

> MUSE gives the lowest global electricity generation in 2050: 99 EJ (27,000 TWh) under current policies.
>
> Next is TIAM with 132 EJ; MUSE is 25% lower [1]. The other four are between 175 and 291 EJ. / It is also the lowest under NDC pledges.

- asked: asked which source, models are ranked

**q162 What share of electricity in the EU is renewable in 2050?** (data | value | renewable electricity share | EU | - | - | 2050)

> Wind is the largest of the eight in electricity generation in the EU in 2050, at 3.4 EJ (960 TWh), against 0.19 for oil.
>
> In between: solar at 3, nuclear at 2.8 and gas at 2.4 EJ [1]. Each figure is the median of the same five models; the table gives their range. / Models differ from each other by more than that, so read the difference with care.

- asked: a share is asked for, no percentage is given

**q163 What share of EU electricity comes from solar in 2050?** (data | value | solar electricity generation share | EU | - | - | 2050)

> Wind is the largest of the eight in electricity generation in the EU in 2050, at 3.4 EJ (960 TWh), against 0.19 for oil.
>
> In between: solar at 3, nuclear at 2.8 and gas at 2.4 EJ [1]. Each figure is the median of the same five models; the table gives their range. / Models differ from each other by more than that, so read the difference with care.

- asked: a share is asked for, no percentage is given

**q164 Share of coal in electricity in India in 2030** (data | value | coal share in electricity | India | - | - | 2030)

> Coal is the largest of the eight in electricity generation in India in 2030, at 7 EJ (1,900 TWh), against 0.019 for oil.
>
> In between: solar at 1.2, wind at 0.55 and hydropower at 0.36 EJ [1]. Each figure is the median of the same five models; the table gives their range. / Models differ from each other by more than that, so read the difference with care.

- asked: a share is asked for, no percentage is given

**q165 How much of final energy in the EU is electricity in 2050?** (data | value | electricity share in final energy | EU | - | - | 2050)

> Electricity generation in the EU grows to about 19 EJ (5,200 TWh) by 2050 under current policies.
>
> That is the median of six models, which run from 15 (NEMESIS) to 78 EJ (ICES) [1]. The median is 40% higher than in 2020.

- variable: asked ^Final Energy, shown Secondary Energy|Electricity
- asked: a share is asked for, no percentage is given

**q175 World CO2 emissions between 2050 and 2100** (data | trend | CO2 emissions | World | - | - | 2050-2100)

> Global CO2 emissions are about 39 billion tonnes in 2050 under current policies.
>
> That is the median of four models, which run from 28 (MUSE) to 44 billion tonnes (GEMINI-E3) [1]. / Under NDC pledges the median is lower, at 33 billion tonnes (range 25 to 42).

- year: 2100 is not in the reply

**q178 CO2 emissions in the EU in the net zero study** (data | trend | EU net zero study | EU | - | - | -)

> CO2 emissions in the EU27 fall by 27 to 34% between 2020 and 2050 in the “Where is the world headed, 2021” scenario.
>
> EU-TIMES goes from 2.7 to 2 billion tonnes; NEMESIS goes from 2.7 to 1.8 billion tonnes [1]. / In the “Net zero with EU policies” scenario the two give −0.028 to 0.032 billion tonnes.

- place-code: left out although in the same unit and scenario: GCAM (Mt CO2/yr, code EU28), GEMINI-E3 (Mt CO2/yr, code EU28)

**q179 CO2 emissions in Germany in the net zero scenario** (data | trend | CO2 emissions | Germany | - | net zero scenario | -)

> CO2 emissions in Germany fall by about 94% between 2020 and 2050 in the “Net zero with EU policies” scenario.
>
> EU-TIMES goes from 730 to 77 million tonnes; NEMESIS goes from 721 to 5.5 million tonnes [1].

- two-models: headline gives the middle of two models that are far apart: EU-TIMES ×0.10, NEMESIS ×0.01

**q180 CO2 emissions in the EU after Glasgow with long-term targets** (data | trend | CO2 emissions | EU | - | long-term targets | -)

> CO2 emissions in the EU fall to almost nothing by 2050 under NDC pledges with long-term targets, according to MUSE.
>
> It is the only model that covers this, going from 3.1 billion tonnes to −28 million tonnes a year [1].

- only-in-study: other studies have it from PROMETHEUS (ndcs-impacts), E3ME (eu-headed), EU-TIMES (eu-headed), GCAM (eu-headed), GEMINI-E3 (eu-headed), NEMESIS (eu-headed), EU-TIMES (net-zero), GCAM (net-zero), GEMINI-E3 (net-zero), NEMESIS (net-zero), E3ME (world-headed), GCAM (world-headed), GEMINI-E3 (world-headed), PROMETHEUS (study-1), PROMETHEUS (study-3), PRIMES (eu_china_baseline)

**q181 How much does the EU spend on energy investment in 2050?** (data | value | energy investment | EU | - | - | 2050)

> Investment in energy supply in the EU rises to about $145 billion by 2050 under current policies, according to GEMINI-E3.
>
> No other model covers this [1]. That is 32% higher than in 2020.

- only: also has it in the same scenario: NEMESIS 5.0
- only-in-study: other studies have it from NEMESIS (net-zero)
- unit-spelling: left out although in the same unit and scenario: NEMESIS (billion US$2010/yr)

**q182 Price of natural gas in the EU** (data | trend | natural gas prices | EU | - | - | -)

> The price of gas in the EU rises by about 41% between 2020 and 2050 under current policies.
>
> EU-TIMES goes from $6.6 to $9.3 per GJ; NEMESIS goes from $6.5 to $9.3 per GJ [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (US$2010/GJ or local currency/GJ)

**q183 CO2 emissions per person in the EU** (data | trend | CO2 emissions per capita | EU | - | - | -)

> CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely.
>
> Across six models, the median goes from 3.3 to 2.3 billion tonnes a year [1]. GCAM falls most, by 70%, and GEMINI-E3 least, by 27%.

- variable: asked (capita|per person|/), shown Emissions|CO2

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

**q186 Cement production in the EU** (data | trend | cement production | EU | - | - | -)

> Cement production in the EU27 falls by about 26% between 2020 and 2050 in the “Current ambition” scenario, according to WISEE-EDM.
>
> It is the only model that covers this, going from 167 to 124 million tonnes a year [1]. / In the “Increased ambition” scenario the 2050 figure is lower, at 108 million tonnes.

- only-in-study: other studies have it from ITOMv2.0 (transience-silesia-case)

**q187 Steel production worldwide** (data | trend | steel production | World | - | - | -)

> Global steel production rises by about 47% between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 1.9 to 2.8 billion tonnes a year [1]. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from WISEE-EDM (industrial-transf)

**q188 CO2 captured with biomass in the EU in 2050** (data | value | CO2 captured with biomass | EU | - | - | 2050)

> CO2 captured with CCS in the EU rises to about 324 million tonnes by 2050 under current policies.
>
> That is the median of six models, which run from 0 (GEMINI-E3) to 871 million tonnes (GCAM) [1]. In 2020 the figure was 0 million tonnes.

- variable: asked Biomass, shown Carbon Sequestration|CCS
- words: In 2020 the figure was 0 million tonnes

**q189 Unemployment in the EU** (off | - | unemployment | EU | - | - | -)

> That is outside what I can help with.
>
> I answer questions about climate and energy models, their results and this website.

- no-numbers: answered without data
