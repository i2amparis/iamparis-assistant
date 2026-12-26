# Environment of the experiments

Read from the development machine on 26 December 2026, unless another source is named. The runs were made on 25 December 2026. Only the truth check (`ask.mjs`) saved its Node version and commit with its live runs. For the other local runs we assume that nothing changed overnight.

## Development machine (nearly all runs)

| | |
| --- | --- |
| System | Windows 11 Pro, 10.0.26300 |
| Processor, memory | Intel Core i7-13700KF; 32 GB (from [modes/README.md](modes/README.md)) |
| Graphics card | NVIDIA GeForce RTX 5070 Ti, 16,303 MiB, driver 621.47 |
| Node | 24.12.0 (the project asks for 24 or newer) |
| pnpm | 11.25.0, fixed in `package.json`; packages fixed in `pnpm-lock.yaml` |
| TypeScript, Vitest | 7.0.2, 4.1.12 (installed) |
| Ollama | 0.40.13 |

## Language model

| | |
| --- | --- |
| Name | `qwen3:4b` |
| Digest | `359d7dd4bcdab3d86b87d73ac27966f4dbb9f5efdfcc75d34a8764a09474fae7` |
| Size | 4.0B parameters, Q4_K_M, GGUF, 2,497,293,931 bytes |
| Settings in `apps/server/src/brain/llm.ts` | raw completion, temperature 0 unless a call sets another, context 4,096 tokens, kept loaded |

`ollama pull qwen3:4b` may bring a newer build one day. Compare the digest with `ollama list` before comparing scores.

## Server without a GPU (one sample of 39 turns)

From [modes/results/vm-environment.txt](modes/results/vm-environment.txt), at commit 2235186:

| | |
| --- | --- |
| Processor, memory | 16 cores, AMD EPYC-Rome; 62 GB; no GPU |
| Kernel | 5.15.0-204-generic |
| Node, Ollama | 24.22.3, 0.40.13 |
| Model | `qwen3:4b`, ID `359d7dd4bcda` (the same digest), 100% CPU |

## Data

- Results: `https://api.iamparis.eu/results/`, as published on 25 December 2026. The service gives no version number and no full copy was saved. After new results are published, the same question can have another right answer.
- Texts on studies, models, tools and the platform: the files in `data/`, versioned with the code.
- Answers of the results service are kept in `evals/.cache/`, which is not in Git.

## What limits a repeat

- Other programs, often other test runs, used the same GPU. Times from different runs do not compare well.
- Temperature 0 does not make the model fully repeatable; the same question was sometimes read differently.
- Many runs used code that was still being edited. [results/README.md](results/README.md) says where the commit is unknown.
- Server logs are in `evals/.cache/` and are not in Git, except those in `modes/results/`.
