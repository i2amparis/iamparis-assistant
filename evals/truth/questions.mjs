// What is asked, and what the numbers in the reply must be about. One line per conversation; turns are separated by " >> ".
//   question | variables wanted (regular expression) | regions | scenario | years | models
// Regions, scenarios and models use the short names in check.mjs. "" means the question leaves it open, "=" the same as the turn before.
const lines = String.raw`
How do CO2 emissions in the EU change until 2050? | ^Emissions\|CO2 | EU | | 2050 >> Only E3ME | = | EU | | | E3ME >> in 2040 | = | EU | | 2040 | E3ME >> Same for India | ^Emissions\|CO2 | India | | 2040
Is global CO2 going up or down under current policies? | ^Emissions\|CO2 | World | cp >> Same under NDC pledges | = | World | ndc >> in 2030 | = | World | ndc | 2030
How do CO2 emissions in China develop? | ^Emissions\|CO2 | China >> Only GCAM | = | China | | | GCAM >> Same for the USA | = | USA
India CO2 emissions trend | ^Emissions\|CO2 | India >> in 2040 | = | India | | 2040 >> and in 2030? | = | India | | 2030
How do CO2 emissions in Germany change? | ^Emissions\|CO2 | Germany >> Same for France | = | France
CO2 emissions in Greece over time | ^Emissions\|CO2 | Greece >> in 2030 | = | Greece | | 2030
CO2 emissions in Brazil | ^Emissions\|CO2 | Brazil
How do methane emissions change worldwide? | ^Emissions\|CH4 | World
How do methane emissions in the EU change until 2050? | ^Emissions\|CH4 | EU
Nitrous oxide emissions in the EU over time | ^Emissions\|N2O | EU
Global greenhouse gas emissions until 2100 | ^Emissions\|Kyoto | World
EU greenhouse gas emissions between 2020 and 2050 | ^Emissions\|Kyoto | EU | | 2020,2050
F-gas emissions in the EU | ^Emissions\|F-Gases | EU
Sulphur emissions worldwide | ^Emissions\|Sulfur | World
How do transport CO2 emissions in the EU change by 2050? | ^Emissions\|CO2.*Transportation | EU | | 2050 >> And industry? | ^Emissions\|CO2.*Industr | EU
How do industrial CO2 emissions in the EU change? | ^Emissions\|CO2.*Industr | EU
CO2 emissions from buildings in the EU | ^Emissions\|CO2.*(Residential|Commercial) | EU
CO2 emissions from electricity in the EU | ^Emissions\|CO2.*Electricity | EU
Land use emissions worldwide | ^Emissions\|CO2\|AFOLU | World >> Same for Brazil | = | Brazil >> Same for the EU | = | EU
What are EU land use emissions in 2050? | ^Emissions\|CO2\|AFOLU | EU | | 2050
How does solar electricity grow in the EU? | ^Secondary Energy\|Electricity\|Solar | EU >> in 2040 | = | EU | | 2040 >> Same for wind | \|Wind | EU
Global wind power until 2050 | Electricity\|Wind | World | | 2050
Nuclear power in the EU over time | Electricity\|Nuclear | EU >> Only TIAM | = | EU | | | TIAM
Coal power in India | Electricity\|Coal | India >> Same for China | = | China
Gas power generation in the EU | ^Secondary Energy\|Electricity\|Gas | EU
Hydropower generation in the world | ^Secondary Energy\|Electricity\|Hydro | World
Biomass electricity in the EU | ^Secondary Energy\|Electricity\|Biomass | EU
Electricity generation in the EU until 2050 | ^Secondary Energy\|Electricity$ | EU | | 2050
Electricity generation in Greece | ^Secondary Energy\|Electricity$ | Greece
Final energy demand in the EU | ^Final Energy$ | EU >> in 2030 | = | EU | | 2030
Final energy use in transport in the EU from 2020 to 2050 | ^Final Energy\|Transportation | EU | | 2020,2050
Final energy in industry worldwide | ^Final Energy\|Industry | World
Final energy in buildings in the EU between 2025 and 2045 | ^Final Energy\|Residential and Commercial | EU | | 2025,2045
Primary energy use worldwide | ^Primary Energy$ | World
Oil demand worldwide until 2050 | ^Primary Energy\|Oil | World | | 2050
Coal use in the EU | Energy\|Coal | EU
Natural gas demand in the EU | Energy.*Gas | EU
Hydrogen production in the EU | Hydrogen | EU >> in 2050 | = | EU | | 2050
How does the carbon price in the EU develop? | ^Price\|Carbon | EU >> in 2030 | = | EU | | 2030 >> Only GEMINI-E3 | = | EU | | | GEMINI-E3
World carbon price until 2050 | ^Price\|Carbon | World | | 2050
GDP of the EU until 2050 | ^GDP | EU | | 2050
GDP of India | ^GDP | India
World population | ^Population | World >> in 2100 | = | World | | 2100
How does global temperature change? | ^Temperature | World
Do we stay below 1.5 degrees? | ^Temperature | World
Does the world stay below 2 degrees under NDC pledges? | ^Temperature | World | ndc
CO2 concentration in the atmosphere until 2100 | ^Concentration\|CO2 | World
Radiative forcing | ^Forcing
Carbon capture and storage in the EU | Carbon (Sequestration|Capture) | EU >> in 2050 | = | EU | | 2050
Carbon capture worldwide in 2050 | Carbon (Sequestration|Capture) | World | | 2050
Direct air capture worldwide | Direct Air Capture | World
Employment in the EU | ^Employment | EU
Investment in the EU | ^Investment | EU
Solar capacity in the EU in 2030 | ^Capacity\|Electricity\|Solar | EU | | 2030
Wind capacity in the EU until 2050 | ^Capacity\|Electricity\|Wind | EU | | 2050
Electricity capacity worldwide | ^Capacity\|Electricity$ | World
Solar capacity additions in the EU | ^Capacity Additions\|Electricity\|Solar | EU
Electricity price in the EU | ^Price.*Electricity | EU
Oil price worldwide in 2040 | ^Price.*Oil | World | | 2040
Forest area worldwide | ^Land Cover\|Forest | World
Cropland worldwide | ^Land Cover\|Cropland | World
Freight transport activity in the EU | ^Energy Service.*Freight | EU
Passenger transport activity in the EU | ^Energy Service.*Passenger | EU
Food demand worldwide | Food | World
Household expenditure in the EU | (Expenditure\|household|Consumption) | EU
How much CO2 does the EU emit in 2050? | ^Emissions\|CO2 | EU | | 2050
How much CO2 does the world emit in 2030 under current policies? | ^Emissions\|CO2 | World | cp | 2030
How much CO2 does China emit in 2050 under NDC pledges? | ^Emissions\|CO2 | China | ndc | 2050
CO2 emissions in Poland in 2035 | ^Emissions\|CO2 | Poland | | 2035
CO2 emissions in Spain in 2050 | ^Emissions\|CO2 | Spain | | 2050
CO2 emissions in Japan in 2050 | ^Emissions\|CO2 | Japan | | 2050
CO2 emissions in the USA in 2042 | ^Emissions\|CO2 | USA | | 2042
CO2 emissions in the EU in 2033 | ^Emissions\|CO2 | EU | | 2033
Global CO2 emissions in 2100 | ^Emissions\|CO2 | World | | 2100
Wind power in the EU in 2040 | Electricity\|Wind | EU | | 2040
Final energy in Italy in 2030 | ^Final Energy$ | Italy | | 2030
Coal power in the EU in 2050 | Electricity\|Coal | EU | | 2050
Nuclear power in France in 2050 | Electricity\|Nuclear | France | | 2050
What is the carbon price in China in 2050? | ^Price\|Carbon | China | | 2050
Population of India in 2050 | ^Population | India | | 2050
What does E3ME give for EU CO2 emissions in 2030? | ^Emissions\|CO2 | EU | | 2030 | E3ME
What does GCAM show for solar power worldwide in 2050? | Electricity\|Solar | World | | 2050 | GCAM
NEMESIS CO2 emissions EU 2050 | ^Emissions\|CO2 | EU | | 2050 | NEMESIS
Which country emits the most CO2 in 2050? | ^Emissions\|CO2 | * | | 2050 >> and in 2030? | ^Emissions\|CO2 | * | | 2030
Which country emits the least CO2 in 2050? | ^Emissions\|CO2 | * | | 2050
Which EU country emits the most CO2 in 2030? | ^Emissions\|CO2 | * | | 2030
Top 5 countries by CO2 emissions in 2030 | ^Emissions\|CO2 | * | | 2030
Which country has the most solar power in 2050? | Electricity\|Solar | * | | 2050
Which country has the most wind power in 2040? | Electricity\|Wind | * | | 2040
Which country uses the most final energy in 2050? | ^Final Energy$ | * | | 2050
Which country has the highest GDP in 2050? | ^GDP | * | | 2050
Which country has the largest population in 2050? | ^Population | * | | 2050
Which countries use the most coal in 2030? | Coal | * | | 2030
Which country has the most nuclear power in 2050? | Nuclear | * | | 2050
Which model gives the highest CO2 emissions for the EU in 2050? | ^Emissions\|CO2 | EU | | 2050
Which model gives the lowest CO2 emissions for the EU in 2050? | ^Emissions\|CO2 | EU | | 2050
Which model gives the lowest global CO2 emissions in 2050? | ^Emissions\|CO2 | World | | 2050
Which model gives the highest carbon price in the EU in 2050? | ^Price\|Carbon | EU | | 2050
Which model shows the most solar power worldwide in 2050? | Electricity\|Solar | World | | 2050
Which model shows the most hydrogen in the EU in 2050? | Hydrogen | EU | | 2050
Which model gives the lowest land use emissions worldwide in 2050? | ^Emissions\|CO2\|AFOLU | World | | 2050
Which model gives the highest final energy in India in 2050? | ^Final Energy$ | India | | 2050
Which model shows the most wind power in the EU in 2030? | Electricity\|Wind | EU | | 2030
Which model gives the highest temperature in 2100? | ^Temperature | World | | 2100
Which scenario gives the lowest EU CO2 emissions in 2050? | ^Emissions\|CO2 | EU | | 2050
Which scenario has the highest global CO2 emissions in 2050? | ^Emissions\|CO2 | World | | 2050
Compare current policies and NDC pledges for global CO2 emissions | ^Emissions\|CO2 | World | cp,ndc >> in 2030 | = | World | cp,ndc | 2030
Compare current policies and NDC pledges for EU CO2 emissions in 2050 | ^Emissions\|CO2 | EU | cp,ndc | 2050
Compare current policies and NDC pledges for the carbon price in the EU | ^Price\|Carbon | EU | cp,ndc
Compare current policies and NDC pledges for solar power worldwide in 2050 | Electricity\|Solar | World | cp,ndc | 2050
Compare current policies and NDC pledges for CO2 emissions in India | ^Emissions\|CO2 | India | cp,ndc
Baseline versus current policies for global CO2 emissions in 2050 | ^Emissions\|CO2 | World | base,cp | 2050
Compare CO2 emissions in China and India | ^Emissions\|CO2 | China,India >> in 2030 | = | China,India | | 2030 >> Add the USA | = | China,India,USA
China versus USA CO2 emissions in 2050 | ^Emissions\|CO2 | China,USA | | 2050
Compare Germany, France and Italy on CO2 emissions in 2050 | ^Emissions\|CO2 | Germany,France,Italy | | 2050
Compare CO2 emissions in Spain and Greece | ^Emissions\|CO2 | Spain,Greece
Does the EU or the USA emit more CO2 in 2030? | ^Emissions\|CO2 | EU,USA | | 2030
Compare solar power in India and China in 2050 | Electricity\|Solar | China,India | | 2050
Compare the carbon price in the EU and the USA in 2050 | ^Price\|Carbon | EU,USA | | 2050
Compare final energy in Germany and Poland in 2040 | ^Final Energy$ | Germany,Poland | | 2040
Compare land use emissions in Brazil and Indonesia | ^Emissions\|CO2\|AFOLU | Brazil,Indonesia
Compare GDP in China and the USA in 2050 | ^GDP | China,USA | | 2050
Compare solar and wind power in the EU | Electricity\|(Solar|Wind) | EU >> in 2030 | = | EU | | 2030
Solar versus nuclear in the EU in 2050 | (Solar|Nuclear) | EU | | 2050
Compare coal, gas and oil use worldwide in 2050 | (Coal|Gas|Oil) | World | | 2050
Compare transport and industry CO2 emissions in the EU | ^Emissions\|CO2.*(Transportation|Industr) | EU
Compare electricity and final energy in the EU in 2050 | (Final Energy|Electricity) | EU | | 2050
Compare CO2 and methane emissions worldwide | ^Emissions\|(CO2|CH4) | World
Compare GDP and population in India | ^(GDP|Population) | India
When does solar overtake wind in the EU? | Electricity\|(Solar|Wind) | EU
When does solar overtake coal worldwide? | (Solar|Coal) | World
When does India overtake the USA in CO2 emissions? | ^Emissions\|CO2 | India,USA
Compare GCAM and TIAM on global CO2 emissions | ^Emissions\|CO2 | World | | | GCAM,TIAM
Compare E3ME and NEMESIS on EU CO2 emissions in 2050 | ^Emissions\|CO2 | EU | | 2050 | E3ME,NEMESIS
GEMINI-E3 versus GCAM on the carbon price in the EU in 2050 | ^Price\|Carbon | EU | | 2050 | GEMINI-E3,GCAM
Compare MUSE, GCAM and TIAM on solar power worldwide in 2050 | Electricity\|Solar | World | | 2050 | MUSE,GCAM,TIAM
When does the EU reach net zero? | ^Emissions\|(CO2|Kyoto) | EU >> Same under NDC pledges | = | EU | ndc
When does the world reach net zero CO2 emissions? | ^Emissions\|CO2 | World
When does the world reach net zero under NDC pledges? | ^Emissions\|(CO2|Kyoto) | World | ndc
When does Germany reach net zero? | ^Emissions\|(CO2|Kyoto) | Germany
When does India reach net zero? | ^Emissions\|(CO2|Kyoto) | India
When does China reach net zero under NDC pledges with long-term targets? | ^Emissions\|(CO2|Kyoto) | China | ltt
Does the USA reach net zero by 2050? | ^Emissions\|(CO2|Kyoto) | USA | | 2050
When do greenhouse gas emissions in the EU reach net zero? | ^Emissions\|Kyoto | EU
When do EU emissions fall below 1 Gt? | ^Emissions\|(CO2|Kyoto) | EU
When do global CO2 emissions fall below 30 Gt? | ^Emissions\|CO2 | World
Do CO2 emissions in China fall below 5 Gt by 2050? | ^Emissions\|CO2 | China | | 2050
When do global emissions peak? | ^Emissions\|(CO2|Kyoto) | World
When do CO2 emissions in China peak? | ^Emissions\|CO2 | China
When do CO2 emissions in India peak? | ^Emissions\|CO2 | India
When does oil demand peak worldwide? | Oil | World
When does coal use peak in India? | Coal | India
When does gas demand peak in the EU? | Gas | EU
When does world population peak? | ^Population | World
When is the carbon price in the EU highest? | ^Price\|Carbon | EU
What is the electricity mix of the EU in 2050? | ^Secondary Energy\|Electricity | EU | | 2050 >> Same for Germany | = | Germany | | 2050 >> in 2030 | = | Germany | | 2030
Global electricity mix in 2030 | ^Secondary Energy\|Electricity | World | | 2030
Energy mix of India in 2050 | Energy | India | | 2050
Primary energy mix of the world in 2050 | ^Primary Energy | World | | 2050
Which source gives the most electricity in the EU in 2040? | ^Secondary Energy\|Electricity | EU | | 2040
Which source gives the least electricity worldwide in 2050? | ^Secondary Energy\|Electricity | World | | 2050
What share of electricity in the EU is renewable in 2050? | Electricity | EU | | 2050
What share of EU electricity comes from solar in 2050? | Electricity | EU | | 2050
Share of coal in electricity in India in 2030 | Electricity | India | | 2030
How much of final energy in the EU is electricity in 2050? | ^Final Energy | EU | | 2050
Which sector emits the most CO2 in the EU in 2030? | ^Emissions\|CO2 | EU | | 2030
How far do the models agree on EU CO2 emissions? | ^Emissions\|CO2 | EU
How far do the models agree on global CO2 emissions in 2050? | ^Emissions\|CO2 | World | | 2050
How far do the models agree on solar power in the EU in 2050? | Electricity\|Solar | EU | | 2050
Do models agree on the carbon price in the EU in 2050? | ^Price\|Carbon | EU | | 2050
How far do the models agree on land use emissions worldwide? | ^Emissions\|CO2\|AFOLU | World
Do the models agree on India's CO2 emissions? | ^Emissions\|CO2 | India
Do models agree on hydrogen in the EU? | Hydrogen | EU
CO2 emissions in the EU from 2030 to 2050 | ^Emissions\|CO2 | EU | | 2030,2050
World CO2 emissions between 2050 and 2100 | ^Emissions\|CO2 | World | | 2050,2100
Solar power worldwide between 2030 and 2050 | Electricity\|Solar | World | | 2030,2050
EU CO2 emissions 2030 vs 2050 | ^Emissions\|CO2 | EU | | 2030,2050
CO2 emissions in the EU in the net zero study | ^Emissions\|CO2 | EU
CO2 emissions in Germany in the net zero scenario | ^Emissions\|CO2 | Germany | nz
CO2 emissions in the EU after Glasgow with long-term targets | ^Emissions\|CO2 | EU | ltt
How much does the EU spend on energy investment in 2050? | ^Investment | EU | | 2050
Price of natural gas in the EU | ^Price.*Gas | EU
CO2 emissions per person in the EU | (capita|per person|/) | EU
Trade in the EU: exports | ^Export | EU
Heat pumps in the EU | . | EU
Cement production in the EU | Cement | EU
Steel production worldwide | Steel | World
CO2 captured with biomass in the EU in 2050 | Biomass | EU | | 2050
Unemployment in the EU | Unemployment | EU
Residential energy use in the EU in 2050 | ^Final Energy\|Residential and Commercial\|Residential | EU | | 2050
Oil use in transport in the EU in 2040 | ^Final Energy\|Transportation\|.*(Oil|Liquids) | EU | | 2040
GDP of the EU in 2025 | ^GDP | EU | | 2025
Final energy in the EU in 2035 | ^Final Energy$ | EU | | 2035 >> Which model gives the lowest? | = | EU | | 2035
Primary energy in the EU in 2045 | ^Primary Energy$ | EU | | 2045
Wind power in the EU in 2035 | Electricity\|Wind | EU | | 2035
Electricity generation in the EU in 2025 | ^Secondary Energy\|Electricity$ | EU | | 2025
Coal use in the EU in 2045 | Energy\|Coal | EU | | 2045
Oil demand in the EU between 2025 and 2045 | ^Primary Energy\|Oil | EU | | 2025,2045
Which model gives the lowest final energy in the EU in 2035? | ^Final Energy$ | EU | | 2035
How far do the models agree on wind power in the EU in 2045? | Electricity\|Wind | EU | | 2045
Energy use in transport in the EU in 2025 | ^Final Energy\|Transportation | EU | | 2025
Compare solar and wind power in the EU in 2035 | Electricity\|(Solar|Wind) | EU | | 2035
What is the electricity mix of the EU in 2035? | ^Secondary Energy\|Electricity | EU | | 2035
When does nuclear power in the EU reach its low point? | Electricity\|Nuclear | EU
Only TIAM: final energy in the EU in 2035 | ^Final Energy$ | EU | | 2035 | TIAM
GDP of China in 2050 | ^GDP | China | | 2050
How does solar power in Germany grow? | Electricity\|Solar | Germany
Compare solar power in Germany and France in 2050 | Electricity\|Solar | Germany,France | | 2050
Which EU country has the most solar power in 2050? | Electricity\|Solar | * | | 2050
Which EU country emits the least CO2 in 2050? | ^Emissions\|CO2 | * | | 2050
Which country has the highest carbon price in 2050? | ^Price\|Carbon | * | | 2050
Electricity mix of China in 2050 | ^Secondary Energy\|Electricity | China | | 2050
When do greenhouse gas emissions peak worldwide? | ^Emissions\|Kyoto | World
Final energy use in Poland over time | ^Final Energy$ | Poland >> in 2050 | = | Poland | | 2050 >> Same for Spain | = | Spain | | 2050
Compare coal and gas power in the EU in 2030 | Electricity\|(Coal|Gas) | EU | | 2030 >> in 2050 | = | EU | | 2050
How much CO2 do buildings in the EU emit in 2030? | ^Emissions\|CO2.*(Residential|Commercial) | EU | | 2030 >> Only NEMESIS | = | EU | | 2030 | NEMESIS >> Same for industry | ^Emissions\|CO2.*Industr | EU | | 2030
How much does Italy emit in 2040? | ^Emissions\|CO2 | Italy | | 2040 >> and Spain? | = | Spain | | 2040 >> compare them | = | Italy,Spain
CO2 emissions in Canada until 2050 | ^Emissions\|CO2 | Canada | | 2050
What happens to emissions in Mexico? | ^Emissions\|CO2 | Mexico >> under NDC pledges | = | Mexico | ndc
How much CO2 did the EU emit in 2020? | ^Emissions\|CO2 | EU | | 2020
By how much do EU emissions fall between 2030 and 2050? | ^Emissions\|CO2 | EU | | 2030,2050
Methane emissions in India in 2030 | ^Emissions\|CH4 | India | | 2030
Methane from agriculture worldwide | ^Emissions\|CH4\|AFOLU | World
NOx emissions in the EU | ^Emissions\|NOx | EU
Transport emissions in China | ^Emissions\|CO2.*Transportation | China >> and in India? | = | India
Power sector emissions in India until 2050 | ^Emissions\|CO2.*Electricity | India | | 2050
Wind electricity in China in 2030 | Electricity\|Wind | China | | 2030 >> and in 2050 | = | China | | 2050
Solar power in the USA | Electricity\|Solar | USA >> what about wind? | Electricity\|Wind | USA
Nuclear power in France in 2050 | Electricity\|Nuclear | France | | 2050
Coal electricity worldwide in 2030 | Electricity\|Coal | World | | 2030
Hydropower in Brazil | Electricity\|Hydro | Brazil
Offshore wind in the EU | Wind | EU
How much hydrogen does the EU produce in 2050? | Hydrogen | EU | | 2050
Hydrogen use in transport in the EU | Hydrogen | EU
Electricity use in buildings in the EU | ^Final Energy.*(Residential|Commercial).*Electricity | EU
Electricity demand in India in 2050 | ^(Final|Secondary) Energy\|Electricity$ | India | | 2050
Oil use worldwide until 2050 | Oil | World | | 2050
Natural gas in the EU in 2030 | Gas | EU | | 2030
Primary energy in China | ^Primary Energy$ | China
Final energy demand in industry in India | ^Final Energy\|Industry | India
Final energy use in transport in the USA in 2050 | ^Final Energy\|Transportation | USA | | 2050
Solar capacity in the EU in 2030 | ^Capacity\|Electricity\|Solar | EU | | 2030
Wind capacity in India | ^Capacity\|Electricity\|Wind | India
What is the carbon price in China in 2030? | ^Price\|Carbon | China | | 2030 >> and in 2050? | = | China | | 2050
Carbon price in the USA under NDC pledges | ^Price\|Carbon | USA | ndc
Electricity price in the EU | ^Price.*Electricity | EU
GDP of India in 2050 | ^GDP | India | | 2050 >> and China? | = | China | | 2050
Population of Nigeria in 2050 | ^Population | Nigeria | | 2050
Will the world population peak? | ^Population | World
How warm does it get by 2050? | ^Temperature | World | | 2050
Global warming in 2100 under current policies | ^Temperature | World | cp | 2100
CCS worldwide in 2050 | ^Carbon Sequestration | World | | 2050
How much carbon is captured in the EU in 2050? | ^Carbon Sequestration | EU | | 2050
Compare CO2 emissions in the USA and the EU in 2030 | ^Emissions\|CO2 | USA,EU | | 2030
Compare wind and solar power worldwide in 2050 | Electricity\|(Wind|Solar) | World | | 2050
Compare coal and gas power in India in 2040 | Electricity\|(Coal|Gas) | India | | 2040
Compare GCAM and TIAM on wind power in the EU in 2050 | Electricity\|Wind | EU | | 2050 | GCAM,TIAM
Compare NDC pledges and current policies for global CO2 emissions in 2030 | ^Emissions\|CO2 | World | cp,ndc | 2030
When does solar overtake gas in electricity in the EU? | Electricity\|(Solar|Gas) | EU
When does wind overtake coal in China? | Electricity\|(Wind|Coal) | China
When do CO2 emissions in China peak? | ^Emissions\|CO2 | China
When do emissions in India peak under NDC pledges? | ^Emissions\|CO2 | India | ndc
When does the EU reach net zero? | ^Emissions\|CO2 | EU
When does the USA reach net zero under long-term targets? | ^Emissions\|CO2 | USA
When does the world pass 1.5 degrees? | ^Temperature | World
Which country has the most wind power in 2050? | Electricity\|Wind | * | | 2050
Which country has the highest carbon price in 2030? | ^Price\|Carbon | * | | 2030
Top 5 emitters in 2030 | ^Emissions\|CO2 | * | | 2030 >> and in 2050? | = | * | | 2050
Which EU country emits the most CO2 in 2030? | ^Emissions\|CO2 | * | | 2030
Which country uses the most energy in 2050? | ^(Final|Primary) Energy$ | * | | 2050
Which model gives the lowest emissions for China in 2050? | ^Emissions\|CO2 | China | | 2050
Which model is most optimistic about solar in India in 2050? | Electricity\|Solar | India | | 2050
Which scenario has the highest carbon price in the EU in 2050? | ^Price\|Carbon | EU | | 2050
Which sector emits the most in the EU in 2050? | ^Emissions\|CO2 | EU | | 2050
What is the largest source of electricity in China in 2030? | ^Secondary Energy\|Electricity | China | | 2030
Share of wind in EU electricity in 2030 | ^Secondary Energy\|Electricity | EU | | 2030 >> and in 2050 | = | EU | | 2050
What share of electricity in India comes from coal in 2050? | ^Secondary Energy\|Electricity | India | | 2050
Share of renewables in electricity worldwide in 2050 | ^Secondary Energy\|Electricity | World | | 2050
Share of electricity in final energy in the EU in 2050 | ^Final Energy | EU | | 2050
Do models agree on coal power in China in 2050? | Electricity\|Coal | China | | 2050
How sure are models about CO2 emissions in India? | ^Emissions\|CO2 | India
Does E3ME expect EU emissions to fall? | ^Emissions\|CO2 | EU | | | E3ME
What does TIAM say about nuclear power in the world in 2050? | Electricity\|Nuclear | World | | 2050 | TIAM
CO2 emissions per person in China in 2030 | ^Emissions\|CO2 | China | | 2030
Energy use per person in the EU | ^(Final|Primary) Energy | EU
Steel production in the EU | Steel | EU
Cement production worldwide | Cement | World
`;
export const conversations = lines.trim().split("\n").map((line, c) => {
  let before = {};
  return line.split(" >> ").map((turn, t) => {
    // "\|" belongs to a regular expression, "|" alone separates; a "|" inside brackets is an alternative.
    const parts = [];
    let part = "", depth = 0;
    for (let i = 0; i < turn.length; i++) {
      if (turn[i] === "\\") { part += turn[i] + turn[++i]; continue; }
      if (t >= 0 && parts.length === 1) { if (turn[i] === "(") depth++; if (turn[i] === ")") depth--; }
      if (turn[i] === "|" && !depth) { parts.push(part.trim()); part = ""; } else part += turn[i];
    }
    parts.push(part.trim());
    const [q, v = "", r = "", s = "", y = "", m = ""] = parts;
    const list = (x) => x.split(",").map((w) => w.trim()).filter(Boolean);
    const turnOf = { id: `q${String(c + 1).padStart(3, "0")}${t ? String.fromCharCode(97 + t) : ""}`, q, variable: v === "=" ? before.variable : v, regions: list(r), scenarios: list(s), years: list(y).map(Number), models: list(m) };
    before = turnOf;
    return turnOf;
  });
});
if (process.argv[1]?.endsWith("questions.mjs")) console.log(conversations.length, "conversations,", conversations.flat().length, "turns");
