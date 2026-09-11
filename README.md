# Skill2Help

Agentic community matchmaker connecting grassroots NGOs with skilled volunteers. Built with Next.js, Firebase, and Gemini.

## Quick start

```bash
npm install
cp .env.example .env.local
# fill Firebase + GEMINI_API_KEY
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Configure Firebase & Gemini

1. Copy `.env.example` → `.env.local` and add your Firebase web config
2. Add `GEMINI_API_KEY` from [Google AI Studio](https://aistudio.google.com/) (required for parsing & matching)
3. Deploy Firestore rules:

```bash
npx firebase login
npx firebase use your-project-id
npx firebase deploy --only firestore:rules
```

4. Enable **Email/Password** and **Google** in Firebase Authentication

## Features

- NGO posts needs in plain language → **Gemini** structures them
- Volunteers get **Gemini agentic match scores** against live needs
- Bidirectional flow: volunteer apply + NGO invite / accept / reject
- Accepted volunteers shown under each request
- Duplicate cleanup from the NGO dashboard

## Screens

| Route | Role |
| --- | --- |
| `/` | Public feed |
| `/auth` | Login / sign-up (NGO or Volunteer) |
| `/ngo/portal` | Natural-language need submission + Gemini parse |
| `/ngo/dashboard` | Posts, Gemini matches, incoming, accepted |
| `/volunteer/onboarding` | Skills, location, availability |
| `/volunteer/dashboard` | Gemini-ranked matches, invites, applications |

## Stack

- Next.js App Router + Tailwind CSS
- Firebase Auth + Cloud Firestore
- `@google/generative-ai` for need parsing and matchmaking
