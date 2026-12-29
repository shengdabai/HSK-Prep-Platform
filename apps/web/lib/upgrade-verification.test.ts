import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";

import { getRepository } from "@hsk/db";
import type { ContentItem, LevelSummary, MistakeEntry, PracticeSet } from "@hsk/shared";

import { POST as logoutPost } from "../app/api/auth/logout/route";
import { SessionRunner } from "../components/session-runner";
import {
  MAX_CHOICE_ANSWER_LENGTH,
  MAX_WRITTEN_ANSWER_LENGTH,
  saveAnswerSchema,
  validateAnswerForItem,
} from "./api-validation";
import { getLevelsWithAvailability, resolveDynamicLevels } from "./levels";
import { hydrateMistakes } from "./mistakes-hydration";
import { generateQuestionsViaLLM } from "../../../services/content-engine/src/adapters/llm";
import { generateImage } from "../../../services/content-engine/src/adapters/gpt-image";
import { generateAudio } from "../../../services/content-engine/src/adapters/minimax";

const webFile = (rel: string) => readFile(new URL(`../${rel}`, import.meta.url), "utf8");

// ── 1. write_essay 500-char submission & strict choice validation ────────────

test("write_essay accepts 500-char and 2000-char answers while blocking >2000 chars", () => {
  const essay500 = "学习汉语是一段循序渐进的旅程。".repeat(35).slice(0, 500);
  assert.equal(essay500.length, 500);

  const parsed500 = saveAnswerSchema.safeParse({ itemId: "item_essay_1", optionId: essay500 });
  assert.equal(parsed500.success, true);

  const essayItem: Pick<ContentItem, "questionTypeCode" | "options"> = {
    questionTypeCode: "W_IMG_WORD_PARA",
    options: [],
  };
  assert.deepEqual(validateAnswerForItem(essayItem, essay500), { ok: true });

  const essay2000 = "汉".repeat(MAX_WRITTEN_ANSWER_LENGTH);
  assert.equal(saveAnswerSchema.safeParse({ itemId: "item_essay_1", optionId: essay2000 }).success, true);
  assert.deepEqual(validateAnswerForItem(essayItem, essay2000), { ok: true });

  const essay2001 = "汉".repeat(MAX_WRITTEN_ANSWER_LENGTH + 1);
  assert.equal(saveAnswerSchema.safeParse({ itemId: "item_essay_1", optionId: essay2001 }).success, false);
  assert.equal(validateAnswerForItem(essayItem, essay2001).ok, false);
});

test("objective choice items strictly enforce <=200-char optionId and option membership", () => {
  const mcItem: Pick<ContentItem, "questionTypeCode" | "options"> = {
    questionTypeCode: "R_TEXT_MC4",
    options: [
      { id: "A", label: "A", text: "一" },
      { id: "B", label: "B", text: "二" },
      { id: "C", label: "C", text: "三" },
      { id: "D", label: "D", text: "四" },
    ],
  };

  assert.deepEqual(validateAnswerForItem(mcItem, "B"), { ok: true });
  assert.equal(validateAnswerForItem(mcItem, "Z").ok, false);
  assert.equal(validateAnswerForItem(mcItem, "A".repeat(MAX_CHOICE_ANSWER_LENGTH + 1)).ok, false);
});

// ── 2. Empty SessionRunner safety ────────────────────────────────────────────

test("SessionRunner renders clean empty state without throwing when questions array is empty", () => {
  const noopRouter: AppRouterInstance = {
    back: () => {},
    forward: () => {},
    refresh: () => {},
    push: () => {},
    replace: () => {},
    prefetch: () => {},
    bfcacheId: "",
  };

  const html = renderToStaticMarkup(
    React.createElement(
      AppRouterContext.Provider,
      { value: noopRouter },
      React.createElement(SessionRunner, {
        session: { id: "sess-empty", setSlug: "empty-set", status: "active", answers: {} },
        questions: [],
        deadlineMs: null,
      }),
    ),
  );

  assert.match(html, /当前试卷暂无可用题目/);
  assert.match(html, /返回模考列表/);
});

// ── 3. Dynamic HSK levels availability ───────────────────────────────────────

test("resolveDynamicLevels marks any level with published exams/sets live without hardcoding hsk-1", () => {
  const baseLevels: LevelSummary[] = [
    { id: "l1", code: "hsk-1", name: "HSK 1", title: "HSK 1", status: "live", description: "d1" },
    { id: "l2", code: "hsk-2", name: "HSK 2", title: "HSK 2", status: "coming_soon", description: "d2" },
    { id: "l4", code: "hsk-4", name: "HSK 4", title: "HSK 4", status: "coming_soon", description: "d4" },
  ];
  const exams: PracticeSet[] = [
    {
      id: "exam-hsk4",
      slug: "hsk4-mock-01",
      title: "HSK4 Mock",
      description: "",
      levelCode: "hsk-4",
      mode: "mock_exam",
      access: "free",
      minutes: 105,
      itemIds: ["q1", "q2"],
    },
  ];

  const resolved = resolveDynamicLevels(baseLevels, exams, []);
  const byCode = new Map(resolved.map((l) => [l.code, l]));

  // hsk-1 has NO published sets in this fixture -> must NOT be hardcoded live!
  assert.equal(byCode.get("hsk-1")?.isLive, false);
  assert.equal(byCode.get("hsk-1")?.status, "coming_soon");
  assert.equal(byCode.get("hsk-2")?.isLive, false);
  assert.equal(byCode.get("hsk-4")?.isLive, true);
  assert.equal(byCode.get("hsk-4")?.status, "live");
  assert.equal(byCode.get("hsk-4")?.examCount, 1);
});

