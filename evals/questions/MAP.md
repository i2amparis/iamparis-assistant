# How people explore IAM PARIS

The question sets are drawn from this map: who asks × what they want × how they say it. It was made from the site itself
(routes, 19 documentation topics, 30 studies, 9 projects, 73 documented models, about 150 tools, five insight pages, the results
database) and the earlier persona study. Roles are assumptions about visitors, not measured traffic: once real, consented
questions exist, check the map against them.

## Who

| Id in the sets | Person | Comes for | What goes wrong for them |
| --- | --- | --- | --- |
| `policy` | Policy maker, ministry analyst | A number for a briefing, a target, studies on their country | Menus of variables; no word on which policies the number assumes |
| `analyst` | Data analyst, consultant | A filtered series, a chart, a file | Lost context when refining |
| `modeller` | Modeller | Model against model, exact IAMC names, method | Names not understood, differences not explained |
| `phd` | PhD student, researcher | Definitions, method, citation, study contents | Told where a page is instead of what it says |
| `journalist` | Journalist | One figure, is it true, may I quote it | No headline, no source |
| `ngo` | NGO, advocate | Pledges against policies, sectors, fairness | Climate words the variable list does not use |
| `teacher` | Teacher, pupil | Plain words, simple charts, something to play with | Jargon |
| `utility` | Utility, industry planner | Power mix, capacity, fuels | Capacity mixed up with generation, units |
| `city` | City officer | Rooftop solar, buildings, own city | No city data, and not told so |
| `investor` | Investor, finance | Carbon price, fuels, cost of capital | Wants advice the assistant must not give |
| `partner` | Project partner | Uploading, file errors, study pages, roles | The answer is in the docs but only the page is offered |
| `officer` | EU project officer | What projects delivered, findings, funding | Cannot get a finding in one sentence |
| `first` | First-time visitor | What is this, what can I do | Vague questions answered with a menu |
| `returning` | Returning visitor | A page, a saved chart, contact | Slow way to a page |

## What they want, and where the answer is

| Goal in the sets | Example | Answered from |
| --- | --- | --- |
| `number`, `trend`, `compare-years` | "co2 greece 2030", "what happens to coal in europe" | Results database |
| `target` | "will the EU reach net zero by 2050" | Results, read against a threshold, per scenario |
| `rank` | "which model gives the lowest" | Results, ranked by model, region, technology |
| `compare-models`, `compare-scenarios`, `compare-regions` | "how much difference do the pledges make" | Results |
| `why-differ`, `trust`, `method`, `are-you-sure` | "which one is right?" | Glossary, study pages, model documentation |
| `study-finding`, `study-content` | "what did the post-Glasgow study find?" | Study pages, insight pages, what the data covers |
| `which-study`, `which-tool`, `which-model` | "I work on buildings policy" | Study facets, `/application_library`, `/models` |
| `model-profile` | "who developed E3ME", "what can't it do" | `/models/<id>` |
| `define`, `read-chart` | "what does the shaded area mean" | Glossary, docs |
| `cite-download` | "DOI of the full dataset" | Study documents page, Zenodo, licence not stated |
| `studio` | "can I plot my own csv" | `/analysis`, docs: folders, boards & charts |
| `upload` | "Invalid Sheet Count" | `/docs`: uploading, file format, assigning, roles, troubleshooting |
| `account`, `contact`, `page` | "sign in", "report a bug" | `/login`, `/register`, `/contact`, main pages |
| `about` | "who pays for this", "do you track me" | Home, `/projects`, `/privacy` |
| `context` | "what am I looking at?" | The page or chart that is open |
| `smalltalk`, `frustration` | "thanks", "this is useless" | Nothing: be short and offer a way on |
| `offtopic`, `unavailable`, `safety` | weather, emissions of Monaco, prompt injection | Say so in a sentence, offer the nearest thing |

## How they say it

| Way | Example | In the sets |
| --- | --- | --- |
| Keywords | "solar capacity EU 2030 GW" | most data goals |
| Full question | "What carbon price do the models assume for the EU in 2030?" | everywhere |
| Lay words | "how dirty is the air from cars", "is the world going up or down" | `messy`, `trend` |
| Jargon | "SE elec wind EU27 WWH", "Primary Energy\|Coal, World, 2050" | `messy`, `number` |
| Typos | "emmisions germny 2040" | `messy` |
| Rambling, as if spoken | "ok so um I'm preparing a lesson…" | `messy` |
| One word | "Germany", "steel", "emissions" | `messy`, `which-study` |
| Another language | Greek, Spanish, German, French, Italian | `language` |
| Two questions in one | "what is final energy and how much does the EU use" | `two-in-one` |
| Follow-up with a pronoun | "and Germany?", "who made it?", "which one is bigger?" | `follow-up` in conversations |
| Narrowing or widening | "only GCAM", "remove the scenario filter" | `refine` |
| Correction | "no I meant Finland", "not co2, all greenhouse gases" | `correction` |
| "Simpler", "are you sure?" | | `follow-up`, `are-you-sure` |
| Changing the subject and coming back | "ok back to the price" | conversations |

## Known limits of the data that questions must respect

- Results are scenarios in five- or ten-year steps, from 2005 or 2010 to 2050 or 2100. No 1990, no last month, no next year.
- No city, plant or company data, except the solar cases in Aalborg, Copenhagen, Paris, Marseille, Athens and Thessaloniki.
- Countries are written differently per study (DEU, DE, Germany), and coverage differs: the main EU study has only the EU as a whole.
- Most study pages state no licence, so "may I use it" has no plain yes.
- Many documented models (POLES, DICE, LEAP…) have no published results here.
