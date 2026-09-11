import {
  computeLocalMatchScore,
  generateJson,
  hasGeminiKey,
  heuristicParse,
  matchWithGemini,
  parseNeedWithGemini,
  type AiSource,
} from "./gemini";
import type {
  AgentClarifyResult,
  AgentOutreachDraft,
  AgentRunResult,
  AgentSchedulePlan,
  AgentSearchCandidate,
  AgentStepTrace,
  HelpRequest,
  ParsedNeed,
  UserProfile,
} from "./types";

export type VolunteerLite = Pick<
  UserProfile,
  "uid" | "displayName" | "skills" | "location" | "availability" | "bio"
>;

export type RequestLite = Pick<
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
>;

const CLARIFY_PROMPT = `You are Skill2Help's clarify agent (step 1 of 4).
Analyze an NGO help request. Decide if critical details are missing before matching.

Return ONLY valid JSON:
{
  "ready": boolean,
  "questions": [{ "id": string, "prompt": string, "placeholder": string }],
  "assumptions": string[],
  "refinedNeed": {
    "title": string,
    "category": one of ["Education","Healthcare","Environment","Food & Relief","Tech & Digital","Community"],
    "requiredSkills": string[],
    "urgencyLevel": one of ["Low","Medium","High"],
    "location": string,
    "description": string,
    "volunteersNeeded": number
  },
  "summary": string
}

Rules:
- Ask at most 3 short questions only when location, skills, timing/availability, or volunteer count are unclear.
- If answers are provided, incorporate them and set ready=true.
- If the request is already clear enough to match, ready=true with 0 questions.
- assumptions: short notes about defaults you applied.
- summary: 1-2 sentences for the NGO.`;

const OUTREACH_PROMPT = `You are Skill2Help's outreach agent (step 3 of 4).
Draft short, warm invite messages for top volunteer matches. No emails or contact details.
Return ONLY valid JSON:
{
  "drafts": [
    {
      "volunteerId": string,
      "volunteerName": string,
      "subject": string,
      "message": string
    }
  ]
}
Keep each message under 90 words. Mention the need title, why they fit, and a soft next step.`;

const SCHEDULE_PROMPT = `You are Skill2Help's schedule agent (step 4 of 4).
Propose practical coordination windows using urgency + volunteer availability.
Return ONLY valid JSON:
{
  "suggestedWindows": [{ "label": string, "rationale": string }],
  "nextActions": string[],
  "notes": string
}
Give 2-3 windows and 2-4 concrete next actions for the NGO coordinator.`;

function heuristicClarify(
  rawText: string,
  answers?: Record<string, string>,
): AgentClarifyResult {
  const answerBlob = Object.values(answers ?? {})
    .map((v) => v.trim())
    .filter(Boolean)
    .join(". ");
  const combined = [rawText.trim(), answerBlob].filter(Boolean).join("\n");

  const questions: AgentClarifyResult["questions"] = [];
  if (!/\b(in|at|near|remote)\b/i.test(rawText) && !answers?.location) {
    questions.push({
      id: "location",
      prompt: "Where should volunteers help (city/area or Remote)?",
      placeholder: "e.g. Downtown Mumbai or Remote",
    });
  }
  if (!/\b(\d+)\b/.test(rawText) && !answers?.count) {
    questions.push({
      id: "count",
      prompt: "How many volunteers do you need?",
      placeholder: "e.g. 3",
    });
  }
  if (
    !/(weekend|weekday|evening|morning|asap|urgent|flexible|saturday|sunday)/i.test(
      rawText,
    ) &&
    !answers?.timing
  ) {
    questions.push({
      id: "timing",
      prompt: "When do you need help?",
      placeholder: "e.g. This Saturday morning",
    });
  }

  let refinedNeed = heuristicParse(combined);

  if (answers?.location?.trim()) {
    refinedNeed = { ...refinedNeed, location: answers.location.trim() };
  }
  if (answers?.count?.trim()) {
    const n = Number(answers.count);
    if (!Number.isNaN(n) && n > 0) {
      refinedNeed = { ...refinedNeed, volunteersNeeded: n };
    }
  }
  if (answers?.timing?.trim()) {
    refinedNeed = {
      ...refinedNeed,
      description: `${refinedNeed.description}\nTiming: ${answers.timing.trim()}`,
      urgencyLevel: /asap|urgent|today|tomorrow/i.test(answers.timing)
        ? "High"
        : refinedNeed.urgencyLevel,
    };
  }

  const ready = questions.length === 0 || Boolean(answerBlob);
  return {
    ready,
    questions: ready ? [] : questions.slice(0, 3),
    assumptions: ready
      ? [
          `Category set to ${refinedNeed.category}`,
          `Urgency set to ${refinedNeed.urgencyLevel}`,
        ]
      : [],
    refinedNeed,
    summary: ready
      ? `Need clarified as “${refinedNeed.title}” in ${refinedNeed.location} for ${refinedNeed.volunteersNeeded} volunteer(s).`
      : "A few details will improve matching quality before we search.",
  };
}

