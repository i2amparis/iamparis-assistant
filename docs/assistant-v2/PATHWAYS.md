# Every way through IAM PARIS with the assistant

Generated from walks of the running assistant by `node evals/paths.mjs --map …`; do not edit by hand. A walk asks about everything
the site has (28 studies, 70 models, 152 tools, the pages, the guides, 45 quantities in 8 places) and clicks the next steps it is offered.

**4830 steps: 1428 questions and 3402 offered next steps. 14 (0.3%) had a problem, listed at the end.**

A step passes when the reply has a headline, something under it, at least one next step, a place to go that exists, no repeat of the
reply before it, and leads where the question belongs. An offered next step may never end in “I could not find that”.

## The map

```mermaid
flowchart LR
  n0["A study by name"] -->|100%| n1(["A study"])
  n2["On a study page"] -->|100%| n1(["A study"])
  n3["On a model page"] -->|83%| n4(["A model"])
  n3["On a model page"] -->|17%| n1(["A study"])
  n5["Studies on a subject"] -->|96%| n6(["Results list"])
  n7["Says who they are"] -->|67%| n6(["Results list"])
  n7["Says who they are"] -->|33%| n1(["A study"])
  n8["A model by name"] -->|100%| n4(["A model"])
  n9["The platform itself"] -->|34%| n1(["A study"])
  n9["The platform itself"] -->|18%| n6(["Results list"])
  n9["The platform itself"] -->|11%| n10(["Documentation"])
  n11["Models for a subject"] -->|100%| n4(["A model"])
  n12["Tools and maps"] -->|100%| n13(["Application library"])
  n14["A quantity, with or without a place"] -->|80%| n15(["Numbers with a chart"])
  n14["A quantity, with or without a place"] -->|11%| n1(["A study"])
  n16["A question about numbers"] -->|83%| n15(["Numbers with a chart"])
  n16["A question about numbers"] -->|12%| n1(["A study"])
  n17["A page of the site"] -->|14%| n18(["Model comparison and goals"])
  n17["A page of the site"] -->|14%| n19(["Account and workspace"])
  n20["Lost, on any page"] -->|47%| n21(["Words only, with next steps"])
  n20["Lost, on any page"] -->|10%| n18(["Model comparison and goals"])
  n22["Vague, or not our subject"] -->|43%| n21(["Words only, with next steps"])
  n22["Vague, or not our subject"] -->|13%| n23(["Contact"])
  n22["Vague, or not our subject"] -->|13%| n15(["Numbers with a chart"])
  n22["Vague, or not our subject"] -->|10%| n6(["Results list"])
```

## Which question leads where

### A study by name

84 questions, 84 pass. 169 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A study | 100% | “How do I cite the study Where is the world headed??”<br>“How do I cite the study Decipher modelling studies?”<br>“What did the study “Decarbonising the Port of Rotterdam” find?” | Which models are in the study “Where is the world headed?”?<br>Which scenarios are in the study “Where is the world headed?”?<br>Which models are in the study “Decipher modelling studies”?<br>Which scenarios are in the study “Decipher modelling studies”? |

### On a study page

84 questions, 84 pass. 38 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A study | 100% | “which scenarios does it compare”<br>“what is this about?”<br>“how was this modelled?” | What did the study “Where is the world headed?” find?<br>Which variables are in the study “Where is the world headed?”?<br>Which models are in the study “Power to the People transitions in EU cities”?<br>Which scenarios are in the study “Power to the People transitions in EU cities”? |

### On a model page

140 questions, 140 pass. 413 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A model | 83% | “what can this model do”<br>“which studies use it?”<br>“what can this model do” | What does ALADIN cover?<br>Which studies use ALADIN?<br>What does MEDEAS cover?<br>Which studies use MEDEAS? |
| A study | 17% | “which studies use it?”<br>“which studies use it?”<br>“which studies use it?” | What is 42?<br>What does 42 cover?<br>What is NEMESIS 5.0?<br>What does NEMESIS 5.0 cover? |

### Studies on a subject

26 questions, 26 pass. 28 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Results list | 96% | “Studies about transport”<br>“Studies about COVID recovery”<br>“Studies about adaptation” | What did the study “Transportation Transformation” find?<br>Studies about electric vehicles<br>What did the study “COVID recovery packages” find?<br>Studies about jobs & employment |
| A study | 4% | “Studies about health” | Studies about transport<br>Studies about industry |

### Says who they are

9 questions, 9 pass. 4 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Results list | 67% | “I'm a student, what is here for me?”<br>“I'm working at a utility, what is here for me?”<br>“I'm a city planner in Spain, what is here for me?” | What did the study “Decarbonising the Port of Rotterdam” find?<br>Studies about chemicals<br>What did the study “COVID recovery packages” find?<br>Studies about jobs & employment |
| A study | 33% | “I'm a journalist, what is here for me?”<br>“I'm a teacher, what is here for me?”<br>“I'm from an NGO, what is here for me?” | Studies about transport<br>Studies about industry |

