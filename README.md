# Skill2Help

Agentic community matchmaker connecting grassroots NGOs with volunteers. Built with Next.js, Firebase, and Gemini — UI inspired by Google Finance.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Without Firebase/Gemini keys the app runs in **demo mode** (localStorage + sample needs + heuristic parsing).

## Configure Firebase & Gemini

1. Copy `.env.example` → `.env.local`
2. Fill Firebase web config + `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/)
3. Deploy `firestore.rules` to your Firebase project
4. Enable Email/Password and Google sign-in in Firebase Auth

## Screens

| Route | Role |
| --- | --- |
| `/` | Public feed |
| `/auth` | Login / sign-up (NGO or Volunteer) |
| `/ngo/portal` | Natural-language need submission + Gemini parse |
| `/ngo/dashboard` | Posts, AI matches, incoming interest |
| `/volunteer/onboarding` | Skills, location, availability |
| `/volunteer/dashboard` | Ranked matches, invites, applications |

## Stack

- Next.js App Router + Tailwind CSS
- Firebase Auth + Cloud Firestore
- `@google/generative-ai` for need parsing
- Google Finance–inspired three-column shell (Lists / Feed / Research)
