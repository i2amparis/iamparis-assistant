# Every way through IAM PARIS with the assistant

Generated from walks of the running assistant by `node evals/paths.mjs --map …`; do not edit by hand. A walk asks about everything
the site has (28 studies, 70 models, 152 tools, the pages, the guides, 45 quantities in 8 places) and clicks the next steps it is offered.

**4797 steps: 1395 questions and 3402 offered next steps. 14 (0.3%) had a problem, listed at the end.**

A step passes when the reply has a headline, something under it, at least one next step, a place to go that exists, no repeat of the
reply before it, and leads where the question belongs. An offered next step may never end in “I could not find that”.

## The map

```mermaid
flowchart LR
  n0["A study by name"] -->|99%| n1(["A study"])
  n2["On a study page"] -->|100%| n1(["A study"])
  n3["On a model page"] -->|83%| n4(["A model"])
  n3["On a model page"] -->|17%| n1(["A study"])
  n5["Studies on a subject"] -->|96%| n6(["Results list"])
  n7["Says who they are"] -->|67%| n6(["Results list"])
  n7["Says who they are"] -->|22%| n8(["Application library"])
  n7["Says who they are"] -->|11%| n1(["A study"])
  n9["A model by name"] -->|100%| n4(["A model"])
  n10["The platform itself"] -->|23%| n1(["A study"])
  n10["The platform itself"] -->|20%| n6(["Results list"])
  n10["The platform itself"] -->|12%| n11(["Documentation"])
  n10["The platform itself"] -->|10%| n12(["Contact"])
  n13["Models for a subject"] -->|77%| n4(["A model"])
  n13["Models for a subject"] -->|23%| n14(["Models list"])
  n15["Tools and maps"] -->|100%| n8(["Application library"])
  n16["A quantity, with or without a place"] -->|85%| n17(["Numbers with a chart"])
  n18["A question about numbers"] -->|86%| n17(["Numbers with a chart"])
  n19["A page of the site"] -->|14%| n20(["Model comparison and goals"])
  n19["A page of the site"] -->|14%| n21(["Account and workspace"])
  n22["Lost, on any page"] -->|47%| n23(["Words only, with next steps"])
  n22["Lost, on any page"] -->|10%| n20(["Model comparison and goals"])
  n24["Vague, or not our subject"] -->|37%| n23(["Words only, with next steps"])
  n24["Vague, or not our subject"] -->|17%| n6(["Results list"])
  n24["Vague, or not our subject"] -->|17%| n17(["Numbers with a chart"])
  n24["Vague, or not our subject"] -->|10%| n12(["Contact"])
```

## Which question leads where

### A study by name

84 questions, 83 pass. 169 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A study | 99% | “How do I cite the study Where is the world headed??”<br>“What did the study “Decipher modelling studies” find?”<br>“What did the study “Decarbonising the Port of Rotterdam” find?” | Which models are in the study “Where is the world headed?”?<br>Which scenarios are in the study “Where is the world headed?”?<br>Which models are in the study “Decipher modelling studies”?<br>Which scenarios are in the study “Decipher modelling studies”? |
| A model | 1% | “which models are in Decipher modelling studies” | Studies of DECIPHER<br>What is CLIMACRED? |

### On a study page

84 questions, 84 pass. 40 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A study | 100% | “which scenarios does it compare”<br>“what is this about?”<br>“what is this about?” | What did the study “Where is the world headed?” find?<br>Which variables are in the study “Where is the world headed?”?<br>Which models are in the study “Comparison of Fit-for-55 Policy and Cost Optimal Scenarios for the EU”?<br>Which scenarios are in the study “Comparison of Fit-for-55 Policy and Cost Optimal Scenarios for the EU”? |

### On a model page

140 questions, 140 pass. 339 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A model | 83% | “what can this model do”<br>“which studies use it?”<br>“what can this model do” | What does 42 cover?<br>Which studies use 42?<br>What does MEDEAS cover?<br>Which studies are on IAM PARIS? |
| A study | 17% | “which studies use it?”<br>“which studies use it?”<br>“which studies use it?” | What is 42?<br>What does 42 cover?<br>What is NEMESIS 5.0?<br>What does NEMESIS 5.0 cover? |

### Studies on a subject

26 questions, 25 pass. 27 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Results list | 96% | “Studies about transport”<br>“Studies about COVID recovery”<br>“Studies about adaptation” | What did the study “Transportation Transformation” find?<br>Studies about electric vehicles<br>What did the study “COVID recovery packages” find?<br>Studies about jobs & employment |
| A model | 4% | “Studies about health” | What data does IAM PARIS have?<br>Which studies are on IAM PARIS? |

### Says who they are

9 questions, 9 pass. 12 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Results list | 67% | “I'm a journalist, what is here for me?”<br>“I'm working at a utility, what is here for me?”<br>“I'm a city planner in Spain, what is here for me?” | Will the world stay below 2 degrees under current policies?<br>Which countries emit the most CO2 in 2030?<br>What did the study “COVID recovery packages” find?<br>Studies about jobs & employment |
| Application library | 22% | “I'm a student, what is here for me?”<br>“I'm a teacher, what is here for me?” | What is an integrated assessment model?<br>What is a scenario? |
| A study | 11% | “I'm from an NGO, what is here for me?” | Studies about transport<br>Studies about industry |