### A model by name

140 questions, 140 pass. 420 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A model | 100% | “who developed 42”<br>“What is MENA-EDS model?”<br>“who developed REMIND-MFA” | What is 42?<br>What does 42 cover?<br>What does MENA-EDS model cover?<br>Which studies use MENA-EDS model? |

### The platform itself

342 questions, 342 pass. 264 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A study | 34% | “what does scenario mean”<br>“what does flooding on our coasts cost and does adaptation help”<br>“what does low carbon cement cost” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results?<br>What is DIVA?<br>What did “Decipher modelling studies” find? |
| Results list | 18% | “what topics can I explore here”<br>“which countries are covered”<br>“what does harmonised mean” | Which studies are there?<br>What can you do?<br>Which studies cover Greece?<br>Which studies cover China? |
| Documentation | 11% | “how should I interpret the band”<br>“why is my data not showing”<br>“what is a workspace code” | Why do models disagree?<br>What is the median?<br>How do I upload results?<br>What is the IAMC format? |
| Contact | 9% | “who is behind this”<br>“how do I add my model”<br>“are we too dependent on China for batteries” | Who funds IAM PARIS?<br>Which projects are on the platform?<br>How do I contact you?<br>How many models are there? |
| Studio | 6% | “do I need permission to use a chart”<br>“can I send a chart to a colleague”<br>“how do I use my own data in the studio” | What is IAM PARIS?<br>How do I download the data?<br>How do I save a chart?<br>How do I download a chart as an image? |
| Projects | 4% | “who paid for this research”<br>“how do I stay up to date”<br>“what does IAM mean” | Which projects are on the platform?<br>Who is behind this?<br>How do I contact you?<br>How do CO2 emissions change in the world under current policies? |
| Account and workspace | 4% | “do you charge for access”<br>“how do I create an account”<br>“I lost my password” | Do I need an account?<br>Under what licence is the data?<br>Why should I create an account?<br>How do I contact you? |
| Models list | 4% | “why is there such a big spread between models”<br>“what is an integrated assessment model”<br>“list all models” | Compare GCAM and TIAM<br>What does the shaded band mean?<br>Which models are there?<br>Why do models disagree? |
| Home | 3% | “what does this tool do”<br>“can I write in my own language”<br>“is there a mobile app” | What can I do here?<br>Who is behind this?<br>Where do I start?<br>What can you do? |
| Privacy | 3% | “how do I delete my account”<br>“what data do you collect about me”<br>“do you keep what I type here” | What data do you collect about me?<br>Which studies are on IAM PARIS?<br>Are my chats stored?<br>How do I contact you? |
| Words only, with next steps | 2% | “where do I start”<br>“what can I ask you”<br>“who are you” | How do CO2 emissions change in the EU under current policies?<br>Which model has the most solar electricity in the EU in 2050? |
| Application library | 2% | “what is the application library”<br>“what can't you do”<br>“can you run a new scenario” | Is there a tool for energy communities?<br>Which tools show emissions on a map?<br>Which tools let me build my own scenario?<br>What can you do? |
| Data stories | 1% | “where are the data stories”<br>“what did stakeholders ask the modellers”<br>“how many policy questions were there” | Where did the recovery money go?<br>What stands in the way of mitigation in Kenya?<br>What is IAM COMPACT about?<br>Which studies are there? |
| A model | 1% | “which models are open source”<br>“open source models on the platform”<br>“which models can I run myself” | What is OSeMOSYS?<br>Which model should I use? |

### Models for a subject

26 questions, 26 pass. 57 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| A model | 100% | “Which models cover transport?”<br>“Which models cover behaviour change?”<br>“Which models cover adaptation?” | Compare GCAM and TIAM_Grantham<br>What is GCAM?<br>Compare CLEWs and CLEWs - Ethiopia<br>What is CLEWs? |

### Tools and maps

57 questions, 57 pass. 108 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Application library | 100% | “Is there a tool or map about transport?”<br>“what is CDP Open Data Portal”<br>“what is World Energy & Climate Statistics” | Studies about transport<br>What do models say about transport?<br>Tools with interactive maps<br>Datasets about emissions |

### A quantity, with or without a place

