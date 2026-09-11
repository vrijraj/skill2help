import { NextResponse } from "next/server";
import { computeLocalMatchScore, matchWithGemini } from "@/lib/gemini";
import type { HelpRequest, UserProfile } from "@/lib/types";

type VolunteerLite = Pick<
  UserProfile,
  "uid" | "displayName" | "skills" | "location" | "availability" | "bio"
>;

type RequestLite = Pick<
  HelpRequest,
  | "id"
  | "title"
  | "category"
  | "requiredSkills"
  | "location"
  | "description"
  | "urgencyLevel"
>;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const mode = body?.mode as
      | "volunteer-to-requests"
      | "request-to-volunteers"
      | undefined;

    if (mode === "volunteer-to-requests") {
      const volunteer = body.volunteer as VolunteerLite;
      const requests = (body.requests ?? []) as RequestLite[];
      if (!volunteer?.uid || !Array.isArray(requests)) {
        return NextResponse.json(
          { error: "volunteer and requests are required" },
          { status: 400 },
        );
      }

      try {
        const { matches, source } = await matchWithGemini({
          mode,
          volunteer,
          requests,
        });
        const byId = new Map(matches.map((m) => [m.id, m]));
        const hydrated = requests.map((r) => {
          const ai = byId.get(r.id);
          if (ai) {
            return {
              requestId: r.id,
              volunteerId: volunteer.uid,
              score: ai.score,
              matchedSkills: ai.matchedSkills,
              missingSkills: ai.missingSkills,
              reason: ai.reason,
            };
          }
          const local = computeLocalMatchScore(volunteer, r);
          return {
            requestId: r.id,
            volunteerId: volunteer.uid,
            score: local.score,
            matchedSkills: local.matchedSkills,
            missingSkills: local.missingSkills,
          };
        });
        return NextResponse.json({ matches: hydrated, source });
      } catch {
        const matches = requests.map((r) => {
          const local = computeLocalMatchScore(volunteer, r);
          return {
            requestId: r.id,
            volunteerId: volunteer.uid,
            score: local.score,
            matchedSkills: local.matchedSkills,
            missingSkills: local.missingSkills,
          };
        });
        return NextResponse.json({
          matches,
          source: "heuristic",
          warning: "Gemini match unavailable; used local scoring",
        });
      }
    }

    if (mode === "request-to-volunteers") {
      const need = body.request as RequestLite;
      const volunteers = (body.volunteers ?? []) as VolunteerLite[];
      if (!need?.id || !Array.isArray(volunteers)) {
        return NextResponse.json(
          { error: "request and volunteers are required" },
          { status: 400 },
        );
      }

      try {
        const { matches, source } = await matchWithGemini({
          mode,
          request: need,
          volunteers,
        });
        const byId = new Map(matches.map((m) => [m.id, m]));
        const hydrated = volunteers.map((v) => {
          const ai = byId.get(v.uid);
          if (ai) {
            return {
              requestId: need.id,
              volunteerId: v.uid,
              score: ai.score,
              matchedSkills: ai.matchedSkills,
              missingSkills: ai.missingSkills,
              reason: ai.reason,
            };
          }
          const local = computeLocalMatchScore(v, need);
          return {
            requestId: need.id,
            volunteerId: v.uid,
            score: local.score,
            matchedSkills: local.matchedSkills,
            missingSkills: local.missingSkills,
          };
        });
        return NextResponse.json({ matches: hydrated, source });
      } catch {
        const matches = volunteers.map((v) => {
          const local = computeLocalMatchScore(v, need);
          return {
            requestId: need.id,
            volunteerId: v.uid,
            score: local.score,
            matchedSkills: local.matchedSkills,
            missingSkills: local.missingSkills,
          };
        });
        return NextResponse.json({
          matches,
          source: "heuristic",
          warning: "Gemini match unavailable; used local scoring",
        });
      }
    }

    return NextResponse.json({ error: "Invalid mode" }, { status: 400 });
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Match failed",
      },
      { status: 500 },
    );
  }
}