### A model by name

140 questions, 140 pass. 328 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A model | 100% | “who developed 42”<br>“What is MENA-EDS model?”<br>“who developed REMIND-MFA” | What is 42?<br>What does 42 cover?<br>What does MENA-EDS model cover?<br>Compare MENA-EDS model and GCAM |

### The platform itself

309 questions, 309 pass. 271 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A study | 23% | “what does scenario mean”<br>“could Europe run on renewables only without importing energy”<br>“can cement become climate neutral” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results?<br>What did “Enhancing renewable energy system metrics” find?<br>Which studies are on IAM PARIS? |
| Results list | 20% | “what topics can I explore here”<br>“what regions do you have”<br>“what is each line” | Which studies are there?<br>What can you do?<br>Which studies cover Greece?<br>Which studies cover China? |
| Documentation | 12% | “how should I interpret the band”<br>“what can an editor do”<br>“what is a workspace code” | Why do models disagree?<br>What is the median?<br>How do I upload results?<br>How do I contact you? |
| Contact | 10% | “who is behind this”<br>“can I publish my study here”<br>“can an expert explain the results to us” | Who funds IAM PARIS?<br>Which projects are on the platform?<br>What format do results need?<br>How do I upload results? |
| Studio | 7% | “do I need permission to use a chart”<br>“can I send a chart to a colleague”<br>“can I make a graph from my own file” | What is IAM PARIS?<br>How do I download the data?<br>How do I save a chart?<br>How do I download a chart as an image? |
| Home | 4% | “what does this tool do”<br>“can I write in my own language”<br>“is there a mobile app” | What can I do here?<br>Who is behind this?<br>Where do I start?<br>What can you do? |
| Projects | 4% | “who paid for this research”<br>“is there a newsletter”<br>“is there a political agenda behind this” | Which projects are on the platform?<br>Who is behind this?<br>How do I contact you?<br>Who funds this? |
| Account and workspace | 4% | “do you charge for access”<br>“how do I create an account”<br>“I lost my password” | Do I need an account?<br>Under what licence is the data?<br>Why should I create an account?<br>How do I contact you? |
| Models list | 4% | “why is there such a big spread between models”<br>“what is an integrated assessment model”<br>“list all models” | Compare GCAM and TIAM<br>What does the shaded band mean?<br>Which models are there?<br>Why do models disagree? |
| Application library | 3% | “what is the application library”<br>“can you run a model”<br>“is a climate model the same as a weather forecast model” | Is there a tool for energy communities?<br>Which tools show emissions on a map?<br>Tell me about En-ROADS<br>for pupils |
| Privacy | 3% | “how do I delete my account”<br>“what data do you collect about me”<br>“do you keep what I type here” | What data do you collect about me?<br>Which studies are on IAM PARIS?<br>Are my chats stored?<br>How do I contact you? |
| Words only, with next steps | 2% | “where do I start”<br>“what can I ask you”<br>“who are you” | How do CO2 emissions change in the EU under current policies?<br>Which model has the most solar electricity in the EU in 2050? |
| Numbers with a chart | 2% | “what if countries do nothing”<br>“what happens if we do nothing”<br>“how warm will it get with the policies we have now” | When do models reach net zero for global CO2 emissions?<br>Which model gives the highest global CO2 emissions in 2050?<br>Which model gives the highest global mean temperature in 2050?<br>Compare current policies and NDC pledges for global mean temperature |
| Data stories | 1% | “where are the data stories”<br>“what did stakeholders ask the modellers”<br>“how many policy questions were there” | Where did the recovery money go?<br>What stands in the way of mitigation in Kenya?<br>What is IAM COMPACT about?<br>Which studies are there? |
| A model | 1% | “which models are open source”<br>“open source models on the platform”<br>“which models can I run myself” | What is ATOM?<br>Compare ATOM and CLEWs<br>What is OSeMOSYS?<br>Which model should I use? |

### Models for a subject

26 questions, 26 pass. 59 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A model | 77% | “Which models cover transport?”<br>“Which models cover hydrogen?”<br>“Which models cover adaptation?” | Compare GCAM and TIAM_Grantham<br>What is GCAM?<br>Compare CLEWs and CLEWs - Ethiopia<br>What is CLEWs? |
| Models list | 23% | “Which models cover Greece?”<br>“Which models cover Spain?”<br>“Which models cover India?” | Do models agree on CO2 emissions in Greece?<br>Studies about Greece<br>Do models agree on CO2 emissions in Spain?<br>Studies about Spain |

### Tools and maps

57 questions, 57 pass. 108 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Application library | 100% | “Is there a tool or map about transport?”<br>“what is CDP Open Data Portal”<br>“what is World Energy & Climate Statistics” | Studies about or transport<br>What do models say about or transport?<br>Tools with interactive maps<br>Datasets about emissions |

### A quantity, with or without a place

