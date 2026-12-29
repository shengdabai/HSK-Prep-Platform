import { NextRequest, NextResponse } from "next/server";

import { handleAdminGenerate } from "../../../lib/generate-handler";

export async function POST(req: NextRequest) {
  const result = await handleAdminGenerate({
    getHeader: (name) => req.headers.get(name),
    readJson: () => req.json(),
  });
  return NextResponse.json(result.body, { status: result.status });
}
