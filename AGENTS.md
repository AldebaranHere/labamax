# AGENTS.md — Compsearch Agent Guide

> **PRIVATE REPOSITORY ONLY:** This repository must **always remain private**—it stores internal competitive strategy and winning-method analyses in `analysis/`. Never suggest making it public or deploying it publicly without explicit user approval.

This file defines the canonical workflow for any AI agent or coding harness working in this repository. Follow it strictly to keep the repo accurate, human-friendly, and token-efficient.

---

## Core Principles

1. **Token Efficiency (O(1) Edits):**
   - **NEVER** read or edit `timeline.html` or `data.js` when adding or updating a competition.
   - Only create/edit `competitions/<year>-<slug>/README.md` and `competitions/<year>-<slug>/meta.json`, then run `python scripts/build_timeline.py`.
2. **Never Commit Raw or Private Files:**
   - Raw PDFs, posters, slides, and DOCX files belong in `raw/` (gitignored).
   - Never store personal/team PII (student IDs, payment receipts, phone numbers) in tracked files.
3. **Zero Hallucination:**
   - Only record facts present in the source documents.
   - If a field (fee, deadline, criteria, contact) is missing or unclear, write `TBD` or `Not specified in guidebook` and list it under **Open Questions / Needs Verification**.
4. **Human + Teammate Readability:**
   - Each competition's `README.md` doubles as a fast pitch to convince teammates to join. Keep the top **Quick Pitch** table scannable and concise.
5. **Team Eligibility Filter (University Students):**
   - The team consists of **university students**. Do **not** include SMA/SMK-only tracks in `meta.json` timelines; if an entire competition is exclusively for SMA/SMK (high school) students, set `"status": "skipped"` and note it as ineligible.

---

## Workflow 1: Adding a New Competition

When the user provides a guidebook PDF, poster, webpage, or notes for a competition:

1. **Choose the folder path:**
   - Format: `competitions/<year>-<kebab-case-slug>/`
   - Example: `competitions/2026-qwerty-hackathon/`
   - Use the year of the competition's final round (or main event year).

2. **Create `competitions/<year>-<slug>/README.md`:**
   - Follow the exact structure in [`templates/README.md`](./templates/README.md).
   - Include: Quick Pitch table, Why Join, Timeline, Preliminary & Final Rounds, Registration Process, Judging Criteria, Do's & Don'ts, Organizer Contacts, and Folder Contents / Sources.
   - Explicitly note:
     - **Registration fee** (early bird vs. normal, free vs. paid)
     - **Mandatory fee for final round** (e.g., `None`, `IDR 150,000/team`, `TBD`)
     - **Available themes / tracks**
     - **Language** (e.g., `English`, `Indonesian`, or both)
     - **Location** for both preliminary and final rounds (Online vs. Offline + city/venue)

3. **Create `competitions/<year>-<slug>/meta.json`:**
   - Follow [`templates/meta.json`](./templates/meta.json) and the schema below.
   - All dates **MUST** be ISO format `YYYY-MM-DD` (if a date is unknown/TBD, omit that milestone from `meta.json` and note it in `README.md`).

4. **Rebuild the timeline:**
   ```bash
   python scripts/build_timeline.py
   ```
   - This validates all `competitions/*/meta.json` files, regenerates `data.js`, and prints any **offline final conflicts (same day or 1 day apart)** between active competitions.

5. **Respond to the user with:**
   - Links to the created `README.md` and `meta.json`.
   - A 3–5 line teammate-ready pitch (prize, fee, final round fee, location, key deadlines).
   - Any **final-round conflict warnings** reported by the build script.
   - Any missing/ambiguous info that needs verification.

---

## Workflow 2: Updating an Existing Competition

When a deadline shifts, status changes, or new guidebooks/FAQs arrive:

1. Edit only `competitions/<year>-<slug>/README.md` and `competitions/<year>-<slug>/meta.json`.
2. Run `python scripts/build_timeline.py`.
3. Report what changed and whether any new final-round conflicts appeared.

---

## Workflow 3: Competition Research, Idea Selection & Rapid-Prototype Pack (`analysis/`)

Follow this deterministic 4-stage pipeline whenever researching a competition for winning ideas and prototyping:

1. **Stage 1 — Ingest & Parse Competition (`competitions/<year>-<slug>/`):**
   - Complete Workflow 1 first so rubric weights, themes, eligibility, and hard deadlines are verified in `competitions/<year>-<slug>/README.md` and `meta.json`.
2. **Stage 2 — Evidence & Past-Winner Recon:**
   - Read `resources/README.md`, active playbooks (`resources/playbooks/`), and relevant `retrospectives/`.
   - Scan proven past hackathon winner archives listed in `resources/README.md` (`tracks.azizu.dev`, `Devfolio`, `Lablab.ai`, `DoraHacks`, `ETHGlobal`, etc.) for winners closest to the competition's highest-weighted rubric criteria and sub-themes.