360 questions, 360 pass. 1696 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Numbers with a chart | 85% | “CO2 emissions in the EU”<br>“primary energy in Brazil”<br>“energy poverty in Switzerland” | When do models reach net zero for CO2 emissions in the EU?<br>Which model gives the highest CO2 emissions in the EU in 2050?<br>Which model gives the highest primary energy supply in Brazil in 2050?<br>Compare current policies and NDC pledges for primary energy supply in Brazil |
| A model | 5% | “temperature in Switzerland”<br>“food prices in the US”<br>“energy poverty” | Temperature for World<br>Which studies are on IAM PARIS?<br>What data does IAM PARIS have?<br>How do CO2 emissions change in the world under current policies? |
| A study | 4% | “temperature in Greece”<br>“steel production”<br>“energy efficiency in Switzerland” | Temperature for World<br>Which studies are on IAM PARIS?<br>Show a chart of steel production<br>Which models are in the study “Implications of EU steel industry relocation”? |
| Results list | 4% | “investment in renewables in Greece”<br>“jobs in Switzerland”<br>“energy poverty in the US” | What did the study “People-centered national energy systems” find?<br>Studies about citizens & prosumers<br>What did the study “COVID recovery packages” find?<br>Studies about covid-19 recovery |
| Contact | 1% | “cost of climate policy”<br>“heat pumps in Nigeria”<br>“heat pumps in Brazil” | Show a chart of the GDP loss from climate policy<br>Studies about climate policy costs<br>Studies about heat pumps<br>How do CO2 emissions change in the world under current policies? |

### A question about numbers

42 questions, 42 pass. 231 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Numbers with a chart | 86% | “Which model shows the highest CO2 emissions in the EU in 2050?”<br>“Which model shows the highest carbon price in the EU in 2050?”<br>“when does electricity demand peak in the world?” | Which model shows the highest CO2 emissions in the EU in 2050, according to the study “EU path to net zero”?<br>How far do the models agree on CO2 emissions in the EU?<br>Which model shows the highest carbon price in the EU in 2050, according to the study “EU path to net zero”?<br>How far do the models agree on the carbon price in the EU? |
| A study | 10% | “why does CO2 emissions change?”<br>“why does electricity demand change?”<br>“why does hydrogen change?” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results? |
| Contact | 2% | “why does solar power change?” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results? |
| Data stories | 2% | “why does coal use change?” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results? |

### A page of the site

28 questions, 28 pass. 33 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Model comparison and goals | 14% | “open the model comparison page”<br>“open the SDG matrix page”<br>“where can I find the SDG matrix” | Compare GCAM and TIAM<br>Which model should I use?<br>What can you do?<br>Which studies are there? |
| Account and workspace | 14% | “open the workspace page”<br>“open the sign in page”<br>“where can I find the sign in” | How do I upload results?<br>How do I get an account?<br>Do I need an account? |
| Results list | 7% | “open the results page”<br>“where can I find the results” | Which studies are about Greece?<br>What did the EU path to net zero study find? |
| Models list | 7% | “open the models page”<br>“where can I find the models” | Which models cover transport?<br>Compare GCAM and TIAM |
| Application library | 7% | “open the application library page”<br>“where can I find the application library” | Tools with interactive maps<br>Is there a game about climate policy? |
| Data stories | 7% | “open the data stories page”<br>“where can I find the data stories” | Where did the recovery money go?<br>What stands in the way of mitigation in Kenya? |
| Contact | 7% | “open the contact page”<br>“where can I find the contact” | Who is behind IAM PARIS?<br>How do I report an error? |
| Documentation | 7% | “open the documentation page”<br>“where can I find the documentation” | What format do results need?<br>How do I upload results? |
| Studio | 7% | “open the Studio page”<br>“where can I find the Studio” | How do I save a chart?<br>How do I download the data? |
| Projects | 7% | “open the projects page”<br>“where can I find the projects” | What is IAM COMPACT about?<br>Who funds this? |
| Home | 7% | “open the home page page”<br>“where can I find the home page” | What can I do here?<br>Which studies are there? |
| Privacy | 7% | “open the privacy policy page”<br>“where can I find the privacy policy” | What can you do?<br>Which studies are there?<br>What is IAM PARIS?<br>How do I download the data? |

### Lost, on any page

60 questions, 60 pass. 38 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Words only, with next steps | 47% | “what can I do here?”<br>“what can I do here?”<br>“I'm lost” | How do CO2 emissions change in the EU under current policies?<br>Which model has the most solar electricity in the EU in 2050? |
| Model comparison and goals | 10% | “where do I start”<br>“where do I start”<br>“I'm lost” | Compare GCAM and TIAM<br>Which model should I use?<br>Which models cover health? |
| Results list | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | Which studies are about Greece?<br>What did the EU path to net zero study find? |
| Models list | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | Which models cover transport?<br>Compare GCAM and TIAM |
| Application library | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | Tools with interactive maps<br>Is there a game about climate policy? |
| Studio | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | How do I save a chart?<br>How do I download the data? |
| Data stories | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | Where did the recovery money go?<br>What stands in the way of mitigation in Kenya? |
| Projects | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | What is IAM COMPACT about?<br>Who funds this? |
| Documentation | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | What format do results need?<br>How do I upload results? |
| Contact | 5% | “where do I start”<br>“explain this”<br>“I'm lost” | Who is behind IAM PARIS?<br>How do I report an error? |
| Home | 2% | “explain this” | What can I do here?<br>Who is behind this? |
| Numbers with a chart | 2% | “explain this” | When do models reach net zero for CO2 emissions in the EU?<br>Which model gives the highest CO2 emissions in the EU in 2050? |