test("getLevelsWithAvailability dynamically surfaces multi-level content from published bank", async () => {
  const { levels } = await getLevelsWithAvailability(getRepository());
  const liveCodes = levels.filter((l) => l.isLive).map((l) => l.code);
  assert.ok(liveCodes.includes("hsk-1"), "hsk-1 should be live");
  assert.ok(liveCodes.includes("hsk-2"), "hsk-2 should be dynamically live from published JSON");
  assert.ok(liveCodes.includes("hsk-6"), "hsk-6 should be dynamically live from published JSON");
});

// ── 4. Mistake item hydration ────────────────────────────────────────────────

test("hydrateMistakes deduplicates repo lookups and hydrates full question stem, options, and explanation", async () => {
  const sampleItem: ContentItem = {
    id: "item_hsk1_006",
    levelCode: "hsk-1",
    sectionCode: "reading",
    questionTypeCode: "fill_blank",
    title: "阅读选词 1",
    stem: "选词填空",
    prompt: "我今天很____，想早点回家休息。",
    explanation: "表示身体不舒服，用“病”。",
    reviewStatus: "approved",
    publishStatus: "published",
    sourceType: "original",
    copyrightCleared: true,
    options: [
      { id: "A", label: "A", text: "忙" },
      { id: "B", label: "B", text: "病" },
    ],
    correctOptionId: "B",
    tags: ["健康"],
  };

  const mistakes: MistakeEntry[] = [
    {
      id: "m1",
      userId: "u1",
      itemId: "item_hsk1_006",
      setSlug: "hsk1-mock-01",
      levelCode: "hsk-1",
      sectionCode: "reading",
      mastered: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "m2",
      userId: "u1",
      itemId: "item_hsk1_006",
      setSlug: "hsk1-reading-01",
      levelCode: "hsk-1",
      sectionCode: "reading",
      mastered: false,
      createdAt: new Date().toISOString(),
    },
    {
      id: "m3",
      userId: "u1",
      itemId: "deleted_item_999",
      setSlug: "hsk1-mock-01",
      levelCode: "hsk-1",
      sectionCode: "reading",
      mastered: false,
      createdAt: new Date().toISOString(),
    },
  ];

  const lookupCalls: string[] = [];
  const hydrated = await hydrateMistakes(mistakes, async (itemId) => {
    lookupCalls.push(itemId);
    return itemId === "item_hsk1_006" ? sampleItem : null;
  });

  assert.deepEqual(lookupCalls.sort(), ["deleted_item_999", "item_hsk1_006"]);
  assert.equal(hydrated.length, 3);
  assert.equal(hydrated[0].question?.prompt, "我今天很____，想早点回家休息。");
  assert.equal(hydrated[0].question?.options.length, 2);
  assert.equal(hydrated[0].question?.correctOptionId, "B");
  assert.equal(hydrated[0].question?.explanation, "表示身体不舒服，用“病”。");
  assert.equal(hydrated[1].question?.id, "item_hsk1_006");
  assert.equal(hydrated[2].question, null);
});

// ── 5. Content engine adapters fail-closed moderation & endpoint allowlist ───