function needFromRequest(request: RequestLite): ParsedNeed {
  return {
    title: request.title,
    category: request.category,
    requiredSkills: request.requiredSkills,
    urgencyLevel: request.urgencyLevel,
    location: request.location,
    description: request.description || request.rawText || request.title,
    volunteersNeeded: request.volunteersNeeded ?? 2,
  };
}

export async function clarifyNeed(input: {
  rawText: string;
  answers?: Record<string, string>;
  existingNeed?: ParsedNeed;
}): Promise<{ clarify: AgentClarifyResult; source: AiSource }> {
  const answers = input.answers ?? {};
  const answerLines = Object.entries(answers)
    .filter(([, v]) => v.trim())
    .map(([k, v]) => `${k}: ${v.trim()}`)
    .join("\n");

  if (!hasGeminiKey()) {
    return {
      clarify: heuristicClarify(input.rawText, answers),
      source: "heuristic",
    };
  }

  try {
    const data = await generateJson(
      CLARIFY_PROMPT,
      `Raw NGO request:\n${input.rawText}\n\nNGO answers (may be empty):\n${answerLines || "(none)"}\n\nExisting structured need (optional):\n${JSON.stringify(input.existingNeed ?? null)}`,
    );
    const fallback = heuristicClarify(input.rawText, answers);
    const refined = data.refinedNeed ?? {};
    const clarify: AgentClarifyResult = {
      ready: Boolean(data.ready) || Boolean(answerLines),
      questions: Array.isArray(data.questions)
        ? data.questions
            .slice(0, 3)
            .map(
              (q: {
                id?: string;
                prompt?: string;
                placeholder?: string;
              }) => ({
                id: String(q.id ?? "q"),
                prompt: String(q.prompt ?? "Please clarify"),
                placeholder: q.placeholder ? String(q.placeholder) : undefined,
              }),
            )
        : fallback.questions,
      assumptions: Array.isArray(data.assumptions)
        ? data.assumptions.map(String)
        : fallback.assumptions,
      refinedNeed: {
        title: String(refined.title || fallback.refinedNeed.title),
        category: String(refined.category || fallback.refinedNeed.category),
        requiredSkills: Array.isArray(refined.requiredSkills)
          ? refined.requiredSkills.map(String)
          : fallback.refinedNeed.requiredSkills,
        urgencyLevel: (["Low", "Medium", "High"].includes(refined.urgencyLevel)
          ? refined.urgencyLevel
          : fallback.refinedNeed.urgencyLevel) as ParsedNeed["urgencyLevel"],
        location: String(refined.location || fallback.refinedNeed.location),
        description: String(
          refined.description || fallback.refinedNeed.description,
        ),
        volunteersNeeded:
          Number(refined.volunteersNeeded) ||
          fallback.refinedNeed.volunteersNeeded,
      },
      summary: String(data.summary || fallback.summary),
    };
    if (clarify.ready) clarify.questions = [];
    return { clarify, source: "gemini" };
  } catch {
    return {
      clarify: heuristicClarify(input.rawText, answers),
      source: "heuristic",
    };
  }
}

async function searchCandidates(
  need: ParsedNeed,
  volunteers: VolunteerLite[],
  requestId = "draft",
): Promise<{ search: AgentSearchCandidate[]; source: AiSource }> {
  const requestLite = {
    id: requestId,
    title: need.title,
    category: need.category,
    requiredSkills: need.requiredSkills,
    location: need.location,
    description: need.description,
    urgencyLevel: need.urgencyLevel,
  };

  const toRow = (
    v: VolunteerLite,
    score: number,
    matchedSkills: string[],
    missingSkills: string[],
    reason?: string,
  ): AgentSearchCandidate => ({
    volunteerId: v.uid,
    volunteerName: v.displayName,
    score,
    matchedSkills,
    missingSkills,
    reason:
      reason ||
      (matchedSkills.length
        ? `Strong overlap on ${matchedSkills.slice(0, 2).join(", ")}.`
        : "Partial fit — worth a conversation."),
  });

  try {
    const { matches, source } = await matchWithGemini({
      mode: "request-to-volunteers",
      request: requestLite,
      volunteers,
    });
    const byId = new Map(matches.map((m) => [m.id, m]));
    const search = volunteers
      .map((v) => {
        const ai = byId.get(v.uid);
        if (ai) {
          return toRow(
            v,
            ai.score,
            ai.matchedSkills,
            ai.missingSkills,
            ai.reason,
          );
        }
        const local = computeLocalMatchScore(v, requestLite);
        return toRow(v, local.score, local.matchedSkills, local.missingSkills);
      })
      .sort((a, b) => b.score - a.score);
    return { search, source };
  } catch {
    const search = volunteers
      .map((v) => {
        const local = computeLocalMatchScore(v, requestLite);
        return toRow(v, local.score, local.matchedSkills, local.missingSkills);
      })
      .sort((a, b) => b.score - a.score);
    return { search, source: "heuristic" };
  }
}

