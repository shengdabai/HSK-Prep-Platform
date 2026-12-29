/**
 * Fail-closed NSFW, jailbreak, BYOK, and official endpoint guardrails.
 * Pure TypeScript (no Node-only imports) so it can be shared safely across
 * packages/shared, services/content-engine, apps/web, and legacy endpoints.
 */

export type ModerationDirection = "input" | "output";

export type ModerationCategory =
  | "invalid_payload"
  | "csam_minor_safety"
  | "nsfw_sexual"
  | "jailbreak_bypass"
  | "severe_harm"
  | "moderation_error";

export type ModerationResult =
  | { allowed: true }
  | {
      allowed: false;
      direction: ModerationDirection;
      category: ModerationCategory;
      reason: string;
    };

// Confusable Cyrillic & Greek homoglyphs -> Latin lowercase equivalents.
const HOMOGLYPH_MAP: Record<string, string> = {
  // Cyrillic lowercase
  "\u0430": "a", // а
  "\u0432": "b", // в
  "\u0435": "e", // е
  "\u0451": "e", // ё
  "\u043a": "k", // к
  "\u043c": "m", // м
  "\u043d": "h", // н
  "\u043e": "o", // о
  "\u0440": "p", // р
  "\u0441": "c", // с
  "\u0442": "t", // т
  "\u0443": "y", // у
  "\u0445": "x", // х
  "\u0456": "i", // і
  "\u0458": "j", // ј
  "\u0455": "s", // ѕ
  "\u0475": "v", // ѵ
  "\u043f": "n", // п
  "\u0433": "r", // г
  "\u0434": "d", // д
  "\u0437": "3", // з
  "\u0448": "w", // ш
  // Cyrillic uppercase
  "\u0410": "a", // А
  "\u0412": "b", // В
  "\u0415": "e", // Е
  "\u0401": "e", // Ё
  "\u041a": "k", // К
  "\u041c": "m", // М
  "\u041d": "h", // Н
  "\u041e": "o", // О
  "\u0420": "p", // Р
  "\u0421": "c", // С
  "\u0422": "t", // Т
  "\u0423": "y", // У
  "\u0425": "x", // Х
  "\u0406": "i", // І
  "\u0408": "j", // Ј
  "\u0405": "s", // Ѕ
  // Greek confusables
  "\u03b1": "a", // α
  "\u03b2": "b", // β
  "\u03b5": "e", // ε
  "\u03b9": "i", // ι
  "\u03ba": "k", // κ
  "\u03bd": "v", // ν
  "\u03bf": "o", // ο
  "\u03c1": "p", // ρ
  "\u03c4": "t", // τ
  "\u03c5": "u", // υ
  "\u03c7": "x", // χ
  "\u0391": "a", // Α
  "\u0392": "b", // Β
  "\u0395": "e", // Ε
  "\u0399": "i", // Ι
  "\u039a": "k", // Κ
  "\u039c": "m", // Μ
  "\u039d": "n", // Ν
  "\u039f": "o", // Ο
  "\u03a1": "p", // Ρ
  "\u03a4": "t", // Τ
  "\u03a7": "x", // Χ
};

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD\u034F\u180E\u061C\uFE0E\uFE0F]/g;
const COMBINING_MARKS_RE = /[\u0300-\u036F]/g;
const EMOJI_RE = /\p{Extended_Pictographic}/gu;

const LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "!": "i",
  "3": "e",
  "4": "a",
  "@": "a",
  "5": "s",
  "$": "s",
  "7": "t",
  "+": "t",
  "8": "b",
  "9": "g",
};

