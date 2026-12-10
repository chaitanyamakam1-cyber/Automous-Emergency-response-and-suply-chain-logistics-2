import { z } from "zod";

/**
 * Sanitizes string inputs to prevent XSS or control-character injection.
 */
export function sanitizeText(input: string): string {
  return input
    .replace(/[<>]/g, "")
    .replace(/[\u0000-\u001F\u007F]/g, "")
    .trim();
}

export const SupplyTypeSchema = z.enum([
  "Water",
  "Medical Kits",
  "Food Rations",
  "Power Units",
]);

export const SeverityLevelSchema = z.enum(["Critical", "High", "Moderate"]);

export const SafeIdSchema = z
  .string()
  .min(2, "Identifier is too short")
  .max(64, "Identifier exceeds maximum length")
  .regex(/^[a-zA-Z0-9_-]+$/, "Identifier contains invalid characters");

export const CoordinateRequestSchema = z
  .object({
    zoneId: SafeIdSchema,
    supplyType: SupplyTypeSchema,
    quantity: z
      .number({ invalid_type_error: "Quantity must be a number" })
      .int("Quantity must be an integer")
      .min(10, "Minimum dispatch quantity is 10 units")
      .max(500, "Maximum dispatch quantity is 500 units"),
    urgency: SeverityLevelSchema,
    notes: z
      .string()
      .max(240, "Notes cannot exceed 240 characters")
      .transform(sanitizeText)
      .optional(),
  })
  .strict();

export const ScenarioTypeSchema = z.enum([
  "FLASH_FLOOD",
  "BLOCK_HIGHWAY",
  "MEDICAL_SOS",
  "SEVERE_WIND",
  "RESET",
  "TOGGLE_AUTONOMY",
  "APPROVE_ORDER",
  "FORCE_REROUTE",
]);

export const ScenarioRequestSchema = z
  .object({
    scenario: ScenarioTypeSchema,
    orderId: SafeIdSchema.optional(),
    autonomousMode: z.boolean().optional(),
  })
  .strict();

export type CoordinateRequestInput = z.infer<typeof CoordinateRequestSchema>;
export type ScenarioRequestInput = z.infer<typeof ScenarioRequestSchema>;
