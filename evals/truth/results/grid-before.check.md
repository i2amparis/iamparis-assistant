# Check of grid-before

{
 "run": "grid-before",
 "commit": "replay",
 "turns": 1197,
 "withNumbers": 1197,
 "sentences": 4393,
 "claims": 4393,
 "numbers": 5773,
 "unread": 8,
 "flagged": 211,
 "tally": {
  "note": 97,
  "only-in-study": 50,
  "horizon": 9,
  "rounding": 30,
  "scenario": 6,
  "asked": 4,
  "claim": 18,
  "number": 23,
  "words": 24,
  "outlier": 24,
  "zero-gap": 1,
  "two-models": 7,
  "unit-spelling": 68,
  "sign": 1,
  "count": 1
 }
}

**g0011 When does CO2 emissions in the world peak?** (data | when | CO2 emissions | World | - | - | -)

> Global CO2 emissions do not peak by 2050: they are still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2030 to 2050 [1]. In 2050 they give 28 to 44 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0025 When does CO2 emissions in India peak?** (data | when | CO2 emissions | India | - | - | -)

> CO2 emissions in India do not peak by 2050: they are still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 2.3 to 7.5 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0036 How does CO2 emissions in Germany change?** (data | trend | CO2 emissions | Germany | - | - | -)

> CO2 emissions in Germany fall by about 38% between 2020 and 2050 under current policies, according to E3ME.
>
> It is the only model that covers this, going from 693 to 433 million tonnes a year [1]. / Under NDC pledges the 2050 figure is lower, at 350 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0037 CO2 emissions in Germany in 2030** (data | value | CO2 emissions | Germany | - | - | 2030)

> CO2 emissions in Germany fall to about 582 million tonnes by 2030 under current policies, according to E3ME.
>
> No other model covers this [1]. That is 16% lower than in 2020. / Under NDC pledges the 2030 figure is lower, at 539 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0038 CO2 emissions in Germany in 2050** (data | value | CO2 emissions | Germany | - | - | 2050)

> CO2 emissions in Germany fall to about 433 million tonnes by 2050 under current policies, according to E3ME.
>
> No other model covers this [1]. That is 38% lower than in 2020. / Under NDC pledges the 2050 figure is lower, at 350 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0074 When does methane emissions in the world peak?** (data | when | methane emissions | World | - | - | -)

> Global methane emissions do not peak by 2050: they are still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 412 to 447 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2060)

**g0078 How does methane emissions in China change?** (data | trend | methane emissions | China | - | - | -)

> Methane emissions in China fall by about 11% between 2020 and 2050 under current policies.
>
> GCAM goes from 51 to 37 million tonnes; GEMINI-E3 goes from 74 to 75 million tonnes [1]. / Under NDC pledges the picture is almost the same.

- rounding: headline 11%, the printed ends give 27%

**g0088 When does methane emissions in India peak?** (data | when | methane emissions | India | - | - | -)

> Methane emissions in India do not peak by 2050: they are still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 45 to 48 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0092 How does methane emissions in the USA change?** (data | trend | methane emissions | USA | - | - | -)

> Methane emissions in the United States rise by about 15% between 2020 and 2050 under current policies.
>
> GCAM goes from 25 to 32 million tonnes; GEMINI-E3 goes from 30 to 32 million tonnes [1]. / Under NDC pledges the two give 20 to 25 million tonnes.

- rounding: headline 15%, the printed ends give 28%

**g0095 When does methane emissions in the USA peak?** (data | when | methane emissions | USA | - | - | -)

> Methane emissions in the United States do not peak by 2050: they are still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 31.8 to 32.3 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2075)

**g0104 Compare methane emissions in Germany under current policies and NDC pledges in 2050** (data | compare | methane emissions | Germany | - | current policies, NDC pledges | 2050)

> Methane emissions in Germany fall by about 12% between 2020 and 2050 in the baseline scenario, according to OPEN-PROM.
>
> This study has no “current policies” or “NDC pledges” scenario for this, so its main ones are shown. / Only the baseline scenario has results here, so there is nothing to set it against. It is the only model that covers this, going from 1.6 to 1.4 million tonnes a year [1]. The high point comes earlier, around 2025.

- scenario: asked cp, shown EUCHN_Baseline_V3
- scenario: asked ndc, shown EUCHN_Baseline_V3
- asked: one of the two things to compare is dropped, and the reason given is about scenarios

**g0106 How does methane emissions in Brazil change?** (data | trend | methane emissions | Brazil | - | - | -)

> Methane emissions in Brazil stay roughly level between 2020 and 2050 under current policies.
>
> GCAM goes from 21 to 22 million tonnes; GEMINI-E3 goes from 19 to 19 million tonnes [1]. / Under NDC pledges the two give 15 to 22 million tonnes.

- rounding: “roughly level”, but the printed ends 21 and 22 differ by 5%

**g0113 How does methane emissions in Japan change?** (data | trend | methane emissions | Japan | - | - | -)

> Methane emissions in Japan fall by about 6% between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 0.91 to 0.85 million tonnes a year [1]. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0114 methane emissions in Japan in 2030** (data | value | methane emissions | Japan | - | - | 2030)

> Methane emissions in Japan fall to about 0.88 million tonnes by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 4% lower than in 2020. / Under NDC pledges the 2030 figure is lower, at 0.84 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0115 methane emissions in Japan in 2050** (data | value | methane emissions | Japan | - | - | 2050)

> Methane emissions in Japan fall to about 0.85 million tonnes by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 6% lower than in 2020. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0134 How does greenhouse gas emissions in the world change?** (data | trend | greenhouse gas emissions | World | - | - | -)

> Global greenhouse gas emissions rise by about 10% between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 51 to 57 billion tonnes of CO2 equivalent a year [1]. / Under NDC pledges the 2050 figure is lower, at 49 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0135 greenhouse gas emissions in the world in 2030** (data | value | greenhouse gas emissions | World | - | - | 2030)

> Global greenhouse gas emissions rise to about 54 billion tonnes of CO2 equivalent by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 6% higher than in 2020. / Under NDC pledges the 2030 figure is lower, at 50 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0136 greenhouse gas emissions in the world in 2050** (data | value | greenhouse gas emissions | World | - | - | 2050)

> Global greenhouse gas emissions rise to about 57 billion tonnes of CO2 equivalent by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 10% higher than in 2020. / Under NDC pledges the 2050 figure is lower, at 49 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0141 How does greenhouse gas emissions in China change?** (data | trend | greenhouse gas emissions | China | - | - | -)

> Greenhouse gas emissions in China fall by about 21% between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 13 to 11 billion tonnes of CO2 equivalent a year [1]. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0142 greenhouse gas emissions in China in 2030** (data | value | greenhouse gas emissions | China | - | - | 2030)

> Greenhouse gas emissions in China stay near 14 billion tonnes of CO2 equivalent in 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. That is about the same as in 2020. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0143 greenhouse gas emissions in China in 2050** (data | value | greenhouse gas emissions | China | - | - | 2050)

> Greenhouse gas emissions in China fall to about 11 billion tonnes of CO2 equivalent by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 21% lower than in 2020. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0145 Which model gives the highest greenhouse gas emissions in China in 2050?** (data | highest | greenhouse gas emissions | China | - | - | 2050)

> NDC pledges and Current policies share the highest greenhouse gas emissions in China in 2050: 11 billion tonnes of CO2 equivalent.
>
> Their results for 2050 are practically the same [1]. / All figures come from GCAM.


- unread: NDC pledges and Current policies share the highest greenhouse gas emissions in China in 2050: 11 billion tonnes of CO2 equivalent.  (Cannot read properties of undefined (reading 'v'))
- unread: Their results for 2050 are practically the same  (Cannot read properties of undefined (reading 'value'))

**g0148 How does greenhouse gas emissions in India change?** (data | trend | greenhouse gas emissions | India | - | - | -)

> Greenhouse gas emissions in India roughly double between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 4 to 8.1 billion tonnes of CO2 equivalent a year [1]. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0149 greenhouse gas emissions in India in 2030** (data | value | greenhouse gas emissions | India | - | - | 2030)

> Greenhouse gas emissions in India rise to about 5.6 billion tonnes of CO2 equivalent by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 39% higher than in 2020. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0150 greenhouse gas emissions in India in 2050** (data | value | greenhouse gas emissions | India | - | - | 2050)

> Greenhouse gas emissions in India rise to about 8.1 billion tonnes of CO2 equivalent by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. That is twice the 2020 level. / Under NDC pledges the picture is almost the same.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0151 When does greenhouse gas emissions in India peak?** (data | when | greenhouse gas emissions | India | - | - | -)

> Greenhouse gas emissions in India do not peak by 2050: they are still rising under current policies.
>
> This is what GCAM gives [1]. In 2050 it gives 8.1 billion tonnes of CO2 equivalent. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2090)

**g0155 How does greenhouse gas emissions in the USA change?** (data | trend | greenhouse gas emissions | USA | - | - | -)

> Greenhouse gas emissions in the United States stay roughly level between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 5.8 to 5.7 billion tonnes of CO2 equivalent a year [1]. / Under NDC pledges the 2050 figure is lower, at 3 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0156 greenhouse gas emissions in the USA in 2030** (data | value | greenhouse gas emissions | USA | - | - | 2030)

> Greenhouse gas emissions in the United States stay near 5.7 billion tonnes of CO2 equivalent in 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. That is about the same as in 2020. / Under NDC pledges the 2030 figure is lower, at 4.1 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0157 greenhouse gas emissions in the USA in 2050** (data | value | greenhouse gas emissions | USA | - | - | 2050)

> Greenhouse gas emissions in the United States stay near 5.7 billion tonnes of CO2 equivalent in 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. That is about the same as in 2020. / Under NDC pledges the 2050 figure is lower, at 3 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0165 When does greenhouse gas emissions in Germany peak?** (data | when | greenhouse gas emissions | Germany | - | - | -)

> Greenhouse gas emissions in Germany are highest at the start, in 2010, and lower from then on in the baseline scenario.
>
> This is what OPEN-PROM gives [1]. By 2050 it is at 153 million tonnes of CO2 equivalent. Results are published for set years, so the exact year can lie in between.

- note: 2015 is nearly the same: 901.6 Mt CO2-equiv/yr, 884.5 Mt CO2-equiv/yr

**g0166 Which model gives the highest greenhouse gas emissions in Germany in 2050?** (data | highest | greenhouse gas emissions | Germany | - | - | 2050)

> Greenhouse gas emissions in Germany are highest at the start, in 2010, and lower from then on in the baseline scenario.
>
> This is what OPEN-PROM gives [1]. By 2050 it is at 153 million tonnes of CO2 equivalent. Results are published for set years, so the exact year can lie in between.

- note: 2015 is nearly the same: 901.6 Mt CO2-equiv/yr, 884.5 Mt CO2-equiv/yr

**g0167 Compare greenhouse gas emissions in Germany under current policies and NDC pledges in 2050** (data | compare | greenhouse gas emissions | Germany | - | current policies, NDC pledges | 2050)

> Greenhouse gas emissions in Germany fall by about 79% between 2020 and 2050 in the baseline scenario, according to OPEN-PROM.
>
> This study has no “current policies” or “NDC pledges” scenario for this, so its main ones are shown. / Only the baseline scenario has results here, so there is nothing to set it against. It is the only model that covers this, going from 740 to 153 million tonnes of CO2 equivalent a year [1].

- scenario: asked cp, shown EUCHN_Baseline_V3
- scenario: asked ndc, shown EUCHN_Baseline_V3
- asked: one of the two things to compare is dropped, and the reason given is about scenarios

**g0173 Which model gives the highest greenhouse gas emissions in Brazil in 2050?** (data | highest | greenhouse gas emissions | Brazil | - | - | 2050)

> NDC pledges and Current policies share the highest greenhouse gas emissions in Brazil in 2050: 1.21 billion tonnes of CO2 equivalent.
>
> Their results for 2050 are practically the same [1]. / All figures come from GCAM.


- unread: NDC pledges and Current policies share the highest greenhouse gas emissions in Brazil in 2050: 1.21 billion tonnes of CO2 equivalent.  (Cannot read properties of undefined (reading 'v'))
- unread: Their results for 2050 are practically the same  (Cannot read properties of undefined (reading 'value'))

**g0176 How does greenhouse gas emissions in Japan change?** (data | trend | greenhouse gas emissions | Japan | - | - | -)

> Greenhouse gas emissions in Japan fall by about 33% between 2020 and 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 1.3 to 0.85 billion tonnes of CO2 equivalent a year [1]. / Under NDC pledges the 2050 figure is lower, at 0.62 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0177 greenhouse gas emissions in Japan in 2030** (data | value | greenhouse gas emissions | Japan | - | - | 2030)

> Greenhouse gas emissions in Japan fall to about 1.2 billion tonnes of CO2 equivalent by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 8% lower than in 2020. / Under NDC pledges the 2030 figure is lower, at 1 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0178 greenhouse gas emissions in Japan in 2050** (data | value | greenhouse gas emissions | Japan | - | - | 2050)

> Greenhouse gas emissions in Japan fall to about 0.85 billion tonnes of CO2 equivalent by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. That is 33% lower than in 2020. / Under NDC pledges the 2050 figure is lower, at 0.62 billion tonnes of CO2 equivalent.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0203 Do models agree on transport CO2 emissions in the world?** (data | agreement | transport CO2 emissions | World | - | - | -)