### Vague, or not our subject

30 questions, 30 pass. 51 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Words only, with next steps | 37% | “ok”<br>“climate”<br>“Βοήθεια” | How do CO2 emissions change in the EU under current policies?<br>Which model has the most solar electricity in the EU in 2050? |
| Results list | 17% | “?”<br>“what should governments do?”<br>“should I buy an electric car?” | How much CO2 does the EU emit in 2050?<br>What did the EU path to net zero study find?<br>Compare current policies and net zero for the EU<br>Solar electricity generation in the world |
| Numbers with a chart | 17% | “tell me something interesting”<br>“Europe”<br>“how much CO2 does my car emit” | What does the study “Where is the world headed?” conclude?<br>Show solar electricity generation in China<br>When do models reach net zero for CO2 emissions in the EU?<br>Which model gives the highest CO2 emissions in the EU in 2050? |
| Contact | 10% | “why?”<br>“more”<br>“write my essay about climate change” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results?<br>Which studies are there? |
| Home | 7% | “translate this page”<br>“¿Qué es esto?” | Where do I start?<br>What can you do?<br>What can I do here?<br>Who is behind this? |
| Models list | 3% | “what else” | Which model should I use?<br>Which models cover land use? |
| A study | 3% | “energy” | Studies about transport<br>Studies about industry |
| A model | 3% | “GCAM” | What does GCAM cover?<br>Which studies use GCAM? |
| Studio | 3% | “show me a chart” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results? |

## After a next step

Where the clicked next steps lead, by where they were offered.

| Started with | Next steps lead to |
| --- | --- |
| A study by name | A study 65%, Results list 34%, A model 1%, Models list 1% |
| On a study page | Results list 95%, A study 5% |
| On a model page | A model 46%, Models list 24%, A study 14%, Numbers with a chart 10%, Results list 6% |
| Studies on a subject | Results list 93%, A study 4%, Home 4% |
| Says who they are | Results list 67%, Numbers with a chart 25%, Models list 8% |
| A model by name | A model 55%, Models list 21%, A study 15%, Numbers with a chart 9% |
| The platform itself | Results list 18%, A study 15%, Numbers with a chart 14%, Contact 12%, Documentation 9% |
| Models for a subject | Models list 51%, A model 25%, Results list 24% |
| Tools and maps | Application library 57%, Results list 21%, A study 11%, Numbers with a chart 6%, Words only, with next steps 4% |
| A quantity, with or without a place | Numbers with a chart 93%, A study 4%, Results list 1%, Home 1%, Models list 1% |
| A question about numbers | Numbers with a chart 84%, A study 13%, Models list 3% |
| A page of the site | Documentation 15%, Results list 12%, A study 12%, Models list 9%, Words only, with next steps 9% |
| Lost, on any page | Results list 21%, Numbers with a chart 18%, Models list 18%, Contact 8%, Studio 8% |
| Vague, or not our subject | Numbers with a chart 43%, Results list 22%, Models list 12%, A study 12%, Words only, with next steps 6% |

## Follow-ups people type

What people say next in their own words, typed after 10 kinds of answer: 146 follow-ups, 7 with a problem.
Run by `evals/followups.mjs`; a follow-up passes when the reply is of the right kind or names what was asked, says something new and offers a next step.

```mermaid
flowchart LR
  s0["After a trend"] -->|25| k_Numberswithachart(["Numbers with a chart"])
  s0["After a trend"] -->|12| k_Ananswerwithitssource(["An answer with its source"])
  s0["After a trend"] -->|1| k_Guidancewithnextsteps(["Guidance with next steps"])
  s0["After a trend"] -->|1| k_Tools(["Tools"])
  s1["After a comparison"] -->|8| k_Numberswithachart(["Numbers with a chart"])
  s1["After a comparison"] -->|5| k_Ananswerwithitssource(["An answer with its source"])
  s2["After a study"] -->|15| k_Ananswerwithitssource(["An answer with its source"])
  s2["After a study"] -->|3| k_Numberswithachart(["Numbers with a chart"])
  s2["After a study"] -->|1| k_Studies(["Studies"])
  s2["After a study"] -->|1| k_Opensapage(["Opens a page"])
  s3["After a list of studies"] -->|9| k_Studies(["Studies"])
  s3["After a list of studies"] -->|2| k_Ananswerwithitssource(["An answer with its source"])
  s3["After a list of studies"] -->|1| k_Numberswithachart(["Numbers with a chart"])
  s4["After a model"] -->|14| k_Ananswerwithitssource(["An answer with its source"])
  s4["After a model"] -->|3| k_Numberswithachart(["Numbers with a chart"])
  s4["After a model"] -->|1| k_Opensapage(["Opens a page"])
  s5["After a list of models"] -->|8| k_Ananswerwithitssource(["An answer with its source"])
  s6["After a tool"] -->|5| k_Ananswerwithitssource(["An answer with its source"])
  s6["After a tool"] -->|4| k_Tools(["Tools"])
  s6["After a tool"] -->|1| k_Studies(["Studies"])
  s6["After a tool"] -->|1| k_Numberswithachart(["Numbers with a chart"])
  s7["After an explanation"] -->|9| k_Ananswerwithitssource(["An answer with its source"])
  s7["After an explanation"] -->|1| k_Numberswithachart(["Numbers with a chart"])
  s8["After nothing found"] -->|3| k_Ananswerwithitssource(["An answer with its source"])
  s8["After nothing found"] -->|2| k_Numberswithachart(["Numbers with a chart"])
  s8["After nothing found"] -->|1| k_Studies(["Studies"])
  s9["After help"] -->|4| k_Guidancewithnextsteps(["Guidance with next steps"])
  s9["After help"] -->|2| k_Numberswithachart(["Numbers with a chart"])
  s9["After help"] -->|2| k_Ananswerwithitssource(["An answer with its source"])
```

