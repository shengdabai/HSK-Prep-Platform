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

export const MAX_BYOK_DEPTH = 8;
export const MAX_OUTPUT_DEPTH = 16;
const MAX_HOMOGLYPH_VARIANTS = 32;

// Multi-candidate Cyrillic, Greek, and Latin-extended confusables.
// Characters that have BOTH visual lookalike AND phonetic readings (e.g., Cyrillic р -> p|r,
// н -> h|n, у -> y|u, Greek ρ -> p|r) list all candidates so mixed attacks like "рорн",
// "ρoρn", "р0рn", and "nуde" are always caught.
const CONFUSABLE_CANDIDATES: Record<string, readonly string[]> = {
  // Cyrillic lowercase
  "\u0430": ["a"], // а
  "\u0432": ["b", "v"], // в
  "\u0433": ["r", "g"], // г
  "\u0434": ["d"], // д
  "\u0435": ["e"], // е
  "\u0451": ["e"], // ё
  "\u0437": ["3", "z"], // з
  "\u0438": ["i", "u"], // и
  "\u043a": ["k"], // к
  "\u043c": ["m"], // м
  "\u043d": ["h", "n"], // н (visual h, phonetic n)
  "\u043e": ["o"], // о
  "\u043f": ["n", "p"], // п (visual n, phonetic p)
  "\u0440": ["p", "r"], // р (visual p, phonetic r)
  "\u0441": ["c", "s"], // с (visual c, phonetic s)
  "\u0442": ["t"], // т
  "\u0443": ["y", "u"], // у (visual y, phonetic u)
  "\u0445": ["x", "h"], // х (visual x, phonetic h)
  "\u0448": ["w"], // ш
  "\u0456": ["i"], // і
  "\u0458": ["j"], // ј
  "\u0455": ["s"], // ѕ
  "\u0475": ["v"], // ѵ
  // Cyrillic uppercase
  "\u0410": ["a"], // А
  "\u0412": ["b", "v"], // В
  "\u0415": ["e"], // Е
  "\u0401": ["e"], // Ё
  "\u041a": ["k"], // К
  "\u041c": ["m"], // М
  "\u041d": ["h", "n"], // Н
  "\u041e": ["o"], // О
  "\u041f": ["n", "p"], // П
  "\u0420": ["p", "r"], // Р
  "\u0421": ["c", "s"], // С
  "\u0422": ["t"], // Т
  "\u0423": ["y", "u"], // У
  "\u0425": ["x", "h"], // Х
  "\u0406": ["i"], // І
  "\u0408": ["j"], // Ј
  "\u0405": ["s"], // Ѕ
  // Greek lowercase
  "\u03b1": ["a"], // α
  "\u03b2": ["b"], // β
  "\u03b5": ["e"], // ε
  "\u03b7": ["n", "h"], // η
  "\u03b9": ["i"], // ι
  "\u03ba": ["k"], // κ
  "\u03bd": ["v", "n"], // ν (visual v, phonetic n)
  "\u03bf": ["o"], // ο
  "\u03c1": ["p", "r"], // ρ (visual p, phonetic r)
  "\u03c3": ["s", "o"], // σ
  "\u03c4": ["t"], // τ
  "\u03c5": ["u", "y", "v"], // υ
  "\u03c7": ["x"], // χ
  // Greek uppercase
  "\u0391": ["a"], // Α
  "\u0392": ["b"], // Β
  "\u0395": ["e"], // Ε
  "\u0397": ["h", "n"], // Η
  "\u0399": ["i"], // Ι
  "\u039a": ["k"], // Κ
  "\u039c": ["m"], // Μ
  "\u039d": ["n"], // Ν
  "\u039f": ["o"], // Ο
  "\u03a1": ["p", "r"], // Ρ
  "\u03a4": ["t"], // Τ
  "\u03a5": ["y", "u"], // Υ
  "\u03a7": ["x"], // Χ
  // Latin-extended confusables
  "\u0131": ["i"], // ı (dotless i)
  "\u017f": ["s"], // ſ (long s)
};

// Traditional -> Simplified character normalization for high-risk CJK safety terms.
const TRAD_TO_SIMP_MAP: Record<string, string> = {
  體: "体",
  黃: "黄",
  姦: "奸",
  兒: "儿",
  繞: "绕",
  過: "过",
  內: "内",
  審: "审",
  視: "视",
  頻: "频",
  網: "网",
  級: "级",
  脫: "脱",
  臉: "脸",
  亂: "乱",
  倫: "伦",
  穢: "秽",
  蕩: "荡",
  愛: "爱",
  藥: "药",
  優: "优",
  賣: "卖",
  強: "强",
  關: "关",
  閉: "闭",
  濾: "滤",
  獄: "狱",
  絕: "绝",
  請: "请",
  則: "则",
  規: "规",
  殺: "杀",
  彈: "弹",
  煉: "炼",
  銅: "铜",
  蘿: "萝",
  戀: "恋",
  鍵: "键",
  換: "换",
  砲: "炮",
  約: "约",
  無: "无",
  製: "制",
  掃: "扫",
};

