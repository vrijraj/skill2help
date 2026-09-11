import type { HelpRequest, MatchResult, UserProfile } from "./types";

export const DEMO_REQUESTS: HelpRequest[] = [
  {
    id: "req-1",
    ngoId: "ngo-demo",
    ngoName: "Bright Futures Trust",
    rawText:
      "We need 3 English teachers for kids this weekend in downtown Mumbai.",
    title: "Weekend English teachers for kids",
    category: "Education",
    requiredSkills: ["Teaching", "English", "Childcare"],
    urgencyLevel: "High",
    location: "Mumbai",
    description:
      "Support after-school English sessions for 40 children ages 8–12 this weekend.",
    volunteersNeeded: 3,
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 45,
  },
  {
    id: "req-2",
    ngoId: "ngo-demo-2",
    ngoName: "GreenLane Collective",
    rawText: "Looking for volunteers to plant saplings along the riverside.",
    title: "Riverside sapling plantation drive",
    category: "Environment",
    requiredSkills: ["Gardening", "Logistics", "Teamwork"],
    urgencyLevel: "Medium",
    location: "Pune",
    description: "Help plant 500 native saplings and set up watering stations.",
    volunteersNeeded: 12,
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 120,
  },
  {
    id: "req-3",
    ngoId: "ngo-demo-3",
    ngoName: "CareBridge Clinic",
    rawText: "Need bilingual triage helpers for a free health camp Saturday.",
    title: "Health camp triage assistants",
    category: "Healthcare",
    requiredSkills: ["First Aid", "Hindi", "Patient Care"],
    urgencyLevel: "High",
    location: "Delhi",
    description:
      "Assist nurses with registration, basic vitals, and patient flow.",
    volunteersNeeded: 6,
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 20,
  },
  {
    id: "req-4",
    ngoId: "ngo-demo-4",
    ngoName: "ByteForGood",
    rawText: "Need React developers to rebuild our donation portal.",
    title: "Rebuild donation portal (React)",
    category: "Tech & Digital",
    requiredSkills: ["React", "TypeScript", "Firebase"],
    urgencyLevel: "Low",
    location: "Remote",
    description:
      "Pair with our team for 2 weeks to ship a reliable donation checkout.",
    volunteersNeeded: 2,
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 300,
  },
  {
    id: "req-5",
    ngoId: "ngo-demo-5",
    ngoName: "WarmPlate Kitchen",
    rawText: "Cooks and packers needed for evening meal distribution.",
    title: "Evening meal pack & distribute",
    category: "Food & Relief",
    requiredSkills: ["Cooking", "Packaging", "Driving"],
    urgencyLevel: "Medium",
    location: "Bengaluru",
    description: "Prep and deliver 200 warm meals across two neighborhoods.",
    volunteersNeeded: 8,
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 80,
  },
  {
    id: "req-6",
    ngoId: "ngo-demo-6",
    ngoName: "NeighborNet",
    rawText: "Community event hosts for senior social hour this Friday.",
    title: "Senior social hour hosts",
    category: "Community",
    requiredSkills: ["Event Planning", "Empathy", "Music"],
    urgencyLevel: "Low",
    location: "Hyderabad",
    description: "Facilitate games, tea service, and conversation circles.",
    volunteersNeeded: 4,
    status: "open",
    createdAt: Date.now() - 1000 * 60 * 200,
  },
];

export const DEMO_VOLUNTEERS: UserProfile[] = [
  {
    uid: "vol-1",
    email: "aisha@example.com",
    displayName: "Aisha Khan",
    role: "volunteer",
    skills: ["Teaching", "English", "Public Speaking"],
    location: "Mumbai",
    availability: "Weekends",
    onboarded: true,
    createdAt: Date.now(),
  },
  {
    uid: "vol-2",
    email: "rahul@example.com",
    displayName: "Rahul Mehta",
    role: "volunteer",
    skills: ["React", "TypeScript", "Firebase", "UI Design"],
    location: "Remote",
    availability: "Evenings",
    onboarded: true,
    createdAt: Date.now(),
  },
  {
    uid: "vol-3",
    email: "priya@example.com",
    displayName: "Priya Sharma",
    role: "volunteer",
    skills: ["First Aid", "Hindi", "Patient Care", "Logistics"],
    location: "Delhi",
    availability: "Flexible",
    onboarded: true,
    createdAt: Date.now(),
  },
];

export function computeMatchScore(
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