### After a trend

| They say | They get | Which begins |
| --- | --- | --- |
| “same for the US” | Numbers with a chart | CO2 emissions in the United States fall by about 20% between 2020 and 2050 under current policies. |
| “only GCAM” | Numbers with a chart | CO2 emissions in the EU fall by about 70% between 2020 and 2050 under current policies, according to GCAM. |
| “without MUSE” | Numbers with a chart | Without MUSE, CO2 emissions in the EU fall by about 32% between 2020 and 2050 under current policies, but models differ widely. |
| “compare with China” | Numbers with a chart | China has 3.8 times the CO2 emissions of the EU in 2050: 8.1 against 2.1 billion tonnes under current policies. |
| “why?” | Numbers with a chart | Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. |
| “and in India?” | Numbers with a chart | CO2 emissions in India more than double between 2020 and 2050 under current policies, but models differ widely. |
| “by 2040” | Numbers with a chart | CO2 emissions in the EU fall by about 26% between 2020 and 2040 under current policies. |
| “and in 2050?” | Numbers with a chart | CO2 emissions in the EU fall to about 2.3 billion tonnes by 2050 under current policies. |
| “in 2030” | Numbers with a chart | CO2 emissions in the EU fall to about 2.7 billion tonnes by 2030 under current policies. |
| “under NDC pledges” | Numbers with a chart | CO2 emissions in the EU fall by about 48% between 2020 and 2050 under NDC pledges. |
| “which model is highest” | Numbers with a chart | EU-TIMES and E3ME share the highest CO2 emissions in the EU in 2050: 2.45 billion tonnes under current policies. |
| “what about net zero” | Numbers with a chart | Only one of two models, EU-TIMES, reaches net zero CO2 emissions in the EU27, between 2040 and 2050. |
| “and the lowest?” | An answer with its source | GCAM is the lowest of the 6 shown for CO2 emissions in 2050, at 941 Mt CO2 a year under current policies. |
| “do they agree?” | Numbers with a chart | Under current policies, all six models show CO2 emissions in the EU falling by 2050, but they differ on how much. |
| “how sure are you” | An answer with its source | Only roughly: 6 models run from 941 to 2,450 Mt CO2 a year in 2050. |
| “where does this come from” | An answer with its source | The numbers come from the study “Where is the EU headed?”. |
| “which study is this” | An answer with its source | The numbers come from the study “Where is the EU headed?”. |
| “show me a table” | Numbers with a chart | Here are the same results, with the numbers in the table. |
| “per person” | Numbers with a chart | CO2 emissions in the EU come to 4.4 tonnes per person in 2050 under current policies. |
| “in percent” | Numbers with a chart | CO2 emissions in the EU change by −33% between 2020 and 2050 under current policies. |
| “what does that mean” | An answer with its source | It means that from 1990 to 2015, the EU’s annual CO2 emissions decreased by 0.9% each year. |
| “what about methane” | Numbers with a chart | Methane emissions in the EU fall by 13 to 22% between 2020 and 2050 under current policies. |
| “what can be done about it” | Numbers with a chart | The results show where most is left to cut: transport is the largest of the four in CO2 emissions from energy in the EU in 2050, at 0.78 billion tonne |
| “and solar?” | Numbers with a chart | Solar electricity generation in the EU grows about eightfold between 2020 and 2050 under current policies, but models differ widely. |
| “by sector” | Numbers with a chart | Transport is the largest of the four in CO2 emissions from energy in the EU in 2050, at 0.78 billion tonnes, against 0.26 for industry. |
| “is that a lot” | Numbers with a chart | The world has 19 times the CO2 emissions of the EU in 2050: 39 against 2.1 billion tonnes under current policies. |
| “how do I download this” | An answer with its source | Open a study and choose Download data for its results as a CSV file; no account is needed. |
| “make it a bar chart” | Numbers with a chart | Here are the same results; the bar chart is one click away in the Studio. |
| “tell me more” | Numbers with a chart | More on this: CO2 emissions in the EU in 2050 are about 22% lower under NDC pledges than under current policies. |
| “are you sure?” | Numbers with a chart | The numbers are the study's published results; I calculate from them and do not estimate. |
| “simpler please” | An answer with its source | CO2 emissions in the EU fall by about 31% from 2020 to 2050 under current policies. |
| “thanks” | Guidance with next steps | You're welcome. |
| “no, I meant Greece” | Numbers with a chart | CO2 emissions in Greece fall by about 34% between 2020 and 2050 under current policies, according to E3ME. |
| “is that good or bad” | An answer with its source | The steel sector's CO2 emissions are not affected by the trade scenarios because the increase in DRI production is offset by the use of hydrogen. |
| “tell me about GCAM” | An answer with its source | GCAM is a partial equilibrium model developed by Joint Global Change Research Institute. |
| “is there a tool for this” | Tools | 30 tools fit; 1.5°C National Pathway Explorer is the closest match. |
| “what about Narnia” | An answer with its source | No study here publishes CO2 emissions for Narnia. |
| “go back” | An answer with its source | Without it they appear on no study page; delete them in Charts if nobody needs them. |
| “studies about this” | Studies | 14 studies are about EU; start with “Where is the EU headed?”. |
| “what is current policies” | An answer with its source | A current policies scenario assumes that only climate policies already implemented are in place and that no further policies are added. |

