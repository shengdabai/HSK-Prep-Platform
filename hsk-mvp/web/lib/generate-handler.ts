import { randomUUID } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

import { generateQuestions, type GenerateRequest } from "./ai-generate";
import { cleanGenerated, planSave } from "./admin-save";
import type { Question } from "./hsk-content";
import {
  FORBIDDEN_BYOK_HEADERS,
  moderateInput,
  moderateOutput,
  moderateStructuredOutput,
  rejectByokFields,
  verifyAdminToken,
} from "./moderation";

const DOC_TYPES: readonly unknown[] = ["vocab_list", "article", "dialogue", "textbook"];
const QUESTIONS_JSON = path.join(process.cwd(), "../../output/web_import/questions.json");

export type HandlerInput = {
  getHeader: (name: string) => string | null;
  readJson: () => Promise<unknown>;
};

export type HandlerOutput = {
  status: number;
  body: Record<string, unknown>;
};

export async function handleAdminGenerate(input: HandlerInput): Promise<HandlerOutput> {
  // 鉴权门禁:使用 SHA-256 等长摘要 + crypto.timingSafeEqual 避免时序侧信道。
  const adminToken = process.env.HSK_MVP_ADMIN_TOKEN;
  if (!verifyAdminToken(input.getHeader("x-admin-token"), adminToken)) {
    return {
      status: 401,
      body: { error: "未授权:该端点需配置 HSK_MVP_ADMIN_TOKEN 并在 x-admin-token 头中提供。" },
    };
  }

  // 禁止 BYOK 密钥或自定义上游端点头。
  for (const header of FORBIDDEN_BYOK_HEADERS) {
    if (input.getHeader(header)) {
      return {
        status: 400,
        body: { error: `拒绝自定义密钥或上游端点请求头 (${header})，请使用服务端受管官方端点。` },
      };
    }
  }

  let body: unknown;
  try {
    body = await input.readJson();
  } catch {
    return { status: 400, body: { error: "请求体不是合法 JSON。" } };
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { status: 400, body: { error: "请求体必须是 JSON 对象。" } };
  }

  // 禁止在请求体中注入 BYOK API Key / 自定义 baseUrl / 关闭安全过滤。
  const byokCheck = rejectByokFields(body);
  if (!byokCheck.ok) {
    return { status: 400, body: { error: byokCheck.reason } };
  }

  const { save, pregenerated, ...genReq } = body as GenerateRequest & {
    save?: unknown;
    pregenerated?: unknown;
  };

  // 保存模式:只写入重建后的合法题目(强制 pending / draft),并强制经过输出内容审核。
  if (save === true) {
    let existing: Question[] = [];
    try {
      if (fs.existsSync(QUESTIONS_JSON)) {
        const parsed: unknown = JSON.parse(fs.readFileSync(QUESTIONS_JSON, "utf-8"));
        if (!Array.isArray(parsed) || !parsed.every((q) => q && typeof q === "object" && typeof q.id === "string")) {
          throw new Error("question bank is not an array of questions with string ids");
        }
        existing = parsed as Question[];
      }
    } catch (e) {
      console.error("admin generate could not read the question bank", e);
      return { status: 500, body: { error: "读取题库失败。" } };
    }
    const plan = planSave(pregenerated, new Set(existing.map((question) => question.id)));
    if (!plan.ok) return { status: 400, body: { error: plan.error } };

    const saveSafety = moderateStructuredOutput(plan.items);
    if (!saveSafety.allowed) {
      return {
        status: 400,
        body: { error: `待保存题目未通过安全审核：${saveSafety.reason}` },
      };
    }

    try {
      fs.writeFileSync(QUESTIONS_JSON, JSON.stringify([...existing, ...plan.items], null, 2), "utf-8");
      return { status: 200, body: { saved: true, count: plan.items.length, skipped: plan.skipped } };
    } catch (e) {
      console.error("admin generate save failed", e);
      return { status: 500, body: { error: "保存失败。" } };
    }
  }

  if (typeof genReq.content !== "string" || !genReq.content.trim()) {
    return { status: 400, body: { error: "content 不能为空" } };
  }
  if (genReq.content.length > 20_000) {
    return { status: 413, body: { error: "content 过长(上限 20000 字)" } };
  }
  if (!Number.isInteger(genReq.count) || genReq.count < 1 || genReq.count > 20) {
    return { status: 400, body: { error: "count 必须是 1-20 的整数" } };
  }
  if (!DOC_TYPES.includes(genReq.docType)) {
    return { status: 400, body: { error: "docType 不在支持范围内" } };
  }

  // 输入侧 fail-closed NSFW / 越狱审核。
  const inputSafety = moderateInput(genReq.content);
  if (!inputSafety.allowed) {
    return {
      status: 400,
      body: { error: `输入内容未通过安全审核：${inputSafety.reason}` },
    };
  }

  const result = await generateQuestions(genReq);

  // 输出侧 fail-closed 审核（原始响应 + 清洗后的结构化题目双检）。
  if (typeof result.rawResponse === "string" && result.rawResponse.length > 0) {
    const rawSafety = moderateOutput(result.rawResponse);
    if (!rawSafety.allowed) {
      return {
        status: 422,
        body: { error: `生成输出未通过安全审核：${rawSafety.reason}` },
      };
    }
  }

  const { items, dropped } = cleanGenerated(result.questions, () => `AI_GEN_${randomUUID()}`);
  if (items.length === 0) {
    return { status: 500, body: { error: result.error ?? "生成结果中没有结构合法的题目。" } };
  }

  const outputSafety = moderateStructuredOutput(items);
  if (!outputSafety.allowed) {
    return {
      status: 422,
      body: { error: `生成题目未通过安全审核：${outputSafety.reason}` },
    };
  }

  const warning = [result.error, dropped ? `已丢弃 ${dropped} 道结构不合法的题目。` : ""].filter(Boolean).join(" ");

  return {
    status: 200,
    body: {
      questions: items,
      saved: false,
      warning: warning || undefined,
    },
  };
}
