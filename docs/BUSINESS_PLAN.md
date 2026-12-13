# Nischay — Comprehensive Business Plan

> **Think in your language. Interview in English.**  
> *An ambient, voice-first technical communication and interview co-pilot built directly inside coding platforms.*

![Nischay — Voice Coach for Coding Interviews](assets/business-plan/hero-bridge.jpg)

---

## 1. Executive Summary

**Nischay** (*निश्चय · நிச்சயம் · నిశ్చయం · ನಿಶ್ಚಯ · নিশ্চয়* — meaning *determination* across Indian languages) is an ambient browser-extension and web coaching platform that turns silent Data Structures & Algorithms (DSA) coding practice into daily spoken mock interviews.

Across India and global non-native English engineering markets, millions of capable programmers conceptualize problem-solving logic in their native or code-mixed tongue (Hinglish, Tanglish, Telugu+English, Marathi+English, Kannada+English, Bengali+English), yet fail technical interviews when forced to simultaneously write syntax and articulate their reasoning aloud in professional English.

Nischay eliminates that barrier **inside the student’s existing workflow** on LeetCode—listening to a spoken vernacular explanation, validating logic through at most two Socratic gap questions, injecting numbered pseudocode comments directly into the code editor without ever writing solution code, modeling concise interview English, and scoring the student’s spoken English attempt on a 0–5 rubric.

The same loop now covers the other half of a technical round: **Project interview practice** (web app, `/interview`). Students describe a project they built in their own language mix, get a structured pitch back, rehearse it in interview English, then answer 4 follow-up questions from a chosen interviewer (Friendly HR, Technical lead or Tough), ending with a Story / Language / Depth report saved in their browser.

| Snapshot Metric | Baseline / Target |
| :--- | :--- |
| **Core Product** | Ambient Chrome/Edge Extension (`content.js` + `main-world.js`) for coding problems + web Project interview practice (`/interview`) + Hosted Next.js API |
| **Supported Language Mixes** | 7 mixes: Hinglish, Tamil+English, Telugu+English, Kannada+English, Marathi+English, Bengali+English, Indian English |
| **Beachhead Market (India)** | **1.2M–1.5M** engineering graduates/year (AICTE); **43.65%** not yet job-ready (*India Skills Report 2026*) |
| **Core Annual Addressable Wedge** | **100,000+–400,000+** placement-track students facing the spoken communication gap each year |
| **Current Unit Cost (Hosted)** | **~₹4.00–₹4.50 / problem** in full hands-free voice mode (~₹40–45 / \$0.50 per 10 problems), optimizing to **~₹1.20–₹2.00**; **₹8.89 measured per Project interview round** (~7 min), optimizing to **~₹5** |
| **Business Model** | Open-Core MIT Foundation + **Freemium PLG (B2C Pro)** + **Campus Placement Cell Licenses (B2B2C)** |
| **Initial Proof Target** | **1,000-student pilot** across **5 Tier-2 colleges** (target: 60% of ≤2 scorers reaching ≥4 in 4 weeks / 20 problems) |

---

## 2. The Problem & Market Opportunity

### 2.1 The Dual-Barrier Facing Capable Engineers
Technical hiring evaluates **two distinct skills at once**: algorithmic reasoning and real-time spoken technical articulation. Most preparation today breaks on three structural realities:

1. **Silent Practice:** Students spend hundreds of hours solving LeetCode silently with zero practice explaining time complexity, trade-offs, or step-by-step logic out loud.
2. **Cognitive Overload & Rote Memorization:** Translating native intuition into English grammar while debugging code causes cognitive freeze, pushing students to memorize textbook scripts instead of reasoning dynamically.
3. **Lack of Scalable Mentorship:** Tier-2 and Tier-3 college placement cells cannot provide individualized 1-on-1 spoken mock interviews for cohorts of 500–2,000 students.

### 2.2 Market Sizing (Bottom-Up & Top-Down)

