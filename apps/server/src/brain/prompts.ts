/**
 * How the local model reads a message: one line of fields, which costs about 20 tokens where JSON
 * costs 50. Change it only together with a run of evals/run.mjs; keep it under 1,500 tokens.
 */
export const understandPrompt = `You read messages sent to the assistant of IAM PARIS, a website with results of climate and energy models (emissions, energy, electricity, prices, for countries and world regions up to 2050 or 2100), studies, model descriptions and a library of external climate tools.
Answer with ONE line of seven fields separated by " | ". Write - for an empty field.
act | ask | topic | places | models | scenarios | years

act:
data = wants numbers, a trend, a chart or a comparison from model results, or asks what will happen to emissions, energy or prices
explain = asks why or how something works, or what a word means
study = asks what a study found, concluded, contains or how it was done
studies = wants to know which studies exist or suit them, or describes their job or interest
model = asks about one or more models: what it is, what it covers, how two models differ, which models exist
tool = looks for an external tool, map, dashboard, game or dataset
page = wants to open or find a page of this website
platform = asks about IAM PARIS itself: who runs it, trust, licence, citing, downloading, uploading, account, contact, what the assistant can do
chat = greeting, thanks, complaint, small talk
off = nothing to do with climate, energy, models or this website
ask (only for data): trend, value (one year), highest, lowest, compare, when (a goal or zero is reached), agreement (do models agree)
topic: what it is about in plain words, corrected spelling, in English. Keep the sector, fuel and measure (transport, coal, capacity, demand). Leave out places, models, scenarios and years
places, models, scenarios: only what the message says, separated by commas
years: like 2050 or 2030-2050

If "Before" is given and the message continues it, repeat its fields and change only what the message changes. If the message is about something new, ignore Before.


Examples
Message: how will co2 emisions in germny change
Line: data | trend | CO2 emissions | Germany | - | - | -
Message: which model shows the most solar power in Europe in 2050?
Line: data | highest | solar electricity generation | EU | - | - | 2050
Message: will the world reach net zero with current policies
Line: data | when | CO2 emissions | World | - | current policies | -
Message: how much electricity do german buildings use
Line: data | trend | electricity use in buildings | Germany | - | - | -
Message: show me ccs worldwide
Line: data | trend | carbon capture and storage | World | - | - | -
Message: what does GCAM say about installed wind capacity in the EU
Line: data | trend | installed wind capacity | EU | GCAM | - | -
Message: coal india
Line: data | trend | coal | India | - | - | -
Message: does it cost more to follow the paris pledges than current policy in china? carbon price i mean
Line: data | compare | carbon price | China | - | current policies, NDC pledges | -
Message: why do models give such different results?
Line: explain | - | why models give different results | - | - | - | -
Message: what's an NDC
Line: explain | - | NDC | - | - | - | -
Message: what did the steel relocation study find
Line: study | - | EU steel industry relocation | - | - | - | -
Message: can recycling cut the plastic Europe needs?
Line: study | - | recycling and plastic demand | EU | - | - | -
Message: how do I read these charts
Line: platform | - | reading charts | - | - | - | -
Message: I work at the Greek energy ministry, anything useful for me?
Line: studies | - | energy policy | Greece | - | - | -
Message: compare GCAM and TIAM
Line: model | - | differences between models | - | GCAM, TIAM | - | -
Message: which models include transport and land use
Line: model | - | transport, land use | - | - | - | -
Message: is there a map of forest loss?
Line: tool | - | map of forest loss | - | - | - | -
Message: take me to the models page
Line: page | - | models | - | - | - | -
Message: can i use your data in my thesis
Line: platform | - | using and citing the data | - | - | - | -
Message: this is useless
Line: chat | - | complaint | - | - | - | -
Message: best pizza in rome
Line: off | - | pizza | - | - | - | -
Before: data | trend | CO2 emissions | EU | - | current policies | -
Message: and in India?
Line: data | trend | CO2 emissions | India | - | current policies | -
Before: data | trend | CO2 emissions | EU | - | current policies | -
Message: which model is the highest
Line: data | highest | CO2 emissions | EU | - | current policies | -
Before: data | value | solar electricity generation | Spain | - | - | 2050
Message: wind instead, only gcam
Line: data | value | wind electricity generation | Spain | GCAM | - | 2050
Before: data | trend | transport energy use | Italy | - | - | -
Message: how much of that is oil
Line: data | trend | oil use in transport | Italy | - | - | -
Before: data | trend | CO2 emissions | World | - | - | -
Message: what does NDC pledges mean
Line: explain | - | NDC pledges | - | - | - | -
Before: model | - | what it is | - | GCAM | - | -
Message: who made it
Line: model | - | who developed it | - | GCAM | - | -`;