function heuristicOutreach(
  need: ParsedNeed,
  candidates: AgentSearchCandidate[],
  orgName?: string,
): AgentOutreachDraft[] {
  const org = orgName || "our team";
  return candidates.slice(0, 3).map((c) => ({
    volunteerId: c.volunteerId,
    volunteerName: c.volunteerName,
    subject: `Can you help with ${need.title}?`,
    message: `Hi ${c.volunteerName.split(" ")[0]},\n\n${org} is looking for help with “${need.title}” in ${need.location}. Your background${c.matchedSkills.length ? ` in ${c.matchedSkills.slice(0, 2).join(" and ")}` : ""} looks like a strong fit (${c.score}% match).\n\nIf you have capacity, reply and we’ll share next steps.\n\nThank you!`,
  }));
}

async function draftOutreach(
  need: ParsedNeed,
  candidates: AgentSearchCandidate[],
  volunteers: VolunteerLite[],
  orgName?: string,
): Promise<{ outreach: AgentOutreachDraft[]; source: AiSource }> {
  const top = candidates.slice(0, 3);
  if (top.length === 0) {
    return { outreach: [], source: hasGeminiKey() ? "gemini" : "heuristic" };
  }

  if (!hasGeminiKey()) {
    return {
      outreach: heuristicOutreach(need, top, orgName),
      source: "heuristic",
    };
  }

  try {
    const data = await generateJson(
      OUTREACH_PROMPT,
      JSON.stringify({
        orgName: orgName || "NGO",
        need,
        candidates: top.map((c) => ({
          ...c,
          availability: volunteers.find((v) => v.uid === c.volunteerId)
            ?.availability,
        })),
      }),
    );
    const drafts = Array.isArray(data.drafts) ? data.drafts : [];
    const outreach: AgentOutreachDraft[] = top.map((c) => {
      const found = drafts.find(
        (d: { volunteerId?: string }) => d.volunteerId === c.volunteerId,
      );
      if (found) {
        return {
          volunteerId: c.volunteerId,
          volunteerName: String(found.volunteerName || c.volunteerName),
          subject: String(found.subject || `Help with ${need.title}`),
          message: String(found.message || ""),
        };
      }
      return heuristicOutreach(need, [c], orgName)[0];
    });
    return { outreach, source: "gemini" };
  } catch {
    return {
      outreach: heuristicOutreach(need, top, orgName),
      source: "heuristic",
    };
  }
}

function heuristicSchedule(
  need: ParsedNeed,
  candidates: AgentSearchCandidate[],
  volunteers: VolunteerLite[],
): AgentSchedulePlan {
  const avail = [
    ...new Set(
      candidates
        .slice(0, 3)
        .map(
          (c) =>
            volunteers.find((v) => v.uid === c.volunteerId)?.availability,
        )
        .filter(Boolean) as string[],
    ),
  ];
  const windows =
    avail.length > 0
      ? avail.map((a) => ({
          label: a,
          rationale: `Matches availability noted by top candidates.`,
        }))
      : [
          {
            label:
              need.urgencyLevel === "High"
                ? "Next 48 hours — flexible slot"
                : "This weekend — 2 hour block",
            rationale: `Based on ${need.urgencyLevel.toLowerCase()} urgency for “${need.title}”.`,
          },
          {
            label: "Weekday evening (6–8pm)",
            rationale: "Common volunteer window for working professionals.",
          },
        ];

  return {
    suggestedWindows: windows.slice(0, 3),
    nextActions: [
      "Send invites to the top matches",
      "Confirm location and exact start time",
      "Share a short briefing note once 1+ volunteer accepts",
    ],
    notes: `Coordinate around ${need.location}; aim to fill ${need.volunteersNeeded} seat(s).`,
  };
}