| Market Layer | Scope | Scale & Rationale |
| :--- | :--- | :--- |
| **TAM (Global Technical Interview & Engineering Communication)** | Global ESL software engineers, CS students, and early-career developers preparing for coding interviews and workplace technical communication | Multi-billion-dollar global edtech, interview prep, and developer upskilling market across India, Southeast Asia, LATAM, Eastern Europe, and MENA |
| **SAM (India Engineering Placement & Early-Career Tech Prep)** | **1.2M–1.5M** annual engineering graduates (AICTE) + **~1.5M+** pre-final year students and working junior developers switching roles | Per the *India Skills Report 2026*, graduate employability stands at **56.35%** (~44% not yet job-ready). Even conservatively assuming 10%–25% struggle primarily with spoken technical articulation represents **120,000–375,000+ new students every year** |
| **SOM (Year 1–2 Focus)** | Placement-season cohorts across Tier-2 and Tier-3 Indian engineering colleges + self-serve LeetCode/GFG practitioners | **Pilot:** 1,000 students across 5 Tier-2 colleges<br>**Year 2 Target:** 100,000 MAU, 5,000+ Pro subscribers, 25–50 Campus contracts |

---

## 3. Product Architecture & Technical Moat

Nischay lives directly where practice already happens—embedding a Shadow-DOM coaching panel onto LeetCode problem pages while keeping latency low, infrastructure lean, and user data private.

### 3.1 The Ambient Coaching Loop & Resilient Fallback Pipeline

```mermaid
flowchart LR
    S["Student Speaks<br/>(Hinglish, Tamil, Telugu, etc.)"] --> VAD["Hands-Free VAD<br/>(1.2s Silence Window)<br/>or Hold-to-Talk"]
    VAD --> STT{"Speech-to-Text<br/>3-Tier Fallback"}
    STT -->|"Primary"| SARVAM["Sarvam saaras:v4<br/>(Roman Translit + DSA Keyterms)"]
    STT -->|"Fallback 1"| GEMSTT["Gemini Multimodal STT"]
    STT -->|"Fallback 2"| BRSTT["Browser SpeechRecognition<br/>(Zero Cost)"]
    SARVAM --> COACH["Gemini Coaching State Machine<br/>(Max 2 Gap Questions • Hint • Restate)"]
    GEMSTT --> COACH
    BRSTT --> COACH
    COACH -->|"Injects Comments"| MONACO["LeetCode Monaco Editor<br/>(Numbered Pseudocode • 0 Solution Code)"]
    COACH -->|"Model English"| TTS{"Text-to-Speech<br/>3-Tier Fallback"}
    TTS -->|"Pro / Quota"| BULBUL["Sarvam Bulbul v4 Flash<br/>(Natural Indian Voice)"]
    TTS -->|"Free / Fallback"| BRTTS["Static Audio / Browser Voice<br/>(Zero Marginal Cost)"]
    BULBUL --> SCORE["Student Rehearses in English<br/>→ 0–5 Readiness Score + Retry"]
    BRTTS --> SCORE
```

### 3.2 Core Architectural Advantages
* **Main-World Editor Integration:** `extension/main-world.js` safely interfaces with `window.monaco` inside the LeetCode page to insert structured pseudocode steps as comments directly above the student’s solution workspace.
* **Socratic Guardrails (`MAX_GAP_QUESTIONS = 2`):** The coaching state machine (`understand` → `confirm` → `repeat`) validates the student’s logic, fills minor unstated edge cases automatically, asks at most two targeted gap questions, provides a plain-language hint if stuck, and **strictly refuses to write implementation code**.
* **No-Key Onboarding (`X-Nischay-Install`):** A hosted Next.js API (one AWS Lightsail container) holds provider credentials behind per-install rate limiting and an Access Code, enabling instant practice from the Chrome Web Store without requiring students to register accounts or provision API keys.
* **One Session Engine, Two Interview Rounds:** The Project interview runs on the same coaching session in an interview mode: a fixed Pitch checklist (problem · built · tech · my part · result) replaces the algorithm steps, and one extra Depth phase adds interviewer questions (`ask`) and answers strengthened only from the student’s own words (`answer`). Hands-free voice, 7 language mixes, rate limits and cost logging come for free.
* **Hostel-Resilient Voice UX:** A `250 ms` speech-onset gate prevents keystrokes from triggering calls, a `1.2 s` silence window accommodates thinking pauses (*"umm… matlab…"*), and clips under `300 ms` or below room-noise loudness are never billed to STT.