360 questions, 360 pass. 1581 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Numbers with a chart | 80% | “CO2 emissions in the EU”<br>“primary energy”<br>“energy poverty in Switzerland” | When do models reach net zero for CO2 emissions in the EU?<br>Which model gives the highest CO2 emissions in the EU in 2050?<br>Which model gives the highest global primary energy supply in 2050?<br>Compare current policies and NDC pledges for global primary energy supply |
| A study | 11% | “greenhouse gas emissions in the US”<br>“carbon capture in the EU”<br>“energy efficiency in Switzerland” | CO2 emissions in Germany to 2050<br>What did “Circularity in the German chemical industry” find?<br>Electricity by source in the EU<br>What did “Index decomposition analysis” find? |
| A model | 5% | “temperature in Switzerland”<br>“food prices in Greece”<br>“energy efficiency in Nigeria” | Temperature for World<br>Which studies are on IAM PARIS?<br>What data does IAM PARIS have?<br>Energy efficiency for Germany |
| Results list | 4% | “investment in renewables in Greece”<br>“jobs in Switzerland”<br>“energy poverty in Greece” | What did the study “People-centered national energy systems” find?<br>Studies about citizens & prosumers<br>What did the study “COVID recovery packages” find?<br>Studies about covid-19 recovery |

### A question about numbers

42 questions, 42 pass. 203 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Numbers with a chart | 83% | “Do models agree on CO2 emissions?”<br>“Which model shows the highest carbon price in the EU in 2050?”<br>“when does electricity demand peak in the world?” | Compare current policies and NDC pledges for global CO2 emissions<br>How do global CO2 emissions change over time?<br>How far do the models agree on the carbon price in the EU?<br>How does the carbon price in the EU change over time? |
| A study | 12% | “what happens to CO2 emissions if countries keep their pledges?”<br>“why does carbon price change?”<br>“why does electricity demand change?” | Compare global CO2 emissions under current policies and NDC pledges<br>What did “Post-Glasgow targets” find?<br>How do CO2 emissions change in the world under current policies?<br>Why do models give different results? |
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

30 questions, 30 pass. 46 next steps clicked from here.

| Leads to | Share | For example | Offered next |
| --- | --- | --- | --- |
| Words only, with next steps | 43% | “ok”<br>“climate”<br>“¿Qué es esto?” | How do CO2 emissions change in the EU under current policies?<br>Which model has the most solar electricity in the EU in 2050? |
| Contact | 13% | “why?”<br>“write my essay about climate change”<br>“should I buy an electric car?” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results?<br>Studies about electric cars |
| Numbers with a chart | 13% | “give me data”<br>“2050”<br>“how much CO2 does my car emit” | When do models reach net zero for global CO2 emissions?<br>Which model gives the highest global CO2 emissions in 2050?<br>Compare current policies and NDC pledges for global CO2 emissions<br>When do models reach net zero for global CO2 emissions from transport? |
| Results list | 10% | “?”<br>“what's new”<br>“what should governments do?” | How much CO2 does the EU emit in 2050?<br>What did the EU path to net zero study find?<br>Which studies are there?<br>What can you do? |
| A study | 7% | “energy”<br>“is climate change real” | Studies about transport<br>Studies about industry<br>Global CO2 emissions under current policies<br>What happens to emissions if countries keep their Glasgow pledges? |
| Models list | 3% | “what else” | Which model should I use?<br>Which models cover land use? |
| A model | 3% | “GCAM” | What does GCAM cover?<br>Which studies use GCAM? |
| Home | 3% | “translate this page” | Where do I start?<br>What can you do? |
| Studio | 3% | “show me a chart” | How do CO2 emissions change in the world under current policies?<br>Why do models give different results? |

## After a next step

Where the clicked next steps lead, by where they were offered.

| Started with | Next steps lead to |
| --- | --- |
| A study by name | A study 67%, Results list 33%, Models list 1% |
| On a study page | Results list 100% |
| On a model page | A model 61%, Home 25%, A study 6%, Numbers with a chart 6%, Models list 3% |
| Studies on a subject | Results list 100% |
| Says who they are | Results list 100% |
| A model by name | A model 72%, Models list 17%, A study 11% |
| The platform itself | Results list 24%, A study 18%, Contact 11%, Models list 8%, Numbers with a chart 8% |
| Models for a subject | Models list 42%, Results list 39%, A model 19% |
| Tools and maps | Application library 57%, Results list 32%, Numbers with a chart 6%, Words only, with next steps 4% |
| A quantity, with or without a place | Numbers with a chart 95%, Results list 2%, A study 2%, Privacy 1%, Documentation 0% |
| A question about numbers | Numbers with a chart 95%, Models list 3%, A study 2% |
| A page of the site | A study 15%, Documentation 15%, Results list 9%, Models list 9%, Words only, with next steps 9% |
| Lost, on any page | Results list 21%, Models list 18%, Numbers with a chart 16%, Contact 8%, Studio 8% |
| Vague, or not our subject | Numbers with a chart 41%, Results list 26%, Models list 11%, A study 11%, Words only, with next steps 7% |

