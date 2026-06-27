export interface ParsedJsonl {
  records: Record<string, unknown>[];
  invalid: number;
  errors: string[];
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