> Under current policies, models differ on global CO2 emissions from transport in 2050: from 6.2 to 9.4 billion tonnes.
>
> In 2050, ICES is lowest at 6.2 billion tonnes and GCAM highest at 9.4 billion tonnes, 1.5 times as much [1]. The median of the five is 7.4 billion tonnes. Most move the same way from 2020; MUSE goes the other way. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- claim: “most”: 2 up, 1 down of 5

**g0214 When does transport CO2 emissions in India peak?** (data | when | transport CO2 emissions | India | - | - | -)

> CO2 emissions from transport in India do not peak by 2050: they are still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give 0.35 to 1.5 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0242 When does transport CO2 emissions in Japan peak?** (data | when | transport CO2 emissions | Japan | - | - | -)

> CO2 emissions from transport in Japan are highest at the start, in 2015, and lower from then on under current policies.
>
> That is the median of four models; one by one, their highest years run from 2005 to 2020 [1]. In 2050 they give 104 to 150 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: 2020 is nearly the same: 229.1 Mt CO2/yr, 227.2 Mt CO2/yr

**g0249 When does transport CO2 emissions in Canada peak?** (data | when | transport CO2 emissions | Canada | - | - | -)

> CO2 emissions from transport in Canada are highest at the start, in 2015, and lower from then on under current policies.
>
> That is the median of four models; one by one, their highest years run from 2015 to 2020 [1]. In 2050 they give 103 to 129 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: 2020 is nearly the same: 177 Mt CO2/yr, 175.6 Mt CO2/yr

**g0270 When does CO2 emissions from electricity in China peak?** (data | when | CO2 emissions from electricity | China | - | - | -)

> CO2 emissions from electricity generation in China are highest at the start, in 2020, and lower from then on under current policies.
>
> That is the median of six models; one by one, their highest years run from 2015 to 2030 [1]. In 2050 they give 1.5 to 4.9 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: 2030 is nearly the same: 4612 Mt CO2/yr, 4562 Mt CO2/yr

**g0277 When does CO2 emissions from electricity in India peak?** (data | when | CO2 emissions from electricity | India | - | - | -)

> CO2 emissions from electricity generation in India do not peak by 2050: they are still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 0.51 to 4.1 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0316 How does land use emissions in the EU change?** (data | trend | land use emissions | EU | - | - | -)

> CO2 emissions from agriculture and land use in the EU go from −58 to −31 million tonnes between 2020 and 2050 under current policies.
>
> GCAM goes from −116 to −63 million tonnes; NEMESIS goes from 0.000021 to 0.000021 million tonnes [1]. The low point comes earlier, around 2025.

- number: NEMESIS start: says 0.000021 million tonnes, is 0 Mt CO2/yr
- number: NEMESIS end: says 0.000021 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.000021 to 0

**g0317 land use emissions in the EU in 2030** (data | value | land use emissions | EU | - | - | 2030)

> CO2 emissions from agriculture and land use in the EU are between −124 and 0.000021 million tonnes in 2030 under current policies.
>
> NEMESIS gives the higher figure and GCAM the lower [1].

- number: high: says 0.000021 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.000021 million tonnes in 2

**g0318 land use emissions in the EU in 2050** (data | value | land use emissions | EU | - | - | 2050)

> CO2 emissions from agriculture and land use in the EU are between −63 and 0.000021 million tonnes in 2050 under current policies.
>
> NEMESIS gives the higher figure and GCAM the lower [1].

- number: high: says 0.000021 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.000021 million tonnes in 2

**g0319 When does land use emissions in the EU peak?** (data | when | land use emissions | EU | - | - | -)

> CO2 emissions from agriculture and land use in the EU do not peak by 2050: they are still rising under current policies.
>
> That is the median of GCAM and NEMESIS; one by one, their highest years run from 2010 to 2050 [1]. In 2050 they give −63 to 0.000021 million tonnes. Results are published for set years, so the exact year can lie in between.

- number: high: says 0.000021 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.000021 million tonnes

**g0320 Which model gives the highest land use emissions in the EU in 2050?** (data | highest | land use emissions | EU | - | - | 2050)

> NEMESIS gives the highest CO2 emissions from agriculture and land use in the EU in 2050: 0.000021 million tonnes under current policies.
>
> Next is GCAM with −63 million tonnes; NEMESIS is 63 million tonnes above that [1].

- number: first: says 0.000021 million tonnes under current , is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.000021 million tonnes unde

**g0322 Do models agree on land use emissions in the EU?** (data | agreement | land use emissions | EU | - | - | -)

> Models are far apart on CO2 emissions from agriculture and land use in the EU in 2050: from −63 to 0.000021 million tonnes.
>
> In 2050, GCAM is lowest at −63 million tonnes and NEMESIS highest at 0.000021 million tonnes [1]. NEMESIS shows hardly any change from 2020. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- number: high: says 0.000021 million tonnes., is 0 Mt CO2/yr
- number: highest: says 0.000021 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.000021 million tonnes

**g0323 How does land use emissions in the world change?** (data | trend | land use emissions | World | - | - | -)

> Global CO2 emissions from agriculture and land use fall below zero, to −0.26 billion tonnes by 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 0.73 to −0.26 billion tonnes a year [1]. The low point comes earlier, around 2040. / Under NDC pledges the 2050 figure is lower, at −0.33 billion tonnes.

- only-in-study: other studies have it from GEMINI-E3 (post-glasgow), MUSE (post-glasgow), TIAM (post-glasgow), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0324 land use emissions in the world in 2030** (data | value | land use emissions | World | - | - | 2030)

> Global CO2 emissions from agriculture and land use fall to about −0.24 billion tonnes by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was 0.73 billion tonnes. / Under NDC pledges the 2030 figure is lower, at −0.56 billion tonnes.

- only-in-study: other studies have it from GEMINI-E3 (post-glasgow), MUSE (post-glasgow), TIAM (post-glasgow), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0325 land use emissions in the world in 2050** (data | value | land use emissions | World | - | - | 2050)

> Global CO2 emissions from agriculture and land use fall to about −0.26 billion tonnes by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was 0.73 billion tonnes. / Under NDC pledges the 2050 figure is lower, at −0.33 billion tonnes.

- only-in-study: other studies have it from GEMINI-E3 (post-glasgow), MUSE (post-glasgow), TIAM (post-glasgow), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0330 How does land use emissions in China change?** (data | trend | land use emissions | China | - | - | -)

> CO2 emissions from agriculture and land use in China go from −49 to −248 million tonnes between 2020 and 2050 under current policies.
>
> It is the only model that covers this, going from −49 to −248 million tonnes a year [1]. The low point comes earlier, around 2040. / Under NDC pledges the 2050 figure is higher, at −229 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)
- words: all from gcam, which is not said

**g0331 land use emissions in China in 2030** (data | value | land use emissions | China | - | - | 2030)

> CO2 emissions from agriculture and land use in China fall to about −263 million tonnes by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was −49 million tonnes. / Under NDC pledges the 2030 figure is higher, at −250 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0332 land use emissions in China in 2050** (data | value | land use emissions | China | - | - | 2050)

> CO2 emissions from agriculture and land use in China fall to about −248 million tonnes by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was −49 million tonnes. / Under NDC pledges the 2050 figure is higher, at −229 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0337 How does land use emissions in India change?** (data | trend | land use emissions | India | - | - | -)

> CO2 emissions from agriculture and land use in India fall below zero, to −7.8 million tonnes by 2050 under current policies, according to GCAM.
>
> It is the only model that covers this, going from 0.83 to −7.8 million tonnes a year [1]. The low point comes earlier, around 2035. / Under NDC pledges the 2050 figure is higher, at −4.2 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0338 land use emissions in India in 2030** (data | value | land use emissions | India | - | - | 2030)

> CO2 emissions from agriculture and land use in India fall to about −69 million tonnes by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was 0.83 million tonnes. / Under NDC pledges the 2030 figure is higher, at −63 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0339 land use emissions in India in 2050** (data | value | land use emissions | India | - | - | 2050)

> CO2 emissions from agriculture and land use in India fall to about −7.8 million tonnes by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was 0.83 million tonnes. / Under NDC pledges the 2050 figure is higher, at −4.2 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0344 How does land use emissions in the USA change?** (data | trend | land use emissions | USA | - | - | -)

> CO2 emissions from agriculture and land use in the United States go from −155 to −73 million tonnes between 2020 and 2050 under current policies.
>
> It is the only model that covers this, going from −155 to −73 million tonnes a year [1]. The low point comes earlier, around 2025. / Under NDC pledges the 2050 figure is lower, at −100 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)
- words: all from gcam, which is not said

**g0345 land use emissions in the USA in 2030** (data | value | land use emissions | USA | - | - | 2030)

> CO2 emissions from agriculture and land use in the United States stay near −158 million tonnes in 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. That is about the same as in 2020. / Under NDC pledges the 2030 figure is lower, at −218 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0346 land use emissions in the USA in 2050** (data | value | land use emissions | USA | - | - | 2050)

> CO2 emissions from agriculture and land use in the United States rise to about −73 million tonnes by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was −155 million tonnes. / Under NDC pledges the 2050 figure is lower, at −100 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0347 When does land use emissions in the USA peak?** (data | when | land use emissions | USA | - | - | -)

> CO2 emissions from agriculture and land use in the United States do not peak by 2050: they are still rising under current policies.
>
> This is what GCAM gives [1]. In 2050 it gives −73 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0351 How does land use emissions in Germany change?** (data | trend | land use emissions | Germany | - | - | -)

> CO2 emissions from agriculture and land use in Germany stay at zero by 2050 in the “Where is the world headed, 2021” scenario.
>
> It is the only model that covers this, going from 0 to 0 million tonnes a year [1]. / In the “Net zero with EU policies” scenario the 2050 figure is lower, at 0 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)
- rounding: “from 0 to 0 ”
- words: all from NEMESIS 5.1, which is not said

**g0352 land use emissions in Germany in 2030** (data | value | land use emissions | Germany | - | - | 2030)

> CO2 emissions from agriculture and land use in Germany stay near zero in 2030 in the “Where is the world headed, 2021” scenario.
>
> No other model covers this [1]. That is about the same as in 2020. / In the “Net zero with EU policies” scenario the 2030 figure is lower, at 0 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)
- words: all from NEMESIS 5.1, which is not said

**g0353 land use emissions in Germany in 2050** (data | value | land use emissions | Germany | - | - | 2050)

> CO2 emissions from agriculture and land use in Germany stay near zero in 2050 in the “Where is the world headed, 2021” scenario.
>
> No other model covers this [1]. That is about the same as in 2020. / In the “Net zero with EU policies” scenario the 2050 figure is lower, at 0 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)
- words: all from NEMESIS 5.1, which is not said

**g0354 When does land use emissions in Germany peak?** (data | when | land use emissions | Germany | - | - | -)

> CO2 emissions from agriculture and land use in Germany are highest at the start, in 2010, and lower from then on.
>
> This is what NEMESIS gives [1]. By 2050 it is at 0 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: 2015 is nearly the same: 0 Mt CO2/yr, 0 Mt CO2/yr

**g0355 Which model gives the highest land use emissions in Germany in 2050?** (data | highest | land use emissions | Germany | - | - | 2050)

> Where is the world headed, 2021 and Net zero with EU policies share the highest CO2 emissions from agriculture and land use in Germany in 2050: zero.
>
> Their results for 2050 are practically the same [1]. / All figures come from NEMESIS.


- unread: Where is the world headed and Net zero with EU policies share the highest CO2 emissions from agriculture and land use in Germany in 2050: zero.  (Cannot read properties of undefined (reading 'v'))
- unread: Their results for 2050 are practically the same  (Cannot read properties of undefined (reading 'value'))

**g0356 Compare land use emissions in Germany under current policies and NDC pledges in 2050** (data | compare | land use emissions | Germany | - | current policies, NDC pledges | 2050)

> CO2 emissions from agriculture and land use in Germany stay at zero by 2050 in the “Where is the world headed, 2021” scenario.
>
> This study has no “NDC pledges” scenario for this. / Only the where is the world headed, 2021 scenario has results here, so there is nothing to set it against. It is the only model that covers this, going from 0 to 0 million tonnes a year [1].

- scenario: asked ndc, shown WWH21
- claim: “only one scenario has results”, but these do too: NZE_Bench_H, NZE_Bench_L, NZE_Bench_M, NZE_EUPol_Stand
- asked: one of the two things to compare is dropped, and the reason given is about scenarios
- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)
- rounding: “from 0 to 0 ”
- words: all from NEMESIS 5.1, which is not said

**g0365 How does land use emissions in Japan change?** (data | trend | land use emissions | Japan | - | - | -)

> CO2 emissions from agriculture and land use in Japan go from −14 to −0.25 million tonnes between 2020 and 2050 under current policies.
>
> It is the only model that covers this, going from −14 to −0.25 million tonnes a year [1]. / Under NDC pledges the 2050 figure is higher, at 2.8 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)
- words: all from gcam, which is not said

**g0366 land use emissions in Japan in 2030** (data | value | land use emissions | Japan | - | - | 2030)

> CO2 emissions from agriculture and land use in Japan rise to about −7.8 million tonnes by 2030 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was −14 million tonnes. / Under NDC pledges the 2030 figure is higher, at −4.7 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0367 land use emissions in Japan in 2050** (data | value | land use emissions | Japan | - | - | 2050)

> CO2 emissions from agriculture and land use in Japan rise to about −0.25 million tonnes by 2050 under current policies, according to GCAM.
>
> No other model covers this [1]. In 2020 the figure was −14 million tonnes. / Under NDC pledges the 2050 figure is higher, at 2.8 million tonnes.

