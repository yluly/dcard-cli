# dcard-cli

Turns a JSONL file into a markdown dataset card: row counts, field coverage,
label distribution, duplicate rows, and length stats. No config, no network.

```
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
```

Options: `--label <field>` picks the label column, `--title` sets the card
heading, `--json` prints the raw stats instead of markdown.

Tests: `npm test`.
