import { NextResponse } from "next/server";
import { clarifyNeed, runMatchingAgent } from "@/lib/agent";
import type { HelpRequest, UserProfile } from "@/lib/types";

type VolunteerLite = Pick<
  UserProfile,
  "uid" | "displayName" | "skills" | "location" | "availability" | "bio"
>;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = (body?.action as string) || "run";
    const rawText = String(body?.rawText ?? "").trim();
    const answers = (body?.answers ?? {}) as Record<string, string>;
    const force = Boolean(body?.force);
    const orgName = body?.orgName ? String(body.orgName) : undefined;
    const volunteers = (body?.volunteers ?? []) as VolunteerLite[];
    const needRequest = body?.request as
      | (Pick<
          HelpRequest,
          | "id"
          | "title"
          | "category"
          | "requiredSkills"
          | "location"
          | "description"
          | "urgencyLevel"
          | "volunteersNeeded"
          | "rawText"
          | "ngoName"
        > &
          Partial<HelpRequest>)
      | undefined;

    if (action === "clarify") {
      if (!rawText && !needRequest) {
        return NextResponse.json(
          { error: "rawText is required" },
          { status: 400 },
        );
      }
      const existingNeed = needRequest
        ? {
            title: needRequest.title,
            category: needRequest.category,
            requiredSkills: needRequest.requiredSkills,
            urgencyLevel: needRequest.urgencyLevel,
            location: needRequest.location,
            description:
              needRequest.description || needRequest.rawText || needRequest.title,
            volunteersNeeded: needRequest.volunteersNeeded ?? 2,
          }
        : undefined;
      const result = await clarifyNeed({
        rawText: rawText || needRequest?.rawText || "",
        answers,
        existingNeed,
      });
      return NextResponse.json(result);
    }

    if (action === "run") {
      if (!rawText && !needRequest) {
        return NextResponse.json(
          { error: "rawText or request is required" },
          { status: 400 },
        );
      }
      if (!Array.isArray(volunteers)) {
        return NextResponse.json(
          { error: "volunteers array is required" },
          { status: 400 },
        );
      }

      const result = await runMatchingAgent({
        rawText: rawText || needRequest?.rawText || needRequest?.title || "",
        answers,
        request: needRequest,
        volunteers,
        orgName,
        force: force || Boolean(needRequest),
      });
      return NextResponse.json(result);
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Agent run failed",
      },
      { status: 500 },
    );
  }
}