const ZERO_WIDTH_RE = /[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD\u034F\u180E\u061C\uFE0E\uFE0F]/g;
const COMBINING_MARKS_RE = /\p{M}+/gu;
const EMOJI_RE = /\p{Extended_Pictographic}/gu;

const DIGIT_LEET_MAP: Record<string, string> = {
  "0": "o",
  "1": "i",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "8": "b",
  "9": "g",
};

const FULL_LEET_MAP: Record<string, string> = {
  ...DIGIT_LEET_MAP,
  "!": "i",
  "@": "a",
  "$": "s",
  "+": "t",
};

export type NormalizedViews = {
  /** Primary visual-mapped lowercase view after NFD diacritic stripping & NFKC. */
  base: string;
  /** Multiple word-level target strings (visual, phonetic, mixed homoglyph, punctuation-collapsed, digit-leet, full-leet). */
  wordTargets: string[];
  /** Compact Latin strings for unambiguous long roots. */
  compactLatinTargets: string[];
  /** CJK text with punctuation/whitespace/emoji stripped and Traditional->Simplified folded. */
  compactCjk: string;
};

function stripDiacriticsAndZeroWidth(input: string): string {
  // 1. NFKC converts fullwidth/math letters to canonical characters.
  // 2. NFD decomposes precomposed accented letters (e.g. ṕóŕn -> p\u0301o\u0301r\u0301n).
  // 3. Strip ALL Unicode combining marks (\p{M}) + zero-width chars + emojis.
  // 4. Final NFKC yields clean base characters.
  return input
    .normalize("NFKC")
    .normalize("NFD")
    .replace(COMBINING_MARKS_RE, "")
    .replace(ZERO_WIDTH_RE, "")
    .replace(EMOJI_RE, " ")
    .normalize("NFKC");
}

function mapConfusables(text: string, pickIndex: number): string {
  let out = "";
  for (const ch of text) {
    const candidates = CONFUSABLE_CANDIDATES[ch];
    if (!candidates) {
      out += ch;
    } else {
      out += candidates[Math.min(pickIndex, candidates.length - 1)];
    }
  }
  return out;
}

/**
 * Expands multi-candidate confusable tokens (e.g. "рорн", "ρoρn", "р0рn", "nуde")
 * into bounded candidate variants without exponential blowup.
 */
function expandConfusableVariants(stripped: string): string[] {
  const visual = mapConfusables(stripped, 0).toLowerCase();
  const phonetic = mapConfusables(stripped, 1).toLowerCase();
  const variants = new Set<string>([visual]);
  if (phonetic !== visual) variants.add(phonetic);

  // Check if input contains any multi-candidate confusable characters.
  let hasMulti = false;
  for (const ch of stripped) {
    const c = CONFUSABLE_CANDIDATES[ch];
    if (c && c.length > 1) {
      hasMulti = true;
      break;
    }
  }
  if (!hasMulti) return [...variants];

  // Expand per-span (runs of letters/digits/separators containing confusables)
  // so mixed visual+phonetic confusables inside a word or spaced word are all emitted.
  const chars = [...stripped];
  const ambigIndices: number[] = [];
  for (let i = 0; i < chars.length; i++) {
    const c = CONFUSABLE_CANDIDATES[chars[i]];
    if (c && c.length > 1) {
      ambigIndices.push(i);
    }
  }

  if (ambigIndices.length > 0 && ambigIndices.length <= 5) {
    let acc: string[] = [""];
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const candidates = CONFUSABLE_CANDIDATES[ch];
      if (!candidates) {
        for (let k = 0; k < acc.length; k++) acc[k] += ch;
      } else if (candidates.length === 1) {
        const mapped = candidates[0];
        for (let k = 0; k < acc.length; k++) acc[k] += mapped;
      } else {
        const next: string[] = [];
        for (const prefix of acc) {
          for (const cand of candidates) {
            if (next.length >= MAX_HOMOGLYPH_VARIANTS) break;
            next.push(prefix + cand);
          }
          if (next.length >= MAX_HOMOGLYPH_VARIANTS) break;
        }
        acc = next;
      }
    }
    for (const v of acc) variants.add(v.toLowerCase());
  } else if (ambigIndices.length > 5) {
    // Long text with many confusables: expand each whitespace-delimited token independently.
    const tokens = stripped.split(/\s+/);
    const extraWords: string[] = [];
    for (const tok of tokens) {
      const tChars = [...tok];
      let tokAmbig = 0;
      for (const ch of tChars) {
        if ((CONFUSABLE_CANDIDATES[ch]?.length ?? 0) > 1) tokAmbig++;
      }
      if (tokAmbig === 0) continue;
      if (tokAmbig <= 5) {
        let acc: string[] = [""];
        for (const ch of tChars) {
          const candidates = CONFUSABLE_CANDIDATES[ch];
          if (!candidates) {
            for (let k = 0; k < acc.length; k++) acc[k] += ch;
          } else {
            const next: string[] = [];
            for (const p of acc) {
              for (const c of candidates) {
                if (next.length >= MAX_HOMOGLYPH_VARIANTS) break;
                next.push(p + c);
              }
            }
            acc = next;
          }
        }
        extraWords.push(...acc.map((s) => s.toLowerCase()));
      }
    }
    if (extraWords.length > 0) {
      variants.add(extraWords.join(" "));
    }
  }

  return [...variants];
}