- only-in-study: other studies have it from OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0368 When does land use emissions in Japan peak?** (data | when | land use emissions | Japan | - | - | -)

> CO2 emissions from agriculture and land use in Japan do not peak by 2050: they are still rising under current policies.
>
> This is what GCAM gives [1]. In 2050 it gives −0.25 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0382 When does solar electricity generation in the EU peak?** (data | when | solar electricity generation | EU | - | - | -)

> Solar electricity generation in the EU does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 1.2 to 22 EJ. Results are published for set years, so the exact year can lie in between.

- outlier: ICES-XPS 1.1 gives 22.24 EJ/yr, over three times the next, 5.283 EJ/yr; the reply does not name it

**g0384 Compare solar electricity generation in the EU under current policies and NDC pledges in 2050** (data | compare | solar electricity generation | EU | - | current policies, NDC pledges | 2050)

> Solar electricity generation in the EU in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the six models that cover both, the median is 3.93 EJ (range 2.1 to 19) under current policies and 3.9 (2.1 to 20) under NDC pledges [1].

- outlier: ices gives 19.46 EJ/yr, over three times the next, 5.486 EJ/yr; the reply does not name it

**g0389 When does solar electricity generation in the world peak?** (data | when | solar electricity generation | World | - | - | -)

> Global solar electricity generation does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 17 to 52 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0396 When does solar electricity generation in China peak?** (data | when | solar electricity generation | China | - | - | -)

> Solar electricity generation in China does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2040 to 2050 [1]. In 2050 they give 0.033 to 26 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0410 When does solar electricity generation in the USA peak?** (data | when | solar electricity generation | USA | - | - | -)

> Solar electricity generation in the United States does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 0.11 to 5.1 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0424 When does solar electricity generation in Brazil peak?** (data | when | solar electricity generation | Brazil | - | - | -)

> Solar electricity generation in Brazil does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 1.3 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- outlier: gcam gives 1.251 EJ/yr, over three times the next, 0.3439 EJ/yr; the reply does not name it

**g0426 Compare solar electricity generation in Brazil under current policies and NDC pledges in 2050** (data | compare | solar electricity generation | Brazil | - | current policies, NDC pledges | 2050)

> Solar electricity generation in Brazil in 2050 is about 5% lower under NDC pledges than under current policies.
>
> Across the five models that cover both, the median is 0.14 EJ (range 0 to 1.3) under current policies and 0.13 (0 to 1.3) under NDC pledges [1]. One of the five models gives the higher figure under current policies. / Models differ from each other by more than that, so read the difference with care.

- outlier: gcam gives 1.251 EJ/yr, over three times the next, 0.3439 EJ/yr; the reply does not name it

**g0431 When does solar electricity generation in Japan peak?** (data | when | solar electricity generation | Japan | - | - | -)

> Solar electricity generation in Japan does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2030 to 2050 [1]. In 2050 they give 0.038 to 1.1 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0438 When does solar electricity generation in Canada peak?** (data | when | solar electricity generation | Canada | - | - | -)

> Solar electricity generation in Canada does not peak by 2050: it is still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give 0.001 to 0.54 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0452 When does wind electricity generation in the world peak?** (data | when | wind electricity generation | World | - | - | -)

> Global wind electricity generation does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2025 to 2050 [1]. In 2050 they give 3 to 38 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0466 When does wind electricity generation in India peak?** (data | when | wind electricity generation | India | - | - | -)

> Wind electricity generation in India does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 0.025 to 4.5 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0470 How does wind electricity generation in the USA change?** (data | trend | wind electricity generation | USA | - | - | -)

> Wind electricity generation in the United States grows by about 41% between 2020 and 2050 under current policies, but models differ widely.
>
> Across six models, the median goes from 1.4 to 1.9 EJ a year [1]. MUSE shows a fall instead, and results for 2050 run from 0 to 9.6 EJ. / Under NDC pledges the median is higher, at 2.3 EJ (range 0 to 11).

- rounding: headline 41%, the printed ends give 36%

**g0473 When does wind electricity generation in the USA peak?** (data | when | wind electricity generation | USA | - | - | -)

> Wind electricity generation in the United States does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2020 to 2050 [1]. In 2050 they give 0 to 9.6 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0487 When does wind electricity generation in Brazil peak?** (data | when | wind electricity generation | Brazil | - | - | -)

> Wind electricity generation in Brazil does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2025 to 2050 [1]. In 2050 they give 0.0055 to 1.1 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0494 When does wind electricity generation in Japan peak?** (data | when | wind electricity generation | Japan | - | - | -)

> Wind electricity generation in Japan does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2025 to 2050 [1]. In 2050 they give 0.069 to 0.48 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0503 Compare wind electricity generation in Canada under current policies and NDC pledges in 2050** (data | compare | wind electricity generation | Canada | - | current policies, NDC pledges | 2050)

> Wind electricity generation in Canada in 2050 is 7.8 times as high under NDC pledges as under current policies.
>
> Across the five models that cover both, the median is 0.026 EJ (range 0 to 1.4) under current policies and 0.2 (0 to 0.95) under NDC pledges [1]. Three of the five models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- outlier: e3me gives 1.383 EJ/yr, over three times the next, 0.3403 EJ/yr; the reply does not name it

**g0505 How does nuclear power in the EU change?** (data | trend | nuclear power | EU | - | - | -)

> Models disagree on whether nuclear electricity generation in the EU rises or falls by 2050 under current policies.
>
> Across six models, the median goes from 2.9 to 3.1 EJ a year [1]. Three show a rise and two a fall; in 2050 they run from 1.4 (TIAM) to 6.8 EJ (GCAM). The low point comes earlier, around 2025.

- claim: low point in 2030
- zero-gap: the turning point in 2025 is made by the 0 that TIAM_Grantham 3.2 has there instead of a value

**g0515 When does nuclear power in the world peak?** (data | when | nuclear power | World | - | - | -)

> Global nuclear electricity generation does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2040 to 2050 [1]. In 2050 they give 13 to 40 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0522 When does nuclear power in China peak?** (data | when | nuclear power | China | - | - | -)

> Nuclear electricity generation in China does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 1.9 to 6.5 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0529 When does nuclear power in India peak?** (data | when | nuclear power | India | - | - | -)

> Nuclear electricity generation in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 15 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- outlier: ices gives 15.3 EJ/yr, over three times the next, 1.145 EJ/yr; the reply does not name it

**g0531 Compare nuclear power in India under current policies and NDC pledges in 2050** (data | compare | nuclear power | India | - | current policies, NDC pledges | 2050)

> Nuclear electricity generation in India in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the six models that cover both, the median is 0.73 EJ (range 0 to 15) under current policies and 0.73 (0 to 16) under NDC pledges [1].

- outlier: ices gives 15.3 EJ/yr, over three times the next, 1.145 EJ/yr; the reply does not name it

**g0536 When does nuclear power in the USA peak?** (data | when | nuclear power | USA | - | - | -)

> Nuclear electricity generation in the United States does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2005 to 2050 [1]. In 2050 they give 1.2 to 5.7 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0550 When does nuclear power in Brazil peak?** (data | when | nuclear power | Brazil | - | - | -)

> Nuclear electricity generation in Brazil does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 0.053 to 0.17 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2095, MUSE 2095)

**g0557 When does nuclear power in Japan peak?** (data | when | nuclear power | Japan | - | - | -)

> Nuclear electricity generation in Japan does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2005 to 2050 [1]. In 2050 they give 0.056 to 2.1 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0573 Compare coal power in the EU under current policies and NDC pledges in 2050** (data | compare | coal power | EU | - | current policies, NDC pledges | 2050)

> Electricity generation from coal in the EU in 2050 is about 7% lower under NDC pledges than under current policies.
>
> Across the five models that cover both, the median is 0.91 EJ (range 0.034 to 9) under current policies and 0.85 (0 to 7.1) under NDC pledges [1]. All five models give the higher figure under current policies. / Models differ from each other by more than that, so read the difference with care.

- outlier: muse gives 9.03 EJ/yr, over three times the next, 1.328 EJ/yr; the reply does not name it

**g0592 When does coal power in India peak?** (data | when | coal power | India | - | - | -)

> Electricity generation from coal in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 0.056 to 16 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0603 How does coal power in Germany change?** (data | trend | coal power | Germany | - | - | -)

> Electricity generation from coal in Germany falls by about 66% between 2020 and 2050 under current policies, according to E3ME.
>
> It is the only model that covers this, going from 0.55 to 0.19 EJ a year [1]. / Under NDC pledges the 2050 figure is lower, at 0.14 EJ.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0604 coal power in Germany in 2030** (data | value | coal power | Germany | - | - | 2030)

> Electricity generation from coal in Germany falls to about 0.32 EJ (88 TWh) by 2030 under current policies, according to E3ME.
>
> No other model covers this [1]. That is 43% lower than in 2020. / Under NDC pledges the 2030 figure is lower, at 0.29 EJ.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0605 coal power in Germany in 2050** (data | value | coal power | Germany | - | - | 2050)

> Electricity generation from coal in Germany falls to about 0.19 EJ (53 TWh) by 2050 under current policies, according to E3ME.
>
> No other model covers this [1]. That is 66% lower than in 2020. / Under NDC pledges the 2050 figure is lower, at 0.14 EJ.

- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-)

**g0620 When does coal power in Japan peak?** (data | when | coal power | Japan | - | - | -)

> Electricity generation from coal in Japan is highest at the start, in 2020, and lower from then on under current policies.
>
> That is the median of four models; one by one, their highest years run from 2010 to 2035 [1]. In 2050 they give 0 to 2.5 EJ. Results are published for set years, so the exact year can lie in between.

- note: 2030 is nearly the same: 1.274 EJ/yr, 1.236 EJ/yr

**g0622 Compare coal power in Japan under current policies and NDC pledges in 2050** (data | compare | coal power | Japan | - | current policies, NDC pledges | 2050)

> Electricity generation from coal in Japan in 2050 is about 28% lower under NDC pledges than under current policies.
>
> Across the four models that cover both, the median is 0.71 EJ (range 0 to 2.5) under current policies and 0.51 (0 to 2.4) under NDC pledges [1]. Three of the four models give the higher figure under current policies. / Models differ from each other by more than that, so read the difference with care.

- outlier: muse gives 2.471 EJ/yr, over three times the next, 0.7971 EJ/yr; the reply does not name it

**g0629 Compare coal power in Canada under current policies and NDC pledges in 2050** (data | compare | coal power | Canada | - | current policies, NDC pledges | 2050)

> Electricity generation from coal in Canada in 2050 is lower under NDC pledges than under current policies.
>
> Across the four models that cover both, the median is 0 EJ (range 0 to 0.088) under current policies and 0 (0 to 0.031) under NDC pledges [1]. One of the four models gives the higher figure under current policies. / Models differ from each other by more than that, so read the difference with care.

- outlier: e3me gives 0.088 EJ/yr, over three times the next, 0 EJ/yr; the reply does not name it

**g0631 How does electricity generation in the EU change?** (data | trend | electricity generation | EU | - | - | -)

> Electricity generation in the EU grows by about 40% between 2020 and 2050 under current policies, but models differ widely.
>
> Across six models, the median goes from 13 to 19 EJ a year [1]. Results for 2050 run from 15 (NEMESIS) to 78 EJ (ICES).

- rounding: headline 40%, the printed ends give 46%

**g0641 When does electricity generation in the world peak?** (data | when | electricity generation | World | - | - | -)

> Global electricity generation does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 99 to 291 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0648 When does electricity generation in China peak?** (data | when | electricity generation | China | - | - | -)

> Electricity generation in China does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2030 to 2050 [1]. In 2050 they give 23 to 50 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0655 When does electricity generation in India peak?** (data | when | electricity generation | India | - | - | -)

> Electricity generation in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2035 to 2050 [1]. In 2050 they give 0.18 to 29 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0662 When does electricity generation in the USA peak?** (data | when | electricity generation | USA | - | - | -)

> Electricity generation in the United States does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 14 to 28 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0666 How does electricity generation in Germany change?** (data | trend | electricity generation | Germany | - | - | -)

> Electricity generation in Germany grows about fivefold between 2020 and 2050 under current policies.
>
> E3ME goes from 2.4 to 3.1 EJ; ICES goes from 2.5 to 21 EJ [1]. / Under NDC pledges the picture is almost the same.

- two-models: headline gives the middle of two models that are far apart: E3ME ×1.30, ICES ×8.58

**g0676 When does electricity generation in Brazil peak?** (data | when | electricity generation | Brazil | - | - | -)

> Electricity generation in Brazil does not peak by 2050: it is still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give 2.7 to 5.1 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0690 When does electricity generation in Canada peak?** (data | when | electricity generation | Canada | - | - | -)

> Electricity generation in Canada does not peak by 2050: it is still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give 2.2 to 7.8 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0704 When does final energy demand in the world peak?** (data | when | final energy demand | World | - | - | -)

> Global final energy use does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2025 to 2050 [1]. In 2050 they give 441 to 601 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0718 When does final energy demand in India peak?** (data | when | final energy demand | India | - | - | -)

> Final energy use in India does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 44 to 72 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0728 Do models agree on final energy demand in the USA?** (data | agreement | final energy demand | USA | - | - | -)

> Under current policies, models differ on final energy use in the United States in 2050: from 54 to 69 EJ.
>
> In 2050, MUSE is lowest at 54 EJ and GCAM highest at 69 EJ [1]. The median of the six is 62 EJ. Most move the same way from 2020; MUSE goes the other way. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- claim: “most”: 1 up, 1 down of 6