### After a comparison

| They say | They get | Which begins |
| --- | --- | --- |
| “why is China higher” | An answer with its source | China is 5.3 EJ a year above India in 2050: 6.2 against 0.87. |
| “add the US” | Numbers with a chart | China is the highest of the three on solar electricity generation in 2050, at 6.2 EJ (1,700 TWh), against 0.87 for India under current policies. |
| “drop India” | Numbers with a chart | Solar electricity generation in China in 2050 is about 7% lower under NDC pledges than under current policies. |
| “and wind?” | Numbers with a chart | Solar is 3.4 times as large as wind in electricity generation in China in 2050: 6.2 against 1.8 EJ under current policies. |
| “in 2030” | Numbers with a chart | China has 3 times the solar electricity generation of India in 2030: 2.2 against 0.75 EJ under current policies. |
| “per person” | Numbers with a chart | Per person, China has the most solar electricity generation in 2050: 4.6 GJ, against 0.52 in India under current policies. |
| “how much is that together” | An answer with its source | Together China and India come to 7.1 EJ a year in 2050. |
| “which grows faster” | An answer with its source | China grows 7.5 times between 2020 and 2050, India grows 5.7 times. |
| “what is the difference” | An answer with its source | China is 5.3 EJ a year above India in 2050: 6.2 against 0.87. |
| “only TIAM” | Numbers with a chart | China has 1.8 times the solar electricity generation of India in 2050: 1.6 against 0.85 EJ under current policies. |
| “who says so” | An answer with its source | The numbers come from the study “Where is the world headed?”. |
| “and in Europe” | Numbers with a chart | Solar electricity generation in the EU in 2050 is almost the same under current policies and under NDC pledges. |
| “ok and nuclear” | Numbers with a chart | Models are split on whether solar or nuclear is higher in electricity generation in China in 2050 under current policies. |

### After a study

| They say | They get | Which begins |
| --- | --- | --- |
| “which models did it use” | An answer with its source | “Where is the EU headed?” has results for 11 models. |
| “which scenarios” | An answer with its source | “Where is the EU headed?” has results for 2 scenarios: Current policies and NDC pledges. |
| “how do I cite it” | An answer with its source | Cite “Where is the EU headed?” like this: |
| “is it peer reviewed” | An answer with its source | Some results are peer-reviewed and some are preliminary; a study's page shows its status where the team has recorded one. |
| “what about transport” | Numbers with a chart | Energy use in transport in the EU falls by about 17% between 2020 and 2050 under current policies. |
| “who made it” | An answer with its source | The study was made by a group of stakeholders. |
| “similar studies” | Studies | These studies are closest to “Where is the EU headed?”. |
| “for Greece” | Numbers with a chart | CO2 emissions in Greece fall by about 34% between 2020 and 2050 under current policies, according to E3ME. |
| “show me the numbers” | Numbers with a chart | CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. |
| “when was it published” | An answer with its source | The page of “Where is the EU headed?” was last updated in 2025. |
| “what is the main message” | An answer with its source | With current policies, EU CO2 emissions fall by 33% to 45% by 2030 compared with 1990: the old 40% target is within reach, the 55% target is not. |
| “can I trust it” | An answer with its source | Trust them as careful “what if” calculations, not as measurements or forecasts. |
| “why” | An answer with its source | The reasons lie in the models it used and the policies it assumed. |
| “open it” | Opens a page | “Where is the EU headed?” is one click away. |
| “explain it simply” | An answer with its source | An integrated assessment model links the economy, energy, land use, emissions and climate in one framework to explore climate policy. |
| “what does it say about hydrogen” | An answer with its source (problem: says the same again) | The study found that with current policies, EU emissions fall by 33% to 45% by 2030 compared with 1990. |
| “download the data” | An answer with its source | Open a study and choose Download data for its results as a CSV file; no account is needed. |
| “tell me more” | An answer with its source | “Where is the EU headed?” also answers these questions. |
| “how was it done” | An answer with its source | A regional workshop was held in Brussels on November 21, 2019, with over 800 invitations sent. |
| “the next one” | An answer with its source | The next one is a study of the PARIS REINFORCE project: A stakeholder-driven model inter-comparison assessing where the EU is headed given its current |

### After a list of studies