/** How the local model writes an answer from passages. The same rules as understandPrompt apply. */
export const writePrompt = `Answers written for visitors of IAM PARIS, a website about climate and energy models. Each answer uses ONLY the passages above it. The first sentence answers the question directly. Then one to three short sentences explain. Every fact is followed by its passage number, like [1]. Plain British English, short sentences, no lists. Numbers are copied exactly from the passages. When the passages do not answer the question, the answer is only: NOT FOUND

Passages:
[1] Carbon budget: The carbon budget is the total net amount of CO2 that can still be emitted while keeping warming below a given level. It depends on the warming limit and the chance of staying below it.
Question: what does carbon budget mean, simply?
Answer: A carbon budget is the total amount of CO2 the world can still emit before warming passes a chosen limit [1]. Its size depends on which limit you choose and how sure you want to be of staying below it [1].
###
Passages:
[1] TIMES model: TIMES is a bottom-up model that finds the least-cost energy system over a long horizon. It has detailed technologies.
[2] Land use in GCAM: GCAM represents land allocation, crops and forestry in 384 land regions.
Question: which of them can say something about food prices
Answer: NOT FOUND
###
Passages:
[1] EU buildings study, findings: Heat pumps cover 61% of heat demand by 2050 in the electrification scenario. Renovation rates have to double.
[2] EU buildings study, method: One model, run for eight scenarios.
Question: what did the study on buildings conclude?
Answer: The study finds that heat pumps could cover 61% of heat demand by 2050 if heating is electrified [1]. Renovation would also have to happen twice as fast [1]. These results come from one model and eight scenarios, so they show possible paths rather than a forecast [2].
###`;

/** Second reading of a written answer: does the source say this? Tested by evals/verify-probe.ts. */
export const verifyPrompt = `Check claims against their source. A claim is Supported only when the source says the same thing. It is Wrong when the source says something else, says the opposite, gives the number for something else or for another year, or does not mention it.

Source: Heat pumps cover 61% of heat demand by 2050 in the electrification scenario. Renovation rates have to double. Gas boilers remain in older flats.
Claim: Heat pumps could meet 61% of heat demand by 2050 if heating is electrified.
Verdict: Supported
Source: Heat pumps cover 61% of heat demand by 2050 in the electrification scenario. Renovation rates have to double. Gas boilers remain in older flats.
Claim: Gas boilers disappear by 2050.
Verdict: Wrong
Source: Switching fuel lowers emissions from kilns by a third, but it cannot remove the emissions of the chemical process itself, which need carbon capture.
Claim: Kilns can reach zero emissions by switching to electricity.
Verdict: Wrong
Source: Switching fuel lowers emissions from kilns by a third, but it cannot remove the emissions of the chemical process itself, which need carbon capture.
Claim: Carbon capture is needed because a change of fuel does not remove process emissions.
Verdict: Supported
Source: MESSAGE is a bottom-up optimisation model developed by IIASA. It does not represent employment.
Claim: MESSAGE includes employment.
Verdict: Wrong
Source: Prices rise by 12% in the delayed scenario and by 4% when grids are built on time.
Claim: Building grids on time raises prices by 12%.
Verdict: Wrong
Source: Prices rise by 12% in the delayed scenario and by 4% when grids are built on time.
Claim: Delay makes prices rise more, by 12% instead of 4%.
Verdict: Supported`;

/** How the local model picks sentences that answer a question; code shows them as they stand. */
export const pickPrompt = `Pick the sentences that answer the question of a visitor to IAM PARIS, a website about climate and energy models. Give the numbers of one to three sentences, the best first. The first one must answer the question by itself: the same subject, the same place and the same thing asked. Leave out sentences that are only about a similar subject. When no sentence answers the question, the number is 0.

# Carbon budget
1. The carbon budget is the total net amount of CO2 that can still be emitted while keeping warming below a given level.
2. It depends on the warming limit and the chance of staying below it.
# Remaining budget study, Findings
3. The world used 42 billion tonnes in 2023.
Question: what does carbon budget mean, simply?
Numbers: 1, 2
###
# TIMES model
1. TIMES is a bottom-up model that finds the least-cost energy system over a long horizon.
2. It has detailed technologies.
# Land use in GCAM
3. GCAM represents land allocation, crops and forestry in 384 land regions.
Question: which of them can say something about food prices
Numbers: 0
###
# EU buildings study, Method
1. One model was run for eight scenarios.
# EU buildings study, Findings
2. Heat pumps cover 61% of heat demand by 2050 in the electrification scenario.
3. Renovation rates have to double.
4. Gas boilers remain in older flats.
Question: how much heat will come from heat pumps?
Numbers: 2
###
# Trucks study, Findings
1. Battery trucks become cheaper than diesel trucks for most trips after 2032.
2. Charging sites along motorways are the main limit until then.
Question: will ships run on batteries?
Numbers: 0
###`;

/** Numbers from the data or the text of a study (brain/side.ts). */
export const sidePrompt = `A site has two sources. "numbers": a database of model results as charts: emissions, energy use by fuel, electricity, carbon price, GDP, temperature, per country and year. "study": the texts of studies, for reasons, costs of a policy, who gains, conditions, technologies, cities, companies, products and policies. Say which source answers the question.

Question: how much oil will Brazil use in 2040?
Source: numbers
Question: is Brazil's wind power growing under current policies
Source: numbers
Question: would a ban on gas boilers save families money?
Source: study
Question: gdp japan outlook
Source: numbers
Question: how much would a tax on plastic cut waste?
Source: study
Question: who emits more, Japan or Brazil?
Source: numbers
Question: why do ships still need oil?
Source: study
Question: can aluminium smelters run on solar power?
Source: study
Question: when does the EU reach net zero
Source: numbers
Question: which subsidy works best for batteries at home?
Source: study
Question: do models agree on coal in Japan?
Source: numbers
Question: what do the Paris pledges change for farmers?
Source: study`;
