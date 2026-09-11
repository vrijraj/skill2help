import { GoogleGenerativeAI } from "@google/generative-ai";
import type { ParsedNeed, UrgencyLevel } from "./types";

const SYSTEM_PROMPT = `You are Skill2Help's need parser. Convert unstructured NGO help requests into strict JSON.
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

function heuristicParse(rawText: string): ParsedNeed {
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

export async function parseNeedWithGemini(rawText: string): Promise<ParsedNeed> {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_AI_API_KEY;

  if (!apiKey) {
    return heuristicParse(rawText);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.0-flash",
      generationConfig: {
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const result = await model.generateContent([
      { text: SYSTEM_PROMPT },
      { text: `NGO request:\n${rawText}` },
    ]);

    const text = result.response.text();
    const parsed = JSON.parse(text) as ParsedNeed;

    return {
      title: parsed.title || heuristicParse(rawText).title,
      category: parsed.category || "Community",
      requiredSkills: Array.isArray(parsed.requiredSkills)
        ? parsed.requiredSkills
        : [],
      urgencyLevel: (["Low", "Medium", "High"].includes(parsed.urgencyLevel)
        ? parsed.urgencyLevel
        : "Medium") as UrgencyLevel,
      location: parsed.location || "Unspecified",
      description: parsed.description || rawText,
      volunteersNeeded: Number(parsed.volunteersNeeded) || 1,
    };
  } catch {
    return heuristicParse(rawText);
  }
}
