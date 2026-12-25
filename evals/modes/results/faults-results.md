# Sample of 40 dev cases with a faulty results API

| fault | does what was asked | no reply | says there was an error | says "not published" | no next step | median s | slowest s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ok | 54/55 | 0 | 0 | 0 | 0 | 1.7 | 12.1 |
| slow:1000 | 54/55 | 0 | 0 | 0 | 0 | 2.9 | 12.4 |
| slow:4000 | 54/55 | 0 | 0 | 0 | 0 | 5.1 | 18.4 |
| hang | 28/55 | 0 | 23 | 0 | 0 | 2.3 | 43.1 |
| stall | 2/55 | 50 | 2 | 0 | 0 | 5.4 | 41.8 |
| http500 | 28/55 | 0 | 23 | 0 | 0 | 0.4 | 2.6 |
| html | 28/55 | 0 | 23 | 0 | 0 | 0.8 | 5.1 |
| cut | 28/55 | 0 | 23 | 0 | 0 | 1.2 | 6.7 |
| empty | 30/55 | 0 | 0 | 13 | 0 | 2.0 | 10.8 |
| flaky:30 | 35/55 | 0 | 7 | 10 | 0 | 1.9 | 12.9 |
| after:40 | 32/55 | 0 | 10 | 11 | 0 | 1.9 | 12.8 |
| rows:http500 | 28/55 | 0 | 23 | 0 | 0 | 0.6 | 4.8 |
| rows:hang | 28/55 | 0 | 23 | 0 | 0 | 8.1 | 27.6 |
| lists:modelName | 32/55 | 0 | 0 | 26 | 0 | 0.8 | 14.1 |
| lists:scenario | 32/55 | 0 | 0 | 26 | 0 | 5.4 | 25.1 |
| lists:region | 28/55 | 0 | 23 | 0 | 0 | 5.4 | 29.6 |
