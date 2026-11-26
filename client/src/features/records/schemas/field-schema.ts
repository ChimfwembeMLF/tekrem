/**
 * Builds a zod schema from a `DataPage` field config and validates a form before it is sent
 * (Constitution IV, analysis C4). Required fields must be present; numbers must parse; emails
 * must look like emails. Everything else is an optional string.
 */
import { z } from "zod";

import type { Field } from "@/components/erp/data-page";

export interface ValidationResult {
  ok: boolean;
  /** Human-readable messages, shown in a toast. */
  errors: string[];
}

function fieldSchema(field: Field): z.ZodTypeAny {
  if (field.type === "switch") {
    return z.boolean().optional();
  }
  if (field.type === "number") {
    const number = z
      .union([z.number(), z.string()])
      .refine(
        (v) => v === "" || v === null || v === undefined || !Number.isNaN(Number(v)),
        { message: `${field.label} must be a number` },
      );
    return field.required
      ? number.refine((v) => v !== "" && v !== null && v !== undefined, {
          message: `${field.label} is required`,
        })
      : number.optional();
  }
  let text = z.string();
  if (field.type === "email") {
    text = z.string().email(`${field.label} must be a valid email`);
  }
  return field.required
    ? text.min(1, `${field.label} is required`)
    : text.optional().or(z.literal("")).or(z.null());
}

export function buildFieldSchema(fields: Field[]): z.ZodTypeAny {
  const shape: Record<string, z.ZodTypeAny> = {};
  for (const field of fields) {
    shape[field.name] = fieldSchema(field);
  }
  return z.object(shape).passthrough();
}

export function validateFields(
  fields: Field[],
  form: Record<string, unknown>,
): ValidationResult {
  const result = buildFieldSchema(fields).safeParse(form);
  if (result.success) {
    return { ok: true, errors: [] };
  }
  return {
    ok: false,
    errors: result.error.issues.map((issue) => issue.message),
  };
}
