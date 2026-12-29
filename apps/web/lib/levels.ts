import type { Repository } from "@hsk/db";
import {
  HSK_BLUEPRINTS,
  type ExamBlueprint,
  type LevelCode,
  type LevelSummary,
  type PracticeSet,
} from "@hsk/shared";

const VALID_LEVEL_CODES: readonly LevelCode[] = [
  "hsk-1",
  "hsk-2",
  "hsk-3",
  "hsk-4",
  "hsk-5",
  "hsk-6",
  "hsk-7",
  "hsk-8",
  "hsk-9",
];

export type DynamicLevelInfo = LevelSummary & {
  isLive: boolean;
  examCount: number;
  practiceSetCount: number;
  publishedItemCount: number;
  blueprint: ExamBlueprint;
};

export function isValidLevelCode(value: string): value is LevelCode {
  return (VALID_LEVEL_CODES as readonly string[]).includes(value);
}

/**
 * Computes dynamic HSK level availability strictly from actual published
 * exams, practice sets, and optional published item counts (never hardcoded to hsk-1).
 */
export function resolveDynamicLevels(
  baseLevels: LevelSummary[],
  exams: PracticeSet[],
  sets: PracticeSet[],
  extraPublishedItemsByLevel?: Partial<Record<LevelCode, number>>,
): DynamicLevelInfo[] {
  const examsByLevel = new Map<LevelCode, PracticeSet[]>();
  const setsByLevel = new Map<LevelCode, PracticeSet[]>();

  for (const exam of exams) {
    if (exam.itemIds.length === 0) continue;
    const list = examsByLevel.get(exam.levelCode) ?? [];
    list.push(exam);
    examsByLevel.set(exam.levelCode, list);
  }

  for (const set of sets) {
    if (set.itemIds.length === 0) continue;
    const list = setsByLevel.get(set.levelCode) ?? [];
    list.push(set);
    setsByLevel.set(set.levelCode, list);
  }

  return baseLevels.map((level) => {
    const levelExams = examsByLevel.get(level.code) ?? [];
    const levelSets = setsByLevel.get(level.code) ?? [];

    const uniqueItemIds = new Set<string>();
    for (const entry of [...levelExams, ...levelSets]) {
      for (const id of entry.itemIds) uniqueItemIds.add(id);
    }

    const extraCount = extraPublishedItemsByLevel?.[level.code] ?? 0;
    const publishedItemCount = Math.max(uniqueItemIds.size, extraCount);
    const isLive = levelExams.length > 0 || levelSets.length > 0 || publishedItemCount > 0;

    return {
      ...level,
      status: isLive ? "live" : "coming_soon",
      isLive,
      examCount: levelExams.length,
      practiceSetCount: levelSets.length,
      publishedItemCount,
      blueprint: HSK_BLUEPRINTS[level.code],
    };
  });
}

export async function getLevelsWithAvailability(
  repo: Pick<Repository, "getLevels" | "getMockExams" | "getPracticeSets">,
): Promise<{
  levels: DynamicLevelInfo[];
  exams: PracticeSet[];
  sets: PracticeSet[];
}> {
  const [baseLevels, exams, sets] = await Promise.all([
    repo.getLevels(),
    repo.getMockExams(),
    repo.getPracticeSets(),
  ]);
  const levels = resolveDynamicLevels(baseLevels, exams, sets);
  return { levels, exams, sets };
}