## Follow-ups people type

What people say next in their own words, typed after 10 kinds of answer: 146 follow-ups, 3 with a problem.
Run by `evals/followups.mjs`; a follow-up passes when the reply is of the right kind or names what was asked, says something new and offers a next step.

```mermaid
flowchart LR
  s0["After a trend"] -->|27| k_Numberswithachart(["Numbers with a chart"])
  s0["After a trend"] -->|10| k_Ananswerwithitssource(["An answer with its source"])
  s0["After a trend"] -->|1| k_Guidancewithnextsteps(["Guidance with next steps"])
  s0["After a trend"] -->|1| k_Studies(["Studies"])
  s1["After a comparison"] -->|8| k_Numberswithachart(["Numbers with a chart"])
  s1["After a comparison"] -->|5| k_Ananswerwithitssource(["An answer with its source"])
  s2["After a study"] -->|14| k_Ananswerwithitssource(["An answer with its source"])
  s2["After a study"] -->|3| k_Numberswithachart(["Numbers with a chart"])
  s2["After a study"] -->|2| k_Studies(["Studies"])
  s2["After a study"] -->|1| k_Opensapage(["Opens a page"])
  s3["After a list of studies"] -->|8| k_Studies(["Studies"])
  s3["After a list of studies"] -->|2| k_Ananswerwithitssource(["An answer with its source"])
  s3["After a list of studies"] -->|2| k_Numberswithachart(["Numbers with a chart"])
  s4["After a model"] -->|13| k_Ananswerwithitssource(["An answer with its source"])
  s4["After a model"] -->|3| k_Numberswithachart(["Numbers with a chart"])
  s4["After a model"] -->|1| k_Guidancewithnextsteps(["Guidance with next steps"])
  s4["After a model"] -->|1| k_Opensapage(["Opens a page"])
  s5["After a list of models"] -->|8| k_Ananswerwithitssource(["An answer with its source"])
  s6["After a tool"] -->|6| k_Tools(["Tools"])
  s6["After a tool"] -->|2| k_Ananswerwithitssource(["An answer with its source"])
  s6["After a tool"] -->|1| k_Opensapage(["Opens a page"])
  s6["After a tool"] -->|1| k_Numberswithachart(["Numbers with a chart"])
  s7["After an explanation"] -->|9| k_Ananswerwithitssource(["An answer with its source"])
  s7["After an explanation"] -->|1| k_Numberswithachart(["Numbers with a chart"])
  s8["After nothing found"] -->|4| k_Ananswerwithitssource(["An answer with its source"])
  s8["After nothing found"] -->|1| k_Studies(["Studies"])
  s8["After nothing found"] -->|1| k_Numberswithachart(["Numbers with a chart"])
  s9["After help"] -->|3| k_Guidancewithnextsteps(["Guidance with next steps"])
  s9["After help"] -->|3| k_Ananswerwithitssource(["An answer with its source"])
  s9["After help"] -->|2| k_Numberswithachart(["Numbers with a chart"])
```

### After a trend

