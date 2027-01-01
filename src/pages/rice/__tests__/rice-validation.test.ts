import { describe, expect, it } from "vitest";

import { ApiError } from "@/api/client";
import {
  classifyRiceError,
  formatRiceScore,
  validateRiceMetadata,
  validateRiceScores,
} from "@/pages/rice/rice-validation";

describe("RICE metadata validation", () => {
  it("accepts Unicode-aware boundaries and an empty description", () => {
    expect(validateRiceMetadata("a".repeat(160), "")).toEqual({});
    expect(validateRiceMetadata("🦊".repeat(160), "d".repeat(4000))).toEqual({});
  });

  it("rejects blank, invalid, or over-limit metadata", () => {
    expect(validateRiceMetadata("  ", "")).toMatchObject({ title: expect.stringMatching(/non-blank|required/i) });
    expect(validateRiceMetadata("a".repeat(161), "d".repeat(4001))).toMatchObject({
      title: expect.stringMatching(/160/),
      description: expect.stringMatching(/4000/),
    });
    expect(validateRiceMetadata("bad\0title", "")).toMatchObject({ title: expect.any(String) });
  });
});

describe("RICE score validation", () => {
  it.each(["0.25", "0.5", "1", "2", "3"])("accepts Impact %s and exact output numbers", (impact) => {
    const result = validateRiceScores({ impact, confidence: "80", effort: "1.25" });
    expect(result.errors).toEqual({});
    expect(result.value).toEqual({ impact: Number(impact), confidence: 80, effort: 1.25 });
  });

  it("rejects unsupported Impact values", () => {
    for (const impact of ["", "1.5", "NaN", "Infinity"]) {
      expect(validateRiceScores({ impact, confidence: "80", effort: "1" }).errors.impact).toMatch(/0.25/);
    }
  });

  it("enforces integer Confidence 0..100", () => {
    expect(validateRiceScores({ impact: "1", confidence: "0", effort: "1" }).errors).toEqual({});
    expect(validateRiceScores({ impact: "1", confidence: "100", effort: "1" }).errors).toEqual({});
    for (const confidence of ["", "-1", "101", "1.5"]) {
      expect(validateRiceScores({ impact: "1", confidence, effort: "1" }).errors.confidence).toMatch(/integer|0.*100/);
    }
  });

  it("enforces finite Effort 0.01..1000 with at most two decimals", () => {
    expect(validateRiceScores({ impact: "1", confidence: "50", effort: "0.01" }).errors).toEqual({});
    expect(validateRiceScores({ impact: "1", confidence: "50", effort: "1000" }).errors).toEqual({});
    for (const effort of ["", "0", "0.001", "1000.01", "1.234", "NaN", "Infinity"]) {
      expect(validateRiceScores({ impact: "1", confidence: "50", effort }).errors.effort).toBeTruthy();
    }
  });
});

describe("RICE errors and server score formatting", () => {
  it("distinguishes revision conflict, finalized, incomplete, unavailable, forbidden, not found, and validation", () => {
    expect(classifyRiceError(new ApiError(409, "rice: revision conflict; current revision is 8"))).toBe("revision_conflict");
    expect(classifyRiceError(new ApiError(409, "finalized RICE proposals are immutable"))).toBe("finalized");
    expect(classifyRiceError(new ApiError(422, "Reach and all manual scores are required"))).toBe("incomplete");
    expect(classifyRiceError(new ApiError(503, "Reach aggregate is unavailable"))).toBe("reach_unavailable");
    expect(classifyRiceError(new ApiError(403, "denied"))).toBe("forbidden");
    expect(classifyRiceError(new ApiError(404, "missing"))).toBe("not_found");
    expect(classifyRiceError(new ApiError(400, "invalid RICE scores"))).toBe("validation");
  });

  it("formats only the server-returned score without calculating a replacement", () => {
    expect(formatRiceScore(undefined)).toBe("Not calculated");
    expect(formatRiceScore(64)).toBe("64");
    expect(formatRiceScore(0.001563)).toBe("0.001563");
    expect(formatRiceScore(1.230000)).toBe("1.23");
  });
});
