import { describe, expect, it } from "vitest";

import { featureLabel, formatInteger, formatPercentage, formatSigned, reasonLabel } from "@/pages/adoption/format";

describe("adoption formatter adversarial boundaries", () => {
  it("formats integer counts and rejects non-finite values", () => {
    expect(formatInteger(1234)).toBe("1,234");
    expect(formatInteger(-2)).toBe("-2");
    expect(formatInteger(Number.NaN)).toBe("—");
    expect(formatInteger(Infinity)).toBe("—");
  });

  it("preserves tiny nonzero rates instead of rounding them into healthy zeros", () => {
    expect(formatPercentage(0)).toBe("0%");
    expect(formatPercentage(0.001)).toBe("<0.01%");
    expect(formatPercentage(12.345)).toBe("12.35%");
    expect(formatPercentage(Number.NaN)).toBe("—");
  });

  it("keeps signed count and percentage-point units distinct", () => {
    expect(formatSigned(0)).toBe("+0");
    expect(formatSigned(12)).toBe("+12");
    expect(formatSigned(-2.5, " pp")).toBe("-2.5 pp");
    expect(formatSigned(undefined)).toBe("unavailable");
    expect(formatSigned(Number.NaN)).toBe("unavailable");
  });

  it("preserves known definitions and handles future codes without crashing", () => {
    expect(featureLabel("fleet_rollouts")).toBe("Fleet rollouts");
    expect(featureLabel("future_feature")).toBe("future_feature");
    expect(reasonLabel("repair_pending")).toMatch(/bounded aggregate repair/);
    expect(reasonLabel("future_reason")).toMatch(/no zero or estimate/);
    expect(reasonLabel(undefined)).toMatch(/no zero or estimate/);
  });
});