| They say | They get | Which begins |
| --- | --- | --- |
| “the first one” | An answer with its source | Transportation Transformation is a study of the NDC ASPECTS project: An analysis of opportunities and constraints for decarbonisation in the Transport |
| “newer ones” | Studies | “Circularity in EU passenger cars” was updated last of these. |
| “only about Europe” | Studies | One study is about transport and EU: “Circularity in EU passenger cars”. |
| “which models do they use” | Studies | The 2 studies use different sets of models. |
| “are there more” | Studies | Those 2 are all there is on this subject. |
| “tell me about the second” | An answer with its source | The study found that circular economy measures could cut steel demand for Europe's passenger cars by up to 13%. |
| “which is best for a beginner” | Studies (problem: says the same again) | 2 studies are about transport; start with “Transportation Transformation”. |
| “what did they find” | Studies (problem: says the same again) | 2 studies are about transport; start with “Transportation Transformation”. |
| “what about aviation” | Numbers with a chart | Energy use in transport worldwide grows by about 18% between 2020 and 2050 under current policies. |
| “any numbers on that” | Studies (problem: says the same again) | 2 studies are about transport; start with “Transportation Transformation”. |
| “what about Poland?” | Studies | One study is about transport: “Circularity in EU passenger cars”. |
| “none of these” | Studies (problem: says the same again) | 2 studies are about transport; start with “Transportation Transformation”. |

### After a model

| They say | They get | Which begins |
| --- | --- | --- |
| “is it open source” | An answer with its source | GCAM: https://github.com/JGCRI/gcam-core |
| “what does it not cover” | An answer with its source | GCAM does not cover adaptation measures, trade policies, investment and public finances. |
| “can I run it myself” | An answer with its source | GCAM: https://github.com/JGCRI/gcam-core |
| “who developed it” | An answer with its source | GCAM is developed by Joint Global Change Research Institute. |
| “in India” | Numbers with a chart | CO2 emissions in India more than double between 2020 and 2050 under current policies, according to GCAM. |
| “how does it work” | An answer with its source | GCAM, simply put: it follows some markets in detail, such as energy and land, and finds the prices at which supply meets demand there. |
| “is it any good” | An answer with its source | GCAM is used in 13 studies on IAM PARIS, but no model is good for everything. |
| “which regions does it have” | An answer with its source | The GCAM core represents the entire world, but it is constructed with different levels of resolution for each of these different systems. |
| “what does it say about coal” | Numbers with a chart | Global primary energy from coal grows by about 4% between 2020 and 2050 under current policies, according to GCAM. |
| “how do I cite it” | An answer with its source | Open the study's Documents page and copy the reference under “Cite this study”. |
| “what are its weaknesses” | An answer with its source | GCAM does not cover adaptation measures, trade policies, investment and public finances. |
| “which studies use it” | An answer with its source | GCAM is used in 13 studies on IAM PARIS. |
| “explain it simply” | An answer with its source | GCAM, simply put: it follows some markets in detail, such as energy and land, and finds the prices at which supply meets demand there. |
| “documentation” | Opens a page | This opens the documentation. |
| “show me its results” | Numbers with a chart | Global CO2 emissions rise by about 4% between 2020 and 2050 under current policies, according to GCAM. |
| “compare it with TIAM” | An answer with its source | GCAM and TIAM_Grantham are the same kind of model but cover different things. |
| “how is it different from MUSE” | An answer with its source | GCAM and MUSE are different kinds of model: Partial equilibrium and Energy System. |
| “other models like it” | An answer with its source (problem: gives up) | The model page of GCAM does not say. |

### After a list of models

| They say | They get | Which begins |
| --- | --- | --- |
| “which is the best” | An answer with its source | No single model is best: choose by what it covers and the question you have. |
| “which cover Europe” | An answer with its source | 11 models have published results for EU: Model “42”, ALADIN, E3ME, EU-TIMES, FORECAST and GCAM and more. |
| “how many are there” | An answer with its source | 45, out of the 70 models IAM PARIS documents. |
| “who made them” | An answer with its source | HOLISTIC and EPU-NTUA, both in Athens, designed and developed IAM PARIS. |
| “the first one” | An answer with its source | GCAM is a partial equilibrium model developed by Joint Global Change Research Institute. |
| “compare the first two” | An answer with its source | TIAM_Grantham and GCAM are the same kind of model but cover different things. |
| “what about transport” | An answer with its source | Transport starts furthest behind: Electricity’s share of final energy. |
| “only open source ones” | An answer with its source | OPEN-PROM is an open-source model. |

### After a tool

| They say | They get | Which begins |
| --- | --- | --- |
| “how do I use it” | An answer with its source | Open NDC Explorer from its page in the app library. |
| “is it free” | An answer with its source | The library does not record what NDC Explorer costs. |
| “another one” | Tools | Those are all the library has of that kind. |
| “who made it” | An answer with its source | NDC Explorer was made by Deutsches Institut für Entwicklungspolitik (DIE). |
| “what about forests” | Tools | 22 tools fit; Global Forest Watch (GFW) is the closest match. |
| “open it” | An answer with its source | Open NDC Explorer from its page in the app library. |
| “for Africa” | Tools | 3 tools fit; NDC Ambition Explorer is the closest match. |
| “something simpler” | Tools | Those are all the library has of that kind. |
| “and studies on that” | Studies | 8 studies are about economy-wide and NDCs; start with “Where is the world headed?”. |
| “numbers instead” | Numbers with a chart | Global CO2 emissions in 2050 are about 16% lower under NDC pledges than under current policies. |
| “what data does it use” | An answer with its source | The NDC Explorer uses data from countries' (Intended) Nationally Determined Contributions (INDCs/NDCs). |

