# AI promotion eval (spec AC-16)

Compares model sets for AI promotion on 16 synthetic releases. It runs the production prompts,
schemas, grounding and glossary checks, and the one regeneration production allows, then a judge
model scores each draft from 1 to 5.

| Set | Plan | Post copy | Translation |
|---|---|---|---|
| `current` (production defaults) | Sonnet 5.5 | Sonnet 5.5 | Sonnet 5.5 |
| `cheaper` | Haiku 5.5 | Haiku 5.5 | Haiku 5.5 |
| `stronger` | Opus 5.5 | Opus 5.5 | Opus 5.5 |

## Run

From `apps/api`. Without the flag it calls no model: it tests the harness and prints the estimate.

```bash
pnpm eval:promotion
```

The paid run needs all three values and writes `results/report.md` and `results/runs.json`:

```bash
PROMOTION_EVAL_RUN=yes PROMOTION_EVAL_MAX_USD=<approved budget> ANTHROPIC_API_KEY=<key> pnpm eval:promotion
```

Add `PROMOTION_EVAL_TASKS=copy` (any of `plan`, `copy`, `uk`, `pl`, comma-separated) to run and pay
for those tasks only. The judge explains each score in the report.

Before each task the runner checks that the task's estimated maximum still fits the budget, and
stops if it does not. The report then says it is incomplete. Run the same command again to
continue: finished releases and their cost are read from `results/runs.json`. Delete `results/` to
start over. The estimate assumes generous token
counts but is not a provider limit, so also set a spending limit on the key.

## Read the result

- **Bar (proposed, `summarise-runs.ts`):** at least 95 % of drafts accepted and a mean score of 4,
  per task. A cheaper model can therefore win one task.
- **The judge is Opus 5.5,** which also writes the `stronger` drafts and may favour them. Read the
  drafts in the report before changing a default, Ukrainian and Polish above all.
- **Translations** use a different English post per release (`english-posts.ts`) and the artist's own
  form (feminine, masculine or neutral). Runs 1 and 2 used one post for all, so their Ukrainian and
  Polish scores do not compare with later runs.
- **16 releases are a small sample:** treat a small difference in mean score as a tie.