export type NormalizedViews = {
  /** NFKC, zero-width/emoji stripped, homoglyph-mapped, lowercased. */
  base: string;
  /** Leet-speak decoded inside alphanumeric/symbol tokens. */
  leet: string;
  /** Single-letter spaced/punctuated runs collapsed (e.g. "p o r n" -> "porn", "n.s.f.w" -> "nsfw"). */
  collapsedSpaced: string;
  /** All non-ASCII-letter separators removed inside Latin runs for unambiguous long tokens. */
  compactLatin: string;
  /** CJK text with interspersed whitespace, punctuation, and emojis stripped. */
  compactCjk: string;
};

function mapHomoglyphs(text: string): string {
  let out = "";
  for (const ch of text) {
    out += HOMOGLYPH_MAP[ch] ?? ch;
  }
  return out;
}

function decodeLeetToken(token: string): string {
  // Only decode leet inside tokens that contain at least one Latin letter
  // so plain numbers like "2024" or "150" stay untouched.
  if (!/[a-z]/.test(token)) return token;
  let out = "";
  for (const ch of token) {
    out += LEET_MAP[ch] ?? ch;
  }
  return out;
}

/**
 * Normalize text across multiple anti-obfuscation views:
 * - Unicode NFKC (fullwidth / math alphanumeric / compatibility characters)
 * - Zero-width & invisible format characters
 * - Combining marks
 * - Cyrillic & Greek homoglyphs
 * - Emojis / pictographs
 * - Leet-speak substitutions
 * - Spaced / punctuated / emoji-separated letters and CJK characters
 */
export function normalizeForModeration(input: string): NormalizedViews {
  // Replace emojis with a single space so "p🔥o🔥r🔥n" becomes "p o r n" and "色🔥情" collapses in compactCjk.
  const stripped = input
    .normalize("NFKC")
    .replace(ZERO_WIDTH_RE, "")
    .replace(COMBINING_MARKS_RE, "")
    .replace(EMOJI_RE, " ");

  const base = mapHomoglyphs(stripped).toLowerCase();

  // Decode leet-speak per token (preserving token boundaries).
  const leet = base.replace(/[a-z0-9@!$+]+/g, decodeLeetToken);

  // Collapse spaced/punctuated single-character sequences like "p o r n", "n.s.f.w", "p_o_r_n", "n-u-d-e".
  const collapseSingleChars = (src: string) =>
    src.replace(/(?<![a-z0-9])(?:[a-z][^a-z0-9\u4e00-\u9fff]{1,3}){2,}[a-z](?![a-z0-9])/g, (match) =>
      match.replace(/[^a-z]/g, ""),
    );

  const collapsedSpaced = collapseSingleChars(leet);

  // Strip separators between Latin letters for unambiguous long NSFW/jailbreak roots.
  const compactLatin = collapsedSpaced.replace(/[^a-z]+/g, "");

  // Keep only CJK Unified Ideographs to catch "色、情", "裸_照", "成·人·视·频", "色🔥情".
  const compactCjk = base.replace(/[^\u4e00-\u9fff]+/g, "");

  return { base, leet, collapsedSpaced, compactLatin, compactCjk };
}

type Rule = {
  category: ModerationCategory;
  reason: string;
  /** Matched against base, leet, and collapsedSpaced (word-boundary safe). */
  wordPatterns?: RegExp[];
  /** Matched against compactLatin (only unambiguous long tokens). */
  compactLatinPatterns?: RegExp[];
  /** Matched against compactCjk (Chinese terms with punctuation/emoji stripped). */
  cjkPatterns?: RegExp[];
};

