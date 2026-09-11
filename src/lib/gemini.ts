import { GoogleGenerativeAI } from "@google/generative-ai";
import type { HelpRequest, MatchResult, ParsedNeed, UrgencyLevel, UserProfile } from "./types";

const PARSE_PROMPT = `You are Skill2Help's need parser. Convert unstructured NGO help requests into strict JSON.
Return ONLY valid JSON with this shape:
{
  "title": string,
  "category": one of ["Education","Healthcare","Environment","Food & Relief","Tech & Digital","Community"],
  "requiredSkills": string[],
  "urgencyLevel": one of ["Low","Medium","High"],
  "location": string,
  "description": string,
  "volunteersNeeded": number
}`;

const MATCH_PROMPT = `You are Skill2Help's search agent (step 2 of 4 in the matching pipeline).
Score how well each volunteer fits the clarified community help need.
Return ONLY valid JSON:
{
  "matches": [
    {
      "id": string,
      "score": number (0-100),
      "matchedSkills": string[],
      "missingSkills": string[],
      "reason": string
    }
  ]
}
Scoring guide:
- 90-100: excellent skill + location/availability fit
- 70-89: strong skill overlap
- 40-69: partial fit
- 0-39: weak fit
Consider skills, location, availability, category, and urgency. Be calibrated, not inflated.`;

const MODEL_CANDIDATES = [
  "gemini-2.0-flash",
  "gemini-2.5-flash",
  "gemini-1.5-flash",
  "gemini-flash-latest",
];

export type AiSource = "gemini" | "heuristic";

function getApiKey() {
  const raw =
    process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY || "";
  return raw.trim().replace(/^["']|["']$/g, "");
}

export function hasGeminiKey() {
  return Boolean(getApiKey());
}

export function heuristicParse(rawText: string): ParsedNeed {
  const lower = rawText.toLowerCase();
  let category = "Community";
  if (/teach|school|tutor|english|educat/.test(lower)) category = "Education";
  else if (/health|clinic|nurse|medical|first aid/.test(lower))
    category = "Healthcare";
  else if (/plant|tree|green|environment|clean/.test(lower))
    category = "Environment";
  else if (/food|meal|kitchen|relief|pack/.test(lower))
    category = "Food & Relief";
  else if (/react|code|dev|website|digital|tech/.test(lower))
    category = "Tech & Digital";

  let urgencyLevel: UrgencyLevel = "Medium";
  if (/urgent|asap|today|tomorrow|weekend|saturday|sunday/.test(lower))
    urgencyLevel = "High";
  else if (/flexible|next month|whenever/.test(lower)) urgencyLevel = "Low";

  const locationMatch = rawText.match(
    /\b(in|at|near)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)?)/,
  );
  const location =
    locationMatch?.[2] ??
    (/\bremote\b/i.test(rawText) ? "Remote" : "Unspecified");

  const countMatch = rawText.match(/\b(\d+)\b/);
  const volunteersNeeded = countMatch ? Number(countMatch[1]) : 2;

  const skillHints: string[] = [];
  const skillMap: Record<string, string> = {
    english: "English",
    teach: "Teaching",
    teacher: "Teaching",
    react: "React",
    typescript: "TypeScript",
    firebase: "Firebase",
    cook: "Cooking",
    drive: "Driving",
    hindi: "Hindi",
    nurse: "Patient Care",
    garden: "Gardening",
  };
  for (const [key, skill] of Object.entries(skillMap)) {
    if (lower.includes(key) && !skillHints.includes(skill)) skillHints.push(skill);
  }
  if (skillHints.length === 0) skillHints.push("Teamwork", "Communication");

  const title =
    rawText.length > 64
      ? `${rawText.slice(0, 61).trim()}…`
      : rawText.trim() || "Community help request";

  return {
    title,
    category,
    requiredSkills: skillHints.slice(0, 5),
    urgencyLevel,
    location,
    description: rawText.trim(),
    volunteersNeeded,
  };
}