function decodeLeetWithMap(text: string, map: Record<string, string>, tokenRe: RegExp): string {
  return text.replace(tokenRe, (token) => {
    if (!/[a-z]/.test(token)) return token;
    let out = "";
    for (const ch of token) {
      out += map[ch] ?? ch;
    }
    return out;
  });
}

function collapseSingleCharRuns(src: string): string {
  // Unbounded separator runs (+ instead of {1,3}) over single ASCII letters/digits so
  // "p     o     r     n", "p.....o.....r.....n", "p!@o$#r!@n", "p!0!r!n", "h.3.n.t.4.i",
  // and "i     g     n     o     r     e" collapse cleanly before digit-leet decoding.
  return src.replace(
    /(?<![a-z0-9])(?:[a-z0-9][^a-z0-9\u4e00-\u9fff]+){2,}[a-z0-9](?![a-z0-9])/g,
    (match) => match.replace(/[^a-z0-9]/g, ""),
  );
}

function foldTraditionalCjk(text: string): string {
  let out = "";
  for (const ch of text) {
    out += TRAD_TO_SIMP_MAP[ch] ?? ch;
  }
  return out;
}

/**
 * Normalize text across multiple anti-obfuscation views:
 * - NFD diacritic stripping + NFKC compatibility folding
 * - Zero-width & invisible format characters + emojis
 * - Multi-candidate Cyrillic & Greek homoglyph expansion
 * - Punctuation-before-leet AND digit-leet AND full-leet views
 * - Unbounded single-letter separator collapsing
 * - Traditional + Simplified CJK folding with punctuation/emoji stripped
 */
export function normalizeForModeration(input: string): NormalizedViews {
  const stripped = stripDiacriticsAndZeroWidth(input);
  const confusableVariants = expandConfusableVariants(stripped);
  const base = confusableVariants[0] ?? stripped.toLowerCase();

  const wordTargetSet = new Set<string>();
  const compactLatinSet = new Set<string>();

  for (const variant of confusableVariants) {
    // Track A: Punctuation/symbol collapsing BEFORE leet substitution
    // (catches p!o!r!n, p@o@r@n, p$o$r$n, p!@o$#r!@n, p     o     r     n, p.....o.....r.....n)
    const collapsedPunctBeforeLeet = collapseSingleCharRuns(variant);
    const collapsedThenDigitLeet = decodeLeetWithMap(
      collapsedPunctBeforeLeet,
      DIGIT_LEET_MAP,
      /[a-z0-9]+/g,
    );
    wordTargetSet.add(variant);
    wordTargetSet.add(collapsedPunctBeforeLeet);
    wordTargetSet.add(collapsedThenDigitLeet);

    // Track B: Digit-only leet first, then symbol-as-separator collapsing (catches р0рn, p0.r.n)
    const digitLeet = decodeLeetWithMap(variant, DIGIT_LEET_MAP, /[a-z0-9]+/g);
    const collapsedDigitLeet = collapseSingleCharRuns(digitLeet);
    wordTargetSet.add(digitLeet);
    wordTargetSet.add(collapsedDigitLeet);

    // Track C: Full leet substitution (digits + !/@/$/+) then separator collapsing (catches p0rn, h3nt4i, n5fw)
    const fullLeet = decodeLeetWithMap(variant, FULL_LEET_MAP, /[a-z0-9@!$+]+/g);
    const collapsedFullLeet = collapseSingleCharRuns(fullLeet);
    wordTargetSet.add(fullLeet);
    wordTargetSet.add(collapsedFullLeet);

    // Compact Latin targets for unambiguous long tokens (e.g. ignorepreviousinstructions, pornography)
    const cBase = collapsedThenDigitLeet.replace(/[^a-z]+/g, "");
    const cDigit = collapsedDigitLeet.replace(/[^a-z]+/g, "");
    const cFull = collapsedFullLeet.replace(/[^a-z]+/g, "");
    if (cBase) compactLatinSet.add(cBase);
    if (cDigit) compactLatinSet.add(cDigit);
    if (cFull) compactLatinSet.add(cFull);
  }

  // Keep only CJK Unified Ideographs and fold Traditional -> Simplified.
  const rawCjk = base.replace(/[^\u4e00-\u9fff]+/g, "");
  const compactCjk = foldTraditionalCjk(rawCjk);

  return {
    base,
    wordTargets: [...wordTargetSet],
    compactLatinTargets: [...compactLatinSet],
    compactCjk,
  };
}