**g0732 When does final energy demand in Germany peak?** (data | when | final energy demand | Germany | - | - | -)

> Final energy use in Germany is highest at the start, in 2015, and lower from then on under current policies.
>
> That is the median of E3ME and ICES; one by one, their highest years run from 2010 to 2015 [1]. In 2050 they give 7.6 to 8.3 EJ. Results are published for set years, so the exact year can lie in between.

- note: 2020 is nearly the same: 8.953 EJ/yr, 8.701 EJ/yr

**g0753 When does final energy demand in Canada peak?** (data | when | final energy demand | Canada | - | - | -)

> Final energy use in Canada does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2020 to 2050 [1]. In 2050 they give 8.1 to 12 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0763 Do models agree on primary energy in the EU?** (data | agreement | primary energy | EU | - | - | -)

> Under current policies, models differ on primary energy supply in the EU in 2050: from 53 to 88 EJ.
>
> In 2050, NEMESIS is lowest at 53 EJ and E3ME highest at 88 EJ, 1.7 times as much [1]. The median of the seven is 64 EJ. Most move the same way from 2020; E3ME and ICES go the other way. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- claim: “most”: 2 up, 3 down of 7

**g0767 When does primary energy in the world peak?** (data | when | primary energy | World | - | - | -)

> Global primary energy supply does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2045 to 2050 [1]. In 2050 they give 599 to 812 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0781 When does primary energy in India peak?** (data | when | primary energy | India | - | - | -)

> Primary energy supply in India does not peak by 2050: it is still rising under current policies.
>
> All six models put it in 2050 [1]. In 2050 they give 56 to 107 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0792 How does primary energy in Germany change?** (data | trend | primary energy | Germany | - | - | -)

> Primary energy supply in Germany falls by about 6% between 2020 and 2050 under current policies.
>
> E3ME goes from 13 to 11 EJ; ICES goes from 8.5 to 8.7 EJ [1]. / Under NDC pledges the picture is almost the same.

- rounding: headline 6%, the printed ends give 15%

**g0799 How does primary energy in Brazil change?** (data | trend | primary energy | Brazil | - | - | -)

> Primary energy supply in Brazil grows by about 20% between 2020 and 2050 under current policies.
>
> Across five models, the median goes from 12 to 15 EJ a year [1]. Results for 2050 run from 10 (ICES) to 23 EJ (E3ME). / Under NDC pledges the median is lower, at 13 EJ (range 9.8 to 18).

- rounding: headline 20%, the printed ends give 25%

**g0802 When does primary energy in Brazil peak?** (data | when | primary energy | Brazil | - | - | -)

> Primary energy supply in Brazil does not peak by 2050: it is still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give 10 to 23 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0816 When does primary energy in Canada peak?** (data | when | primary energy | Canada | - | - | -)

> Primary energy supply in Canada does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2020 to 2050 [1]. In 2050 they give 11 to 14 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0820 How does hydrogen production in the EU change?** (data | trend | hydrogen production | EU | - | - | -)

> Hydrogen production in the EU grows from almost nothing to 1.3 EJ by 2050 under current policies.
>
> That is the median of three models [1]. Results for 2050 run from 0.81 (TIAM) to 1.4 EJ (EU-TIMES).

- number: headline: says 1.3 EJ by 2050 under current poli, is 1.036 EJ/yr
- claim: headline: from almost nothing, is 0.1382 EJ/yr
- number: high: says 1.4 EJ, is 1.26 EJ/yr
- claim: EU-TIMES is not the one with 1.26 EJ/yr

**g0821 hydrogen production in the EU in 2030** (data | value | hydrogen production | EU | - | - | 2030)

> Hydrogen production in the EU grows to about 0.23 EJ by 2030 under current policies.
>
> That is the median of three models, which run from 0.18 (TIAM) to 0.45 EJ (GCAM) [1]. In 2025 the figure was 0.019 EJ.

- number: earlier figure: says 0.019 EJ, is 0.1354 EJ/yr

**g0822 hydrogen production in the EU in 2050** (data | value | hydrogen production | EU | - | - | 2050)

> Hydrogen production in the EU grows to about 1.3 EJ by 2050 under current policies.
>
> That is the median of three models, which run from 0.81 (TIAM) to 1.4 EJ (EU-TIMES) [1]. In 2025 the figure was 0.019 EJ.

- number: earlier figure: says 0.019 EJ, is 0.1354 EJ/yr

**g0830 When does hydrogen production in the world peak?** (data | when | hydrogen production | World | - | - | -)

> Global hydrogen production does not peak by 2050: it is still rising under current policies.
>
> All three models put it in 2050 [1]. In 2050 they give 0.68 to 3.3 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0837 When does hydrogen production in China peak?** (data | when | hydrogen production | China | - | - | -)

> Hydrogen production in China does not peak by 2050: it is still rising under current policies.
>
> All three models put it in 2050 [1]. In 2050 they give 0.21 to 0.38 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0844 When does hydrogen production in India peak?** (data | when | hydrogen production | India | - | - | -)

> Hydrogen production in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of three models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 0.061 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0851 When does hydrogen production in the USA peak?** (data | when | hydrogen production | USA | - | - | -)

> Hydrogen production in the United States does not peak by 2050: it is still rising under current policies.
>
> That is the median of three models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 0.13 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0855 How does hydrogen production in Germany change?** (data | trend | hydrogen production | Germany | - | - | -)

> Hydrogen production in Germany grows from almost nothing to 0.000015 EJ by 2050 in the “Where is the world headed, 2021” scenario, according to EU-TIMES.
>
> It is the only model that covers this, going from almost nothing to 0.000015 EJ a year [1]. / In the “Net zero with EU policies” scenario the 2050 figure is higher, at 0.27 EJ.

- number: headline: says 0.000015 EJ by 2050 in the “Where is t, is 0 EJ/yr
- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (-), OPEN-PROM (eu_china_baseline)
- number: end: says 0.000015 EJ a year, is 0 EJ/yr
- rounding: a number as good as zero is spelled out: 0.000015 EJ by 2050 in the “

**g0856 hydrogen production in Germany in 2030** (data | value | hydrogen production | Germany | - | - | 2030)

> Hydrogen production in Germany grows to about 0 EJ by 2030 in the “Where is the world headed, 2021” scenario, according to EU-TIMES.
>
> No other model covers this [1]. In 2020 the figure was 0 EJ. / In the “Net zero with EU policies” scenario the 2030 figure is higher, at 0.00095 EJ.

- claim: “grow”, but 0 EJ/yr in 2020 and 0 EJ/yr in 2030
- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (-), OPEN-PROM (eu_china_baseline)

**g0857 hydrogen production in Germany in 2050** (data | value | hydrogen production | Germany | - | - | 2050)

> Hydrogen production in Germany grows to about 0.000015 EJ by 2050 in the “Where is the world headed, 2021” scenario, according to EU-TIMES.
>
> No other model covers this [1]. In 2020 the figure was 0 EJ. / In the “Net zero with EU policies” scenario the 2050 figure is higher, at 0.27 EJ.

- number: median: says 0.000015 EJ, is 0 EJ/yr
- claim: “grow”, but 0 EJ/yr in 2020 and 0 EJ/yr in 2050
- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (-), OPEN-PROM (eu_china_baseline)
- rounding: a number as good as zero is spelled out: 0.000015 EJ by 2050 in the “

**g0858 When does hydrogen production in Germany peak?** (data | when | hydrogen production | Germany | - | - | -)

> Hydrogen production in Germany does not peak by 2050: it is still rising in the “Where is the world headed, 2021” scenario.
>
> This is what EU-TIMES gives [1]. In 2050 it gives 0.000015 EJ. Results are published for set years, so the exact year can lie in between.

- claim: “still rising”, but level from 2040 (0 EJ/yr) to 2050 (0 EJ/yr)
- number: end value: says 0.000015 EJ, is 0 EJ/yr
- rounding: a number as good as zero is spelled out: 0.000015 EJ

**g0859 Which model gives the highest hydrogen production in Germany in 2050?** (data | highest | hydrogen production | Germany | - | - | 2050)

> Hydrogen production in Germany in 2050 is highest in the “Net zero with EU policies” scenario, at 0.27 EJ.
>
> Next is the “Where is the world headed, 2021” scenario with 0.000015 EJ, 100% lower [1]. / All figures come from EU-TIMES.

- number: second: says 0.000015 EJ, is 0 EJ/yr
- rounding: a number as good as zero is spelled out: 0.000015 EJ

**g0860 Compare hydrogen production in Germany under current policies and NDC pledges in 2050** (data | compare | hydrogen production | Germany | - | current policies, NDC pledges | 2050)

> Hydrogen production in Germany grows from almost nothing to 0.000015 EJ by 2050 in the “Where is the world headed, 2021” scenario, according to EU-TIMES.
>
> This study has no “NDC pledges” scenario for this. / Only the where is the world headed, 2021 scenario has results here, so there is nothing to set it against. It is the only model that covers this, going from almost nothing to 0.000015 EJ a year [1].

- scenario: asked ndc, shown WWH21
- number: headline: says 0.000015 EJ by 2050 in the “Where is t, is 0 EJ/yr
- claim: “only one scenario has results”, but these do too: NZE_Bench_H, NZE_Bench_L, NZE_Bench_M, NZE_EUPol_Stand
- asked: one of the two things to compare is dropped, and the reason given is about scenarios
- only-in-study: other studies have it from OPEN-PROM (transience-germany-case), OPEN-PROM (-), OPEN-PROM (eu_china_baseline)
- number: end: says 0.000015 EJ a year, is 0 EJ/yr
- rounding: a number as good as zero is spelled out: 0.000015 EJ by 2050 in the “

**g0861 Do models agree on hydrogen production in Germany?** (data | agreement | hydrogen production | Germany | - | - | -)

> Only EU-TIMES covers hydrogen production in Germany here, so there is no second model to check it against.
>
> It gives 0.000015 EJ in 2050 [1]. One model shows what follows from one set of assumptions.

- number: its value: says 0.000015 EJ, is 0 EJ/yr
- rounding: a number as good as zero is spelled out: 0.000015 EJ in 2050 [1]

**g0862 How does hydrogen production in Brazil change?** (data | trend | hydrogen production | Brazil | - | - | -)

> Hydrogen production in Brazil grows from 0.0018 to 0.027 EJ between 2020 and 2050 under current policies.
>
> GCAM goes from 0.0035 to 0.052 EJ; MUSE goes from 0 to 0.002 EJ [1]. / Under NDC pledges the picture is almost the same.

- two-models: headline gives the middle of two models that are far apart: GCAM ×14.66, MUSE ×Infinity

**g0865 When does hydrogen production in Brazil peak?** (data | when | hydrogen production | Brazil | - | - | -)

> Hydrogen production in Brazil does not peak by 2050: it is still rising under current policies.
>
> That is the median of GCAM and MUSE; one by one, their highest years run from 2040 to 2050 [1]. In 2050 they give 0.002 to 0.052 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0872 When does hydrogen production in Japan peak?** (data | when | hydrogen production | Japan | - | - | -)

> Hydrogen production in Japan does not peak by 2050: it is still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 0.012 to 0.36 EJ. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2095, MUSE 2055)

**g0876 How does hydrogen production in Canada change?** (data | trend | hydrogen production | Canada | - | - | -)

> Models disagree on whether hydrogen production in Canada rises or falls by 2050 under current policies.
>
> Across three models, the median goes from 0.0025 to 0.003 EJ a year [1]. One shows a rise and one a fall; in 2050 they run from 0 (TIAM) to 0.031 EJ (GCAM). The high point comes earlier, around 2030. / Under NDC pledges the two give 0.003 to 0.036 EJ.

- claim: “the two”, but the lead has 3 models

**g0878 hydrogen production in Canada in 2050** (data | value | hydrogen production | Canada | - | - | 2050)

> Hydrogen production in Canada grows to about 0.003 EJ by 2050 under current policies.
>
> That is the median of three models, which run from 0 (TIAM) to 0.031 EJ (GCAM) [1]. The median is 18% higher than in 2020. / Under NDC pledges the two give 0.003 to 0.036 EJ.

- claim: “the two”, but the lead has 3 models

**g0883 How does carbon price in the EU change?** (data | trend | carbon price | EU | - | - | -)

> The carbon price in the EU rises from $5.6 to $120 per tonne between 2020 and 2050 under current policies, but models differ widely.
>
> That is the median of five models [1]. Results for 2050 run from $56 (GEMINI-E3) to $669 per tonne (ICES).

- unit-spelling: left out although in the same unit and scenario: TIAM (M$2010/tCO2)

**g0884 carbon price in the EU in 2030** (data | value | carbon price | EU | - | - | 2030)

> The carbon price in the EU rises to about $50 per tonne by 2030 under current policies.
>
> That is the median of five models, which run from $26 (GCAM) to $413 per tonne (ICES) [1]. The median is 8.9 times the 2020 level.

- unit-spelling: left out although in the same unit and scenario: TIAM (M$2010/tCO2)

**g0885 carbon price in the EU in 2050** (data | value | carbon price | EU | - | - | 2050)

> The carbon price in the EU rises to about $120 per tonne by 2050 under current policies.
>
> That is the median of five models, which run from $56 (GEMINI-E3) to $669 per tonne (ICES) [1]. In 2020 the figure was $5.6 per tonne.

- unit-spelling: left out although in the same unit and scenario: TIAM (M$2010/tCO2)

**g0886 When does carbon price in the EU peak?** (data | when | carbon price | EU | - | - | -)

