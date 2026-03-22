import test from "node:test";
import assert from "node:assert/strict";

import { generateCases, parseFields, toMarkdown } from "../src/generator.js";

test("parseFields supports core field types", () => {
  const fields = parseFields([
    "email:string:required",
    "age:number:optional",
    "subscribed:boolean:optional",
    "tier:enum(free|pro|enterprise):required"
  ].join("\n"));

  assert.equal(fields.length, 4);
  assert.equal(fields[0].required, true);
  assert.equal(fields[1].required, false);
  assert.deepEqual(fields[3].enumValues, ["free", "pro", "enterprise"]);
});

test("generateCases includes baseline, required missing, and optional omission", () => {
  const fields = parseFields("email:string:required\nage:number:optional");
  const cases = generateCases(fields);
  const labels = cases.map((testCase) => testCase.label);

  assert.ok(labels.includes("Baseline valid payload"));
  assert.ok(labels.includes("email: required missing"));
  assert.ok(labels.includes("age: optional omitted"));
  assert.ok(labels.includes("Compound stress payload"));
});

test("markdown export includes table rows", () => {
  const fields = parseFields("name:string:required");
  const cases = generateCases(fields);
  const markdown = toMarkdown(cases);

  assert.match(markdown, /\| Case \| Payload \|/);
  assert.match(markdown, /Baseline valid payload/);
  assert.match(markdown, /name: required missing/);
});