---

## 4. Unique Selling Propositions (USPs) & Strategic Strengths

### 4.1 Five Differentiating USPs

1. **Code-Mixed Vernacular Intuition → Interview English:** Built specifically for how Indian engineers actually think (*"Pehle ek hashmap banayenge…"*), bridging 7 language mixes into crisp, non-bookish spoken English (*"So, first I’ll create a hashmap… that’s O of n time and O of n space"*).
2. **Zero Tab-Switching Inside Coding Platforms:** Eliminates the copy-paste friction of standalone chat windows by operating natively inside LeetCode (expanding next to GeeksforGeeks, CodeChef, and HackerRank).
3. **100% Ethical, Anti-Rote Pedagogy:** Zero lines of final code are generated. Because Nischay strengthens genuine articulation rather than enabling live interview cheating, **colleges, placement officers, and employers actively champion adoption**.
4. **0–5 Rubric Scoring & Retry Loop:** Evaluates every spoken English attempt on step completeness, complexity naming, and logical connectors, giving one clear strength, one concrete improvement, and an instant **"Try again"** loop.
5. **Graceful 3-Tier Degradation:** Even if external voice providers throttle or hit quota caps, Nischay smoothly falls back to browser speech and text—guaranteeing zero broken study sessions.

### 4.2 Core Business Strengths (Pros)
* **Attaches to an Existing Daily Habit:** Students already spend 1–3 hours daily on coding platforms; Nischay rides an established behavioral groove rather than creating a new destination habit.
* **Three-Sided Incentive Alignment:** Students earn job offers; Placement Cells scale mock interview prep across 1,000+ students without hiring trainers; Employers unlock vetted Tier-2/3 engineering talent.
* **High Cost-Efficiency vs. Turnkey Voice Agents:** Nischay’s stateless pipeline (~₹4–4.5 per full hands-free problem, ~₹40–45 for 10 problems) costs **~5× less** than commercial conversational voice-agent bundles (~₹210 for 10 problems) while keeping deterministic control over Socratic flow and Monaco injection.
* **MIT Open-Source Trust & Extensibility:** Transparent architecture encourages campus contributors to add regional languages and additional coding-platform page readers.

---

## 5. Competitive Landscape & Defensibility

| Solution Category | Examples | Where They Fall Short | Nischay’s Edge |
| :--- | :--- | :--- | :--- |
| **General AI Chatbots** | ChatGPT, Claude, Gemini Web | Require tab-switching and prompt engineering; give away full code (inducing rote copying); poor native code-mixed audio coaching loop inside IDEs | Ambient LeetCode panel, strict no-code Socratic scaffold, hands-free code-mixed voice |
| **Stealth Interview-Cheat Overlays** | Live hidden answer overlays | Unethical, banned by hiring companies, flagged by proctoring tools, build zero real interview skill | Approved by TPOs and recruiters; builds lasting muscle memory and verbal confidence |
| **Generic Spoken-English Apps** | Cambly, Duolingo, ELSA | Teach conversational or accent English, not algorithmic complexity, data structures, or pseudocode walkthroughs | Domain-specific DSA vocabulary (`keyterms`), technical explanation rubric, accent acceptance |
| **Campus Mock Interviews** | Human alumni / trainer panels | Expensive, unscalable (1–2 mocks per student per year), intimidating for shy students | Private, unlimited daily practice in noisy hostels before a real interviewer ever watches |

---

## 6. Audience Strategy & Go-To-Market (GTM) Engine

![Nischay Growth & Revenue Flywheel](assets/business-plan/plg-flywheel.jpg)

### 6.1 Target Audience Segments
1. **Primary Beachhead (B2C):** Tier-2 and Tier-3 engineering students (3rd & 4th year CS/IT/ECE) practicing on LeetCode for campus placements.
2. **Secondary Consumer Segment:** Working junior software engineers (0–3 years experience) preparing for product-company switches, plus global ESL developers.
3. **Institutional Buyer (B2B2C):** Engineering College Training & Placement Cells (TPOs), private university employability departments, and coding bootcamps.