async function proposeSchedule(
  need: ParsedNeed,
  candidates: AgentSearchCandidate[],
  volunteers: VolunteerLite[],
): Promise<{ schedule: AgentSchedulePlan; source: AiSource }> {
  if (!hasGeminiKey()) {
    return {
      schedule: heuristicSchedule(need, candidates, volunteers),
      source: "heuristic",
    };
  }
  try {
    const data = await generateJson(
      SCHEDULE_PROMPT,
      JSON.stringify({
        need,
        topMatches: candidates.slice(0, 5).map((c) => ({
          ...c,
          availability: volunteers.find((v) => v.uid === c.volunteerId)
            ?.availability,
        })),
      }),
    );
    const fallback = heuristicSchedule(need, candidates, volunteers);
    return {
      schedule: {
        suggestedWindows: Array.isArray(data.suggestedWindows)
          ? data.suggestedWindows.slice(0, 3).map(
              (w: { label?: string; rationale?: string }) => ({
                label: String(w.label ?? "Proposed window"),
                rationale: String(w.rationale ?? ""),
              }),
            )
          : fallback.suggestedWindows,
        nextActions: Array.isArray(data.nextActions)
          ? data.nextActions.map(String).slice(0, 4)
          : fallback.nextActions,
        notes: String(data.notes || fallback.notes),
      },
      source: "gemini",
    };
  } catch {
    return {
      schedule: heuristicSchedule(need, candidates, volunteers),
      source: "heuristic",
    };
  }
}

/**
 * Multi-step matching agent:
 * 1) Clarify need → 2) Search volunteers → 3) Draft outreach → 4) Propose schedule
 */
export async function runMatchingAgent(input: {
  rawText: string;
  answers?: Record<string, string>;
  request?: RequestLite;
  volunteers: VolunteerLite[];
  orgName?: string;
  force?: boolean;
}): Promise<AgentRunResult> {
  const existingNeed = input.request
    ? needFromRequest(input.request)
    : undefined;

  const { clarify, source: clarifySource } = await clarifyNeed({
    rawText: input.rawText || input.request?.rawText || "",
    answers: input.answers,
    existingNeed,
  });

  const steps: AgentStepTrace[] = [
    {
      id: "clarify",
      status: clarify.ready || input.force ? "done" : "needs_input",
      title: "Clarify need",
      detail: clarify.summary,
    },
  ];

  if (!clarify.ready && !input.force) {
    return {
      steps: [
        ...steps,
        {
          id: "search",
          status: "skipped",
          title: "Search volunteers",
          detail: "Waiting for clarifications.",
        },
        {
          id: "outreach",
          status: "skipped",
          title: "Draft outreach",
          detail: "Waiting for clarifications.",
        },
        {
          id: "schedule",
          status: "skipped",
          title: "Propose schedule",
          detail: "Waiting for clarifications.",
        },
      ],
      clarify,
      search: [],
      outreach: [],
      schedule: {
        suggestedWindows: [],
        nextActions: [],
        notes: "",
      },
      source: clarifySource,
    };
  }

  let need = clarify.refinedNeed;
  if (existingNeed && (input.force || clarify.ready)) {
    need = { ...existingNeed, ...need };
  }
  if (!existingNeed && hasGeminiKey()) {
    try {
      const parsed = await parseNeedWithGemini(
        [input.rawText, ...Object.values(input.answers ?? {})]
          .filter(Boolean)
          .join("\n"),
      );
      need = parsed.parsed;
    } catch {
      /* keep clarify need */
    }
  }

  const { search, source: searchSource } = await searchCandidates(
    need,
    input.volunteers,
    input.request?.id ?? "draft",
  );
  steps.push({
    id: "search",
    status: "done",
    title: "Search volunteers",
    detail: `Ranked ${search.length} candidate${search.length === 1 ? "" : "s"} by skill and fit.`,
  });

  const { outreach, source: outreachSource } = await draftOutreach(
    need,
    search,
    input.volunteers,
    input.orgName || input.request?.ngoName,
  );
  steps.push({
    id: "outreach",
    status: "done",
    title: "Draft outreach",
    detail:
      outreach.length > 0
        ? `Prepared ${outreach.length} invite draft${outreach.length === 1 ? "" : "s"} for top matches.`
        : "No outreach drafts — no candidates found.",
  });

  const { schedule, source: scheduleSource } = await proposeSchedule(
    need,
    search,
    input.volunteers,
  );
  steps.push({
    id: "schedule",
    status: "done",
    title: "Propose schedule",
    detail: schedule.suggestedWindows[0]?.label
      ? `Suggested starting with “${schedule.suggestedWindows[0].label}”.`
      : "Schedule suggestions ready.",
  });

  const sources = [clarifySource, searchSource, outreachSource, scheduleSource];
  const source: AiSource = sources.some((s) => s === "gemini")
    ? "gemini"
    : "heuristic";

  return {
    steps,
    clarify: { ...clarify, ready: true, refinedNeed: need, questions: [] },
    search,
    outreach,
    schedule,
    source,
  };
}