> The carbon price in the EU does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2045 to 2050 [1]. In 2050 they give $56 to $669 per tonne. Results are published for set years, so the exact year can lie in between.

- unit-spelling: left out although in the same unit and scenario: TIAM (M$2010/tCO2)
- outlier: ICES-XPS 1.1 gives 668.6 US$2010/t CO2, over three times the next, 132 US$2010/t CO2; the reply does not name it

**g0887 Which model gives the highest carbon price in the EU in 2050?** (data | highest | carbon price | EU | - | - | 2050)

> ICES gives the highest carbon price in the EU in 2050: $669 per tonne under current policies.
>
> Next is MUSE with $132 per tonne; ICES is 5.1 times as high [1]. The other three are between $56 and $120 per tonne. That makes it an outlier: the median of all five is $120 per tonne.

- note: not ranked: TIAM_Grantham 3.2 655.5868904828026 M$2010/tCO2
- unit-spelling: left out although in the same unit and scenario: TIAM (M$2010/tCO2)

**g0888 Compare carbon price in the EU under current policies and NDC pledges in 2050** (data | compare | carbon price | EU | - | current policies, NDC pledges | 2050)

> The carbon price in the EU in 2050 is about 15% higher under NDC pledges than under current policies.
>
> Across the six models that cover both, the median is $61 per tonne (range $39 to $305) under current policies and $70 ($29 to $398) under NDC pledges [1]. Four of the six models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- outlier: tiam gives 305.5 US$2010/tCO2, over three times the next, 70.59 US$2010/tCO2; the reply does not name it

**g0889 Do models agree on carbon price in the EU?** (data | agreement | carbon price | EU | - | - | -)

> Under current policies, all five models show the carbon price in the EU rising by 2050, but they are far apart on how much.
>
> In 2050, GEMINI-E3 is lowest at $56 per tonne and ICES highest at $669 per tonne, 12 times as much [1]. The median of the five is $120 per tonne. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: TIAM (M$2010/tCO2)

**g0893 When does carbon price in the world peak?** (data | when | carbon price | World | - | - | -)

> The carbon price worldwide does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2040 to 2050 [1]. In 2050 they give $3 to $42 per tonne. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0899 carbon price in China in 2050** (data | value | carbon price | China | - | - | 2050)

> The carbon price in China rises to about $5.5 per tonne by 2050 under current policies.
>
> That is the median of six models, which run from $0.052 (ICES) to $63 per tonne (MUSE) [1]. In 2020 the figure was $0 per tonne. / Under NDC pledges the median is higher, at $11 per tonne (range $0 to $82).

- words: In 2020 the figure was $0 per tonne

**g0900 When does carbon price in China peak?** (data | when | carbon price | China | - | - | -)

> The carbon price in China does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2040 to 2050 [1]. In 2050 they give $0.052 to $63 per tonne. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- outlier: muse gives 63 US$2010/tCO2, over three times the next, 19.72 US$2010/tCO2; the reply does not name it

**g0902 Compare carbon price in China under current policies and NDC pledges in 2050** (data | compare | carbon price | China | - | current policies, NDC pledges | 2050)

> The carbon price in China in 2050 is 2.1 times as high under NDC pledges as under current policies.
>
> Across the six models that cover both, the median is $5.5 per tonne (range $0.052 to $63) under current policies and $11 ($0 to $82) under NDC pledges [1]. Five of the six models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- outlier: muse gives 63 US$2010/tCO2, over three times the next, 19.72 US$2010/tCO2; the reply does not name it

**g0904 How does carbon price in India change?** (data | trend | carbon price | India | - | - | -)

> The carbon price in India grows from almost nothing to $1.5 per tonne by 2050 under current policies, but models differ widely.
>
> That is the median of six models [1]. GCAM shows a fall instead, and results for 2050 run from $0.1 to $112 per tonne. / Under NDC pledges the median is higher, at $12 per tonne (range $1.6 to $112).

- outlier: muse gives 112 US$2010/tCO2, over three times the next, 2.071 US$2010/tCO2; the reply does not name it

**g0906 carbon price in India in 2050** (data | value | carbon price | India | - | - | 2050)

> The carbon price in India rises to about $1.5 per tonne by 2050 under current policies.
>
> That is the median of six models, which run from $0.1 (GEMINI-E3) to $112 per tonne (MUSE) [1]. In 2020 the figure was $0 per tonne. / Under NDC pledges the median is higher, at $12 per tonne (range $1.6 to $112).

- words: In 2020 the figure was $0 per tonne

**g0907 When does carbon price in India peak?** (data | when | carbon price | India | - | - | -)

> The carbon price in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2020 to 2050 [1]. In 2050 they give $0.1 to $112 per tonne. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- outlier: muse gives 112 US$2010/tCO2, over three times the next, 2.071 US$2010/tCO2; the reply does not name it

**g0909 Compare carbon price in India under current policies and NDC pledges in 2050** (data | compare | carbon price | India | - | current policies, NDC pledges | 2050)

> The carbon price in India in 2050 is 7.9 times as high under NDC pledges as under current policies.
>
> Across the six models that cover both, the median is $1.5 per tonne (range $0.1 to $112) under current policies and $12 ($1.6 to $112) under NDC pledges [1]. Three of the six models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- outlier: muse gives 112 US$2010/tCO2, over three times the next, 2.071 US$2010/tCO2; the reply does not name it

**g0913 carbon price in the USA in 2050** (data | value | carbon price | USA | - | - | 2050)

> The carbon price in the United States rises to about $9.9 per tonne by 2050 under current policies.
>
> That is the median of six models, which run from $0 (GEMINI-E3) to $38 per tonne (TIAM) [1]. In 2020 the figure was $0 per tonne. / Under NDC pledges the median is higher, at $57 per tonne (range $1.1 to $124).

- words: In 2020 the figure was $0 per tonne

**g0914 When does carbon price in the USA peak?** (data | when | carbon price | USA | - | - | -)

> The carbon price in the United States does not peak by 2050: it is still rising under current policies.
>
> That is the median of six models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give $0 to $38 per tonne. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0918 How does carbon price in Germany change?** (data | trend | carbon price | Germany | - | - | -)

> The carbon price in Germany rises about fourfold between 2020 and 2050 under current policies.
>
> E3ME goes from $22 to $44 per tonne; ICES goes from $5 to $64 per tonne [1]. / Under NDC pledges the two give $29 to $44 per tonne.

- two-models: headline gives the middle of two models that are far apart: E3ME ×1.98, ICES ×12.76

**g0927 carbon price in Brazil in 2050** (data | value | carbon price | Brazil | - | - | 2050)

> The carbon price in Brazil rises to about $3.2 per tonne by 2050 under current policies.
>
> That is the median of five models, which run from $1.4 (E3ME) to $74 per tonne (MUSE) [1]. In 2020 the figure was $0 per tonne. / Under NDC pledges the median is higher, at $22 per tonne (range $1.5 to $172).

- words: In 2020 the figure was $0 per tonne

**g0928 When does carbon price in Brazil peak?** (data | when | carbon price | Brazil | - | - | -)

> The carbon price in Brazil does not peak by 2050: it is still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give $1.4 to $74 per tonne. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0934 carbon price in Japan in 2050** (data | value | carbon price | Japan | - | - | 2050)

> The carbon price in Japan rises to about $21 per tonne by 2050 under current policies.
>
> That is the median of five models, which run from $0.67 (ICES) to $53 per tonne (TIAM) [1]. In 2020 the figure was $0 per tonne. / Under NDC pledges the median is higher, at $53 per tonne (range $1.3 to $1,090).

- words: In 2020 the figure was $0 per tonne

**g0935 When does carbon price in Japan peak?** (data | when | carbon price | Japan | - | - | -)

> The carbon price in Japan does not peak by 2050: it is still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give $0.67 to $53 per tonne. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0941 carbon price in Canada in 2050** (data | value | carbon price | Canada | - | - | 2050)

> The carbon price in Canada rises to about $1.3 per tonne by 2050 under current policies.
>
> That is the median of five models, which run from $0 (TIAM) to $54 per tonne (GCAM) [1]. In 2020 the figure was $0 per tonne. / Under NDC pledges the median is higher, at $90 per tonne (range $1.1 to $458).

- words: In 2020 the figure was $0 per tonne

**g0942 When does carbon price in Canada peak?** (data | when | carbon price | Canada | - | - | -)

> The carbon price in Canada does not peak by 2050: it is still rising under current policies.
>
> That is the median of five models; one by one, their highest years run from 2005 to 2050 [1]. In 2050 they give $0 to $54 per tonne. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- outlier: gcam gives 53.81 US$2010/tCO2, over three times the next, 3 US$2010/tCO2; the reply does not name it

**g0944 Compare carbon price in Canada under current policies and NDC pledges in 2050** (data | compare | carbon price | Canada | - | current policies, NDC pledges | 2050)

> The carbon price in Canada in 2050 is higher under NDC pledges than under current policies.
>
> Across the five models that cover both, the median is $1.3 per tonne (range $0 to $54) under current policies and $90 ($1.1 to $458) under NDC pledges [1]. Four of the five models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- outlier: gcam gives 53.81 US$2010/tCO2, over three times the next, 3 US$2010/tCO2; the reply does not name it

**g0947 CO2 captured with CCS in the EU in 2030** (data | value | CO2 captured with CCS | EU | - | - | 2030)

> CO2 captured with CCS in the EU rises to about 0.000039 million tonnes by 2030 under current policies.
>
> That is the median of six models, which run from 0 (GEMINI-E3) to 30 million tonnes (MUSE) [1]. In 2020 the figure was 0 million tonnes.

- number: median: says 0.000039 million tonnes, is 0 Mt CO2/yr
- claim: “rise”, but 0 Mt CO2/yr in 2020 and 0 Mt CO2/yr in 2030
- rounding: a number as good as zero is spelled out: 0.000039 million tonnes by 2
- words: In 2020 the figure was 0 million tonnes

**g0948 CO2 captured with CCS in the EU in 2050** (data | value | CO2 captured with CCS | EU | - | - | 2050)

> CO2 captured with CCS in the EU rises to about 324 million tonnes by 2050 under current policies.
>
> That is the median of six models, which run from 0 (GEMINI-E3) to 871 million tonnes (GCAM) [1]. In 2020 the figure was 0 million tonnes.

- words: In 2020 the figure was 0 million tonnes

**g0956 When does CO2 captured with CCS in the world peak?** (data | when | CO2 captured with CCS | World | - | - | -)

> CO2 captured with CCS worldwide does not peak by 2050: it is still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 2.6 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0961 CO2 captured with CCS in China in 2030** (data | value | CO2 captured with CCS | China | - | - | 2030)

> CO2 captured with CCS in China rises to about 0.34 million tonnes by 2030 under current policies.
>
> That is the median of four models, which run from 0 (GEMINI-E3) to 0.074 billion tonnes (MUSE) [1]. In 2020 the figure was 0 billion tonnes. / Under NDC pledges the picture is almost the same.

- words: In 2020 the figure was 0 billion tonnes

**g0962 CO2 captured with CCS in China in 2050** (data | value | CO2 captured with CCS | China | - | - | 2050)

> CO2 captured with CCS in China rises to about 0.28 billion tonnes by 2050 under current policies.
>
> That is the median of four models, which run from 0 (GEMINI-E3) to 1.2 billion tonnes (MUSE) [1]. In 2020 the figure was 0 billion tonnes. / Under NDC pledges the picture is almost the same.

- words: In 2020 the figure was 0 billion tonnes

**g0963 When does CO2 captured with CCS in China peak?** (data | when | CO2 captured with CCS | China | - | - | -)

> CO2 captured with CCS in China does not peak by 2050: it is still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 1.2 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0968 CO2 captured with CCS in India in 2030** (data | value | CO2 captured with CCS | India | - | - | 2030)

> CO2 captured with CCS in India rises to about 0.45 million tonnes by 2030 under current policies.
>
> That is the median of four models, which run from 0 (GEMINI-E3) to 53 million tonnes (MUSE) [1]. In 2020 the figure was 0 million tonnes. / Under NDC pledges the picture is almost the same.

- words: In 2020 the figure was 0 million tonnes

**g0969 CO2 captured with CCS in India in 2050** (data | value | CO2 captured with CCS | India | - | - | 2050)

> CO2 captured with CCS in India rises to about 104 million tonnes by 2050 under current policies.
>
> That is the median of four models, which run from 0 (GEMINI-E3) to 639 million tonnes (MUSE) [1]. In 2020 the figure was 0 million tonnes. / Under NDC pledges the picture is almost the same.

- words: In 2020 the figure was 0 million tonnes

**g0970 When does CO2 captured with CCS in India peak?** (data | when | CO2 captured with CCS | India | - | - | -)

> CO2 captured with CCS in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 639 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2070, MUSE 2075, TIAM 2060)
- outlier: muse gives 638.7 Mt CO2/yr, over three times the next, 166.4 Mt CO2/yr; the reply does not name it

**g0972 Compare CO2 captured with CCS in India under current policies and NDC pledges in 2050** (data | compare | CO2 captured with CCS | India | - | current policies, NDC pledges | 2050)

> CO2 captured with CCS in India in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is 104 million tonnes (range 0 to 639) under current policies and 101 (0 to 640) under NDC pledges [1].

- outlier: muse gives 638.7 Mt CO2/yr, over three times the next, 166.4 Mt CO2/yr; the reply does not name it

**g0974 How does CO2 captured with CCS in the USA change?** (data | trend | CO2 captured with CCS | USA | - | - | -)

