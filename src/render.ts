import type { DatasetStats } from "./stats.ts";

function cell(value: string): string {
  return value.replace(/\|/g, "\\|");
}

function share(count: number, total: number): string {
  if (total === 0) return "0.0%";
  return `${((count / total) * 100).toFixed(1)}%`;
}

function typeSummary(types: Record<string, number>): string {
  const parts = Object.entries(types).map(([name, count]) => `${name} ${count}`);
  return parts.length === 0 ? "-" : parts.join(", ");
}

export function renderCard(stats: DatasetStats, source: string, title?: string): string {
  const lines: string[] = [];
  lines.push(`# Dataset Card: ${title ?? source}`);
  lines.push("");
  lines.push(`Source: \`${source}\``);
  lines.push("");
  lines.push("## Summary");
  lines.push("");
  lines.push("| Metric | Value |");
  lines.push("| --- | --- |");
  lines.push(`| Rows | ${stats.rows} |`);
  lines.push(`| Invalid lines | ${stats.invalid} |`);
  lines.push(`| Fields | ${stats.fields.length} |`);
  lines.push(`| Duplicate rows | ${stats.duplicates} |`);
  lines.push(`| Label field | ${stats.labelField ?? "none"} |`);
  lines.push(`| Text field | ${stats.textField ?? "none"} |`);
  lines.push(`| Avg chars | ${stats.avgChars} |`);
  lines.push(`| Max chars | ${stats.maxChars} |`);
  lines.push("");
  lines.push("## Fields");
  lines.push("");
  lines.push("| Field | Present | Missing | Types | Distinct |");
  lines.push("| --- | --- | --- | --- | --- |");
  for (const field of stats.fields) {
    lines.push(
      `| ${cell(field.name)} | ${field.present} | ${field.missing} | ${typeSummary(field.types)} | ${field.distinct} |`,
    );
  }
  if (stats.fields.length === 0) lines.push("| - | 0 | 0 | - | 0 |");
  lines.push("");
  lines.push("## Labels");
  lines.push("");
  if (stats.labels.length === 0) {
    lines.push("No label counts available for this file.");
  } else {
    lines.push(`Field: \`${stats.labelField}\``);
    lines.push("");
    lines.push("| Label | Count | Share |");
    lines.push("| --- | --- | --- |");
    for (const item of stats.labels) {
      lines.push(`| ${cell(item.label)} | ${item.count} | ${share(item.count, stats.rows)} |`);
    }
  }
  lines.push("");
  lines.push("## Warnings");
  lines.push("");
  const warnings: string[] = [];
  if (stats.invalid > 0) warnings.push(`${stats.invalid} invalid line(s) skipped.`);
  if (stats.duplicates > 0) warnings.push(`${stats.duplicates} duplicate row(s) found.`);
  if (stats.labelField === null) warnings.push("No label column found; pass --label to set one.");
  if (stats.rows === 0) warnings.push("No rows parsed.");
  if (warnings.length === 0) lines.push("None.");
  else for (const warning of warnings) lines.push(`- ${warning}`);
  lines.push("");
  return lines.join("\n");
}

export function renderJson(stats: DatasetStats): string {
  return `${JSON.stringify(stats, null, 2)}\n`;
}
