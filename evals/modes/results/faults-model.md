# Sample of 40 dev cases (55 turns) with a faulty model

| fault | does what was asked | no reply | says there was an error | says "not published" | no next step | median s | slowest s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| real | 54/55 | 0 | 0 | 0 | 0 | 0.4 | 2.5 |
| hang | 47/55 | 0 | 0 | 1 | 0 | 60.0 | 120.0 |
| stall | 5/55 | 49 | 0 | 0 | 0 | 60.0 | 69.2 |
| http500 | 47/55 | 0 | 0 | 1 | 0 | 0.0 | 0.1 |
| cut | 47/55 | 0 | 0 | 1 | 0 | 0.1 | 0.2 |
| errorline | 47/55 | 0 | 0 | 1 | 0 | 0.0 | 0.1 |
| html | 47/55 | 0 | 0 | 1 | 0 | 0.0 | 0.1 |
| empty | 46/55 | 0 | 0 | 1 | 0 | 0.0 | 0.1 |
| noise | 47/55 | 0 | 0 | 1 | 0 | 0.0 | 0.1 |
| wrongline | 29/55 | 0 | 0 | 17 | 0 | 0.0 | 0.1 |
| crawl | 4/55 | 50 | 0 | 0 | 0 | 60.0 | 69.3 |
| dies:12 | 47/55 | 0 | 0 | 0 | 0 | 0.0 | 3.1 |
| invents | 54/55 | 0 | 0 | 0 | 0 | 1.8 | 3.4 |

Without a model at all (IAM_CLASSIFIER_PROVIDER=manual) these turns score as with http500. `flood` was stopped by hand after 6 minutes: none of its first 7 turns had been answered (see complete-timeout.mjs for why). `real`: the same sample with a working model.