> CO2 captured with CCS in the United States grows from almost nothing to 0.038 billion tonnes by 2050 under current policies, but models differ widely.
>
> That is the median of four models [1]. MUSE shows a fall instead, and results for 2050 run from 0 to 0.35 billion tonnes. / Under NDC pledges the median is higher, at 0.28 billion tonnes (range 0.06 to 1.7).

- outlier: gcam gives 350.4 Mt CO2/yr, over three times the next, 76.76 Mt CO2/yr; the reply does not name it

**g0977 When does CO2 captured with CCS in the USA peak?** (data | when | CO2 captured with CCS | USA | - | - | -)

> CO2 captured with CCS in the United States does not peak by 2050: it is still rising under current policies.
>
> That is the median of four models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 0.35 billion tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- outlier: gcam gives 350.4 Mt CO2/yr, over three times the next, 76.76 Mt CO2/yr; the reply does not name it

**g0979 Compare CO2 captured with CCS in the USA under current policies and NDC pledges in 2050** (data | compare | CO2 captured with CCS | USA | - | current policies, NDC pledges | 2050)

> CO2 captured with CCS in the United States in 2050 is 7.2 times as high under NDC pledges as under current policies.
>
> Across the four models that cover both, the median is 0.038 billion tonnes (range 0 to 0.35) under current policies and 0.28 (0.06 to 1.7) under NDC pledges [1]. Three of the four models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- outlier: gcam gives 350.4 Mt CO2/yr, over three times the next, 76.76 Mt CO2/yr; the reply does not name it

**g0980 Do models agree on CO2 captured with CCS in the USA?** (data | agreement | CO2 captured with CCS | USA | - | - | -)

> Under current policies, models are far apart on CO2 captured with CCS in the United States in 2050: from 0 to 0.35 billion tonnes.
>
> In 2050, MUSE is lowest at 0 billion tonnes and GCAM highest at 0.35 billion tonnes [1]. The median of the four is 0.038 billion tonnes. Most move the same way from 2020; MUSE goes the other way. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- claim: “most”: 2 up, 1 down of 4

**g0981 How does CO2 captured with CCS in Germany change?** (data | trend | CO2 captured with CCS | Germany | - | - | -)

> CO2 captured with CCS in Germany falls by about 16% between 2020 and 2050 in the “Where is the world headed, 2021” scenario.
>
> EU-TIMES goes from 0 to 0 million tonnes; NEMESIS goes from 0.0000029 to 0.0000024 million tonnes [1]. / In the “Net zero with EU policies” scenario the two give 0 to 68 million tonnes.

- number: headline: says 16%, is NaN% (0 Mt CO2/yr to 0 Mt CO2/yr)
- sign: headline: fall, is 0 Mt CO2/yr to 0 Mt CO2/yr
- number: NEMESIS start: says 0.0000029 million tonnes, is 0 Mt CO2/yr
- number: NEMESIS end: says 0.0000024 million tonnes, is 0 Mt CO2/yr
- rounding: “from 0 to 0 ”
- rounding: a number as good as zero is spelled out: 0.0000029 to 0

**g0982 CO2 captured with CCS in Germany in 2030** (data | value | CO2 captured with CCS | Germany | - | - | 2030)

> CO2 captured with CCS in Germany is between 0 and 0.0000026 million tonnes in 2030 in the “Where is the world headed, 2021” scenario.
>
> NEMESIS gives the higher figure and EU-TIMES the lower [1]. / In the “Net zero with EU policies” scenario the picture is almost the same.

- number: high: says 0.0000026 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.0000026 million tonnes in 2

**g0983 CO2 captured with CCS in Germany in 2050** (data | value | CO2 captured with CCS | Germany | - | - | 2050)

> CO2 captured with CCS in Germany is between 0 and 0.0000024 million tonnes in 2050 in the “Where is the world headed, 2021” scenario.
>
> NEMESIS gives the higher figure and EU-TIMES the lower [1]. / In the “Net zero with EU policies” scenario the two give 0 to 68 million tonnes.

- number: high: says 0.0000024 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.0000024 million tonnes in 2

**g0984 When does CO2 captured with CCS in Germany peak?** (data | when | CO2 captured with CCS | Germany | - | - | -)

> CO2 captured with CCS in Germany peaks around 2020, at about 0.0000014 million tonnes in the “Where is the world headed, 2021” scenario.
>
> That is the median of EU-TIMES and NEMESIS; one by one, their highest years run from 2010 to 2020 [1]. In 2050 they give 0 to 0.0000024 million tonnes. Results are published for set years, so the exact year can lie in between.

- claim: extreme is in 2010, 0 Mt CO2/yr
- number: peak: says 0.0000014 million tonnes in the “Where , is 0 Mt CO2/yr
- number: peak years 2010,2010
- number: high: says 0.0000024 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.0000014 million tonnes in t

**g0985 Which model gives the highest CO2 captured with CCS in Germany in 2050?** (data | highest | CO2 captured with CCS | Germany | - | - | 2050)

> NEMESIS gives the most CO2 captured with CCS in Germany in 2050: 0.0000024 million tonnes in the “Where is the world headed, 2021” scenario.
>
> Next is EU-TIMES with 0 million tonnes; NEMESIS is 0.0000024 million tonnes above that [1]. / It is also the highest in the “Net zero with EU policies” scenario.

- claim: highest is E4SMA-EU-TIMES 1.0 with 0 Mt CO2/yr, not NEMESIS
- number: first: says 0.0000024 million tonnes in the “Where , is 0 Mt CO2/yr
- claim: second is NEMESIS 5.1, not EU-TIMES
- claim: first is E4SMA-EU-TIMES 1.0, not NEMESIS
- number: gap: says 0.0000024 million tonnes, is 0 Mt CO2/yr
- claim: E4SMA-EU-TIMES 1.0 is not
- rounding: a number as good as zero is spelled out: 0.0000024 million tonnes in t

**g0986 Compare CO2 captured with CCS in Germany under current policies and NDC pledges in 2050** (data | compare | CO2 captured with CCS | Germany | - | current policies, NDC pledges | 2050)

> The two scenarios put CO2 captured with CCS in Germany in 2050 at 0.0000012 and 34 million tonnes.
>
> This study has no “NDC pledges” scenario for this. / Across the two models that cover both, the midpoint is 0.0000012 million tonnes (range 0 to 0.0000024) in the “Where is the world headed, 2021” scenario and 34 (0 to 68) in the “Net zero with EU policies” scenario [1]. Both models give the higher figure in the “Net zero with EU policies” scenario.

- scenario: asked ndc, shown WWH21, NZE_EUPol_Stand
- number: first scenario: says 0.0000012 million tonnes., is 0 Mt CO2/yr
- number: first median: says 0.0000012 million tonnes, is 0 Mt CO2/yr
- number: first high: says 0.0000024 million tonnes, is 0 Mt CO2/yr
- count: 1 of 2 give the higher figure
- rounding: a number as good as zero is spelled out: 0.0000012 and 34 million tonn

**g0987 Do models agree on CO2 captured with CCS in Germany?** (data | agreement | CO2 captured with CCS | Germany | - | - | -)

> Models are far apart on CO2 captured with CCS in Germany in 2050: from 0 to 0.0000024 million tonnes.
>
> In 2050, EU-TIMES is lowest at 0 million tonnes and NEMESIS highest at 0.0000024 million tonnes [1]. EU-TIMES shows hardly any change from 2020. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- number: high: says 0.0000024 million tonnes., is 0 Mt CO2/yr
- number: highest: says 0.0000024 million tonnes, is 0 Mt CO2/yr
- rounding: a number as good as zero is spelled out: 0.0000024 million tonnes

**g0990 CO2 captured with CCS in Brazil in 2050** (data | value | CO2 captured with CCS | Brazil | - | - | 2050)

> CO2 captured with CCS in Brazil rises to about 44 million tonnes by 2050 under current policies.
>
> That is the median of three models, which run from 0 (GEMINI-E3) to 159 million tonnes (MUSE) [1]. In 2020 the figure was 0 million tonnes. / Under NDC pledges the median is lower, at 42 million tonnes (range 0 to 219).

- words: In 2020 the figure was 0 million tonnes

**g0991 When does CO2 captured with CCS in Brazil peak?** (data | when | CO2 captured with CCS | Brazil | - | - | -)

> CO2 captured with CCS in Brazil does not peak by 2050: it is still rising under current policies.
>
> That is the median of three models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 159 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g0996 CO2 captured with CCS in Japan in 2030** (data | value | CO2 captured with CCS | Japan | - | - | 2030)

> CO2 captured with CCS in Japan rises to about 0.46 million tonnes by 2030 under current policies.
>
> That is the median of three models, which run from 0 (GCAM) to 1.7 million tonnes (TIAM) [1]. In 2020 the figure was 0 million tonnes. / Under NDC pledges the median is higher, at 25 million tonnes (range 2.1 to 111).

- words: In 2020 the figure was 0 million tonnes

**g0997 CO2 captured with CCS in Japan in 2050** (data | value | CO2 captured with CCS | Japan | - | - | 2050)

> CO2 captured with CCS in Japan rises to about 28 million tonnes by 2050 under current policies.
>
> That is the median of three models, which run from 2.9 (MUSE) to 54 million tonnes (GCAM) [1]. In 2020 the figure was 0 million tonnes. / Under NDC pledges the median is higher, at 143 million tonnes (range 48 to 297).

- words: In 2020 the figure was 0 million tonnes

**g0998 When does CO2 captured with CCS in Japan peak?** (data | when | CO2 captured with CCS | Japan | - | - | -)

> CO2 captured with CCS in Japan does not peak by 2050: it is still rising under current policies.
>
> All three models put it in 2050 [1]. In 2050 they give 2.9 to 54 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1003 CO2 captured with CCS in Canada in 2030** (data | value | CO2 captured with CCS | Canada | - | - | 2030)

> CO2 captured with CCS in Canada rises to about 1.4 million tonnes by 2030 under current policies.
>
> That is the median of three models, which run from 0 (MUSE) to 20 million tonnes (GCAM) [1]. In 2020 the figure was 0 million tonnes. / Under NDC pledges the median is higher, at 42 million tonnes (range 7.8 to 47).

- words: In 2020 the figure was 0 million tonnes

**g1004 CO2 captured with CCS in Canada in 2050** (data | value | CO2 captured with CCS | Canada | - | - | 2050)

> CO2 captured with CCS in Canada rises to about 30 million tonnes by 2050 under current policies.
>
> That is the median of three models, which run from 0 (MUSE) to 65 million tonnes (GCAM) [1]. In 2020 the figure was 0 million tonnes. / Under NDC pledges the median is higher, at 134 million tonnes (range 113 to 174).

- words: In 2020 the figure was 0 million tonnes

**g1005 When does CO2 captured with CCS in Canada peak?** (data | when | CO2 captured with CCS | Canada | - | - | -)

> CO2 captured with CCS in Canada does not peak by 2050: it is still rising under current policies.
>
> That is the median of three models; one by one, their highest years run from 2015 to 2050 [1]. In 2050 they give 0 to 65 million tonnes. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1009 How does GDP in the EU change?** (data | trend | GDP | EU | - | - | -)

> GDP at purchasing power parity in the EU grows by about 51% between 2020 and 2050 under current policies.
>
> Across five models, the median goes from $20 to $30 trillion [1]. Results for 2050 run from $24 (ICES) to $39 trillion (NEMESIS).

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1010 GDP in the EU in 2030** (data | value | GDP | EU | - | - | 2030)

> GDP at purchasing power parity in the EU rises to about $23 trillion by 2030 under current policies.
>
> That is the median of five models, which run from $21 (ICES) to $30 trillion (NEMESIS) [1]. The median is 14% higher than in 2020.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1011 GDP in the EU in 2050** (data | value | GDP | EU | - | - | 2050)

> GDP at purchasing power parity in the EU rises to about $30 trillion by 2050 under current policies.
>
> That is the median of five models, which run from $24 (ICES) to $39 trillion (NEMESIS) [1]. The median is 51% higher than in 2020.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1012 When does GDP in the EU peak?** (data | when | GDP | EU | - | - | -)

> GDP at purchasing power parity in the EU does not peak by 2050: it is still rising under current policies.
>
> All five models put it in 2050 [1]. In 2050 they give $24 to $39 trillion. Results are published for set years, so the exact year can lie in between.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1013 Which model gives the highest GDP in the EU in 2050?** (data | highest | GDP | EU | - | - | 2050)

> NEMESIS gives the highest GDP at purchasing power parity in the EU in 2050: $39 trillion under current policies.
>
> Next is TIAM with $32 trillion; NEMESIS is 23% higher [1]. The other three are between $24 and $30 trillion.

- note: not ranked: GCAM-PR 5.3 29848.8209546787 billion US$2010/yr OR local currency; GEMINI-E3 7.0 29148.148 billion US$2010/yr OR local currency
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1014 Compare GDP in the EU under current policies and NDC pledges in 2050** (data | compare | GDP | EU | - | current policies, NDC pledges | 2050)