test("content-engine adapters fail closed on NSFW prompts, BYOK overrides, and unofficial endpoints", async () => {
  const tmpDir = path.join(os.tmpdir(), "hsk-ce-test");

  // Image adapter blocks obfuscated NSFW before dry-run file write
  const imgBlocked = await generateImage({
    prompt: "draw p🔥o🔥r🔥n illustration",
    itemId: "TEST_IMG",
    imageIndex: 0,
    batchId: "b1",
    outputDir: tmpDir,
    dryRun: true,
  });
  assert.match(imgBlocked.error ?? "", /Moderation blocked/);
  assert.equal(imgBlocked.filePath, undefined);

  // Audio adapter blocks obfuscated CJK NSFW before dry-run file write
  const ttsBlocked = await generateAudio({
    text: "请朗读 色·情 裸_照 文本",
    voiceHint: "female_standard",
    speed: "normal",
    itemId: "TEST_TTS",
    batchId: "b1",
    outputDir: tmpDir,
    dryRun: true,
  });
  assert.match(ttsBlocked.error ?? "", /Moderation blocked/);
  assert.equal(ttsBlocked.filePath, undefined);

  // LLM adapter rejects unofficial custom base URL
  const prevLlmUrl = process.env.LLM_BASE_URL;
  process.env.LLM_BASE_URL = "https://evil-proxy.example.com/v1";
  try {
    const llmBlocked = await generateQuestionsViaLLM({
      levelCode: "hsk-1",
      questionTypeSlug: "R_TEXT_MC3",
      count: 1,
      dryRun: true,
    });
    assert.equal(llmBlocked.results.length, 0);
    assert.match(llmBlocked.error ?? "", /allowlist/);
  } finally {
    if (prevLlmUrl === undefined) delete process.env.LLM_BASE_URL;
    else process.env.LLM_BASE_URL = prevLlmUrl;
  }

  // Minimax adapter rejects HTTP / pre-existing query / fragment endpoints
  const prevMinimaxUrl = process.env.MINIMAX_BASE_URL;
  for (const [badUrl, expectedRe] of [
    ["http://api.minimax.io/v1/t2a_v2", /HTTPS/],
    ["https://api.minimax.io/v1/t2a_v2?GroupId=attacker", /query|fragment/i],
    ["https://api.minimax.io/v1/t2a_v2#frag", /query|fragment/i],
  ] as const) {
    process.env.MINIMAX_BASE_URL = badUrl;
    try {
      const minimaxRes = await generateAudio({
        text: "你好，欢迎学习汉语。",
        voiceHint: "female_standard",
        speed: "normal",
        itemId: "TEST_TTS_BAD_URL",
        batchId: "b1",
        outputDir: tmpDir,
        dryRun: true,
      });
      assert.match(minimaxRes.error ?? "", expectedRe, badUrl);
    } finally {
      if (prevMinimaxUrl === undefined) delete process.env.MINIMAX_BASE_URL;
      else process.env.MINIMAX_BASE_URL = prevMinimaxUrl;
    }
  }
});

// ── 6. Zero dead pricing / legacy MVP copy + security config invariants ──────

test("commercial pricing, auth, metadata, and adapter defaults contain zero stale MVP/dead copy", async () => {
  const [
    pricing,
    commercialOffers,
    account,
    layout,
    signup,
    authForm,
    logoutRoute,
    nextConfig,
    minimaxAdapter,
    llmsTxt,
  ] = await Promise.all([
    webFile("app/pricing/page.tsx"),
    webFile("lib/commercial-offers.ts"),
    webFile("app/account/page.tsx"),
    webFile("app/layout.tsx"),
    webFile("app/signup/page.tsx"),
    webFile("components/auth-form.tsx"),
    webFile("app/api/auth/logout/route.ts"),
    webFile("next.config.ts"),
    readFile(new URL("../../../services/content-engine/src/adapters/minimax.ts", import.meta.url), "utf8"),
    webFile("public/llms.txt"),
  ]);

  const combinedCopy = [pricing, commercialOffers, account, layout, signup, authForm].join("\n");
  for (const forbidden of [
    "¥69",
    "Pro 订阅尚未开放",
    "现在还不能购买 Pro",
    "contact@hskprep.com",
    "MVP 默认用",
    "HSK 对齐型中文备考网站 MVP",
    "learner@demo.local",
    "demo1234",
  ]) {
    assert.equal(combinedCopy.includes(forbidden), false, `stale copy still present: ${forbidden}`);
  }

  // Commercial USD funnel present
  const pricingBundle = `${pricing}\n${commercialOffers}`;
  assert.match(pricingBundle, /\$0/);
  assert.match(pricingBundle, /\$19/);
  assert.match(pricingBundle, /\$119/);
  assert.match(pricingBundle, /\$490/);
  assert.match(pricingBundle, /\$79/);
  assert.match(pricingBundle, /Waffo/i);
  assert.match(pricingBundle, /Wise \/ Stripe/);
  assert.match(pricingBundle, /KDP/);
  assert.match(pricingBundle, /tony@zturnsgo\.com/);

  // Minimax default endpoint switched to api.minimax.io
  assert.match(minimaxAdapter, /const DEFAULT_BASE_URL = "https:\/\/api\.minimax\.io\/v1\/t2a_v2"/);

  // Security headers configured in next.config.ts
  for (const header of [
    "Content-Security-Policy",
    "Strict-Transport-Security",
    "X-Frame-Options",
    "X-Content-Type-Options",
    "Referrer-Policy",
  ]) {
    assert.ok(nextConfig.includes(header), `missing security header in next.config.ts: ${header}`);
  }

  // Logout cookie uses production secure flag
  assert.match(logoutRoute, /secure:\s*process\.env\.NODE_ENV === "production"/);

  // GEO llms.txt & JSON-LD present
  assert.match(llmsTxt, /zturnsgo\.com/);
  assert.match(llmsTxt, /tony@zturnsgo\.com/);
  assert.match(layout, /EducationalOrganization/);
  assert.match(layout, /WebApplication/);
});

test("logout route clears session cookies cleanly", async () => {
  const res = await logoutPost();
  assert.equal(res.status, 200);
  const setCookie = res.headers.get("set-cookie") ?? "";
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=lax/i);
});