### 6.2 Five-Channel Acquisition & Retention Playbook

```mermaid
flowchart TD
    SEO["1. Top-300 DSA Explanation SEO Hub<br/>('How to Explain Two Sum in Hinglish & English')"] --> CWS["Chrome Web Store<br/>(1-Click Install • Zero Login)"]
    YT["2. Regional DSA YouTubers & Affiliates<br/>(Hindi, Tamil, Telugu, Marathi, Bengali)"] --> CWS
    SHORTS["3. Pain-Point Reels & YouTube Shorts<br/>('Solved the Code, Froze on Walk Me Through It')"] --> CWS
    CAMPUS["4. Campus Ambassadors & Communities<br/>(r/Btechtards, r/developersIndia, GDSC/GFG Clubs)"] --> CWS
    CWS --> FREE["Free Daily Habit<br/>(2–3 Voice Problems/Day + Pseudocode)"]
    FREE --> DIGEST["5. Weekly Readiness Digest<br/>('Score Rose 2.2 → 4.1 Across 14 Problems')"]
    DIGEST --> PRO["Pro Subscription<br/>(₹249/mo or ₹799/semester)"]
    FREE --> WEDGE["Bottom-Up Campus Footprint<br/>('120 Students on Your Campus Use Nischay')"]
    WEDGE --> B2B["Campus Placement License<br/>(500–2,000 Seats • TPO Dashboard)"]
```

1. **Pain-Point SEO ("DSA Explanation Library"):**
   Coding blogs rank for *solutions*; almost nobody owns *"how to explain [Problem Name] out loud in an interview."* Publishing structured walkthrough guides (vernacular intuition + complexity phrasing + 60-second English script) for the **Top 300 LeetCode / Blind 75 / Striver A2Z problems** creates compounding organic traffic with an embedded CTA: *"Practice explaining this problem out loud on LeetCode with Nischay."*
2. **Regional DSA Creator & Affiliate Network:**
   Partner with Hindi, Tamil, Telugu, Marathi, and Bengali coding educators on YouTube and Instagram. Offer a **60–90 day attribution affiliate program** featuring verified-install bounties plus **25%–30% revenue share** on semester Pro upgrades—turning trusted regional mentors into a scalable acquisition force.
3. **Outcome-Led Short-Form Video:**
   Focus video creatives on the exact emotional moment of campus placement anxiety—solving a problem silently in 15 minutes, then freezing on *"walk me through your approach"*—and demonstrating Nischay unlocking fluency in under 30 seconds.
4. **Quantified-Self Retention ("Weekly Readiness Digest"):**
   Deliver an opt-in weekly progress summary (or local in-panel milestone tracker) highlighting problems explained, `0–5` score progression, retry grit, and mastered complexity/connector phrases—turning daily practice into a visible readiness streak.
5. **Bottom-Up Campus Land-and-Expand:**
   Seed organic adoption via `r/Btechtards`, `r/developersIndia`, and student ambassadors running campus practice jams. Convert clusters of active students on a campus into **Top-Down TPO Institutional Deals** backed by hard score-improvement telemetry.

---

## 7. Monetization, Pricing & Sales Architecture

Nischay operates an **Open-Core + Hybrid Freemium PLG** model designed for Indian student purchasing power and placement-season seasonality.