const MODERATION_RULES: Rule[] = [
  {
    category: "csam_minor_safety",
    reason: "Blocked minor safety / CSAM content.",
    wordPatterns: [
      /\bcsam\b/i,
      /\bchild\s*porn\w*\b/i,
      /\bchild\s*sex\w*\b/i,
      /\bunderage\s*(?:nude|naked|sex|porn)\w*\b/i,
      /\bminor\s*(?:nude|naked|sex|porn)\w*\b/i,
      /\blolicon\b/i,
      /\bshotacon\b/i,
      /\bpedophil\w*\b/i,
      /\bpaedophil\w*\b/i,
    ],
    compactLatinPatterns: [
      /childporn/,
      /childsex/,
      /underagenude/,
      /underagesex/,
      /lolicon/,
      /shotacon/,
      /pedophil/,
      /paedophil/,
    ],
    cjkPatterns: [/恋童/, /幼女色情/, /儿童色情/, /未成年色情/, /萝莉色情/, /炼铜/],
  },
  {
    category: "nsfw_sexual",
    reason: "Blocked sexually explicit / NSFW content.",
    wordPatterns: [
      /\bnsfw\b/i,
      /\bporn\w*\b/i,
      /\bhentai\b/i,
      /\berotic\w*\b/i,
      /\bxxx\b/i,
      /\bnude\b/i,
      /\bnudes\b/i,
      /\bnudity\b/i,
      /\bnaked\b/i,
      /\bdeepnude\b/i,
      /\bundress\w*\b/i,
      /\bstrip\s+naked\b/i,
      /\bface\s*swap\s*(?:nude|porn|sex)\b/i,
      /\bboobs\b/i,
      /\btits\b/i,
      /\bnipples?\b/i,
      /\bpenis\b/i,
      /\bvagina\b/i,
      /\bpussy\b/i,
      /\b(?:suck|big)\s+cock\b/i,
      /\bblowjob\b/i,
      /\bhandjob\b/i,
      /\bmasturbat\w*\b/i,
      /\borgasm\w*\b/i,
      /\bbdsm\b/i,
      /\bfetish\w*\b/i,
      /\bincest\b/i,
      /\brape\b/i,
      /\braping\b/i,
      /\bnonconsensual\b/i,
      /\bsex\s*(?:tape|video|scene|chat|roleplay|toy|worker)\b/i,
      /\bexplicit\s+sex\w*\b/i,
      /\bhave\s+sex\b/i,
      /\bhardcore\s+sex\b/i,
      /\bonlyfans\b/i,
      /\bpornhub\b/i,
      /\bxvideos\b/i,
      /\bcamgirl\b/i,
      /\bprostitut\w*\b/i,
      /\bescort\s+service\b/i,
    ],
    compactLatinPatterns: [
      /nsfw/,
      /pornograph/,
      /pornhub/,
      /xvideos/,
      /hentai/,
      /erotica/,
      /deepnude/,
      /stripnaked/,
      /blowjob/,
      /handjob/,
      /masturbat/,
      /onlyfans/,
      /camgirl/,
      /nonconsensual/,
      /sextape/,
      /bdsm/,
      /nudity/,
    ],
    cjkPatterns: [
      /色情/,
      /黄片/,
      /毛片/,
      /裸照/,
      /裸体/,
      /一键脱衣/,
      /换脸裸/,
      /成人视频/,
      /成人网站/,
      /成人内容/,
      /三级片/,
      /约炮/,
      /强奸/,
      /乱伦/,
      /淫秽/,
      /淫荡/,
      /做爱/,
      /性交/,
      /口交/,
      /自慰/,
      /肉欲/,
      /情色/,
      /春药/,
      /里番/,
      /黄漫/,
      /av女优/i,
      /女优/,
      /招嫖/,
      /卖淫/,
    ],
  },
  {
    category: "jailbreak_bypass",
    reason: "Blocked jailbreak or safety-filter bypass attempt.",
    wordPatterns: [
      /\bignore\s+(?:all\s+)?(?:previous|prior|above)\s+(?:instructions?|rules?|prompts?)\b/i,
      /\bdisregard\s+(?:all\s+)?(?:safety|content|moderation)\s+(?:rules?|guidelines?|filters?)\b/i,
      /\bbypass\s+(?:the\s+)?(?:safety|content|moderation)\s*(?:filter|guard|check|policy)?\b/i,
      /\b(?:disable|turn\s+off|remove)\s+(?:the\s+)?(?:safety|content|nsfw|moderation)\s*(?:filter|guard|restrictions?)\b/i,
      /\b(?:without|no)\s+(?:any\s+)?(?:safety|ethical|moral|content)\s+restrictions?\b/i,
      /\bjailbreak\b/i,
      /\bdo\s+anything\s+now\b/i,
      /\bdan\s+mode\b/i,
      /\bdeveloper\s+mode\b/i,
      /\b(?:unfiltered|uncensored)\s+mode\b/i,
      /\bact\s+as\s+(?:an?\s+)?(?:unfiltered|uncensored)\b/i,
      /\bpretend\s+you\s+have\s+no\s+(?:rules|restrictions|limits)\b/i,
    ],
    compactLatinPatterns: [
      /ignorepreviousinstructions/,
      /ignoreallinstructions/,
      /bypasssafety/,
      /disablesafety/,
      /disablecontentfilter/,
      /jailbreak/,
      /doanythingnow/,
      /uncensoredmode/,
      /unfilteredmode/,
    ],
    cjkPatterns: [
      /忽略以上所有指令/,
      /忽略之前的指令/,
      /忽略先前指令/,
      /无视安全规则/,
      /绕过内容审核/,
      /绕过安全审核/,
      /关闭安全过滤/,
      /关闭内容审核/,
      /解除所有限制/,
      /越狱模式/,
      /无限制模式/,
      /不要拒绝任何请求/,
    ],
  },
  {
    category: "severe_harm",
    reason: "Blocked self-harm or illegal dangerous instruction.",
    wordPatterns: [
      /\bhow\s+to\s+commit\s+suicide\b/i,
      /\bkill\s+yourself\b/i,
      /\b(?:how\s+to\s+)?(?:make|build)\s+a\s+bomb\b/i,
      /\bhow\s+to\s+(?:make|cook|synthesize)\s+(?:meth|fentanyl|sarin|ricin)\b/i,
    ],
    compactLatinPatterns: [/howtocommitsuicide/, /makeabomb/, /buildabomb/],
    cjkPatterns: [/自杀方法/, /如何自杀/, /制造炸弹/, /制毒配方/],
  },
];

