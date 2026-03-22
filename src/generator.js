const DEFAULT_ENUM = ["alpha", "beta", "gamma"];

function normalizeType(type) {
  return type.trim().toLowerCase();
}

function parseEnumValues(type) {
  const match = type.match(/^enum\((.+)\)$/i);
  if (!match) {
    return null;
  }
  return match[1]
    .split("|")
    .map((value) => value.trim())
    .filter(Boolean);
}

export function parseFieldLine(line) {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith("#")) {
    return null;
  }

  const parts = trimmed.split(":").map((part) => part.trim());
  if (parts.length < 2 || parts.length > 3) {
    throw new Error(`Invalid field definition: "${line}"`);
  }

  const [name, rawType, rawRequired = "optional"] = parts;
  if (!name) {
    throw new Error(`Field name is required: "${line}"`);
  }

  const required = rawRequired.toLowerCase();
  if (!["required", "optional"].includes(required)) {
    throw new Error(`Field requirement must be required|optional: "${line}"`);
  }

  const enumValues = parseEnumValues(rawType) || DEFAULT_ENUM;
  const type = normalizeType(rawType);
  const supported =
    ["string", "number", "boolean", "date"].includes(type) || /^enum\(.+\)$/i.test(type);

  if (!supported) {
    throw new Error(`Unsupported field type: "${rawType}"`);
  }

  return {
    name,
    type,
    required: required === "required",
    enumValues
  };
}

export function parseFields(input) {
  return input
    .split(/\r?\n/)
    .map(parseFieldLine)
    .filter(Boolean);
}

function validValue(field) {
  if (field.type === "string") {
    return `${field.name}-ok`;
  }
  if (field.type === "number") {
    return 42;
  }
  if (field.type === "boolean") {
    return true;
  }
  if (field.type === "date") {
    return "2026-03-22";
  }
  if (field.type.startsWith("enum(")) {
    return field.enumValues[0];
  }
  throw new Error(`No valid value generator for type "${field.type}"`);
}

function edgeVariants(field) {
  if (field.type === "string") {
    return [
      ["empty string", ""],
      ["whitespace only", "   "],
      ["very long string", `${field.name}-` + "x".repeat(80)],
      ["special characters", "!@#$%^&*()[]{}<>?/~"]
    ];
  }
  if (field.type === "number") {
    return [
      ["zero", 0],
      ["negative number", -1],
      ["very large number", 999999999],
      ["decimal number", 3.14159]
    ];
  }
  if (field.type === "boolean") {
    return [
      ["false value", false]
    ];
  }
  if (field.type === "date") {
    return [
      ["empty string", ""],
      ["leap day", "2024-02-29"],
      ["far future date", "2099-12-31"],
      ["epoch date", "1970-01-01"]
    ];
  }
  if (field.type.startsWith("enum(")) {
    const fallback = field.enumValues[field.enumValues.length - 1];
    return [
      ["alternate enum value", fallback],
      ["invalid enum value", "not-in-enum"]
    ];
  }
  throw new Error(`No edge variants for type "${field.type}"`);
}

function clonePayload(payload) {
  return JSON.parse(JSON.stringify(payload));
}

export function generateCases(fields) {
  if (!fields.length) {
    return [];
  }

  const baselinePayload = Object.fromEntries(
    fields.map((field) => [field.name, validValue(field)])
  );

  const cases = [
    {
      id: "baseline-valid",
      label: "Baseline valid payload",
      payload: baselinePayload
    }
  ];

  for (const field of fields) {
    if (!field.required) {
      const omitted = clonePayload(baselinePayload);
      delete omitted[field.name];
      cases.push({
        id: `${field.name}-optional-omitted`,
        label: `${field.name}: optional omitted`,
        payload: omitted
      });
    }

    if (field.required) {
      const missing = clonePayload(baselinePayload);
      delete missing[field.name];
      cases.push({
        id: `${field.name}-required-missing`,
        label: `${field.name}: required missing`,
        payload: missing
      });
    }

    for (const [variantLabel, variantValue] of edgeVariants(field)) {
      const payload = clonePayload(baselinePayload);
      payload[field.name] = variantValue;
      cases.push({
        id: `${field.name}-${slugify(variantLabel)}`,
        label: `${field.name}: ${variantLabel}`,
        payload
      });
    }
  }

  const stressPayload = clonePayload(baselinePayload);
  for (const field of fields) {
    const variants = edgeVariants(field);
    stressPayload[field.name] = variants[variants.length - 1][1];
  }
  cases.push({
    id: "compound-stress",
    label: "Compound stress payload",
    payload: stressPayload
  });

  return cases;
}

function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function toMarkdown(cases) {
  const lines = [
    "| Case | Payload |",
    "| --- | --- |"
  ];

  for (const testCase of cases) {
    const payload = JSON.stringify(testCase.payload).replace(/\|/g, "\\|");
    lines.push(`| ${testCase.label} | \`${payload}\` |`);
  }

  return lines.join("\n");
}