| They say | They get | Which begins |
| --- | --- | --- |
| “same for the US” | Numbers with a chart | CO2 emissions in the United States fall by about 20% between 2020 and 2050 under current policies. |
| “without MUSE” | Numbers with a chart | CO2 emissions in the EU fall by about 32% between 2020 and 2050 under current policies, but models differ widely. |
| “only GCAM” | Numbers with a chart | CO2 emissions in the EU fall by about 70% between 2020 and 2050 under current policies, according to GCAM. |
| “compare with China” | Numbers with a chart | China has 3.8 times the CO2 emissions of the EU in 2050: 8.1 against 2.1 billion tonnes under current policies. |
| “why?” | Numbers with a chart | Most of the change comes from CO2 emissions from electricity generation: down by 481 Mt CO2 a year between 2020 and 2050. |
| “by 2040” | Numbers with a chart | CO2 emissions in the EU fall by about 26% between 2020 and 2040 under current policies. |
| “and in India?” | Numbers with a chart | CO2 emissions in India more than double between 2020 and 2050 under current policies, but models differ widely. |
| “and in 2050?” | Numbers with a chart | CO2 emissions in the EU fall to about 2.3 billion tonnes by 2050 under current policies. |
| “do they agree?” | Numbers with a chart | Under current policies, all six models show CO2 emissions in the EU falling by 2050, but they differ on how much. |
| “where does this come from” | An answer with its source | The numbers come from the study “Where is the EU headed?”. |
| “how sure are you” | An answer with its source | Only roughly: 6 models run from 941 to 2,450 Mt CO2/yr in 2050. |
| “in 2030” | Numbers with a chart | CO2 emissions in the EU fall to about 2.7 billion tonnes by 2030 under current policies. |
| “under NDC pledges” | Numbers with a chart | CO2 emissions in the EU fall by about 48% between 2020 and 2050 under NDC pledges. |
| “what about net zero” | Numbers with a chart | Only one of two models, EU-TIMES, reaches net zero CO2 emissions in the EU27, between 2040 and 2050. |
| “which model is highest” | Numbers with a chart | EU-TIMES and E3ME share the highest CO2 emissions in the EU in 2050: 2.45 billion tonnes under current policies. |
| “and the lowest?” | Numbers with a chart | GCAM gives the lowest CO2 emissions in the EU in 2050: 0.94 billion tonnes under current policies. |
| “which study is this” | An answer with its source | The numbers come from the study “Where is the EU headed?”. |
| “show me a table” | Numbers with a chart | Here are the same results, with the numbers in the table. |
| “per person” | Numbers with a chart | CO2 emissions in the EU come to 4.4 tonnes per person in 2050 under current policies. |
| “in percent” | Numbers with a chart | CO2 emissions in the EU change by −33% between 2020 and 2050 under current policies. |
| “simpler please” | Numbers with a chart | In short: CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. |
| “what can be done about it” | Numbers with a chart | The results show where most is left to cut: transport is the largest of the four in CO2 emissions from energy in the EU in 2050, at 0.78 billion tonne |
| “what about methane” | Numbers with a chart | Methane emissions in the EU fall by 13 to 22% between 2020 and 2050 under current policies. |
| “is that a lot” | Numbers with a chart | The world has 19 times the CO2 emissions of the EU in 2050: 39 against 2.1 billion tonnes under current policies. |
| “and solar?” | Numbers with a chart | Solar electricity generation in the EU grows about eightfold between 2020 and 2050 under current policies, but models differ widely. |
| “by sector” | Numbers with a chart | Transport is the largest of the four in CO2 emissions from energy in the EU in 2050, at 0.78 billion tonnes, against 0.26 for industry. |
| “how do I download this” | An answer with its source | Open a study and choose Download data for its results as a CSV file; no account is needed. |
| “make it a bar chart” | Numbers with a chart | Here are the same results; the bar chart is one click away in the Studio. |
| “tell me more” | Numbers with a chart | More on this: CO2 emissions in the EU in 2050 are about 22% lower under NDC pledges than under current policies. |
| “are you sure?” | Numbers with a chart | The numbers are the study's published results; I calculate from them and do not estimate. |
| “thanks” | Guidance with next steps | You're welcome. |
| “tell me about GCAM” | An answer with its source | GCAM is a Partial equilibrium model developed by Joint Global Change Research Institute. |
| “no, I meant Greece” | Numbers with a chart | CO2 emissions in Greece fall by about 34% between 2020 and 2050 under current policies, according to E3ME. |
| “what does that mean” | An answer with its source | It means that under current policies, EU emissions fall by about 31% from 2020 to 2050. |
| “studies about this” | Studies | IAM PARIS publishes 28 studies; these four are the usual place to start. |
| “is that good or bad” | An answer with its source | The steel sector's CO2 emissions are not affected by the trade scenarios because the increase in DRI production is offset by the use of hydrogen. |
| “is there a tool for this” | Tools | 30 tools fit; 1.5°C National Pathway Explorer is the closest match. |
| “what about Narnia” | An answer with its source | No study here publishes CO2 emissions for Narnia. |
| “go back” | An answer with its source | When it’s done you are back on Studies, with a note that the study was deleted; it is gone from the site at once. |
| “what is current policies” | An answer with its source | A current policies scenario assumes that only climate policies already implemented are in place and that no further policies are added. |

### After a comparison

| They say | They get | Which begins |
| --- | --- | --- |
| “why is China higher” | An answer with its source | China is 5.3 EJ a year above India in 2050: 6.2 against 0.87. |
| “per person” | Numbers with a chart | Per person, China has the most solar electricity generation in 2050: 4.6 GJ, against 0.52 in India under current policies. |
| “add the US” | Numbers with a chart | China is the highest of the three on solar electricity generation in 2050, at 6.2 EJ (1,700 TWh), against 0.87 for India under current policies. |
| “how much is that together” | An answer with its source | Together China and India come to 7.1 EJ a year in 2050. |
| “drop India” | Numbers with a chart | Solar electricity generation in China in 2050 is about 7% lower under NDC pledges than under current policies. |
| “in 2030” | Numbers with a chart | China has 3 times the solar electricity generation of India in 2030: 2.2 against 0.75 EJ under current policies. |
| “and wind?” | Numbers with a chart | Solar is 3.4 times as large as wind in electricity generation in China in 2050: 6.2 against 1.8 EJ under current policies. |
| “which grows faster” | An answer with its source | China grows 7.5 times between 2020 and 2050, India grows 5.7 times. |
| “what is the difference” | An answer with its source | China is 5.3 EJ a year above India in 2050: 6.2 against 0.87. |
| “only TIAM” | Numbers with a chart | China has 1.8 times the solar electricity generation of India in 2050: 1.6 against 0.85 EJ under current policies. |
| “who says so” | An answer with its source | The numbers come from the study “Where is the world headed?”. |
| “and in Europe” | Numbers with a chart | Solar electricity generation in the EU in 2050 is almost the same under current policies and under NDC pledges. |
| “ok and nuclear” | Numbers with a chart | Models are split on whether solar or nuclear is higher in electricity generation in China in 2050 under current policies. |