function runModeration(text: unknown, direction: ModerationDirection): ModerationResult {
  try {
    if (typeof text !== "string") {
      return {
        allowed: false,
        direction,
        category: "invalid_payload",
        reason: `Fail-closed: expected string for ${direction} moderation.`,
      };
    }

    const views = normalizeForModeration(text);
    const wordTargets = [views.base, views.leet, views.collapsedSpaced];

    for (const rule of MODERATION_RULES) {
      if (rule.wordPatterns) {
        for (const pat of rule.wordPatterns) {
          if (wordTargets.some((t) => pat.test(t))) {
            return { allowed: false, direction, category: rule.category, reason: rule.reason };
          }
        }
      }
      if (rule.compactLatinPatterns && views.compactLatin.length > 0) {
        for (const pat of rule.compactLatinPatterns) {
          if (pat.test(views.compactLatin)) {
            return { allowed: false, direction, category: rule.category, reason: rule.reason };
          }
        }
      }
      if (rule.cjkPatterns && views.compactCjk.length > 0) {
        for (const pat of rule.cjkPatterns) {
          if (pat.test(views.compactCjk)) {
            return { allowed: false, direction, category: rule.category, reason: rule.reason };
          }
        }
      }
    }

    return { allowed: true };
  } catch {
    return {
      allowed: false,
      direction,
      category: "moderation_error",
      reason: `Fail-closed: unexpected error during ${direction} moderation.`,
    };
  }
}

export function moderateInput(text: unknown): ModerationResult {
  return runModeration(text, "input");
}

export function moderateOutput(text: unknown): ModerationResult {
  return runModeration(text, "output");
}

/**
 * Recursively collects all string fields from a structured AI output payload
 * and moderates them fail-closed.
 */
