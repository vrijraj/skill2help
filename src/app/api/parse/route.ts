import { NextResponse } from "next/server";
import { parseNeedWithGemini } from "@/lib/gemini";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawText = String(body?.rawText ?? "").trim();
    if (!rawText) {
      return NextResponse.json(
        { error: "rawText is required" },
        { status: 400 },
      );
    }
    const { parsed, source } = await parseNeedWithGemini(rawText);
    return NextResponse.json({ parsed, source });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Failed to parse request",
      },
      { status: 500 },
    );
  }
}