export function computeLocalMatchScore(
  volunteer: Pick<UserProfile, "skills" | "location">,
  request: Pick<HelpRequest, "requiredSkills" | "location">,
): MatchResult {
  const skills = (volunteer.skills ?? []).map((s) => s.toLowerCase());
  const required = request.requiredSkills.map((s) => s.toLowerCase());
  const matchedSkills = request.requiredSkills.filter((s) =>
    skills.includes(s.toLowerCase()),
  );
  const missingSkills = request.requiredSkills.filter(
    (s) => !skills.includes(s.toLowerCase()),
  );

  const skillRatio = required.length
    ? matchedSkills.length / required.length
    : 0;
  const locationBonus =
    volunteer.location &&
    request.location &&
    (volunteer.location.toLowerCase() === request.location.toLowerCase() ||
      volunteer.location.toLowerCase() === "remote" ||
      request.location.toLowerCase() === "remote")
      ? 0.15
      : 0;

  const score = Math.min(
    99,
    Math.round((skillRatio * 0.85 + locationBonus) * 100),
  );

  return {
    requestId: "",
    volunteerId: "",
    score,
    matchedSkills,
    missingSkills,
  };
}

export async function generateJson(prompt: string, payload: string) {
  const apiKey = getApiKey();
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  let lastError: unknown;

  for (const modelName of MODEL_CANDIDATES) {
    try {
      const model = genAI.getGenerativeModel({
        model: modelName,
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });
      const result = await model.generateContent([
        { text: prompt },
        { text: payload },
      ]);
      const text = result.response.text();
      return JSON.parse(text);
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All Gemini models failed");
}

export async function parseNeedWithGemini(
  rawText: string,
): Promise<{ parsed: ParsedNeed; source: AiSource }> {
  if (!hasGeminiKey()) {
    throw new Error(
      "GEMINI_API_KEY missing. Add it to .env.local from Google AI Studio.",
    );
  }

  const data = await generateJson(PARSE_PROMPT, `NGO request:\n${rawText}`);
  const fallback = heuristicParse(rawText);

  const parsed: ParsedNeed = {
    title: String(data.title || fallback.title),
    category: String(data.category || fallback.category),
    requiredSkills: Array.isArray(data.requiredSkills)
      ? data.requiredSkills.map(String)
      : fallback.requiredSkills,
    urgencyLevel: (["Low", "Medium", "High"].includes(data.urgencyLevel)
      ? data.urgencyLevel
      : fallback.urgencyLevel) as UrgencyLevel,
    location: String(data.location || fallback.location),
    description: String(data.description || fallback.description),
    volunteersNeeded: Number(data.volunteersNeeded) || fallback.volunteersNeeded,
  };

  return { parsed, source: "gemini" };
}

export type GeminiMatchRow = MatchResult & {
  id: string;
  reason?: string;
};

export async function matchWithGemini(input: {
  mode: "volunteer-to-requests" | "request-to-volunteers";
  volunteer?: Pick<
    UserProfile,
    "uid" | "displayName" | "skills" | "location" | "availability" | "bio"
  >;
  volunteers?: Pick<
    UserProfile,
    "uid" | "displayName" | "skills" | "location" | "availability" | "bio"
  >[];
  request?: Pick<
    HelpRequest,
    | "id"
    | "title"
    | "category"
    | "requiredSkills"
    | "location"
    | "description"
    | "urgencyLevel"
  >;
  requests?: Pick<
    HelpRequest,
    | "id"
    | "title"
    | "category"
    | "requiredSkills"
    | "location"
    | "description"
    | "urgencyLevel"
  >[];
}): Promise<{ matches: GeminiMatchRow[]; source: AiSource }> {
  if (!hasGeminiKey()) {
    throw new Error(
      "GEMINI_API_KEY missing. Add it to .env.local from Google AI Studio.",
    );
  }

  const payload =
    input.mode === "volunteer-to-requests"
      ? JSON.stringify({
          volunteer: input.volunteer,
          opportunities: input.requests,
        })
      : JSON.stringify({
          request: input.request,
          volunteers: input.volunteers,
        });

  const data = await generateJson(
    MATCH_PROMPT,
    `Match mode: ${input.mode}\n${payload}`,
  );

  const rows = Array.isArray(data.matches) ? data.matches : [];
  const matches: GeminiMatchRow[] = rows.map(
    (row: {
      id?: string;
      score?: number;
      matchedSkills?: string[];
      missingSkills?: string[];
      reason?: string;
    }) => ({
      id: String(row.id ?? ""),
      requestId: "",
      volunteerId: "",
      score: Math.max(0, Math.min(100, Math.round(Number(row.score) || 0))),
      matchedSkills: Array.isArray(row.matchedSkills)
        ? row.matchedSkills.map(String)
        : [],
      missingSkills: Array.isArray(row.missingSkills)
        ? row.missingSkills.map(String)
        : [],
      reason: row.reason ? String(row.reason) : undefined,
    }),
  );

  return { matches, source: "gemini" };
}
