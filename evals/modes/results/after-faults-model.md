# Sample of 40 dev cases with a faulty model

| fault | does what was asked | no reply | says there was an error | says "not published" | no next step | median s | slowest s |
| --- | --- | --- | --- | --- | --- | --- | --- |
| real | 55/55 | 0 | 0 | 0 | 0 | 5.2 | 31.3 |
| hang | 51/55 | 0 | 0 | 1 | 0 | 60.0 | 120.0 |
| stall | 51/55 | 0 | 0 | 1 | 0 | 60.0 | 120.0 |
| crawl | 51/55 | 0 | 0 | 1 | 0 | 60.0 | 120.0 |
| http500 | 51/55 | 0 | 0 | 1 | 0 | 0.0 | 0.1 |
| wrongline | 30/55 | 0 | 0 | 15 | 0 | 0.0 | 0.1 |
| dies:12 | 51/55 | 0 | 0 | 0 | 0 | 0.0 | 4.9 |
