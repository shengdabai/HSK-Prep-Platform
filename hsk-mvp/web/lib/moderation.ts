import { createHash, timingSafeEqual } from "node:crypto";

export {
  assertOfficialEndpoint,
  FORBIDDEN_BYOK_HEADERS,
  moderateInput,
  moderateOutput,
  moderateStructuredOutput,
  rejectByokFields,
  type ModerationResult,
} from "../../../packages/shared/src/moderation";

/**
 * Constant-time admin token check using SHA-256 equal-length 32-byte digests
 * so token length differences never short-circuit or throw in timingSafeEqual.
 */
export function verifyAdminToken(provided: string | null | undefined, expected: string | null | undefined): boolean {
  if (typeof provided !== "string" || typeof expected !== "string") {
    return false;
  }
  if (provided.length === 0 || expected.length === 0) {
    return false;
  }
  const providedDigest = createHash("sha256").update(provided, "utf8").digest();
  const expectedDigest = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(providedDigest, expectedDigest);
}
