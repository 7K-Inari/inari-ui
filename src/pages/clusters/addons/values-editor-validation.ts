import Ajv, { type ErrorObject, type ValidateFunction } from "ajv";
import YAML from "yaml";

// Compiling a schema is the expensive part of ajv; cache validators per
// schema object so per-keystroke validation stays cheap. WeakMap keys let
// catalog refetches (new schema objects) evict naturally.
const validatorCache = new WeakMap<object, ValidateFunction>();

function validatorFor(schema: Record<string, unknown>): ValidateFunction {
  let validator = validatorCache.get(schema);
  if (!validator) {
    validator = new Ajv({ allErrors: true, strict: false }).compile(schema);
    validatorCache.set(schema, validator);
  }
  return validator;
}

export interface ValuesEditorState {
  text: string;
  // Parsed values object; null while the YAML does not parse.
  values: Record<string, unknown> | null;
  errors: string[];
}

// YAML values validation for cluster addons (Feature C decision 4): parses
// YAML client-side and validates the result against the catalog item's
// values.schema.json for the selected version. No schema = lenient allow.
export function validateValuesText(
  text: string,
  schema: Record<string, unknown> | null,
): ValuesEditorState {
  let parsed: unknown;
  try {
    parsed = YAML.parse(text);
  } catch (err) {
    return {
      text,
      values: null,
      errors: [
        `Invalid YAML: ${err instanceof Error ? err.message.split("\n")[0] : "parse error"}`,
      ],
    };
  }
  if (parsed === null || parsed === undefined) parsed = {};
  if (typeof parsed !== "object" || Array.isArray(parsed)) {
    return { text, values: null, errors: ["Values must be a YAML mapping (object)"] };
  }
  const values = parsed as Record<string, unknown>;
  if (!schema || Object.keys(schema).length === 0) {
    return { text, values, errors: [] };
  }
  const validate = validatorFor(schema);
  if (validate(values)) return { text, values, errors: [] };
  const errors = (validate.errors ?? []).map(
    (error: ErrorObject) => `${error.instancePath || "/"} ${error.message ?? "is invalid"}`,
  );
  return { text, values: null, errors };
}
