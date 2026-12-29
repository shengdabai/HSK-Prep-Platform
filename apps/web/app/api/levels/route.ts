import { getRepository } from "@hsk/db";

import { ok, withApiHandler } from "@/lib/api-response";
import { getLevelsWithAvailability } from "@/lib/levels";

export const GET = withApiHandler(async () => {
  const { levels } = await getLevelsWithAvailability(getRepository());
  return ok({ levels });
});