| Plan | Target User | Pricing | Core Features & Limits | Sales Motion |
| :--- | :--- | :--- | :--- | :--- |
| **Community / Open Source** | Developers, self-hosters, contributors | **₹0** (MIT Repo / BYOK) | Full Docker & unpacked extension setup using user’s own Gemini/Sarvam keys | GitHub, developer communities |
| **Free ("Practice")** | Placement students (Top-of-funnel PLG) | **₹0** | • All 7 language mixes<br>• Unlimited text/pseudocode coaching<br>• **2–3 full Sarvam-voice problems/day** (seamless fallback to static/browser voice thereafter)<br>• Local 0–5 scoring | Self-serve via Chrome Web Store (zero sign-up required) |
| **Nischay Pro** | Active placement candidates & job switchers | **₹249 / month**<br>**₹799 / 6 months** (~₹133/mo *Placement Pass*)<br>**₹1,299 / year** (~₹108/mo)<br>*(Global: \$9/mo · \$49/yr)* | • **Unlimited** hands-free Sarvam HD voice<br>• **Company-Persona Modes** (Service MNC, Product/FAANG, Startup)<br>• Full progress history & weak-area analytics<br>• Behavioral/HR & System Design mock modes | In-extension contextual upgrade nudges + creator promo codes + UPI/cards |
| **Nischay Campus** | Tier-2/3 Engineering Colleges & Bootcamps | **₹199–₹350 / student / semester**<br>*(Min. 250 seats; ₹1.5L–₹3.5L/yr typical contract)* | • Unlimited Pro access for batch students<br>• **TPO Placement Readiness Dashboard** (aggregated batch 0–5 scores, retry rates, completion—never exposing raw private audio)<br>• Custom campus drive rubrics | Direct B2B2C sales to Training & Placement Officers backed by 5-college pilot proof |
| **Nischay Talent** *(Year 2+)* | Tech Recruiters & GCCs | **Custom B2B / Hiring Fee** | • Opt-in **Verified Verbal Readiness** portfolio for top Tier-2/3 graduates<br>• Early-career team onboarding packs | Outbound B2B partnership once student pool exceeds 100k+ |

### Pricing Psychology
Anchoring monthly billing at **₹249/mo** against the **₹799 6-month Placement Pass** (~46% effective discount) aligns cleanly with campus placement cycles (July–December and January–April), pulls cash upfront, minimizes monthly payment churn, and yields predictable seasonal cash flow.

---

## 8. Unit Economics & Voice-Cost Engineering

![Nischay Unit Economics & Scaling Horizons](assets/business-plan/growth-and-economics.jpg)

### 8.1 Current Cost Structure (Verified from `web/lib/cost.ts` & `docs/COSTS.md`)
At Dec 2026 pay-as-you-go rates (excluding 18% GST), a complete hands-free problem (~2 minutes student audio, ~1,500 spoken coach characters, ~10 `gemini-3.5-flash-lite` calls) costs:

| Component | Usage Basis | Current PAYG Cost / Problem | Share of Cost |
| :--- | :--- | :--- | :--- |
| **Speech-to-Text (Sarvam `saaras:v4`)** | ~2 min × ₹0.49/min | **₹1.00** | ~23% |
| **Text-to-Speech (Sarvam `Bulbul v4 Flash`)** | ~1,500 chars × ₹2.00/1k chars | **₹3.00** | ~72% |
| **LLM Reasoning (`gemini-3.5-flash-lite`)** | ~10 calls (~3k in / ~300 out tokens) | **₹0.10–₹0.20** | ~5% |
| **Total per Hands-Free Problem** | Full spoken coaching flow | **₹4.10–₹4.50** | **100%** |

**Project interview round (measured 13 Dec 2026 from the Lightsail cost logs):** one full round (Story, Language, 4 Depth questions, ~7 minutes, 65 provider calls) cost **₹8.89**: Sarvam TTS ₹5.28 (59%), Sarvam STT ₹2.08 (23%), LLM ₹1.53 (17%). About 2× a coding problem, because every interviewer question and English answer is spoken. Optimized with the levers below: **~₹5 per round**. Details: [COSTS.md](COSTS.md).

### 8.2 Smart Voice Routing & Margin Protection Architecture

Because **TTS represents ~72% of variable COGS**, unrestricted free hands-free TTS at scale is unsustainable (10,000 free users × 20 problems/mo = ₹8–9 Lakhs/month). Nischay protects gross margins through **tiered voice routing** and **4 cost-reduction levers**:

```mermaid
flowchart LR
    REQ["Coaching Turn Ready"] --> TIER{"User Tier & Daily Quota"}
    TIER -->|"Pro / Campus<br/>or Free (≤ 2 problems/day)"| OPT["Voice Cost Optimizer"]
    TIER -->|"Free (Over Daily Cap)"| FALL["Text Card + Browser Voice Fallback<br/>(₹0 TTS Cost)"]
    OPT --> CACHE{"Fixed UI Line?"}
    CACHE -->|"Yes (Greeting, Transitions)"| STATIC["Serve Pre-Generated Static MP3<br/>(₹0 Cost)"]
    CACHE -->|"No (Dynamic Reply)"| CONCISE["Speak Key Lines Only +<br/>Sarvam Business Plan (₹1.60/1k chars)"]
```

