import type { ContentItem, MistakeEntry, QuestionOption } from "@hsk/shared";

export type MistakeQuestionSnapshot = {
  id: string;
  title: string;
  stem: string;
  prompt: string;
  context?: string | null;
  options: QuestionOption[];
  correctOptionId: string;
  answerText?: string | null;
  explanation: string;
  audioUrl?: string | null;
  imageUrl?: string | null;
};

export type HydratedMistake = {
  mistake: MistakeEntry;
  question: MistakeQuestionSnapshot | null;
};

export function toMistakeQuestionSnapshot(item: ContentItem): MistakeQuestionSnapshot {
  return {
    id: item.id,
    title: item.title,
    stem: item.stem,
    prompt: item.prompt,
    context: item.context ?? null,
    options: item.options,
    correctOptionId: item.correctOptionId,
    answerText: item.answerText ?? null,
    explanation: item.explanation,
    audioUrl: item.audioUrl ?? null,
    imageUrl: item.imageUrl ?? null,
  };
}

/**
 * Hydrates a list of MistakeEntry records with their full question content,
 * deduplicating repository lookups per unique itemId.
 */
export async function hydrateMistakes(
  mistakes: MistakeEntry[],
  getItem: (itemId: string) => Promise<ContentItem | null>,
): Promise<HydratedMistake[]> {
  if (mistakes.length === 0) return [];

  const uniqueIds = [...new Set(mistakes.map((m) => m.itemId))];
  const fetched = await Promise.all(
    uniqueIds.map(async (itemId) => {
      const item = await getItem(itemId);
      return [itemId, item ? toMistakeQuestionSnapshot(item) : null] as const;
    }),
  );
  const byId = new Map<string, MistakeQuestionSnapshot | null>(fetched);

  return mistakes.map((mistake) => ({
    mistake,
    question: byId.get(mistake.itemId) ?? null,
  }));
}
