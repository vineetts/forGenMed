import { z, ZodTypeAny } from "zod";

/**
 * Minimal Zod → JSON Schema converter sufficient for Anthropic tool input schemas.
 * Handles object, string, number (with min/max), boolean, enum, array, optional, describe.
 * Pull in `zod-to-json-schema` from npm if/when we need fuller coverage.
 */
export function zodToJsonSchema(schema: ZodTypeAny): Record<string, unknown> {
  return convert(schema);
}

function convert(s: ZodTypeAny): Record<string, unknown> {
  const description = s.description;
  const base: Record<string, unknown> = {};
  if (description) base.description = description;

  if (s instanceof z.ZodOptional) return convert(s.unwrap());
  if (s instanceof z.ZodNullable) return convert(s.unwrap());
  if (s instanceof z.ZodDefault) return convert(s._def.innerType);

  if (s instanceof z.ZodString) return { ...base, type: "string" };

  if (s instanceof z.ZodNumber) {
    const out: Record<string, unknown> = { ...base, type: "number" };
    for (const c of s._def.checks ?? []) {
      if (c.kind === "min") out.minimum = c.value;
      if (c.kind === "max") out.maximum = c.value;
      if (c.kind === "int") out.type = "integer";
    }
    return out;
  }

  if (s instanceof z.ZodBoolean) return { ...base, type: "boolean" };

  if (s instanceof z.ZodEnum) return { ...base, type: "string", enum: s.options };

  if (s instanceof z.ZodArray) {
    const out: Record<string, unknown> = { ...base, type: "array", items: convert(s.element) };
    for (const c of s._def.minLength ? [{ kind: "min", value: s._def.minLength.value }] : []) {
      if (c.kind === "min") out.minItems = c.value;
    }
    if (s._def.maxLength) out.maxItems = s._def.maxLength.value;
    return out;
  }

  if (s instanceof z.ZodObject) {
    const shape = s.shape as Record<string, ZodTypeAny>;
    const properties: Record<string, unknown> = {};
    const required: string[] = [];
    for (const [k, v] of Object.entries(shape)) {
      properties[k] = convert(v);
      if (!(v instanceof z.ZodOptional) && !(v instanceof z.ZodDefault)) {
        required.push(k);
      }
    }
    return { ...base, type: "object", properties, required, additionalProperties: false };
  }

  // Fallback
  return { ...base, type: "object" };
}
