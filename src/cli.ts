import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { parseJsonl, summarize } from "./stats.ts";
import { renderCard, renderJson } from "./render.ts";

export const USAGE = [
  "usage: dcard <data.jsonl> [options]",
  "",
  "options:",
  "  --out <file>     write the card to a file instead of stdout",
  "  --label <field>  label column to count (default: auto-detect)",
  "  --title <name>   heading used on the card",
  "  --json           print the raw stats as JSON",
  "  -h, --help       show this message",
].join("\n");

interface CliValues {
  out?: string;
  label?: string;
  title?: string;
  json?: boolean;
  help?: boolean;
}

export function run(argv: string[]): number {
  let parsed: { values: CliValues; positionals: string[] };
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        out: { type: "string" },
        label: { type: "string" },
        title: { type: "string" },
        json: { type: "boolean", default: false },
        help: { type: "boolean", short: "h", default: false },
      },
    }) as { values: CliValues; positionals: string[] };
  } catch (err) {
    process.stderr.write(`${(err as Error).message}\n\n${USAGE}\n`);
    return 2;
  }
  const { values, positionals } = parsed;
  if (values.help) {
    process.stdout.write(`${USAGE}\n`);
    return 0;
  }
  const source = positionals[0];
  if (!source) {
    process.stderr.write(`missing input file\n\n${USAGE}\n`);
    return 2;
  }
  let text: string;
  try {
    text = readFileSync(source, "utf8");
  } catch (err) {
    process.stderr.write(`cannot read ${source}: ${(err as Error).message}\n`);
    return 1;
  }
  const parsedJsonl = parseJsonl(text);
  if (parsedJsonl.records.length === 0) {
    process.stderr.write(`no rows parsed from ${source}\n`);
    return 1;
  }
  for (const error of parsedJsonl.errors.slice(0, 3)) {
    process.stderr.write(`warn: ${error}\n`);
  }
  const stats = summarize(parsedJsonl.records, parsedJsonl.invalid, { labelField: values.label });
  const output = values.json ? renderJson(stats) : renderCard(stats, source, values.title);
  if (values.out) {
    try {
      writeFileSync(values.out, output, "utf8");
    } catch (err) {
      process.stderr.write(`cannot write ${values.out}: ${(err as Error).message}\n`);
      return 1;
    }
    process.stderr.write(`wrote ${values.out} (${stats.rows} rows)\n`);
  } else {
    process.stdout.write(output);
  }
  return 0;
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  process.exitCode = run(process.argv.slice(2));
}