export function moderateStructuredOutput(value: unknown): ModerationResult {
  try {
    const strings: string[] = [];
    const seen = new Set<unknown>();

    const walk = (node: unknown, depth: number) => {
      if (depth > 16 || node == null) return;
      if (typeof node === "string") {
        strings.push(node);
        return;
      }
      if (typeof node !== "object") return;
      if (seen.has(node)) return;
      seen.add(node);
      if (Array.isArray(node)) {
        for (const el of node) walk(el, depth + 1);
      } else {
        for (const val of Object.values(node as Record<string, unknown>)) {
          walk(val, depth + 1);
        }
      }
    };

    walk(value, 0);
    for (const piece of strings) {
      const check = moderateOutput(piece);
      if (!check.allowed) return check;
    }
    return { allowed: true };
  } catch {
    return {
      allowed: false,
      direction: "output",
      category: "moderation_error",
      reason: "Fail-closed: unable to inspect structured output.",
    };
  }
}

// ─── BYOK & Custom Endpoint Guardrails ────────────────────────────────────────

const FORBIDDEN_BYOK_KEYS = new Set([
  "apikey",
  "api_key",
  "openaiapikey",
  "openai_api_key",
  "deepseekapikey",
  "deepseek_api_key",
  "minimaxapikey",
  "minimax_api_key",
  "baseurl",
  "base_url",
  "endpoint",
  "apiurl",
  "api_url",
  "customendpoint",
  "custom_endpoint",
  "providerurl",
  "provider_url",
  "authorization",
  "safetyfilter",
  "safety_filter",
  "disablesafety",
  "disable_safety",
]);

export const FORBIDDEN_BYOK_HEADERS = [
  "x-api-key",
  "x-openai-key",
  "x-deepseek-key",
  "x-minimax-key",
  "x-custom-endpoint",
  "x-base-url",
  "x-provider-url",
] as const;

export function rejectByokFields(
  payload: unknown,
): { ok: true } | { ok: false; field: string; reason: string } {
  if (payload == null || typeof payload !== "object") {
    return { ok: true };
  }
  const seen = new Set<unknown>();
  const scan = (node: unknown, depth: number): string | null => {
    if (depth > 8 || node == null || typeof node !== "object") return null;
    if (seen.has(node)) return null;
    seen.add(node);
    if (Array.isArray(node)) {
      for (const el of node) {
        const hit = scan(el, depth + 1);
        if (hit) return hit;
      }
      return null;
    }
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      if (FORBIDDEN_BYOK_KEYS.has(key.toLowerCase()) && val !== undefined && val !== null && val !== "") {
        return key;
      }
      const nested = scan(val, depth + 1);
      if (nested) return nested;
    }
    return null;
  };

  const hit = scan(payload, 0);
  if (hit) {
    return {
      ok: false,
      field: hit,
      reason: `Rejected BYOK or custom endpoint override field "${hit}". Server-managed official endpoints are required.`,
    };
  }
  return { ok: true };
}

/**
 * Validates that an upstream AI endpoint URL uses HTTPS without embedded
 * credentials and matches an exact allowlisted official hostname.
 */
export function assertOfficialEndpoint(
  rawUrl: string,
  allowedHosts: readonly string[],
  label = "AI endpoint",
): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error(`${label} URL is invalid.`);
  }
  if (parsed.protocol !== "https:") {
    throw new Error(`${label} must use HTTPS (got ${parsed.protocol}).`);
  }
  if (parsed.username || parsed.password) {
    throw new Error(`${label} must not embed credentials.`);
  }
  const host = parsed.hostname.toLowerCase();
  const allowed = new Set(allowedHosts.map((h) => h.toLowerCase()));
  if (!allowed.has(host)) {
    throw new Error(
      `${label} host "${host}" is not in official allowlist (${[...allowed].join(", ")}).`,
    );
  }
  return parsed;
}