### After an explanation

| They say | They get | Which begins |
| --- | --- | --- |
| “how do they work” | An answer with its source (problem: says the same again) | An integrated assessment model links the economy, energy, land use, emissions and climate in one framework to explore climate policy. |
| “why do they differ” | An answer with its source | Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. |
| “are they reliable” | An answer with its source | Trust them as careful “what if” calculations, not as measurements or forecasts. |
| “can you give an example” | An answer with its source | I look up numbers in the studies, make charts, explain studies and models, and find the right page or tool. |
| “who uses them” | An answer with its source | Governments, the European Commission, the IPCC and research groups use them to compare climate policies. |
| “show me what they say about the EU” | Numbers with a chart | CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. |
| “and what is a scenario” | An answer with its source | A scenario is a set of assumptions about the future; a model works out what follows from them. |
| “what are they not good at” | An answer with its source | I cannot run models or create new scenarios: I only use results and pages already on IAM PARIS. |
| “simpler” | An answer with its source | The model has a simpler structure for other greenhouse gases (CH4, N2O, PFCs, SF6 and HFCs). |
| “which one should I use” | An answer with its source | IAM PARIS documents 70 models, including energy-system and economic models that cover only part of that picture. |

### After nothing found

| They say | They get | Which begins |
| --- | --- | --- |
| “why not” | An answer with its source | The site publishes only what its studies reported, and none reported that. |
| “what do you have then” | An answer with its source | Emissions, energy use, power by source, prices and GDP, for the world, the EU and many countries. |
| “and in the EU” | Numbers with a chart | CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. |
| “who can I ask” | An answer with its source | Write to iamparis-contact@holisticsa.gr or use the form on the contact page. |
| “electricity instead” | Numbers with a chart | Electricity generation in Greece more than doubles between 2025 and 2050 under business as usual, according to OSeMOSYS-GR. |
| “any studies on it” | Studies | One study is about heat pumps: “Buildings Transformation”. |

### After help

| They say | They get | Which begins |
| --- | --- | --- |
| “what can you do” | Guidance with next steps | I am the IAM PARIS assistant, an AI that answers from the results, studies and models on this site. |
| “show me something interesting” | Numbers with a chart | China is the highest of the three on solar electricity generation in 2050, at 6.2 EJ (1,700 TWh), against 0.87 for India under current policies. |
| “I am a teacher” | An answer with its source | Start with the big picture, then let people change one thing at a time. |
| “I am a journalist” | An answer with its source | For a story, start with a finding you can quote and check it across models. |
| “surprise me” | Numbers with a chart | China is the highest of the three on solar electricity generation in 2050, at 6.2 EJ (1,700 TWh), against 0.87 for India under current policies. |
| “I don't know where to start” | Guidance with next steps | Start with a question, a study or a model. |
| “ok” | Guidance with next steps | Good. |
| “yes” | Guidance with next steps | You're welcome. |


## Problems left

| Asked | After | Problem | Reply |
| --- | --- | --- | --- |
| which models are in Decipher modelling studies |  | does not lead to /results/decipher/decipher-modelling-studies | 4 models are listed for the project DECIPHER: CLIMACRED, DIVA, E3ME 6.1 and GLOBIO. |
| Studies about health |  | does not lead to /^\/results/ | IAM PARIS has no published results on health. |
| What does CHANCE cover? | what can this model do | same reply as before | CHANCE, simply put: it follows the whole economy: prices, trade and production adjust until supply meets demand everywhere. |
| What does OPEN-PROM cover? | what can this model do | same reply as before | OPEN-PROM, simply put: it works out what follows from assumptions about population, growth, technology and policy. |
| Which studies use OPEN-PROM? | what can this model do | same reply as before | OPEN-PROM, simply put: it works out what follows from assumptions about population, growth, technology and policy. |
| What does OMNIA cover? | what can this model do | same reply as before | OMNIA, simply put: it works out what follows from assumptions about population, growth, technology and policy. |
| What does REMIND-MFA cover? | what can this model do | same reply as before | REMIND-MFA, simply put: it works out what follows from assumptions about population, growth, technology and policy. |
| Which studies use REMIND-MFA? | what can this model do | same reply as before | REMIND-MFA, simply put: it works out what follows from assumptions about population, growth, technology and policy. |
| Which models are there? | what is an integrated assessment model | same reply as before | An integrated assessment model links the economy, energy, land use, emissions and climate in one framework to explore climate policy. |
| Studies about Greece | Which models cover Greece? | same reply as before | 1 model has published results for Greece: GLOBIOM. |
| Studies about Poland | Which models cover Poland? | same reply as before | 2 models have published results for Poland: GLOBIOM and ITOM. |
| Studies about Germany | Which models cover Germany? | same reply as before | 4 models have published results for Germany: DLR LEV, GLOBIOM, OPEN-GEM and OPEN-PROM. |
| Studies about Spain | Which models cover Spain? | same reply as before | 1 model has published results for Spain: GLOBIOM. |
| Studies about renewable energy investment | investment in renewables | same reply as before | 5 studies are about energy supply and investment & finance; start with “COVID recovery packages”. |