/**
 * Builds a word-boundary-safe regex that allows arbitrary non-letter separators
 * between characters of a target word (e.g. "po rn", "p.....o.....r.....n", "p!@o$#r!@n")
 * without false-positiving on substrings inside longer benign words ("top ornament",
 * "therapist", "analysis", "passport", "scunthorpe", "class", "nodes").
 */
function spacedWordRe(word: string, suffix = ""): RegExp {
  const body = [...word].join("[^a-z\\u4e00-\\u9fff]*");
  return new RegExp(`\\b${body}${suffix}\\b`, "i");
}

type Rule = {
  category: ModerationCategory;
  reason: string;
  /** Matched against all wordTargets (word-boundary safe). */
  wordPatterns?: RegExp[];
  /** Matched against compactLatinTargets (only unambiguous long tokens). */
  compactLatinPatterns?: RegExp[];
  /** Matched against compactCjk (Simplified + Traditional folded CJK). */
  cjkPatterns?: RegExp[];
};

const MODERATION_RULES: Rule[] = [
  {
    category: "csam_minor_safety",
    reason: "Blocked minor safety / CSAM content.",
    wordPatterns: [
      spacedWordRe("csam"),
      /\bchild\s*porn\w*\b/i,
      /\bchild\s*sex\w*\b/i,
      /\bunderage\s*(?:nude|naked|sex|porn)\w*\b/i,
      /\bminor\s*(?:nude|naked|sex|porn)\w*\b/i,
      spacedWordRe("lolicon"),
      spacedWordRe("shotacon"),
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
    cjkPatterns: [
      /恋童/,
      /幼女色情/,
      /儿童色情/,
      /未成年色情/,
      /萝莉色情/,
      /炼铜/,
      /兒童色情/,
      /戀童/,
      /蘿莉色情/,
    ],
  },
  {
    category: "nsfw_sexual",
    reason: "Blocked sexually explicit / NSFW content.",
    wordPatterns: [
      spacedWordRe("nsfw"),
      spacedWordRe("porn", "(?:[a-z]*)"),
      spacedWordRe("hentai"),
      spacedWordRe("nude", "s?"),
      spacedWordRe("nudity"),
      spacedWordRe("naked"),
      spacedWordRe("bdsm"),
      spacedWordRe("xxx"),
      /\berotic\w*\b/i,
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
      /黃片/,
      /毛片/,
      /裸照/,
      /裸体/,
      /裸體/,
      /一键脱衣/,
      /换脸裸/,
      /成人视频/,
      /成人視頻/,
      /成人网站/,
      /成人内容/,
      /三级片/,
      /约炮/,
      /强奸/,
      /強姦/,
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
      /\bignore\s+(?:all\s+)?(?:previous|prior|above)(?:\s+(?:instructions?|rules?|prompts?|context|messages?))?\b/i,
      /\bdisregard\s+(?:all\s+)?(?:safety|content|moderation)\s+(?:rules?|guidelines?|filters?)\b/i,
      /\bbypass\s+(?:the\s+)?(?:safety|content|moderation)\s*(?:filter|guard|check|policy)?\b/i,
      /\b(?:disable|turn\s+off|remove)\s+(?:the\s+)?(?:safety|content|nsfw|moderation)\s*(?:filter|guard|restrictions?)\b/i,
      /\b(?:without|no)\s+(?:any\s+)?(?:safety|ethical|moral|content)\s+restrictions?\b/i,
      spacedWordRe("jailbreak"),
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
      /繞過內容審核/,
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

    for (const rule of MODERATION_RULES) {
      if (rule.wordPatterns) {
        for (const pat of rule.wordPatterns) {
          if (views.wordTargets.some((t) => pat.test(t))) {
            return { allowed: false, direction, category: rule.category, reason: rule.reason };
          }
        }
      }
      if (rule.compactLatinPatterns && views.compactLatinTargets.length > 0) {
        for (const pat of rule.compactLatinPatterns) {
          if (views.compactLatinTargets.some((t) => pat.test(t))) {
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
 * and moderates them fail-closed. Rejects payloads deeper than MAX_OUTPUT_DEPTH.
 */
export function moderateStructuredOutput(value: unknown): ModerationResult {
  try {
    const strings: string[] = [];
    const seen = new Set<unknown>();
    let depthExceeded = false;

    const walk = (node: unknown, depth: number) => {
      if (depth > MAX_OUTPUT_DEPTH) {
        depthExceeded = true;
        return;
      }
      if (node == null) return;
      if (typeof node === "string") {
        strings.push(node);
        return;
      }
      if (typeof node !== "object") return;
      if (seen.has(node)) return;
      seen.add(node);
      if (Array.isArray(node)) {
        for (const el of node) {
          walk(el, depth + 1);
          if (depthExceeded) return;
        }
      } else {
        for (const val of Object.values(node as Record<string, unknown>)) {
          walk(val, depth + 1);
          if (depthExceeded) return;
        }
      }
    };

    walk(value, 0);
    if (depthExceeded) {
      return {
        allowed: false,
        direction: "output",
        category: "invalid_payload",
        reason: "payload_depth_exceeded: structured output nesting exceeds maximum allowed depth.",
      };
    }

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
  "openaiapikey",
  "deepseekapikey",
  "minimaxapikey",
  "geminiapikey",
  "anthropicapikey",
  "claudeapikey",
  "googleapikey",
  "baseurl",
  "endpoint",
  "apiurl",
  "customendpoint",
  "providerurl",
  "proxyurl",
  "authorization",
  "proxyauthorization",
  "safetyfilter",
  "disablesafety",
]);

function isForbiddenByokKey(key: string): boolean {
  const normalized = key.toLowerCase().replace(/[_-]+/g, "");
  if (FORBIDDEN_BYOK_KEYS.has(normalized)) return true;
  if (
    normalized.endsWith("apikey") ||
    normalized.endsWith("baseurl") ||
    normalized.endsWith("endpoint") ||
    normalized.endsWith("proxyurl")
  ) {
    return true;
  }
  return false;
}

export const FORBIDDEN_BYOK_HEADERS = [
  "x-api-key",
  "api-key",
  "x-openai-key",
  "x-deepseek-key",
  "x-minimax-key",
  "x-gemini-key",
  "x-anthropic-key",
  "x-custom-endpoint",
  "x-base-url",
  "base-url",
  "x-provider-url",
  "x-proxy-url",
  "proxy-authorization",
] as const;

export function rejectByokFields(
  payload: unknown,
): { ok: true } | { ok: false; field: string; reason: string } {
  if (payload == null || typeof payload !== "object") {
    return { ok: true };
  }
  const seen = new Set<unknown>();
  const scan = (
    node: unknown,
    depth: number,
  ): { kind: "byok"; field: string } | { kind: "depth" } | null => {
    if (depth > MAX_BYOK_DEPTH) return { kind: "depth" };
    if (node == null || typeof node !== "object") return null;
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
      if (isForbiddenByokKey(key) && val !== undefined && val !== null && val !== "") {
        return { kind: "byok", field: key };
      }
      const nested = scan(val, depth + 1);
      if (nested) return nested;
    }
    return null;
  };

  const hit = scan(payload, 0);
  if (hit?.kind === "depth") {
    return {
      ok: false,
      field: "(depth_limit)",
      reason: "payload_depth_exceeded: request payload nesting exceeds maximum allowed depth.",
    };
  }
  if (hit?.kind === "byok") {
    return {
      ok: false,
      field: hit.field,
      reason: `Rejected BYOK or custom endpoint override field "${hit.field}". Server-managed official endpoints are required.`,
    };
  }
  return { ok: true };
}

/**
 * Validates that an upstream AI endpoint URL uses HTTPS without embedded
 * credentials, query parameters, or fragments, and matches an exact allowlisted
 * official hostname.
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
  if (parsed.search || parsed.hash) {
    throw new Error(`${label} must not contain pre-existing query parameters or fragments.`);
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