* **4-Lever Unit Cost Reduction (₹4.50 → ~₹1.20–₹2.00 / problem):**
  1. **Static Audio Caching:** Pre-generate fixed UI lines (greetings, *"Ab tum English mein bolo"*, confirmation prompts) and serve from CDN at ₹0 marginal TTS cost.
  2. **Speak Key Lines Only:** Voice only the Gap Question, Restatement, and Model Explanation (~350–600 chars instead of 1,500 chars), cutting TTS spend by ~60%.
  3. **Sarvam Business Volume Rates:** Drops STT from ₹0.49 → **₹0.38/min** and TTS from ₹2.00 → **₹1.60/1k chars**.
  4. **Client-Side VAD (`@ricky0123/vad-web` / Hinglish Turn Detector):** Prevents hostel background noise from holding open billable STT windows.
* **Resulting Pro Gross Margins:** At 30 problems/month per Pro subscriber, optimized COGS sits around **₹45–₹60/month** against **₹133/month** effective semester ARPU (55%–66% gross margin). Adding **4 Project interview rounds/month** (~₹5 each optimized, ₹20) brings the blended month to **₹65–₹80**, a **40%–51% gross margin** initially, rising as volume discounts and selective caching mature. Interview rounds are the costlier minutes, so the free tier caps them separately (e.g. one free round a week).

---

## 9. Strategic Pointers, Risks & Mitigations

| Risk / Watchout | Why It Matters | Concrete Mitigation |
| :--- | :--- | :--- |
| **1. Uncapped Free Voice Burn** | Viral posts on Reddit/YouTube can trigger sudden free-user spikes that exhaust API budgets. | Enforce strict per-install (`X-Nischay-Install`) + IP rate limits and daily Sarvam voice quotas with instant browser-speech fallback. |
| **2. Graduation Churn Cliff** | Once a student lands a campus offer, pure DSA interview prep loses daily relevance. | **Started:** Project interview practice already covers the “walk me through your project” round beyond DSA. Next, expand into **System Design**, **HR/Behavioral prep**, and **Early-Career Workplace Co-Pilot** (standups, sprint demos, PR walkthroughs). |
| **3. Rote Memorization of Model Answers** | Students could read the English Model Explanation like a script, failing dynamic follow-ups in real interviews. | Never generate code; measure **retry improvement** and **campus shortlist lift**; vary phrasing and inject interviewer follow-up questions in Pro mode. |
| **4. Hostel Noise & Regional Accent Variance** | Loudness-only VAD can clip mid-sentence pauses or stay open in noisy dorms. | Keep `Hold-to-Talk` one click away; adopt ML-based client VAD; continuously expand `DSA_TERMS` speech hints per problem. |
| **5. Extension UX Friction & DOM Drift** | LeetCode UI updates can break selectors; aggressive upgrade pop-ups destroy user trust. | Isolate DOM adapters cleanly (`main-world.js`), monitor automated extension E2E tests, and keep upgrade prompts strictly contextual—never blocking mid-thought. |

---

## 10. Three-Horizon Scaling Roadmap

```mermaid
flowchart LR
    H1["Horizon 1 (Months 1–6)<br/>PILOT & COST PROOF<br/>• 5 Tier-2 Colleges (1,000 Students)<br/>• 10,000 Chrome Installs<br/>• Cut COGS ₹4.50 → ₹2.00<br/>• Add GeeksforGeeks + Striver Links"] --> H2["Horizon 2 (Months 6–18)<br/>PLG FLYWHEEL & CAMPUS SAAS<br/>• 100k+ MAU · 5,000+ Pro Users<br/>• 25–50 Campus Licenses (₹50L–1.5Cr ARR)<br/>• Top-300 DSA Explanation SEO Hub<br/>• System Design + HR Mock Modes"]
    H2 --> H3["Horizon 3 (Months 18–36)<br/>CAREER & GLOBAL EXPANSION<br/>• 500k+ Users · $2M–$5M+ ARR<br/>• Early-Career Standup & PR Co-Pilot<br/>• Global Vernaculars: Spanish, Bahasa,<br/>  Vietnamese, Arabic + English<br/>• Opt-In Recruiter Talent Network"]
```

