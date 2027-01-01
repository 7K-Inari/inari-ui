import { ApiError } from "@/api/client";
import type { UpdateRiceScoresInput } from "@/api/rice";

export type RiceField = "title" | "description" | "impact" | "confidence" | "effort";
export type RiceFieldErrors = Partial<Record<RiceField, string>>;
export interface RiceScoreDraft {
  impact: string;
  confidence: string;
  effort: string;
}
export type RiceMutationKind = "revision_conflict" | "finalized" | "incomplete" | "reach_unavailable" | "forbidden" | "not_found" | "validation" | "other";

export function validateRiceMetadata(title: string, description: string): RiceFieldErrors {
  const errors: RiceFieldErrors = {};
  if (title.includes("\0") || title.trim() === "") {
    errors.title = "Title is required, non-blank, and must not contain invalid text.";
  } else if (Array.from(title).length > 160) {
    errors.title = "Title must contain at most 160 Unicode characters.";
  }
  if (description.includes("\0")) {
    errors.description = "Description must not contain invalid text.";
  } else if (Array.from(description).length > 4000) {
    errors.description = "Description must contain at most 4000 Unicode characters.";
  }
  return errors;
}

export function validateRiceScores(draft: RiceScoreDraft): {
  errors: RiceFieldErrors;
  value?: Omit<UpdateRiceScoresInput, "expectedRevision">;
} {
  const errors: RiceFieldErrors = {};
  const impact = Number(draft.impact);
  if (draft.impact.trim() === "" || ![0.25, 0.5, 1, 2, 3].includes(impact)) {
    errors.impact = "Impact must be one of 0.25, 0.5, 1, 2, or 3.";
  }

  const confidence = Number(draft.confidence);
  if (
    draft.confidence.trim() === "" || !/^-?\d+$/.test(draft.confidence.trim()) ||
    !Number.isInteger(confidence) || confidence < 0 || confidence > 100
  ) {
    errors.confidence = "Confidence must be an integer from 0 to 100.";
  }

  const effortText = draft.effort.trim();
  const effort = Number(effortText);
  const validSyntax = /^(?:\d+(?:\.\d*)?|\.\d+)$/.test(effortText);
  const decimalPlaces = validSyntax ? (effortText.split(".")[1]?.length ?? 0) : 0;
  if (
    effortText === "" || !validSyntax || !Number.isFinite(effort) ||
    effort < 0.01 || effort > 1000 || decimalPlaces > 2
  ) {
    errors.effort = "Effort must be 0.01–1000 person-months with at most two decimal places.";
  }

  if (Object.keys(errors).length > 0) return { errors };
  return { errors, value: { impact, confidence, effort } };
}

export function classifyRiceError(error: unknown): RiceMutationKind {
  if (!(error instanceof ApiError)) return "other";
  const message = error.message.toLowerCase();
  if (error.status === 409 && message.includes("revision conflict")) return "revision_conflict";
  if (error.status === 409 && message.includes("finalized")) return "finalized";
  if (error.status === 422) return "incomplete";
  if (error.status === 503) return "reach_unavailable";
  if (error.status === 403) return "forbidden";
  if (error.status === 404) return "not_found";
  if (error.status === 400 || error.status === 422) return "validation";
  return "other";
}

export function formatRiceScore(value: number | undefined): string {
  if (value === undefined || !Number.isFinite(value)) return "Not calculated";
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 }).format(value);
}