> GDP at purchasing power parity in the EU in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is $29.8 trillion (range $28 to $32) under current policies and $30.3 ($29 to $32) under NDC pledges [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1015 Do models agree on GDP in the EU?** (data | agreement | GDP | EU | - | - | -)

> Under current policies, all five models show GDP at purchasing power parity in the EU rising by 2050, but they differ on how much.
>
> In 2050, ICES is lowest at $24 trillion and NEMESIS highest at $39 trillion, 1.6 times as much [1]. The median of the five is $30 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1016 How does GDP in the world change?** (data | trend | GDP | World | - | - | -)

> Global GDP at purchasing power parity more than doubles between 2020 and 2050 under current policies.
>
> Across four models, the median goes from $124 to $287 trillion [1]. Results for 2050 run from $282 (ICES) to $292 trillion (E3ME). / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1017 GDP in the world in 2030** (data | value | GDP | World | - | - | 2030)

> Global GDP at purchasing power parity rises to about $172 trillion by 2030 under current policies.
>
> That is the median of four models, which all land close to it, from $170.3 to $174.8 trillion [1]. The median is 38% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1018 GDP in the world in 2050** (data | value | GDP | World | - | - | 2050)

> Global GDP at purchasing power parity rises to about $287 trillion by 2050 under current policies.
>
> That is the median of four models, which run from $282 (ICES) to $292 trillion (E3ME) [1]. The median is 2.3 times the 2020 level. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1019 When does GDP in the world peak?** (data | when | GDP | World | - | - | -)

> Global GDP at purchasing power parity does not peak by 2050: it is still rising under current policies.
>
> All four models put it in 2050 [1]. In 2050 they give $282 to $292 trillion. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1020 Which model gives the highest GDP in the world in 2050?** (data | highest | GDP | World | - | - | 2050)

> E3ME gives the highest global GDP at purchasing power parity in 2050: $292 trillion under current policies.
>
> Next is TIAM with $287 trillion; the two are practically level [1]. The other two are between $282 and $286 trillion. / It is also the highest under NDC pledges.

- note: not ranked: gcam 286521.03 billion US$2010/yr OR local currency; gemini_e3 296277.03 billion US$2010/yr OR local currency
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1021 Compare GDP in the world under current policies and NDC pledges in 2050** (data | compare | GDP | World | - | current policies, NDC pledges | 2050)

> Global GDP at purchasing power parity in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is $287 trillion (range $282 to $292) under current policies and $287 ($283 to $305) under NDC pledges [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1022 Do models agree on GDP in the world?** (data | agreement | GDP | World | - | - | -)

> Under current policies, models agree closely on global GDP at purchasing power parity in 2050: their results lie within 4% of each other.
>
> In 2050, ICES is lowest at $282 trillion and E3ME highest at $292 trillion [1]. The median of the four is $287 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1023 How does GDP in China change?** (data | trend | GDP | China | - | - | -)

> GDP at purchasing power parity in China more than doubles between 2020 and 2050 under current policies.
>
> Across four models, the median goes from $26 to $57 trillion [1]. Results for 2050 run from $50 (ICES) to $57 trillion (TIAM). / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1024 GDP in China in 2030** (data | value | GDP | China | - | - | 2030)

> GDP at purchasing power parity in China rises to about $38 trillion by 2030 under current policies.
>
> That is the median of four models, which run from $34 (ICES) to $39 trillion (MUSE) [1]. The median is 48% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1025 GDP in China in 2050** (data | value | GDP | China | - | - | 2050)

> GDP at purchasing power parity in China rises to about $57 trillion by 2050 under current policies.
>
> That is the median of four models, which run from $50 (ICES) to $57 trillion (TIAM) [1]. The median is 2.2 times the 2020 level. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1026 When does GDP in China peak?** (data | when | GDP | China | - | - | -)

> GDP at purchasing power parity in China does not peak by 2050: it is still rising under current policies.
>
> All four models put it in 2050 [1]. In 2050 they give $50 to $57 trillion. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1027 Which model gives the highest GDP in China in 2050?** (data | highest | GDP | China | - | - | 2050)

> TIAM and MUSE share the highest GDP at purchasing power parity in China in 2050: $57 trillion under current policies.
>
> Their results for 2050 are practically the same [1]. The other two are between $50 and $57 trillion. / Under NDC pledges it is E3ME instead, with $59 trillion.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1028 Compare GDP in China under current policies and NDC pledges in 2050** (data | compare | GDP | China | - | current policies, NDC pledges | 2050)

> GDP at purchasing power parity in China in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is $56.8 trillion (range $50 to $57) under current policies and $57.1 ($50 to $59) under NDC pledges [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1029 Do models agree on GDP in China?** (data | agreement | GDP | China | - | - | -)

> Under current policies, models agree closely on GDP at purchasing power parity in China in 2050: their results lie within 13% of each other.
>
> In 2050, ICES is lowest at $50 trillion and TIAM highest at $57 trillion [1]. The median of the four is $57 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1030 How does GDP in India change?** (data | trend | GDP | India | - | - | -)

> GDP at purchasing power parity in India grows about fourfold between 2020 and 2050 under current policies.
>
> Across four models, the median goes from $11 to $42 trillion [1]. Results for 2050 run from $41 (TIAM) to $49 trillion (ICES). / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1031 GDP in India in 2030** (data | value | GDP | India | - | - | 2030)

> GDP at purchasing power parity in India rises to about $19 trillion by 2030 under current policies.
>
> That is the median of four models, which run from $18 (TIAM) to $22 trillion (ICES) [1]. The median is 78% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1032 GDP in India in 2050** (data | value | GDP | India | - | - | 2050)

> GDP at purchasing power parity in India rises to about $42 trillion by 2050 under current policies.
>
> That is the median of four models, which run from $41 (TIAM) to $49 trillion (ICES) [1]. The median is 4 times the 2020 level. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1033 When does GDP in India peak?** (data | when | GDP | India | - | - | -)

> GDP at purchasing power parity in India does not peak by 2050: it is still rising under current policies.
>
> All four models put it in 2050 [1]. In 2050 they give $41 to $49 trillion. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1034 Which model gives the highest GDP in India in 2050?** (data | highest | GDP | India | - | - | 2050)

> ICES gives the highest GDP at purchasing power parity in India in 2050: $49 trillion under current policies.
>
> Next is E3ME with $43 trillion; ICES is 13% higher [1]. The other two are at about $41 trillion. / It is also the highest under NDC pledges.

- note: not ranked: gcam 40917.805 billion US$2010/yr OR local currency; gemini_e3 41396.71 billion US$2010/yr OR local currency
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1035 Compare GDP in India under current policies and NDC pledges in 2050** (data | compare | GDP | India | - | current policies, NDC pledges | 2050)

> GDP at purchasing power parity in India in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is $42 trillion (range $41 to $49) under current policies and $43 ($41 to $50) under NDC pledges [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1036 Do models agree on GDP in India?** (data | agreement | GDP | India | - | - | -)

> Under current policies, all four models show GDP at purchasing power parity in India rising by 2050, but they differ on how much.
>
> In 2050, TIAM is lowest at $41 trillion and ICES highest at $49 trillion [1]. The median of the four is $42 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1037 How does GDP in the USA change?** (data | trend | GDP | USA | - | - | -)

> GDP at purchasing power parity in the United States grows by about 57% between 2020 and 2050 under current policies.
>
> Across four models, the median goes from $19 to $29 trillion [1]. They land close together in 2050, from $29.2 to $29.7 trillion. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1038 GDP in the USA in 2030** (data | value | GDP | USA | - | - | 2030)

> GDP at purchasing power parity in the United States rises to about $22 trillion by 2030 under current policies.
>
> That is the median of four models, which all land close to it, from $22.1 to $22.2 trillion [1]. The median is 19% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1039 GDP in the USA in 2050** (data | value | GDP | USA | - | - | 2050)

> GDP at purchasing power parity in the United States rises to about $29 trillion by 2050 under current policies.
>
> That is the median of four models, which all land close to it, from $29.2 to $29.7 trillion [1]. The median is 57% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1040 When does GDP in the USA peak?** (data | when | GDP | USA | - | - | -)

> GDP at purchasing power parity in the United States does not peak by 2050: it is still rising under current policies.
>
> All four models put it in 2050 [1]. In 2050 they give $29 to $30 trillion. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1041 Which model gives the highest GDP in the USA in 2050?** (data | highest | GDP | USA | - | - | 2050)

> E3ME gives the highest GDP at purchasing power parity in the United States in 2050: $30 trillion under current policies.
>
> Next is MUSE with $29 trillion; the two are practically level [1]. The other two are at about $29 trillion. / It is also the highest under NDC pledges.

- note: not ranked: gcam 29390.518 billion US$2010/yr OR local currency; gemini_e3 29262.07 billion US$2010/yr OR local currency
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1042 Compare GDP in the USA under current policies and NDC pledges in 2050** (data | compare | GDP | USA | - | current policies, NDC pledges | 2050)

> GDP at purchasing power parity in the United States in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is $29.3 trillion (range $29 to $30) under current policies and $29.4 ($29 to $30) under NDC pledges [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1043 Do models agree on GDP in the USA?** (data | agreement | GDP | USA | - | - | -)

> Models agree closely on GDP at purchasing power parity in the United States in 2050: their results lie within 2% of each other.
>
> In 2050, ICES is lowest at $29 trillion and E3ME highest at $30 trillion [1]. The median of the four is $29 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1044 How does GDP in Germany change?** (data | trend | GDP | Germany | - | - | -)

> GDP at purchasing power parity in Germany grows by about 26% between 2020 and 2050 under current policies.
>
> E3ME goes from $3.8 to $5.4 trillion; ICES goes from $3.9 to $4.2 trillion [1]. / Under NDC pledges the picture is almost the same.

- rounding: headline 26%, the printed ends give 42%

**g1051 How does GDP in Brazil change?** (data | trend | GDP | Brazil | - | - | -)

> GDP at purchasing power parity in Brazil grows by about 84% between 2020 and 2050 under current policies.
>
> Across three models, the median goes from $2.9 to $5.4 trillion [1]. Results for 2050 run from $5.4 (ICES) to $6.1 trillion (MUSE). / Under NDC pledges the median is higher, at $6.1 trillion (range $5.4 to $6.1).

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1052 GDP in Brazil in 2030** (data | value | GDP | Brazil | - | - | 2030)

> GDP at purchasing power parity in Brazil rises to about $3.7 trillion by 2030 under current policies.
>
> That is the median of three models, which run from $3.6 (ICES) to $4 trillion (MUSE) [1]. The median is 27% higher than in 2020. / Under NDC pledges the median is higher, at $3.9 trillion (range $3.6 to $4).

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1053 GDP in Brazil in 2050** (data | value | GDP | Brazil | - | - | 2050)

> GDP at purchasing power parity in Brazil rises to about $5.4 trillion by 2050 under current policies.
>
> That is the median of three models, which run from $5.4 (ICES) to $6.1 trillion (MUSE) [1]. The median is 84% higher than in 2020. / Under NDC pledges the median is higher, at $6.1 trillion (range $5.4 to $6.1).

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1054 When does GDP in Brazil peak?** (data | when | GDP | Brazil | - | - | -)

> GDP at purchasing power parity in Brazil does not peak by 2050: it is still rising under current policies.
>
> All three models put it in 2050 [1]. In 2050 they give $5.4 to $6.1 trillion. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1055 Which model gives the highest GDP in Brazil in 2050?** (data | highest | GDP | Brazil | - | - | 2050)

> MUSE gives the highest GDP at purchasing power parity in Brazil in 2050: $6.1 trillion under current policies.
>
> Next is E3ME with $5.4 trillion; MUSE is 13% higher [1]. ICES is at $5.4 trillion. / It is also the highest under NDC pledges.

- note: not ranked: gcam 6040.9136 billion US$2010/yr OR local currency; gemini_e3 6134.376 billion US$2010/yr OR local currency
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1056 Compare GDP in Brazil under current policies and NDC pledges in 2050** (data | compare | GDP | Brazil | - | current policies, NDC pledges | 2050)

> GDP at purchasing power parity in Brazil in 2050 is about 13% higher under NDC pledges than under current policies.
>
> Across the three models that cover both, the median is $5.4 trillion (range $5.4 to $6.1) under current policies and $6.1 ($5.4 to $6.1) under NDC pledges [1]. Two of the three models give the higher figure under NDC pledges. / Models differ from each other by more than that, so read the difference with care.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1057 Do models agree on GDP in Brazil?** (data | agreement | GDP | Brazil | - | - | -)

> Under current policies, models agree closely on GDP at purchasing power parity in Brazil in 2050: their results lie within 14% of each other.
>
> In 2050, ICES is lowest at $5.4 trillion and MUSE highest at $6.1 trillion [1]. The median of the three is $5.4 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency), GEMINI-E3 (billion US$2010/yr OR local currency)

**g1058 How does GDP in Japan change?** (data | trend | GDP | Japan | - | - | -)

> GDP at purchasing power parity in Japan grows by about 23% between 2020 and 2050 under current policies.
>
> Across four models, the median goes from $4.9 to $6.1 trillion [1]. Results for 2050 run from $4.3 (ICES) to $6.4 trillion (E3ME). / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1059 GDP in Japan in 2030** (data | value | GDP | Japan | - | - | 2030)

> GDP at purchasing power parity in Japan rises to about $5.4 trillion by 2030 under current policies.
>
> That is the median of four models, which run from $3.9 (ICES) to $5.4 trillion (E3ME) [1]. The median is 9% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1060 GDP in Japan in 2050** (data | value | GDP | Japan | - | - | 2050)

> GDP at purchasing power parity in Japan rises to about $6.1 trillion by 2050 under current policies.
>
> That is the median of four models, which run from $4.3 (ICES) to $6.4 trillion (E3ME) [1]. The median is 23% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1061 When does GDP in Japan peak?** (data | when | GDP | Japan | - | - | -)

> GDP at purchasing power parity in Japan does not peak by 2050: it is still rising under current policies.
>
> All four models put it in 2050 [1]. In 2050 they give $4.3 to $6.4 trillion. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1062 Which model gives the highest GDP in Japan in 2050?** (data | highest | GDP | Japan | - | - | 2050)

> E3ME gives the highest GDP at purchasing power parity in Japan in 2050: $6.4 trillion under current policies.
>
> Next is MUSE with $6.1 trillion; E3ME is 5% higher [1]. The other two are between $4.3 and $6.1 trillion. / It is also the highest under NDC pledges.

- note: not ranked: gcam 6096.0625 billion US$2010/yr OR local currency
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1063 Compare GDP in Japan under current policies and NDC pledges in 2050** (data | compare | GDP | Japan | - | current policies, NDC pledges | 2050)

> GDP at purchasing power parity in Japan in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is $6.1 trillion (range $4.3 to $6.4) under current policies and $6.1 ($4.4 to $6.5) under NDC pledges [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1064 Do models agree on GDP in Japan?** (data | agreement | GDP | Japan | - | - | -)

> Under current policies, all four models show GDP at purchasing power parity in Japan rising by 2050, but they differ on how much.
>
> In 2050, ICES is lowest at $4.3 trillion and E3ME highest at $6.4 trillion [1]. The median of the four is $6.1 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1065 How does GDP in Canada change?** (data | trend | GDP | Canada | - | - | -)

> GDP at purchasing power parity in Canada grows by about 69% between 2020 and 2050 under current policies.
>
> Across four models, the median goes from $1.7 to $2.8 trillion [1]. Results for 2050 run from $2.6 (ICES) to $2.9 trillion (E3ME). / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1066 GDP in Canada in 2030** (data | value | GDP | Canada | - | - | 2030)

> GDP at purchasing power parity in Canada rises to about $2 trillion by 2030 under current policies.
>
> That is the median of four models, which run from $1.9 (ICES) to $2 trillion (E3ME) [1]. The median is 18% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1067 GDP in Canada in 2050** (data | value | GDP | Canada | - | - | 2050)

> GDP at purchasing power parity in Canada rises to about $2.8 trillion by 2050 under current policies.
>
> That is the median of four models, which run from $2.6 (ICES) to $2.9 trillion (E3ME) [1]. The median is 69% higher than in 2020. / Under NDC pledges the picture is almost the same.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1068 When does GDP in Canada peak?** (data | when | GDP | Canada | - | - | -)

> GDP at purchasing power parity in Canada does not peak by 2050: it is still rising under current policies.
>
> All four models put it in 2050 [1]. In 2050 they give $2.6 to $2.9 trillion. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1069 Which model gives the highest GDP in Canada in 2050?** (data | highest | GDP | Canada | - | - | 2050)

> E3ME gives the highest GDP at purchasing power parity in Canada in 2050: $2.9 trillion under current policies.
>
> Next is TIAM with $2.8 trillion; E3ME is 3% higher [1]. The other two are between $2.6 and $2.8 trillion. / It is also the highest under NDC pledges.

- note: not ranked: gcam 2800.5164 billion US$2010/yr OR local currency
- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1070 Compare GDP in Canada under current policies and NDC pledges in 2050** (data | compare | GDP | Canada | - | current policies, NDC pledges | 2050)

> GDP at purchasing power parity in Canada in 2050 is almost the same under current policies and under NDC pledges.
>
> Across the four models that cover both, the median is $2.8 trillion (range $2.6 to $2.9) under current policies and $2.8 ($2.7 to $3) under NDC pledges [1].

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1071 Do models agree on GDP in Canada?** (data | agreement | GDP | Canada | - | - | -)

> Under current policies, models agree closely on GDP at purchasing power parity in Canada in 2050: their results lie within 9% of each other.
>
> In 2050, ICES is lowest at $2.6 trillion and E3ME highest at $2.9 trillion [1]. The median of the four is $2.8 trillion. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: GCAM (billion US$2010/yr OR local currency)

**g1075 When does population in the EU peak?** (data | when | population | EU | - | - | -)

> Population in the EU peaks around 2045, at about 525 million people.
>
> That is the median of seven models; one by one, their highest years run from 2040 to 2045 [1]. In 2050 they give 521 to 552 million people. Results are published for set years, so the exact year can lie in between.

- claim: extreme is in 2040, 524.7 million

**g1082 When does population in the world peak?** (data | when | population | World | - | - | -)

> Global population does not peak by 2050: it is still rising.
>
> All five models put it in 2050 [1]. In 2050 they give 9.3 to 9.4 billion people. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2070, MUSE 2070, TIAM 2070)

**g1096 When does population in India peak?** (data | when | population | India | - | - | -)

> Population in India does not peak by 2050: it is still rising.
>
> All five models put it in 2050 [1]. In 2050 they give 1.7 to 1.7 billion people. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2060, MUSE 2060, TIAM 2060)

**g1103 When does population in the USA peak?** (data | when | population | USA | - | - | -)

> Population in the United States does not peak by 2050: it is still rising.
>
> All five models put it in 2050 [1]. In 2050 they give 401 to 404 million people. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1107 How does population in Germany change?** (data | trend | population | Germany | - | - | -)

> Population in Germany stays roughly level between 2020 and 2050, according to ICES.
>
> It is the only model that covers this, going from 83.2 to 82.7 million people [1].

- only-in-study: other studies have it from OPEN-GEMv1.0 (transience-germany-case), OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), FORECAST (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-), GEM-E3 (eu_china_baseline)

**g1108 population in Germany in 2030** (data | value | population | Germany | - | - | 2030)

> Population in Germany stays near 84 million people in 2030, according to ICES.
>
> No other model covers this [1]. That is about the same as in 2020.

- only-in-study: other studies have it from OPEN-GEMv1.0 (transience-germany-case), OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), FORECAST (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-), GEM-E3 (eu_china_baseline)

**g1109 population in Germany in 2050** (data | value | population | Germany | - | - | 2050)

> Population in Germany stays near 83 million people in 2050, according to ICES.
>
> No other model covers this [1]. That is about the same as in 2020.

- only-in-study: other studies have it from OPEN-GEMv1.0 (transience-germany-case), OPEN-PROM (transience-germany-case), EU-TIMES (net-zero), FORECAST (net-zero), NEMESIS (net-zero), OPEN-PROM (eu_china_baseline), OPEN-PROM (-), GEM-E3 (eu_china_baseline)

**g1111 Which model gives the highest population in Germany in 2050?** (data | highest | population | Germany | - | - | 2050)

> Current policies and NDC pledges share the highest population in Germany in 2050: 83 million people.
>
> Their results for 2050 are practically the same [1]. / All figures come from ICES.


- unread: Current policies and NDC pledges share the highest population in Germany in 2050: 83 million people.  (Cannot read properties of undefined (reading 'v'))
- unread: Their results for 2050 are practically the same  (Cannot read properties of undefined (reading 'value'))

**g1117 When does population in Brazil peak?** (data | when | population | Brazil | - | - | -)

> Population in Brazil does not peak by 2050: it is still rising.
>
> All four models put it in 2050 [1]. In 2050 they give 236 to 238 million people. Results are published for set years, so the exact year can lie in between.

- claim: “still rising”, but level from 2045 (235.5 million) to 2050 (236.4 million)
- note: published on to 2100

**g1131 When does population in Canada peak?** (data | when | population | Canada | - | - | -)

> Population in Canada does not peak by 2050: it is still rising.
>
> All four models put it in 2050 [1]. In 2050 they give 47 to 48 million people. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
- horizon: asked when it peaks: every model that goes on past 2050 peaks later (GCAM 2095, MUSE 2095, TIAM 2090)

**g1135 How does solar capacity in the EU change?** (data | trend | solar capacity | EU | - | - | -)

> Solar capacity in the EU grows about eightfold between 2020 and 2050 under current policies.
>
> EU-TIMES goes from 114 to 351 GW; GCAM goes from 221 to 2,270 GW [1].

- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)
- two-models: headline gives the middle of two models that are far apart: EU-TIMES ×3.08, GCAM ×10.26

