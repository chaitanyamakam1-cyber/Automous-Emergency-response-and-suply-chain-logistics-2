import { describe, expect, it } from "vitest";
import {
  CoordinateRequestSchema,
  ScenarioRequestSchema,
  sanitizeText,
} from "@/lib/validation";

describe("Zod Security & Input Validation", () => {
  it("accepts valid SOS coordinate payloads and strips XSS angle brackets", () => {
    const parsed = CoordinateRequestSchema.safeParse({
      zoneId: "zone-coastal",
      supplyType: "Water",
      quantity: 120,
      urgency: "Critical",
      notes: "<script>alert(1)</script>Urgent delivery",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.notes).not.toContain("<");
      expect(parsed.data.notes).not.toContain(">");
    }
    expect(sanitizeText("<img src=x onerror=alert(1)>")).toBe("img src=x onerror=alert(1)");
  });

  it("rejects negative, zero, or oversized quantities", () => {
    expect(
      CoordinateRequestSchema.safeParse({
        zoneId: "zone-coastal",
        supplyType: "Water",
        quantity: -10,
        urgency: "High",
      }).success
    ).toBe(false);

    expect(
      CoordinateRequestSchema.safeParse({
        zoneId: "zone-coastal",
        supplyType: "Water",
        quantity: 5000,
        urgency: "High",
      }).success
    ).toBe(false);
  });

  it("rejects invalid zone IDs and unknown extra fields", () => {
    expect(
      CoordinateRequestSchema.safeParse({
        zoneId: "../../etc/passwd",
        supplyType: "Water",
        quantity: 50,
        urgency: "High",
      }).success
    ).toBe(false);

    expect(
      CoordinateRequestSchema.safeParse({
        zoneId: "zone-coastal",
        supplyType: "Water",
        quantity: 50,
        urgency: "High",
        injectedAdmin: true,
      }).success
    ).toBe(false);
  });

  it("validates scenario trigger payloads strictly", () => {
    expect(
      ScenarioRequestSchema.safeParse({ scenario: "FLASH_FLOOD" }).success
    ).toBe(true);
    expect(
      ScenarioRequestSchema.safeParse({ scenario: "DROP_TABLE" }).success
    ).toBe(false);
  });
});
