import test from "node:test";
import assert from "node:assert/strict";
import { countLabels, detectField, parseJsonl, summarize, typeOf } from "../src/stats.ts";

const sample = [
  '{"text": "hello world", "label": "greeting"}',
  '{"text": "ship it", "label": "release"}',
  '{"text": "hello world", "label": "greeting"}',
].join("\n");

test("parses valid jsonl rows", () => {
  const parsed = parseJsonl(sample);
  assert.equal(parsed.records.length, 3);
  assert.equal(parsed.invalid, 0);
  assert.equal(parsed.errors.length, 0);
});

test("counts invalid lines", () => {
  const parsed = parseJsonl('{"a":1}\nnot json\n[]\n');
  assert.equal(parsed.records.length, 1);
  assert.equal(parsed.invalid, 2);
  assert.equal(parsed.errors.length, 2);
});

test("detects the label field", () => {
  const parsed = parseJsonl(sample);
  assert.equal(detectField(parsed.records, ["label", "text"]), "label");
});

test("summarizes labels and duplicates", () => {
  const parsed = parseJsonl(sample);
  const stats = summarize(parsed.records, parsed.invalid);
  assert.equal(stats.rows, 3);
  assert.equal(stats.duplicates, 1);
  assert.equal(stats.labelField, "label");
  assert.deepEqual(stats.labels.map((item) => item.label), ["greeting", "release"]);
  assert.equal(stats.labels[0].count, 2);
});

test("text length stats skip non-strings", () => {
  const parsed = parseJsonl('{"text":"abc"}\n{"text":42}\n{"text":"abcdef"}\n');
  const stats = summarize(parsed.records, parsed.invalid);
  assert.equal(stats.avgChars, 5);
  assert.equal(stats.maxChars, 6);
  assert.equal(stats.textField, "text");
});

test("typeOf classifies values", () => {
  assert.equal(typeOf(null), "null");
  assert.equal(typeOf([1]), "array");
  assert.equal(typeOf("x"), "string");
  assert.equal(typeOf(3), "number");
});

test("counts array labels", () => {
  const records = [{ labels: ["a", "b"] }, { labels: ["a"] }];
  assert.deepEqual(countLabels(records, "labels"), [
    { label: "a", count: 2 },
    { label: "b", count: 1 },
  ]);
});