### After a study

| They say | They get | Which begins |
| --- | --- | --- |
| “which models did it use” | An answer with its source | “Where is the EU headed?” has results from Model “42”, ALADIN, E3ME, EU-TIMES, FORECAST, GCAM, GEMINI-E3 and ICES. |
| “how do I cite it” | An answer with its source | Cite “Where is the EU headed?” like this: |
| “is it peer reviewed” | An answer with its source | Some results are peer-reviewed and some are preliminary; a study's page shows its status where the team has recorded one. |
| “which scenarios” | Studies | 6 studies fit scenarios; start with “Where is the world headed?”. |
| “for Greece” | Numbers with a chart | CO2 emissions in Greece fall by about 34% between 2020 and 2050 under current policies, according to E3ME. |
| “what about transport” | Numbers with a chart | Energy use in transport worldwide grows by about 18% between 2020 and 2050 under current policies. |
| “show me the numbers” | Numbers with a chart | Global CO2 emissions rise by about 7% between 2020 and 2050 under current policies. |
| “who made it” | An answer with its source | The study was made by the PARIS REINFORCE project, a stakeholder-driven model inter-comparison. |
| “similar studies” | Studies | These studies are also about current policies. |
| “when was it published” | An answer with its source | The page of “Where is the EU headed?” was last updated in 2025. |
| “what is the main message” | An answer with its source | With current policies, EU CO2 emissions fall by 33% to 45% by 2030 compared with 1990: the old 40% target is within reach, the 55% target is not. |
| “can I trust it” | An answer with its source | Trust them as careful “what if” calculations, not as measurements or forecasts. |
| “why” | An answer with its source | The reasons lie in the models it used and the policies it assumed. |
| “open it” | Opens a page | “Where is the EU headed?” is one click away. |
| “explain it simply” | An answer with its source | An integrated assessment model links the economy, energy, land use, emissions and climate in one framework to explore climate policy. |
| “download the data” | An answer with its source | Open a study and choose Download data for its results as a CSV file; no account is needed. |
| “tell me more” | An answer with its source | “Where is the EU headed?” also answers these questions. |
| “what does it say about hydrogen” | An answer with its source (problem: says the same again) | The study found that with current policies, EU emissions fall by 33% to 45% by 2030 compared with 1990. |
| “the next one” | An answer with its source | The next one is a study of the PARIS REINFORCE project: A stakeholder-driven model inter-comparison assessing where the EU is headed given its current |
| “how was it done” | An answer with its source | A regional workshop was held in Brussels on November 21, 2019, with over 800 invitations sent. |

### After a list of studies

| They say | They get | Which begins |
| --- | --- | --- |
| “the first one” | An answer with its source | Transportation Transformation is a study of the NDC ASPECTS project: An analysis of opportunities and constraints for decarbonisation in the Transport |
| “which is best for a beginner” | Studies | 6 studies fit beginner-friendly studies; start with “Behavioural changes for climate policy”. |
| “newer ones” | Studies | “Circularity in EU passenger cars” was updated last of these. |
| “only about Europe” | Studies | One study fits Transport and EU: “Circularity in EU passenger cars”. |
| “which models do they use” | Studies | The 2 studies use different sets of models. |
| “are there more” | Studies | Those 2 are all there is on this subject. |
| “what did they find” | Studies | 6 studies fit findings; start with “Enhancing renewable energy system metrics”. |
| “what about aviation” | Numbers with a chart | Energy use in transport worldwide grows by about 18% between 2020 and 2050 under current policies. |
| “tell me about the second” | An answer with its source | The study found that circular economy measures could cut steel demand for Europe's passenger cars by up to 13%. |
| “any numbers on that” | Numbers with a chart | Energy use in transport worldwide grows by about 18% between 2020 and 2050 under current policies. |
| “none of these” | Studies | 2 studies fit none; start with “Power to the People transitions in EU cities”. |
| “what about Poland?” | Studies | One study fits Transport: “Circularity in EU passenger cars”. |

