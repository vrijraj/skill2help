export type UserRole = "ngo" | "volunteer";

export type UrgencyLevel = "Low" | "Medium" | "High";

export type ApplicationStatus =
  | "pending"
  | "accepted"
  | "rejected"
  | "invited";

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  photoURL?: string;
  orgName?: string;
  skills?: string[];
  location?: string;
  availability?: string;
  bio?: string;
  onboarded?: boolean;
  createdAt: number;
}

export interface HelpRequest {
  id: string;
  ngoId: string;
  ngoName: string;
  rawText: string;
  title: string;
  category: string;
  requiredSkills: string[];
  urgencyLevel: UrgencyLevel;
  location: string;
  description?: string;
  volunteersNeeded?: number;
  status: "open" | "filled" | "closed";
  createdAt: number;
}

export interface ParsedNeed {
  title: string;
  category: string;
  requiredSkills: string[];
  urgencyLevel: UrgencyLevel;
  location: string;
  description: string;
  volunteersNeeded: number;
}

export interface MatchResult {
  requestId: string;
  volunteerId: string;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
}

export type AgentStepId = "clarify" | "search" | "outreach" | "schedule";

export interface AgentQuestion {
  id: string;
  prompt: string;
  placeholder?: string;
}

export interface AgentClarifyResult {
  ready: boolean;
  questions: AgentQuestion[];
  assumptions: string[];
  refinedNeed: ParsedNeed;
  summary: string;
}

export interface AgentSearchCandidate {
  volunteerId: string;
  volunteerName: string;
  score: number;
  matchedSkills: string[];
  missingSkills: string[];
  reason: string;
}

export interface AgentOutreachDraft {
  volunteerId: string;
  volunteerName: string;
  subject: string;
  message: string;
}

export interface AgentScheduleWindow {
  label: string;
  rationale: string;
}

export interface AgentSchedulePlan {
  suggestedWindows: AgentScheduleWindow[];
  nextActions: string[];
  notes: string;
}

export interface AgentStepTrace {
  id: AgentStepId;
  status: "done" | "needs_input" | "skipped";
  title: string;
  detail: string;
}

export interface AgentRunResult {
  steps: AgentStepTrace[];
  clarify: AgentClarifyResult;
  search: AgentSearchCandidate[];
  outreach: AgentOutreachDraft[];
  schedule: AgentSchedulePlan;
  source: "gemini" | "heuristic";
}

export interface Application {
  id: string;
  requestId: string;
  volunteerId: string;
  volunteerName: string;
  ngoId: string;
  status: ApplicationStatus;
  score?: number;
  initiatedBy: "volunteer" | "ngo";
  createdAt: number;
  requestTitle?: string;
}

export const CATEGORIES = [
  "All",
  "Education",
  "Healthcare",
  "Environment",
  "Food & Relief",
  "Tech & Digital",
  "Community",
] as const;