---

## 11. Business Model Canvas

| Block | Nischay Specification |
| :--- | :--- |
| **Customer Segments** | **B2C:** Tier-2/3 Indian CS/IT students (100k–400k+ core annual wedge), job-switching developers, global ESL engineers.<br>**B2B2C / B2B:** College Training & Placement Cells (TPOs), coding bootcamps, technical recruiters (Year 2+). |
| **Value Propositions** | Reason out loud in 7 native/code-mixed languages inside LeetCode; scaffold pseudocode with 0 cheated code; rehearse crisp interview English scored 0–5; practise defending your own projects against a Friendly HR, Technical lead or Tough interviewer, with a Story / Language / Depth report. |
| **Channels** | Chrome & Edge Web Stores, Top-300 DSA Explanation SEO Hub, Regional DSA Creators + Affiliates, `r/Btechtards` / `r/developersIndia`, Campus Ambassadors, Direct TPO Sales. |
| **Customer Relationships** | Zero-login instant self-serve PLG; Weekly Readiness Digest nudges; dedicated onboarding & batch reporting for Campus partners. |
| **Revenue Streams** | Pro Subscriptions (₹249/mo · ₹799/sem · ₹1,299/yr); Campus Seat Licenses (₹199–350/student/sem); Recruiter Talent Signal (Year 2+). |
| **Key Resources** | Socratic coaching prompts & state machine; LeetCode/GFG extension DOM bridges; Sarvam + Gemini fallback pipeline; SEO & Campus distribution network. |
| **Key Activities** | Voice COGS engineering, regional creator partnerships, campus pilot outcomes tracking, coding-platform adapter maintenance. |
| **Key Partners** | **Sarvam AI** (Indian STT/TTS), **Google Gemini** (reasoning & fallback voice), Regional DSA YouTubers, College TPOs, Campus Coding Clubs. |
| **Cost Structure** | Variable AI/Voice COGS (Sarvam STT/TTS + Gemini tokens); Fixed: cloud hosting (≈ $10/month on AWS Lightsail), engineering, creator bounties/commissions, campus GTM. |

---

## 12. 30-Day Execution Checklist & North Star KPIs

### Immediate 30-Day Action Plan
1. **Instrument & Publish:** Ship the production Chrome Web Store release with `ADR 0013` cost logging and verify exact `₹/problem` and `₹/interview round` across the first 100 real student sessions (first interview round measured: ₹8.89).
2. **Ship Smart Free-Tier Quota + Static Audio:** Pre-cache fixed UI lines and enforce a daily free Sarvam voice cap with automatic browser-speech fallback so viral growth stays cost-bounded.
3. **Execute the 5-College Placement Pilot:** Onboard **1,000 students across 5 Tier-2 colleges** (1 student ambassador per campus) and baseline Day-1 `0–5` explanation scores.
4. **Launch First 20 DSA SEO Guides + 5 Creator Collabs:** Publish vernacular-to-English walkthroughs for the Top 20 interview problems and sponsor 5 Hindi/Tamil/Telugu DSA creators with trackable promo/install links.
5. **Build the TPO Case Study:** Package Week-4 score-improvement and shortlist-lift data into an institutional sales one-pager for placement-season campus contracts.

### North Star Success Metrics
* **Learning Efficacy:** **≥60%** of students starting at score `≤2` reach `≥4` within **4 weeks and 20 problems**.
* **Persistence (Anti-Rote Signal):** Share of low-scoring attempts followed immediately by **"Try again"** with score improvement.
* **Real-World Outcome:** Campus technical-interview **shortlist rate** of Nischay pilot users vs. a matched non-user cohort.
* **Commercial Health:** Free-to-Pro conversion (`≥3%–5%` among active 20+ problem users), Pro gross margin (`≥60%`), and Campus pilot-to-paid renewal rate.