### After a model

| They say | They get | Which begins |
| --- | --- | --- |
| “which studies use it” | An answer with its source | GCAM: https://github.com/JGCRI/gcam-core |
| “is it open source” | An answer with its source | GCAM: https://github.com/JGCRI/gcam-core |
| “can I run it myself” | An answer with its source | GCAM: https://github.com/JGCRI/gcam-core |
| “what does it say about coal” | Numbers with a chart | Global primary energy from coal grows by about 4% between 2020 and 2050 under current policies, according to GCAM. |
| “how does it work” | Guidance with next steps (problem: is help, not answer) | I am the IAM PARIS assistant, an AI that answers from the results, studies and models on this site. |
| “in India” | Numbers with a chart | CO2 emissions in India more than double between 2020 and 2050 under current policies, according to GCAM. |
| “is it any good” | An answer with its source | GCAM is used in 13 studies on IAM PARIS, but no model is good for everything. |
| “who developed it” | An answer with its source | GCAM is developed by Joint Global Change Research Institute. |
| “how do I cite it” | An answer with its source | Open the study's Documents page and copy the reference under “Cite this study”. |
| “what are its weaknesses” | An answer with its source | GCAM does not cover adaptation measures, trade policies, investment and public finances. |
| “compare it with TIAM” | An answer with its source | GCAM and TIAM_Grantham are the same kind of model but cover different things. |
| “explain it simply” | An answer with its source | GCAM, simply put: it follows some markets in detail, such as energy and land, and finds the prices at which supply meets demand there. |
| “documentation” | Opens a page | Documentation is here. |
| “show me its results” | Numbers with a chart | Global CO2 emissions rise by about 4% between 2020 and 2050 under current policies, according to GCAM. |
| “what does it not cover” | An answer with its source | GCAM covers Energy sources, Energy transformation, Energy storage and Industry and more. |
| “how is it different from MUSE” | An answer with its source | GCAM and MUSE are different kinds of model: Partial equilibrium and Energy System. |
| “which regions does it have” | An answer with its source | The model has regions. |
| “other models like it” | An answer with its source (problem: gives up) | The model page of GCAM does not say. |

### After a list of models

| They say | They get | Which begins |
| --- | --- | --- |
| “which is the best” | An answer with its source | No single model is best: choose by what it covers and the question you have. |
| “which cover Europe” | An answer with its source | 11 models have published results for EU: Model “42”, ALADIN, E3ME, EU-TIMES, FORECAST and GCAM and more. |
| “how many are there” | An answer with its source | 45, out of the 70 models IAM PARIS documents. |
| “the first one” | An answer with its source | GCAM is a Partial equilibrium model developed by Joint Global Change Research Institute. |
| “who made them” | An answer with its source | HOLISTIC and EPU-NTUA, both in Athens, designed and developed IAM PARIS. |
| “compare the first two” | An answer with its source | SISGEMA comes closest to compare. |
| “what about transport” | An answer with its source | Transport starts furthest behind: Electricity’s share of final energy. |
| “only open source ones” | An answer with its source | OPEN-PROM is an open-source model. |

### After a tool

| They say | They get | Which begins |
| --- | --- | --- |
| “is it free” | An answer with its source | The app library does not record prices. |
| “another one” | Tools | Those are all the library has of that kind. |
| “how do I use it” | An answer with its source | Apps lists 152 climate policy tools and data platforms you can open today. |
| “open it” | Opens a page | NDC Explorer is here. |
| “who made it” | Tools | 6 tools fit; AR5 Scenario Database is the closest match. |
| “what about forests” | Tools | 22 tools fit; Global Forest Watch (GFW) is the closest match. |
| “numbers instead” | Numbers with a chart | Global CO2 emissions in 2050 are about 16% lower under NDC pledges than under current policies. |
| “for Africa” | Tools | 3 tools fit; NDC Ambition Explorer is the closest match. |
| “what data does it use” | Tools | One tool fits: Silicone Python package. |
| “something simpler” | Tools | One tool fits: HectorUI for climate model simulation. |
| “and studies on that” | Studies | 8 studies fit Economy-wide and NDCs; start with “Where is the world headed?”. |

### After an explanation

