# Skill2Help: Building Agentic Community Matchmakers 🤝🤖

> Stop building generic chatbots—let's build real agentic workflows that solve actual community problems. 

**Skill2Help** is an AI-powered community matching platform that bridges the gap between grassroots NGOs with urgent, unstructured needs and willing volunteers using intelligent compatibility analysis. 

---

## 🚀 Project Overview

Grassroots NGOs often struggle to post technical or operational requirements clearly, while volunteers get overwhelmed by unstructured spreadsheets or generic lists. Skill2Help solves this by introducing an agentic pipeline:
1. **Unstructured Ingestion:** NGOs type requests in plain, natural language.
2. **Gemini AI Parsing:** Google AI Studio and Gemini SDK parse free-form text into strict, clean JSON schemas.
3. **Smart Matching:** The app evaluates volunteer skill sets against task requirements.
4. **Real-Time Sync:** Powered instantly by Firebase Authentication and Cloud Firestore.

---

## 👥 User Roles & Access

The application supports two distinct user roles, both requiring secure authentication before accessing operational features:

1. **NGO Representative (Poster)**
   * **Role:** Grassroots organizers or charity operators.
   * **Action:** Create an account, log in securely via Firebase Auth, and input free-form help requests (e.g., *"We need 3 English teachers for kids this weekend in downtown"*).
2. **Volunteer (Matcher)**
   * **Role:** Community members offering their skills.
   * **Action:** Create an account, log in securely, provide profile details/skills, browse live community needs, view AI compatibility scores, and apply to help.

### **Authentication & Access**
* Secured via **Firebase Authentication** supporting **Google Sign-In (OAuth)** and **Email/Password** for all user types.
* Role-based routing directs users post-login to either the NGO submission portal or the Volunteer match dashboard, attaching their unique user IDs (`uid`) securely to database entries.

---

## ✨ Core Features

* **Natural Language Text Parsing (Gemini AI):** Converts messy human text into structured data (`title`, `category`, `requiredSkills`, `urgencyLevel`, `location`) using strict JSON enforcement.
* **Volunteer Profile & Onboarding:** Allows volunteers to register, manage their skills array, and define location/availability preferences.
* **Real-Time Database Sync (Firebase Cloud Firestore):** Instant propagation of new NGO requests to all connected clients using real-time listeners.
* **Agentic Matchmaker Engine:** Computes automated compatibility scores by comparing volunteer profiles with parsed task requirements.
* **Modern Stitch UI Layouts:** Clean, responsive UI components (dashboards, status badges, data cards) inspired by Google Stitch designs.
* **Secure Access Control:** Custom Cloud Firestore security rules ensuring strict read/write boundaries for authenticated users.

---

## 🔄 Bidirectional Matching & Interaction Flows

The application supports two dynamic UX interaction paths for connecting NGOs and volunteers:

### **Flow 1: NGO-Initiated Match & Direct Invite**
```text
[NGO Portal] 
       └──> Enters Unstructured Text ──> Gemini Parses to JSON ──> Saved to Firestore
                                                                          │
                                                          [System Computes Matches]
                                                                          │
[NGO Dashboard] <── Views Matched Volunteers ─────────────────────────────┘
       │
       └──> Clicks "Request to Volunteer" (Sends Direct Invite)
                 │
                 └──> [Volunteer Dashboard] 
                           └──> Views NGO Invitation ──> [ Accept / Reject ]
```

### **Flow 2: Volunteer-Initiated Interest (Landing Page / Public Feed)**
```text
[Home Landing Page] 
       └──> Volunteer Browses Live NGO Needs
                 │
                 └──> Clicks "Share Interest" / "Apply to Help"
                           │
                           └──> [NGO Dashboard] 
                                     └──> Views Incoming Volunteer Interest ──> [ Accept / Reject ]
```

---

## 📄 Pages and Their Purpose

| Page / Screen | Target Role | Purpose & Functionality |
| :--- | :--- | :--- |
| **Landing & Public Feed** | Public / All Users | Main entry point and public exploration hub. Displays live-updating community help requests from Firestore with category and location filters, enabling volunteers to browse needs and directly apply or express interest. |
| **Authentication (Login & Sign-Up)** | All Users | Secure login and registration gateway using Firebase Auth (Google OAuth & Email/Password). Manages user identity and redirects users to their role-specific dashboards. |
| **NGO Submission Portal** | NGO Representative | Dedicated workspace for NGO organizers to submit natural-language, unstructured help requests, initiating the Gemini AI parsing pipeline into structured requirements. |
| **NGO Dashboard & Management Hub** | NGO Representative | Central hub to manage posted requests, view AI-matched volunteer candidates, send direct "Request to Volunteer" invites, and review/accept/reject incoming volunteer applications. |
| **Volunteer Onboarding & Profile** | Volunteer | Profile setup and management interface where volunteers define and update their skills array, location, and availability preferences. |
| **Volunteer Match Dashboard** | Volunteer | Personalized volunteer workspace showcasing AI-curated opportunity matches with compatibility scores, management of incoming NGO invitations (Accept/Reject), and application tracking. |

---

## 🛠️ Technology Stack

* **Frontend:** Next.js (App Router), Tailwind CSS
* **Backend & Database:** Firebase (Cloud Firestore & Authentication)
* **AI & Agentic Engine:** Google AI Studio, Gemini SDK, Google Antigravity IDE
* **UI Design Tool:** Google Stitch (`stitch.withgoogle.com`)
* **Fonts:** Instrument Serif + Sora
* **Design Guidelines:** Brand-first community product UI (not Google Finance)


---

## 🏁 Getting Started for Hackathons (C4C)
Designed to be built and deployed during a code sprint for the **Code for Communities (C4C)** hackathon using **Google Antigravity** and **Firebase**.
