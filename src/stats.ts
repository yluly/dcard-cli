export interface FieldStat {
  name: string;
  present: number;
  missing: number;
  types: Record<string, number>;
  distinct: number;
}

export interface LabelCount {
  label: string;
  count: number;
}

export interface DatasetStats {
  rows: number;
  invalid: number;
  fields: FieldStat[];
  labels: LabelCount[];
  labelField: string | null;
  textField: string | null;
  duplicates: number;
  avgChars: number;
  maxChars: number;
}

export interface ParsedJsonl {
  records: Record<string, unknown>[];
  invalid: number;
  errors: string[];
}

export interface SummarizeOptions {
  labelField?: string | null;
  textField?: string | null;
}

export const LABEL_CANDIDATES = ["label", "labels", "category", "class", "intent", "sentiment", "target"];
export const TEXT_CANDIDATES = ["text", "prompt", "input", "content", "question", "sentence", "body"];

export function parseJsonl(text: string): ParsedJsonl {
  const records: Record<string, unknown>[] = [];
  const errors: string[] = [];
  let invalid = 0;
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line.length === 0) continue;
    let value: unknown;
    try {
      value = JSON.parse(line);
    } catch (err) {
      invalid += 1;
      errors.push(`line ${i + 1}: ${(err as Error).message}`);
      continue;
    }
    if (value === null || typeof value !== "object" || Array.isArray(value)) {
      invalid += 1;
      errors.push(`line ${i + 1}: expected a JSON object`);
      continue;
    }
    records.push(value as Record<string, unknown>);
  }
  return { records, invalid, errors };
}

export function typeOf(value: unknown): string {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

export function detectField(records: Record<string, unknown>[], candidates: string[]): string | null {
  if (records.length === 0) return null;
  const counts = new Map<string, number>();
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!candidates.includes(key)) continue;
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  let best: string | null = null;
  let bestCount = 0;
  for (const candidate of candidates) {
    const count = counts.get(candidate) ?? 0;
    if (count > bestCount) {
      best = candidate;
      bestCount = count;
    }
  }
  return bestCount * 2 >= records.length ? best : null;
}

function labelValues(value: unknown): string[] {
  if (typeof value === "string" && value.length > 0) return [value];
  if (Array.isArray(value)) {
    return value.filter((item): item is string => typeof item === "string" && item.length > 0);
  }
  if (typeof value === "number" || typeof value === "boolean") return [String(value)];
  return [];
}

export function countLabels(records: Record<string, unknown>[], field: string): LabelCount[] {
  const counts = new Map<string, number>();
  for (const record of records) {
    for (const label of labelValues(record[field])) {
      counts.set(label, (counts.get(label) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
}

export function summarize(
  records: Record<string, unknown>[],
  invalid: number,
  options: SummarizeOptions = {},
): DatasetStats {
  const names = new Set<string>();
  for (const record of records) {
    for (const key of Object.keys(record)) names.add(key);
  }
  const fields: FieldStat[] = [...names].sort().map((name) => {
    const types: Record<string, number> = {};
    const distinct = new Set<string>();
    let present = 0;
    for (const record of records) {
      if (!(name in record)) continue;
      present += 1;
      const value = record[name];
      const kind = typeOf(value);
      types[kind] = (types[kind] ?? 0) + 1;
      distinct.add(JSON.stringify(value));
    }
    return { name, present, missing: records.length - present, types, distinct: distinct.size };
  });
  const labelField = options.labelField !== undefined
    ? options.labelField
    : detectField(records, LABEL_CANDIDATES);
  const labels = labelField ? countLabels(records, labelField) : [];
  const textField = options.textField !== undefined
    ? options.textField
    : detectField(records, TEXT_CANDIDATES);
  let totalChars = 0;
  let maxChars = 0;
  let textRows = 0;
  if (textField) {
    for (const record of records) {
      const value = record[textField];
      if (typeof value !== "string") continue;
      textRows += 1;
      totalChars += value.length;
      if (value.length > maxChars) maxChars = value.length;
    }
  }
  const seen = new Set<string>();
  let duplicates = 0;
  for (const record of records) {
    const key = JSON.stringify(record);
    if (seen.has(key)) duplicates += 1;
    else seen.add(key);
  }
  return {
    rows: records.length,
    invalid,
    fields,
    labels,
    labelField,
    textField,
    duplicates,
    avgChars: textRows === 0 ? 0 : Math.round(totalChars / textRows),
    maxChars,
  };
}
