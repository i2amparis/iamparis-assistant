# Sample of 40 dev cases with a faulty results API

| fault | does what was asked | no reply | says there was an error | says "not published" | no next step | median s | slowest s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ok | 55/55 | 0 | 0 | 0 | 0 | 4.9 | 26.1 |
| hang | 29/55 | 0 | 23 | 0 | 0 | 20.8 | 46.4 |
| stall | 29/55 | 19 | 5 | 0 | 0 | 5.2 | 44.8 |
| http500 | 29/55 | 0 | 23 | 0 | 0 | 3.4 | 20.1 |
| empty | 31/55 | 0 | 0 | 13 | 0 | 3.5 | 25.7 |
| flaky:30 | 39/55 | 0 | 13 | 0 | 0 | 2.8 | 25.0 |
| after:40 | 32/55 | 0 | 20 | 0 | 0 | 3.1 | 15.5 |
| rows:http500 | 29/55 | 0 | 23 | 0 | 0 | 3.5 | 17.6 |
| rows:hang | 29/55 | 0 | 23 | 0 | 0 | 12.6 | 25.4 |
| lists:modelName | 29/55 | 0 | 23 | 0 | 0 | 3.5 | 23.5 |
| lists:scenario | 29/55 | 0 | 23 | 0 | 0 | 3.7 | 23.5 |
