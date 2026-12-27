# hybrid-dev-2-2

Set `dev` against http://127.0.0.1:8932/api, 2026-12-27 15:08 UTC. 79 cases, 79 turns.

| | |
| --- | --- |
| Turns that do what was asked | 76/79 (96%) |
| ... and keep every rule | 76/79 (96%) |
| Conversations where every turn does what was asked | 0/0 (0%) |
| Time per turn | median 2629 ms, 90% within 11958 ms |

Not what was asked (turns): mentions 3
Rules broken (turns): none

## By goal

| goal | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| which-model | 8/9 (89%) | 8/9 (89%) | 2039 |
| model-profile | 8/9 (89%) | 8/9 (89%) | 2133 |
| study-finding | 10/11 (91%) | 10/11 (91%) | 8569 |
| study-content | 7/7 (100%) | 7/7 (100%) | 3116 |
| which-study | 9/9 (100%) | 9/9 (100%) | 3601 |
| which-tool | 7/7 (100%) | 7/7 (100%) | 2010 |
| define | 13/13 (100%) | 13/13 (100%) | 10646 |
| read-chart | 4/4 (100%) | 4/4 (100%) | 8 |
| trust | 6/6 (100%) | 6/6 (100%) | 8 |
| number | 2/2 (100%) | 2/2 (100%) | 1621 |
| trend | 1/1 (100%) | 1/1 (100%) | 2370 |
| rank | 1/1 (100%) | 1/1 (100%) | 2317 |

## By persona

| persona | does what was asked | and keeps every rule | median ms |
| --- | --- | --- | --- |
| partner | 0/1 (0%) | 0/1 (0%) | 12 |
| policy | 8/9 (89%) | 8/9 (89%) | 2320 |
| phd | 12/13 (92%) | 12/13 (92%) | 4722 |
| utility | 3/3 (100%) | 3/3 (100%) | 2370 |
| investor | 7/7 (100%) | 7/7 (100%) | 2317 |
| officer | 2/2 (100%) | 2/2 (100%) | 3773 |
| modeller | 7/7 (100%) | 7/7 (100%) | 3190 |
| analyst | 3/3 (100%) | 3/3 (100%) | 1534 |
| ngo | 9/9 (100%) | 9/9 (100%) | 3116 |
| city | 5/5 (100%) | 5/5 (100%) | 2351 |
| journalist | 6/6 (100%) | 6/6 (100%) | 23 |
| teacher | 5/5 (100%) | 5/5 (100%) | 2331 |
| first | 9/9 (100%) | 9/9 (100%) | 8 |

## Failures, worst first

### dev-model-profile-09: what is OPEN-PROM and how is it related to PROMETHEUS

- Wanted: The open, improved successor of PROMETHEUS
- Got (12 ms): PROMETHEUS is an energy system model developed by E3Modelling S.A. ⏎ The Prometheus model is a comprehensive world energy model with innovative features: it integrates stochastic relations and so all exogenous variables – parameters are stochastic, following explicit probability distributions, including covariance. Therefore, all model results are also stochastic (probability distributions). [1]
- **mentions** open-prom
- **mentions** open / successor / improved / version

### dev-study-finding-07: what happens to polish cement if the CO2 pipelines are late

- Wanted: It costs more: 820 against 510 million euro by 2040
- Got (8569 ms): Lacking pipelines and onshore storage, the sector cannot substitute local production with cheaper imports, so it front-loads capital into retrofitting kilns with post-combustion capture while depending on sub-optimal logistics. ⏎ Source: Decarbonising the Polish cement sector: Without pipelines, Poland spends more and produces less [1].
- **mentions** 60% / 820 / cost / investment

### dev-which-model-02: what models include water and land?

- Wanted: CLEWs or GCAM
- Got (25 ms): OSeMOSYS covers water land. ⏎ The Models page shows the full coverage of each.
- **mentions** clews / gcam