3. **Stage 3 — Idea Pitch Gate (In Chat — Max 3 Ideas, STOP & WAIT for User Pick):**
   - Propose **at most 3 highest-win-probability ideas** in chat (adapted from proven winners or original hybrids).
   - Score every proposed idea explicitly against the **4-Point Kill-Switch**:
     1. **Rubric Leverage:** Directly maximizes the #1 and #2 highest-weighted criteria.
     2. **Indonesian Viability:** Zero adoption fantasy (never rely on unrealistic government/bank/hospital buy-in).
     3. **User Proximity (*"Usersnya Kita Sendiri"*):** Can we understand the user intuitively and validate with 10+ real users in 24 hours?
     4. **10-Second Visual "WOW" Hook:** Feels like a tactile, interactive studio/simulator rather than a generic CRUD table or chatbot.
   - Include a 1-line stack & sprint-feasibility sanity check. **Wait for the user to choose which idea(s) to prototype before writing specs.**
4. **Stage 4 — Deep Design & Rapid-Prototype Pack (`analysis/<year>-<slug>/<idea-slug>/`):**
   - For each idea the user chooses to explore/prototype, determine the exact **Architecture** (`TEBEA_ARCHITECTURE_BLUEPRINT.md` Tier 1/2/3 triage; default static/edge hosting to **Cloudflare Workers** via `cf` CLI), **UI/UX System & Specialized Libraries** (`CRAFT_RULES.md`, `resources/README.md` UI libraries & design system guides, Indonesian public data proof sources), and **Per-Repo AI Skills per Phase** (anti-cannibalization: 1 primary + 1 polish + 1 audit from `resources/README.md`, installed **locally per repo** via `npx skills add` rather than globally), then generate **3 files** inside `analysis/<year>-<slug>/<idea-slug>/`:
     - `README.md` — **Private war-room strategy** (stays strictly in `compsearch`: rubric math, judge recon, validation survey plan, demo video storyboard, Q&A defense).
     - `SPEC.md` — **Clean, standalone, repo-native build specification** (zero references to `compsearch`, pre-existing chats, or internal strategy; ready to copy straight into the new public project repo).
     - `AGENTS.md` — **Clean, standalone, repo-native execution rules** (phased gates, `.gitignore` + `MIT LICENSE` + conditional `.env.example` rules, pure-core boundary, exact installed AI skills per phase, zero-error QA bar).
   - Provide a **copy-paste kickoff prompt in chat** (do not write it into `SPEC.md`) for the new project repo, and update [`analysis/README.md`](./analysis/README.md).

---

## Workflow 4: Retrospectives (`retrospectives/`) and Resources (`resources/`)

- **Post-Competition Retrospective (`retrospectives/<year>-<slug>.md`):**
  1. Follow [`templates/retrospective.md`](./templates/retrospective.md) to record verified scores, judge feedback, competitor/leaderboard patterns (no participant PII), Q&A questions faced, and lessons learned.
  2. Explicitly separate **Verified** facts from **Pending / Unverified** items (never guess missing round scores or judge reasoning).
  3. Feed durable lessons back into `resources/playbooks/PREFLIGHT_CHECKLIST.md`, `resources/playbooks/QA_DEFENSE.md`, or `resources/playbooks/USER_VALIDATION_SURVEY.md`, and link the file in [`retrospectives/README.md`](./retrospectives/README.md).
- **External Resources (`resources/README.md`):**
  - Always read/verify each resource first before writing about it; append curated links with factual descriptions of what each resource contains and why it helps win competitions.

---

## `meta.json` Schema Reference

```json
{
  "id": "2026-qwerty-hackathon",
  "name": "QWERTY Hackathon 2026",
  "organizer": "Example University",
  "status": "considering",
  "url": "https://example.com",
  "language": ["English", "Indonesian"],
  "themes": ["AI & Data", "FinTech"],
  "team_size": "2-3 people",
  "eligibility": "Undergraduate students (any university)",
  "prize_pool": "IDR 25,000,000",
  "registration_fee": "Free (Early Bird) / IDR 50,000",
  "final_round_fee": "None",
  "location": {
    "mode": "hybrid",
    "preliminary": "Online",
    "final": "Offline - Bandung, Indonesia"
  },
  "milestones": [
    {
      "label": "Registration",
      "start": "2026-08-01",
      "end": "2026-08-20",
      "type": "registration"
    },
    {
      "label": "Preliminary Submission",
      "start": "2026-09-01",
      "end": "2026-09-01",
      "type": "submission"
    },
    {
      "label": "Final Round",
      "start": "2026-09-25",
      "end": "2026-09-26",
      "type": "final"
    }
  ],
  "summary": "One-sentence pitch explaining what this competition is and why it's worth joining."
}
```

### Allowed Enum Values
- `status`: `"considering"` | `"registered"` | `"submitted"` | `"finalist"` | `"completed"` | `"skipped"`
- `location.mode`: `"online"` | `"offline"` | `"hybrid"`
- `milestones[].type`: `"registration"` | `"submission"` | `"announcement"` | `"final"` | `"other"`
- `milestones[].mode` *(optional)*: `"online"` | `"offline"` (use when a competition has both an online final and an offline awarding/final milestone; otherwise inferred from `location.final`)

### Conflict Rule
- Active statuses (`considering`, `registered`, `submitted`, `finalist`) are checked against each other.
- A conflict warning triggers when two `"type": "final"` milestones are **both offline** AND occur on the **same day or 1 day apart** (`gap <= 1` day).