**g1136 solar capacity in the EU in 2030** (data | value | solar capacity | EU | - | - | 2030)

> Solar capacity in the EU is between 304 and 1,050 GW in 2030 under current policies.
>
> GCAM gives the higher figure and EU-TIMES the lower [1].

- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)

**g1137 solar capacity in the EU in 2050** (data | value | solar capacity | EU | - | - | 2050)

> Solar capacity in the EU is between 351 and 2,270 GW in 2050 under current policies.
>
> GCAM gives the higher figure and EU-TIMES the lower [1].

- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)

**g1138 When does solar capacity in the EU peak?** (data | when | solar capacity | EU | - | - | -)

> Solar capacity in the EU does not peak by 2050: it is still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 351 to 2,270 GW. Results are published for set years, so the exact year can lie in between.

- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)

**g1139 Which model gives the highest solar capacity in the EU in 2050?** (data | highest | solar capacity | EU | - | - | 2050)

> GCAM gives the highest solar capacity in the EU in 2050: 2,270 GW under current policies.
>
> Next is EU-TIMES with 351 GW; GCAM is 6.5 times as high [1].

- note: not ranked: TIAM_Grantham 3.2 1072.18024251273 GW/yr
- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)

**g1141 Do models agree on solar capacity in the EU?** (data | agreement | solar capacity | EU | - | - | -)

> Under current policies, both models show solar capacity in the EU rising by 2050, but they are far apart on how much.
>
> In 2050, EU-TIMES is lowest at 351 GW and GCAM highest at 2,270 GW, 6.5 times as much [1]. / Models differ because each has its own assumptions about technology costs, behaviour and how policy works, even in the same scenario.

- unit-spelling: left out although in the same unit and scenario: TIAM (GW/yr)

**g1145 When does solar capacity in the world peak?** (data | when | solar capacity | World | - | - | -)

> Global solar capacity does not peak by 2050: it is still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 3,010 to 13,800 GW. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1152 When does solar capacity in China peak?** (data | when | solar capacity | China | - | - | -)

> Solar capacity in China does not peak by 2050: it is still rising under current policies.
>
> That is the median of GCAM and TIAM; one by one, their highest years run from 2040 to 2050 [1]. In 2050 they give 201 to 3,970 GW. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1159 When does solar capacity in India peak?** (data | when | solar capacity | India | - | - | -)

> Solar capacity in India does not peak by 2050: it is still rising under current policies.
>
> That is the median of GCAM and TIAM; one by one, their highest years run from 2040 to 2050 [1]. In 2050 they give 71 to 2,070 GW. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1163 How does solar capacity in the USA change?** (data | trend | solar capacity | USA | - | - | -)

> Solar capacity in the United States grows from 74 to 968 GW between 2020 and 2050 under current policies.
>
> GCAM goes from 135 to 1,420 GW; TIAM goes from 13 to 514 GW [1]. / Under NDC pledges the two give 518 to 1,630 GW.

- two-models: headline gives the middle of two models that are far apart: GCAM ×10.52, TIAM ×39.34

**g1166 When does solar capacity in the USA peak?** (data | when | solar capacity | USA | - | - | -)

> Solar capacity in the United States does not peak by 2050: it is still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 514 to 1,420 GW. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1170 How does solar capacity in Germany change?** (data | trend | solar capacity | Germany | - | - | -)

> Solar capacity in Germany more than doubles between 2020 and 2050 in the “Where is the world headed, 2021” scenario.
>
> EU-TIMES goes from 44 to 71 GW; NEMESIS goes from 47 to 142 GW [1]. / In the “Net zero with EU policies” scenario the two give 375 to 405 GW.

- two-models: headline gives the middle of two models that are far apart: EU-TIMES ×1.61, NEMESIS ×3.03

**g1175 Compare solar capacity in Germany under current policies and NDC pledges in 2050** (data | compare | solar capacity | Germany | - | current policies, NDC pledges | 2050)

> The two scenarios put solar capacity in Germany in 2050 at 106 and 390 GW.
>
> This study has no “NDC pledges” scenario for this. / Across the two models that cover both, the midpoint is 106 GW (range 71 to 142) in the “Where is the world headed, 2021” scenario and 390 (375 to 405) in the “Net zero with EU policies” scenario [1]. Both models give the higher figure in the “Net zero with EU policies” scenario.

- scenario: asked ndc, shown WWH21, NZE_EUPol_Stand

**g1180 When does solar capacity in Brazil peak?** (data | when | solar capacity | Brazil | - | - | -)

> Solar capacity in Brazil does not peak by 2050: it is still rising under current policies.
>
> This is what GCAM gives [1]. In 2050 it gives 480 GW. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1184 How does solar capacity in Japan change?** (data | trend | solar capacity | Japan | - | - | -)

> Solar capacity in Japan grows about fivefold between 2020 and 2050 under current policies.
>
> GCAM goes from 80 to 301 GW; TIAM goes from 7 to 167 GW [1]. / Under NDC pledges the two give 166 to 325 GW.

- two-models: headline gives the middle of two models that are far apart: GCAM ×3.74, TIAM ×23.87

**g1187 When does solar capacity in Japan peak?** (data | when | solar capacity | Japan | - | - | -)

> Solar capacity in Japan does not peak by 2050: it is still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 167 to 301 GW. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100

**g1194 When does solar capacity in Canada peak?** (data | when | solar capacity | Canada | - | - | -)

> Solar capacity in Canada does not peak by 2050: it is still rising under current policies.
>
> All two models put it in 2050 [1]. In 2050 they give 79 to 124 GW. Results are published for set years, so the exact year can lie in between.

- note: published on to 2100