| They say | They get | Which begins |
| --- | --- | --- |
| “why do they differ” | An answer with its source | Because each model describes the economy, technology and behaviour in its own way, so the same scenario gives different numbers. |
| “are they reliable” | An answer with its source | Trust them as careful “what if” calculations, not as measurements or forecasts. |
| “who uses them” | An answer with its source | Governments, the European Commission, the IPCC and research groups use them to compare climate policies. |
| “show me what they say about the EU” | Numbers with a chart | CO2 emissions in the EU fall by about 31% between 2020 and 2050 under current policies, but models differ widely. |
| “and what is a scenario” | An answer with its source | A scenario is a set of assumptions about the future; a model works out what follows from them. |
| “can you give an example” | An answer with its source | I look up numbers in the studies, make charts, explain studies and models, and find the right page or tool. |
| “what are they not good at” | An answer with its source | I cannot run models or create new scenarios: I only use results and pages already on IAM PARIS. |
| “simpler” | An answer with its source | The model has a simpler structure for other greenhouse gases (CH4, N2O, PFCs, SF6 and HFCs). |
| “which one should I use” | An answer with its source | IAM PARIS documents 70 models, including energy-system and economic models that cover only part of that picture. |
| “how do they work” | An answer with its source | The dashboard covers the everyday work. |

### After nothing found

| They say | They get | Which begins |
| --- | --- | --- |
| “why not” | An answer with its source | The site publishes only what its studies reported, and none reported that. |
| “what do you have then” | An answer with its source | Emissions, energy use, power by source, prices and GDP, for the world, the EU and many countries. |
| “any studies on it” | Studies | IAM PARIS publishes 28 studies; these four are the usual place to start. |
| “who can I ask” | An answer with its source | Write to iamparis-contact@holisticsa.gr or use the form on the contact page. |
| “electricity instead” | Numbers with a chart | Final electricity use in Greece grows by about 36% between 2020 and 2050 under current policies. |
| “and in the EU” | An answer with its source | No study here publishes heat pumps for EU. |

### After help

| They say | They get | Which begins |
| --- | --- | --- |
| “what can you do” | Guidance with next steps | I am the IAM PARIS assistant, an AI that answers from the results, studies and models on this site. |
| “show me something interesting” | Numbers with a chart | China is the highest of the three on solar electricity generation in 2050, at 6.2 EJ (1,700 TWh), against 0.87 for India under current policies. |
| “I am a teacher” | An answer with its source | Start with the big picture, then let people change one thing at a time. |
| “I am a journalist” | An answer with its source | For a story, start with a finding you can quote and check it across models. |
| “surprise me” | Numbers with a chart | China is the highest of the three on solar electricity generation in 2050, at 6.2 EJ (1,700 TWh), against 0.87 for India under current policies. |
| “I don't know where to start” | An answer with its source | Start from a policy question: each study answers one with model results you can open, filter and download. |
| “ok” | Guidance with next steps | Good. |
| “yes” | Guidance with next steps | You're welcome. |


## Problems left

| Asked | After | Problem | Reply |
| --- | --- | --- | --- |
| Which studies use CHANCE? | what can this model do | same reply as before | The model page of CHANCE does not say. |
| Which studies use CONTO? | which studies use it? | same reply as before | The model page of CONTO does not say. |
| Which studies use EPMM? | which studies use it? | same reply as before | The model page of EPMM does not say. |
| Which studies use MANAGE? | what can this model do | same reply as before | The model page of MANAGE does not say. |
| Which studies use POLES? | which studies use it? | same reply as before | POLES has been used to produce scenarios for national and international assessments in the two last IPCC scenarios. |
| Which studies use PowerPlan? | which studies use it? | same reply as before | The model page of PowerPlan does not say. |
| Which studies use GCAM-Europe? | which studies use it? | same reply as before | GCAM-Europe is used in DIAMOND. |
| CO2 emissions from transport worldwide | what would it take to clean up road transport worldwide | same reply as before | It depends on the model: with pledges and long-term targets, CO2 emissions from transport end up 8% to 67% below current policies in 2050. |
| CO2 emissions from transport worldwide | transport energy in the US | same reply as before | It depends on the model: with pledges and long-term targets, CO2 emissions from transport end up 8% to 67% below current policies in 2050. |
| Only EU-TIMES | direct air capture in the EU | an offered next step gives up: IAM PARIS has no published results on direct air capture for EU. | IAM PARIS has no published results on direct air capture for EU. |
| Studies about renewable energy investment | investment in renewables | same reply as before | 5 studies fit Energy supply and Investment & finance; start with “COVID recovery packages”. |
| Show primary energy from coal in China | what happens to coal use if countries keep their pledges? | same reply as before | Primary energy from coal in China falls by about 27% between 2020 and 2050 under NDC pledges. |
| Show hydrogen production in China | what happens to hydrogen if countries keep their pledges? | same reply as before | Hydrogen production in China grows from 0.019 to 0.22 EJ between 2020 and 2050 under NDC pledges. |
| Show final electricity use in China | what happens to electricity demand if countries keep their pledges? | same reply as before | Final electricity use in China grows by about 54% between 2020 and 2050 under NDC pledges. |
