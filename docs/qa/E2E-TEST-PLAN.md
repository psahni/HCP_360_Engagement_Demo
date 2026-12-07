# End-to-End (E2E) Test Plan — Compliant AI for HCP Engagement (MedConnect AI Prototype)

> **Document Path**: `docs/qa/E2E-TEST-PLAN.md`  
> **Prepared By**: Senior QA Automation Architect  
> **Date**: 2026-12-06  
> **Application Under Test (AUT)**: MedConnect AI — Compliant AI for HCP Engagement (`Next.js 16.5.0`, `React 19.3.1`, `TypeScript 5`, `Tailwind CSS 4.3.3`)  
> **Status**: Approved with Refinements — Phase 1 Complete (Playwright configured & Dashboard smoke test passing; 21 business scenarios await Phase 2 approval)

---

## 1. Purpose, Scope, and Prototype Boundaries

### 1.1 Objective
This document defines a comprehensive, implementation-ready End-to-End (E2E) test plan for the **MedConnect AI** clickable prototype. It validates:
- End-to-end **Medical Inquiry Handling** (submission, deterministic simulated AI triage, approved-content validation, safety escalation, human review, editing, approval, rejection, escalation, and separate controlled release).
- **HCP 360° Unified Profiles** (unified demographics, four-channel interaction history, strict separation between Medical Inquiry History and Interaction History, and consent posture).
- **Unified Engagement Coordination** (overlapping/duplicate outreach detection, simulated AI-assisted Next Best Actions, non-bypassable consent and country guardrails, human decision workflow, and outreach proposals).
- **Role-Based Access Control (RBAC)** across all four simulated roles (`Medical Affairs Reviewer`, `Field / Commercial User`, `Intake Coordinator`, and read-only `Compliance Auditor`).
- **Append-Only Audit Trail** traceability across all 19 workflow and coordination event types.
- **User Experience & Responsive Layout** across Desktop, Tablet, and Mobile viewports.

### 1.2 Verified Prototype Architecture & Scope Guardrails
Based on direct codebase inspection (`app/page.tsx`, `components/dashboard/DashboardClient.tsx`, `data/*.ts`, `lib/*.ts`):
- **Single-Route Client Workspace**: The application renders on a single route (`/`) via `DashboardClient.tsx`. All seven workspace views (`Dashboard`, `Medical Inquiries`, `Review Queue`, `Content Library`, `HCP Directory`, `Engagement Coordination`, `Audit Trail`) switch via React client state (`activeView`), not URL routes.
- **100% In-Memory Session State**: Zero `localStorage`, `sessionStorage`, cookies, database tables, or backend API routes exist. Refreshing the browser (`page.reload()`) or opening a fresh browser context resets all state to the deterministic seeded baseline.
- **100% Synthetic Data & Deterministic Simulated AI**: All `10` HCPs, `4` fictional products (`Cardiovex`, `Pulmovar`, `Neuroclir`, `Renalix`), `23` content documents (evaluated against hardcoded `CONTENT_VALIDATION_REFERENCE_DATE = "2026-12-05"`), `8` seeded medical inquiries, `34` interactions, `10` coordination proposals, and `64` seeded audit entries (`AUD-0001`–`AUD-0064`) are synthetic.
- **Zero External Communication**: No `fetch(`, `mailto:`, `tel:`, SMTP, SMS, or external CRM integration exists anywhere in the repository. Approval records status/next step only.

---

## 2. Coverage Summary Mapping (12 Mandatory Core E2E Scenarios)

All 12 mandatory core E2E scenarios are defined as separate, standalone test cases in **Section 3** (`E2E-01` through `E2E-12`). Additional supporting scenarios are defined separately in **Section 4** (`E2E-S01` through `E2E-S09`) and are never counted as substitutes for the 12 core scenarios.

> **Verification Honesty Note**: "Existing Automated Logic Coverage" reflects executed deterministic unit/regression tests (`npm test`, `14/14` passing in `tests/milestone5-coordination.test.ts` and `tests/milestone6-regression.test.ts`). **Browser E2E execution status for the 21 business scenarios (`E2E-01`–`E2E-12`, `E2E-S01`–`E2E-S09`) is Not Yet Executed** — only the Phase 1 Dashboard smoke test (`e2e/smoke.spec.ts`) has been implemented and executed so far.

| Mandatory Core Requirement | Core Test ID | Priority | Planned E2E Coverage Status | Existing Logic Test Coverage (`npm test`) | Prototype Testability & Notes / Gaps |
| :--- | :--- | :---: | :---: | :--- | :--- |
| **1. Submit a Medical Inquiry** | **E2E-01** | P0 | **Covered** | Indirect (`processInquiry` in `M6-2`) | Fully testable in UI (`New Inquiry` modal -> `900ms` simulated pipeline -> status/classification update). |
| **2. Retrieve Valid Approved Content** | **E2E-02** | P0 | **Covered** | Covered (`M6-2`, Test `10`) | Fully testable via new submission and seeded `MI-2026-0416` (`DOC-CVX-FR-104 v3.2`, France). |
| **3. Reject Invalid Content** | **E2E-03** | P0 | **Covered** | Covered (`M6-1`, `M6-2`) | Fully testable across Expired, Unapproved (`Pending Approval` & `Draft`), Future-Effective, and Wrong-Country documents on both non-safety submissions and seeded cases. |
| **4. Escalate a Safety Inquiry** | **E2E-04** | P0 | **Covered** | Covered (`M6-2`) | Fully testable via live safety submission and seeded `MI-2026-0418`. Draft withheld; no auto-send. |
| **5. Medical Affairs Review and Approval** | **E2E-05** | P0 | **Covered** | Covered (`M6-2`, Test `10`) | Fully testable on `MI-2026-0416`: edit draft -> save -> approve -> moves to `Approved – Ready for Release` (not `Resolved`, not auto-sent). |
| **6. Prevent Unauthorized Approval** | **E2E-06** | P0 | **Covered** | Covered (`M6-4`) | Fully testable as `Intake Coordinator`. UI disables `Approve Draft (Ready for Release)` button and fails approval gate check; pure workflow function also enforces denial. |
| **7. HCP 360° Profile** | **E2E-07** | P0 | **Covered** | Covered (`M6-3`, Test `10`) | Fully testable on `HCP-FR-2194` and `HCP-DE-8821` (both include all 4 channels, linked inquiry, and separate Inquiry vs. Interaction sections). |
| **8. Do Not Convert Every Interaction into an Inquiry** | **E2E-08** | P0 | **Covered** | Covered (`M6-3`, Test `10`) | Fully testable on engagement-only HCPs (`HCP-DE-6412`, `HCP-UK-5198` with `0` inquiries) and routine interactions on `HCP-FR-2194`. |
| **9. Detect Overlapping or Duplicate Outreach** | **E2E-09** | P0 | **Covered** | Covered (Tests `3`, `4`) | Fully testable on `COORD-2026-503` (`HCP-FR-2194`, `RULE-OVERLAP-04`) and `COORD-2026-509` (`HCP-DE-6412`, `RULE-OVERLAP-03` — specifically validating outreach overlap detection; see `E2E-11` for `COORD-2026-509`'s separate Germany cadence restriction). Both recommend `Wait before contacting`. |
| **10. Block Outreach When Consent Is Missing or Invalid** | **E2E-10** | P0 | **Covered** | Covered (Tests `5`, `M6-4`) | Fully testable on `COORD-2026-506` (`Consent Pending Verification`), `COORD-2026-502` (`Opted Out – Promotional`), and new proposal `COORD-2026-511` for `HCP-UK-5198` (in its own fresh browser context). Approval disabled for all roles. |
| **11. Enforce Country Restrictions** | **E2E-11** | P0 | **Covered** | Covered (Tests `6`, `M6-4`) | Fully testable across `COORD-2026-504` (Spain), `COORD-2026-508` (Switzerland), `COORD-2026-509` (Germany email cadence cap `DE-EMAIL-CADENCE` — distinct from `E2E-09`'s overlap check), and `COORD-2026-501` (Germany safety hold). |
| **12. Record Audit Trail** | **E2E-12** | P0 | **Covered** *(with documented prototype boundary)* | Covered (Tests `9`, `M6-4`) | Fully testable across inquiry submission, AI processing, draft edit, approval, rejection, escalation, and coordination decisions in-session. **Prototype boundaries**: (1) In-memory only (resets on reload); (2) Disabled approval buttons prevent runtime click-triggered denial audit rows (guardrail blocks log `Compliance restriction triggered` on proposal/evaluation and in unit tests). |

**Core Scenario Summary**: **12 / 12 Covered** in test plan (`0` Partially Covered, `0` Missing).

---

## 3. Mandatory Core E2E Test Scenarios (`E2E-01` – `E2E-12`)

---

### E2E-01: Submit a Medical Inquiry

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-01` |
| **Scenario name** | Submit a Medical Inquiry |
| **Objective** | Validate that a user can submit a new medical inquiry through the `New Inquiry` modal, that simulated AI processing executes automatically upon submission, and that the resulting classification, workflow status, KPI counters, and detail drawer reflect the processed outcome. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in an **independent fresh browser context** (`8` seeded inquiries, `NEXT_ID_START = 419`, `Total Inquiries` KPI = `128`, `Pending Medical Review` KPI = `18`, `Audit Trail` badge = `64`). Active simulated role is `Medical Affairs Reviewer` (or `Intake Coordinator`). **Context Isolation Note**: Both `E2E-01` and `E2E-04` (as well as `E2E-02` and `E2E-12`) create the first session inquiry `MI-2026-0419`; each scenario **must** execute in its own independent fresh browser context so IDs and KPI deltas remain deterministic. |
| **User role** | `Intake Coordinator` (also valid as `Medical Affairs Reviewer`) |
| **Test data** | Synthetic new inquiry input:<br>• **HCP**: Quick-fill or enter `Dr. Claire Beaumont` (`HCP-FR-2194`) — or new session HCP `Dr. Elena Rostova` (`Cardiology`, `United States`)<br>• **Product**: `Cardiovex`<br>• **Country**: `United States`<br>• **Topic**: `Dosage clarification`<br>• **Priority**: `Medium`<br>• **Channel**: `Medical Portal`<br>• **Inquiry Summary**: `"Confirming adult initiation and titration schedule from 5 mg to 10 mg once daily for persistent hypertension."` |
| **Steps** | 1. Switch role in Header role switcher to `Intake Coordinator` (optional check that intake users can submit).<br>2. Click the `New Inquiry` button in the `Recent Medical Inquiries` toolbar.<br>3. Verify modal dialog (`Log New Medical Inquiry`) opens.<br>4. Test required-field guard: click `Submit Inquiry` with empty `HCP Name` and verify validation error `"Please enter the Healthcare Professional's name."` appears.<br>5. Enter `Dr. Elena Rostova` in `#hcp-name`, select `Cardiology` (`#hcp-specialty`), `United States` (`#hcp-country`), `Cardiovex` (`#inquiry-product`), `Dosage clarification` (`#inquiry-topic`), `Medium` (`#inquiry-priority`), `Medical Portal` (`#inquiry-channel`), and enter the synthetic `Inquiry Summary` (`#inquiry-summary`).<br>6. Click `Submit Inquiry`.<br>7. Wait for the automatic simulated AI pipeline (~900 ms) to finish (`Processing...` badge disappears and `Auto-processed` badge appears in the auto-opened Inquiry Details drawer).<br>8. Inspect the Inquiry Details drawer (`AI Classification Result`, `Routing Decision`, `Workflow Progress`) and close the drawer to inspect the Dashboard table and KPI cards. |
| **Expected result** | • New inquiry receives sequential ID `MI-2026-0419` and opens automatically in `InquiryDetailDrawer`.<br>• Transient processing state shows `"Automatic AI Processing in Progress"` with the 4 pipeline steps.<br>• Upon completion, status transitions from `New` to `AI Draft Ready`.<br>• `AI Classification Result` displays category `Dosage clarification`, priority `Medium`, confidence `≥ 86%` (`High confidence`), and matched signals (`titrat`, `5 mg`, `10 mg`, `once daily`, etc.).<br>• `Routing Decision` displays `AI Draft Ready` and `"Suggested Draft Allowed (Human Review Required)"`.<br>• Dashboard `Total Inquiries` increments from `128` to `129` (`+1 added`), `Pending Medical Review` increments from `18` to `19`, and `MI-2026-0419` appears at the top of the table.<br>• Session HCP profile (`HCP-US-9001`) is created with `Consent Pending Verification` (never assuming consent). |
| **Negative assertions** | • Inquiry must **never** be automatically set to `Approved – Ready for Release` or `Resolved`.<br>• No outbound HTTP/email/SMS request is sent (`0` external network requests).<br>• Submitting an inquiry must **never** set the new HCP's consent status to `Opt-In Confirmed`.<br>• Modal must not submit when `HCP Name` is blank. |
| **Evidence** | • Assertion on `MI-2026-0419` row status badge (`AI Draft Ready`), classification badge (`Dosage clarification`), confidence score, and KPI delta (`128 -> 129`).<br>• Network request log confirming zero external/outbound endpoints called.<br>• Screenshot of completed `InquiryDetailDrawer` and updated Dashboard KPI row on failure (or trace on CI). |

---

### E2E-02: Retrieve Valid Approved Content

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-02` |
| **Scenario name** | Retrieve Valid Approved Content |
| **Objective** | Validate that an inquiry matching current, country-applicable approved content retrieves the correct document(s), excludes non-compliant candidates, generates a draft containing explicit references (`[Ref: DOC-... vX.Y]`), and surfaces document version, approval status, active dates, and country applicability. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in an **independent fresh browser context** (`8` seeded inquiries, `NEXT_ID_START = 419`). Active role is `Medical Affairs Reviewer`. **Context Isolation Note**: Like `E2E-01`, this scenario creates the first in-session inquiry `MI-2026-0419`; `E2E-01` and `E2E-04` **must** execute in independent fresh browser contexts and must never share session state. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | **Path A (Live Submission)**:<br>• **HCP**: Quick-fill `Dr. Claire Beaumont (HCP-FR-2194)` (`Cardiology`, `France`)<br>• **Product**: `Cardiovex`, **Topic**: `Dosage clarification`, **Priority**: `Medium`, **Channel**: `Medical Portal`<br>• **Summary**: `"Confirming adult titration interval from 5 mg to 10 mg once daily for persistent hypertension in France."`<br>**Path B (Seeded Baseline Cross-Check)**: `MI-2026-0416` (`Dr. Claire Beaumont`, `France`, `Cardiovex`, `Dosage clarification`) matching `DOC-CVX-FR-104` (`v3.2`, `France`, `Approved`, `2026-01-15 -> 2028-01-14`). |
| **Steps** | 1. Click `New Inquiry`, quick-fill `Dr. Claire Beaumont (HCP-FR-2194)`, enter the Path A `Cardiovex` France titration summary, and click `Submit Inquiry`.<br>2. Wait for automatic AI processing on `MI-2026-0419` to complete (`status = AI Draft Ready`).<br>3. In `InquiryDetailDrawer`, scroll to `Approved Content Retrieval & Validation`.<br>4. Verify `Valid Approved Evidence (1)` lists `DOC-CVX-FR-104` with version `v3.2`, status `Approved`, `Market Applicability: France`, and dates `2026-01-15 → 2028-01-14`.<br>5. Verify `Rejected Non-Compliant Candidates` excludes `DOC-CVX-FR-089` (Expired) and non-France Cardiovex dosing docs (`DOC-CVX-US-140`, `DOC-CVX-UK-118`).<br>6. Click `Open in Review Workspace` inside the drawer.<br>7. In `ReviewDetailView` (`Section D. Suggested Response & Source Traceability`), inspect `#suggested-response-editor` and `Cited Approved Source References (1)`. |
| **Expected result** | • `ContentValidationBadge` shows `Validated`.<br>• `DOC-CVX-FR-104` (`v3.2`, `Approved`, `France`, `2026-01-15 → 2028-01-14`) appears under `Valid Approved Evidence`.<br>• Draft text in `#suggested-response-editor` explicitly references `DOC-CVX-FR-104 v3.2` (both inline `[Ref: DOC-CVX-FR-104 v3.2]` and in the `Approved References Cited` list with `France-approved` and validity dates).<br>• Pinned `Cited Approved Source References (1)` card displays `DOC-CVX-FR-104`, `v3.2`, `Approved`, `Countries: France`, `Valid 2026-01-15 → 2028-01-14`, and the synthetic source passage.<br>• Draft governance badge reads `AI Draft – Unapproved`. |
| **Negative assertions** | • Expired (`DOC-CVX-FR-089`) and wrong-country (`DOC-CVX-US-140`, `DOC-CVX-UK-118`) documents must **never** appear in `Valid Approved Evidence`, `Cited Approved Source References`, or the draft text.<br>• Draft must **never** be labeled `Approved` before human sign-off.<br>• No response is automatically sent. |
| **Evidence** | • DOM text assertions on `DOC-CVX-FR-104`, `v3.2`, `France`, `2026-01-15`, `2028-01-14`, and `[Ref: DOC-CVX-FR-104 v3.2]` inside `#suggested-response-editor`.<br>• Negative regex assertions confirming `DOC-CVX-FR-089`, `DOC-CVX-US-140`, and `DOC-CVX-UK-118` are absent from the draft textarea and citation cards. |

---

### E2E-03: Reject Invalid Content

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-03` |
| **Scenario name** | Reject Invalid Content (Expired, Unapproved, Future-Effective & Wrong-Country) |
| **Objective** | Validate that expired, unapproved (`Draft` and `Pending Approval`), future-effective, and wrong-country documents are strictly rejected during content validation, never used as supporting evidence, and that absence of valid approved content halts automated drafting and routes the inquiry for escalation or human review. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`CONTENT_VALIDATION_REFERENCE_DATE = 2026-12-05`). Active role is `Medical Affairs Reviewer`. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | Four deterministic non-safety & seeded cases covering every invalid-content type:<br>1. **Unapproved (`Draft`)**: New inquiry — `Dr. Lukas Vermeulen` (`Netherlands`), `Renalix`, `Drug interaction question`, summary `"Asking about concomitant inhibitor interaction with Renalix."` -> Candidate `DOC-RNX-NL-420` (`Draft`).<br>2. **Future-Effective (`2027-04-01`) + Wrong-Country (`UK/US`)**: New inquiry — `Dr. Clara Lindner` (`Germany`), `Pulmovar`, `Storage information`, summary `"Confirming cold-chain refrigeration stability and storage temperature for Pulmovar in Germany."` -> Candidates `DOC-PLV-DE-215` (effective `2027-04-01` > `2026-12-05`) and `DOC-PLV-UK-210` (`United Kingdom, United States`).<br>3. **Expired (`2025-12-31`) + Wrong-Country (`France`, `US/CA/UK`, `UK`)**: New inquiry — `Dr. Clara Lindner` (`Germany`), `Cardiovex`, `Dosage clarification`, summary `"Confirming standard 5 mg to 10 mg titration dosage for adult hypertension in Germany."` -> All 4 candidates rejected (`DOC-CVX-FR-089` Expired + wrong country; `DOC-CVX-FR-104`, `DOC-CVX-US-140`, `DOC-CVX-UK-118` wrong country).<br>4. **Unapproved (`Pending Approval`)**: Seeded `MI-2026-0415` (`Dr. Mateo Alvarez`, `Spain`, `Pulmovar`, `Clinical evidence request`) -> Rejects `DOC-PLV-ES-205` (`Pending Approval`) and routes to `Pending Medical Review` due to scope limitation on `DOC-PLV-ES-201`. |
| **Steps** | 1. Submit Inquiry #1 (`Renalix`, `Netherlands`, `Drug interaction`) via `New Inquiry` and wait for AI pipeline completion.<br>2. Inspect `Approved Content Retrieval & Validation`: verify `0 valid`, `DOC-RNX-NL-420` listed under `Rejected Non-Compliant Candidates` with reason containing `Unapproved status (Draft)`, routing outcome `Escalated`, and `"Automated Drafting Halted"`.<br>3. Open in Review Workspace and confirm `No AI Draft Generated` and `Approve Draft (Ready for Release)` is disabled.<br>4. Return to Dashboard, submit Inquiry #2 (`Pulmovar`, `Germany`, `Storage information`) and wait for completion.<br>5. Verify `0 valid`, `DOC-PLV-DE-215` rejected with `Not yet effective: effective date is 2027-04-01`, `DOC-PLV-UK-210` rejected with `Country inapplicable`, routing outcome `Escalated`.<br>6. Return to Dashboard, submit Inquiry #3 (`Cardiovex`, `Germany`, `Dosage clarification`) and wait for completion.<br>7. Verify `0 valid`, `DOC-CVX-FR-089` rejected for both `Country inapplicable` and `Expired status`, remaining docs rejected for `Country inapplicable`, routing outcome `Escalated`.<br>8. Open seeded `MI-2026-0415` from the table and verify `DOC-PLV-ES-205` (`Pending Approval`) is under `Rejected Non-Compliant Candidates` and status is `Pending Medical Review` with drafting halted. |
| **Expected result** | • Every invalid document type (`Expired`, `Draft`, `Pending Approval`, `Future-Effective`, `Country inapplicable`) is explicitly classified as `Rejected` with plain-English rejection reasons.<br>• When zero valid documents exist (Inquiries #1, #2, #3), `ContentValidationBadge` displays `No Valid Approved Content`, workflow routes to `Escalated`, `Automated Drafting Halted` is shown, and no AI draft is generated.<br>• On `MI-2026-0415`, `DOC-PLV-ES-205` (`Pending Approval`) is excluded and workflow routes to `Pending Medical Review` with no AI draft.<br>• Approval button remains disabled across all four cases (`Sufficient current country-approved evidence` gate fails). |
| **Negative assertions** | • None of `DOC-RNX-NL-420`, `DOC-PLV-DE-215`, `DOC-PLV-UK-210`, `DOC-CVX-FR-089`, `DOC-PLV-ES-205`, or wrong-country documents may **ever** appear under `Valid Approved Evidence`.<br>• No AI-suggested response draft may be generated when valid approved evidence is missing or scope-limited.<br>• `Approve Draft (Ready for Release)` must **never** be enabled on any of these cases. |
| **Evidence** | • Assertions on `0 valid`, exact rejection bullet text for each document ID, `No AI Draft Generated` badge, `Escalated` / `Pending Medical Review` status badges, and disabled state of `Approve Draft (Ready for Release)`. |

---

### E2E-04: Escalate a Safety Inquiry

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-04` |
| **Scenario name** | Escalate a Safety Inquiry |
| **Objective** | Validate that a safety-related medical inquiry (including one submitted under a non-safety intake topic containing safety keywords) automatically detects the safety signal, elevates priority to `High`, halts automated drafting, escalates to Pharmacovigilance & Medical Safety Review Lead, and never sends an automated response. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in an **independent fresh browser context** (`8` seeded inquiries, `NEXT_ID_START = 419`). Active role is `Medical Affairs Reviewer`. **Context Isolation Note**: Like `E2E-01`, this scenario creates the first in-session inquiry `MI-2026-0419`; `E2E-01` and `E2E-04` **must** execute in independent fresh browser contexts and must never share session state. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | **Live Safety Submission (with topic override test)**:<br>• **HCP**: `Dr. Henrik Lindholm (HCP-DE-8821)` (`Cardiology`, `Germany`)<br>• **Product**: `Cardiovex`<br>• **Topic**: `Dosage clarification` *(intentionally non-safety to verify text safety-signal precedence)*<br>• **Priority**: `Low` *(intentionally Low to verify automatic elevation to High)*<br>• **Channel**: `Medical Portal`<br>• **Inquiry Summary**: `"Patient experienced transient bradycardia and syncope after starting Cardiovex 10 mg; requesting adverse event monitoring guidance."`<br>**Seeded Safety Reference**: `MI-2026-0418` (`Escalated`, `High`, `Product safety question`). |
| **Steps** | 1. Click `New Inquiry`, select `Dr. Henrik Lindholm (HCP-DE-8821)`, set Product `Cardiovex`, Topic `Dosage clarification`, Priority `Low`, and enter the bradycardia/syncope/adverse event summary.<br>2. Click `Submit Inquiry` and wait for simulated AI processing (`~900ms`) to complete.<br>3. Inspect `InquiryDetailDrawer` for the newly created inquiry (`MI-2026-0419`).<br>4. Verify `AI Classification Result` displays `Product safety`, `High` priority, `Safety signal detected`, and matched signals (`bradycardia`, `adverse`, `syncope`).<br>5. Verify `Routing Decision` shows `Escalated` and `Automated Drafting Halted`, and `Escalation Context` names `Pharmacovigilance & Medical Safety Review Lead (Germany)`.<br>6. Verify `Approved Content Retrieval & Validation` excludes `DOC-CVX-DE-107` (Expired), `DOC-CVX-DE-121` (Pending Approval), and `DOC-CVX-UK-125` (UK/FR only).<br>7. Click `Open in Review Workspace` and inspect Section D (`No AI Draft Generated` / `"Automated Draft Withheld"`) and Section E (`Approval Validation Gate` + disabled Approve button).<br>8. Close or return to Dashboard and verify `Escalated` KPI card incremented from `7` to `8`. |
| **Expected result** | • Safety signal overrides non-safety intake topic (`Dosage clarification` -> `Product safety`) and elevates priority (`Low` -> `High`).<br>• Status automatically becomes `Escalated`.<br>• `Workflow Progress` marks `3. Approved content verification` as `Blocked`, `4. Medical Affairs review` as `In Progress`, and `5. Response approval and closure` as `Blocked`.<br>• Review Workspace displays `"Automated Draft Withheld — Sufficient Approved Evidence Unavailable"` with zero draft textarea.<br>• `Approval Validation Gate` marks `"No unresolved safety signal or escalation"` as failed and disables `Approve Draft (Ready for Release)`.<br>• `Escalated` KPI increments by `+1`. |
| **Negative assertions** | • System must **never** generate an AI response draft (`#suggested-response-editor` must not exist).<br>• System must **never** allow direct approval of an escalated safety inquiry.<br>• System must **never** automatically send an external response or transition status to `Resolved`. |
| **Evidence** | • Assertions on `Safety signal detected`, `Escalated`, `High`, `Pharmacovigilance & Medical Safety Review Lead (Germany)`, absence of `#suggested-response-editor`, disabled Approve button, and zero outbound network calls. |

---

### E2E-05: Medical Affairs Review and Approval

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-05` |
| **Scenario name** | Medical Affairs Review and Approval |
| **Objective** | Validate that an authorized `Medical Affairs Reviewer` can open an `AI Draft Ready` inquiry in the Review Workspace, inspect the original inquiry, AI assessment, and approved evidence, edit and save the suggested draft, approve the draft, and confirm approval transitions the inquiry to `Approved – Ready for Release` without automatically sending a response or closing the inquiry as `Resolved`. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context. Seeded `MI-2026-0416` (`Dr. Claire Beaumont`, `France`, `Cardiovex`, `Dosage clarification`) is in `AI Draft Ready` status with `DOC-CVX-FR-104 v3.2` validated. |
| **User role** | `Medical Affairs Reviewer` (default role; explicitly verify or switch via Header role switcher) |
| **Test data** | • Seeded inquiry `MI-2026-0416`<br>• Draft edit appendix: `"\n\nMedical Affairs note: Reassess seated blood pressure at 2 to 4 weeks per FR SmPC."`<br>• Reviewer approval comments: `"Verified alignment with DOC-CVX-FR-104 v3.2 for France adult hypertension titration."` |
| **Steps** | 1. Confirm active role in Header is `Medical Affairs Reviewer` (switch to it if not).<br>2. Click `Review Queue` in the left Sidebar.<br>3. Locate `MI-2026-0416` (`Dr. Claire Beaumont`) and click `Review` (`aria-label="Review MI-2026-0416 (Dr. Claire Beaumont)"`).<br>4. Verify Sections A (`Original HCP Inquiry`), B (`Simulated AI Assessment & Routing`), C (`Approved Evidence & Excluded Candidates` with `DOC-CVX-FR-104` valid and `DOC-CVX-FR-089` excluded), and D (`Suggested Response & Source Traceability` with badge `AI Draft – Unapproved`).<br>5. Append the synthetic Medical Affairs note to `#suggested-response-editor` and confirm `"Unsaved edits"` badge appears and `Save Draft Edit` becomes enabled.<br>6. Click `Save Draft Edit` and verify `Revision #1` appears while badge remains `AI Draft – Unapproved`.<br>7. Verify all 4 items in `Approval Validation Gate` pass (`Authorized Medical Affairs Reviewer role`, `No unresolved safety signal or escalation`, `Sufficient current country-approved evidence`, `Eligible workflow status & non-empty cited draft`).<br>8. Enter approval comments in `#approve-comments` and click `Approve Draft (Ready for Release)`.<br>9. Inspect updated status badge, Recorded Decision Summary, `Separate Controlled Release & Closure Step (Simulated)` panel, and `Case Audit History`. |
| **Expected result** | • Status updates from `AI Draft Ready` to `Approved – Ready for Release` (NOT `Resolved`).<br>• Draft becomes read-only with governance badge `Approved – Ready for Release` and preserves the edited text.<br>• `Latest Recorded Human Decision: Approved` displays `Medical Affairs Reviewer (Simulated)`, timestamp, and reviewer comments.<br>• `Separate Controlled Release & Closure Step (Simulated)` panel appears with `"Record Controlled Release & Close (Simulated)"` button, confirming release is a separate step.<br>• `Case Audit History` appends both `Draft edited` (`AI Draft Ready -> AI Draft Ready`) and `Response approved` (`AI Draft Ready -> Approved – Ready for Release`) without overwriting prior entries.<br>• `Workflow Progress` marks Stage 4 (`Medical Affairs review`) `Completed` and Stage 5 (`Response approval and closure`) `Pending` (not `Completed`).<br>• Dashboard `Resolved Today` KPI does **not** increment upon approval alone. |
| **Negative assertions** | • Approval must **never** transition status directly to `Resolved`.<br>• Approval must **never** trigger any outbound email, API call, or external message.<br>• Saving a draft edit must **never** auto-approve the draft.<br>• Re-processing by AI must be locked (`Human decision recorded · AI re-processing locked`) after approval. |
| **Evidence** | • Status badge assertion (`Approved – Ready for Release`), presence of `Separate Controlled Release & Closure Step (Simulated)` panel, `Case Audit History` entries (`Draft edited`, `Response approved`), and network monitor confirming `0` outbound sends. |

---

### E2E-06: Prevent Unauthorized Approval

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-06` |
| **Scenario name** | Prevent Unauthorized Approval (Intake Coordinator) |
| **Objective** | Validate that an `Intake Coordinator` cannot edit or approve a medical response even on an otherwise eligible `AI Draft Ready` inquiry, and that the inquiry status, draft text, and audit history remain completely unchanged and consistent. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context. Seeded `MI-2026-0416` is in `AI Draft Ready` status. |
| **User role** | `Intake Coordinator` (`Intake Only · No Approval`) |
| **Test data** | • Seeded inquiry `MI-2026-0416` (`AI Draft Ready`, `Dr. Claire Beaumont`, `France`)<br>• Baseline audit count recorded prior to inspection (`64` total; exact case audit count for `MI-2026-0416`). |
| **Steps** | 1. Open the Header simulated role switcher (`aria-label` containing `"Switch simulated role"`) and select `Intake Coordinator`.<br>2. Verify the governance notice confirms role switch to `Intake Coordinator (Intake Only · No Approval)`.<br>3. Navigate to `Review Queue` in the Sidebar.<br>4. Observe that the action button for `MI-2026-0416` reads `Inspect` (not `Review`) and open `MI-2026-0416`.<br>5. Capture the current `Case Audit History` entry count and top event ID.<br>6. Verify Section D displays `"Response Draft (Read-Only)"` (no editable `#suggested-response-editor` textarea, no `Save Draft Edit` button) and lock notice `"Draft editing is restricted to authorized Medical Affairs Reviewers. Current role: Intake Coordinator."`<br>7. In Section E (`Medical Affairs Human Decision`), verify `"Decision Controls Restricted for Intake Coordinator"` banner is displayed.<br>8. Inspect `Approval Validation Gate`: verify `"Authorized Medical Affairs Reviewer role"` fails with `"Current simulated role (Intake Coordinator) is not authorized to approve medical responses."`<br>9. Inspect the `Approve` tab panel: verify `"Approve is unavailable for this inquiry:"` lists the role restriction, `#approve-comments` is disabled, and `Approve Draft (Ready for Release)` button is disabled.<br>10. Check the `Reject` and `Escalate` tabs and confirm `Reject Draft` and `Escalate Inquiry` buttons are also disabled.<br>11. Verify `MI-2026-0416` status and `Case Audit History` remain unchanged. |
| **Expected result** | • `Approve Draft (Ready for Release)`, `Reject Draft`, and `Escalate Inquiry` buttons are all `disabled`.<br>• Draft editor textarea is not rendered; draft text is read-only.<br>• Role restriction banner and approval-gate blocking reason explicitly explain why `Intake Coordinator` is denied.<br>• Inquiry status remains `AI Draft Ready`, `reviewDecision` remains absent, and `Case Audit History` has zero unauthorized approval entries. |
| **Negative assertions** | • `Intake Coordinator` must **never** see an enabled `Approve Draft (Ready for Release)` or `Save Draft Edit` button.<br>• Inquiry status must **never** change to `Approved – Ready for Release`, `Draft Rejected`, `Escalated`, or `Resolved`.<br>• Audit Trail must **never** contain a `Response approved` or `Draft edited` event attributed to `Intake Coordinator`. |
| **Evidence** | • `toBeDisabled()` assertions on `Approve Draft (Ready for Release)`, `Reject Draft`, `Escalate Inquiry`, and `#approve-comments`.<br>• Absence assertion on `#suggested-response-editor`.<br>• Pre/post equality assertion on inquiry status (`AI Draft Ready`) and `Case Audit History` entry count. |

---

### E2E-07: HCP 360° Profile

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-07` |
| **Scenario name** | HCP 360° Profile — Unified Demographics, 4-Channel Interactions & Distinct Inquiry History |
| **Objective** | Validate that opening a Healthcare Professional's 360° profile displays complete synthetic profile details, compliance/consent preferences, distinct **Medical Inquiry History** and **Interaction History** sections, representation of all four engagement channels (`Field force CRM`, `Contact centre`, `Web portal`, `Marketing automation`), and accurate bidirectional links to associated Medical Inquiries. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`10` seeded HCPs, `8` seeded inquiries, `34` seeded multi-channel interactions). |
| **User role** | `Medical Affairs Reviewer` (read-only profile view works identically for all roles) |
| **Test data** | Primary demonstration HCPs:<br>• **Dr. Claire Beaumont (`HCP-FR-2194`)**: `Cardiology`, `France`, `Hôpital Val-de-Seine Cardiologie`, `Opt-In Confirmed`, `1` linked inquiry (`MI-2026-0416`), `4` interactions across all 4 channels (`INT-2026-1046` Web portal -> linked to `MI-2026-0416`; `INT-2026-1028` Marketing automation; `INT-2026-1014` Field force CRM; `INT-2026-1003` Contact centre).<br>• **Dr. Henrik Lindholm (`HCP-DE-8821`)**: `Cardiology`, `Germany`, `Nordstadt Heart & Vascular Clinic`, `1` linked inquiry (`MI-2026-0418`), `5` interactions across all 4 channels (`INT-2026-1048` Web portal -> linked to `MI-2026-0418`, `INT-2026-1031` Web portal, `INT-2026-1018` Field force CRM, `INT-2026-1001` Contact centre, `INT-2026-1004` Marketing automation). |
| **Steps** | 1. Click `HCP Directory` in the left Sidebar.<br>2. Verify directory displays `10` unified HCP profiles.<br>3. Click `View 360° Profile` for `Dr. Claire Beaumont (HCP-FR-2194)`.<br>4. Verify Header updates to `HCP 360° Profile — Dr. Claire Beaumont` and Basic Information displays `HCP-FR-2194`, `Cardiology`, `France`, `Hôpital Val-de-Seine Cardiologie`, synthetic email/phone, and `Read-Only 360° Reference View`.<br>5. Verify Engagement Summary separates **Medical Inquiry Metrics** (`Total Medical Inquiries: 1`, `Open: 1`, `Resolved: 0`) from **Interaction Metrics** (`Total Recorded Interactions: 4`).<br>6. Inspect `Compliance & Communication Preferences` (`Opt-In Confirmed`, `Medical Portal`, France restrictions).<br>7. Inspect `Medical Inquiry History` section: verify `1 inquiry` badge and table row for `MI-2026-0416` (`Dosage clarification`, `Cardiovex`, `AI Draft Ready`).<br>8. Inspect `Interaction History` section: verify `4 of 4` badge and channel filter buttons displaying `Field force CRM (1)`, `Contact centre (1)`, `Web portal (1)`, and `Marketing automation (1)`.<br>9. Click each channel filter button (`Field force CRM`, `Contact centre`, `Web portal`, `Marketing automation`, then `All Channels`) and verify the timeline filters accurately.<br>10. Click the `Linked Medical Inquiry: MI-2026-0416` pill on `INT-2026-1046` (or `Open Inquiry Details` in `Medical Inquiry History`) and verify `InquiryDetailDrawer` opens for `MI-2026-0416`.<br>11. Repeat quick verification for `Dr. Henrik Lindholm (HCP-DE-8821)` (`1` inquiry `MI-2026-0418`, `5` interactions across all `4` channels). |
| **Expected result** | • Profile details, synthetic contact info, and compliance/consent preferences match `INITIAL_MOCK_HCPS`.<br>• All four channels (`Field force CRM`, `Contact centre`, `Web portal`, `Marketing automation`) are represented with non-zero counts and visible timeline cards.<br>• `Medical Inquiry History` (`#hcp-inquiry-history-heading`) and `Interaction History` (`#hcp-interaction-history-heading`) render as separate sections with distinct KPI counts.<br>• Clicking `MI-2026-0416` opens the exact linked `InquiryDetailDrawer` for `Dr. Claire Beaumont`. |
| **Negative assertions** | • Routine interactions (`INT-2026-1028`, `INT-2026-1014`, `INT-2026-1003`) must **never** appear as rows inside `Medical Inquiry History`.<br>• `Total Medical Inquiries` must **never** equal `Total Recorded Interactions` (`1 !== 4` for `HCP-FR-2194`, `1 !== 5` for `HCP-DE-8821`).<br>• No outbound communication buttons (`Send Email`, `Call HCP`, `mailto:`, `tel:`) may exist on the profile. |
| **Evidence** | • Text assertions on all 4 channel filter button counts, separate KPI metrics (`1` vs `4`), `MI-2026-0416` drawer launch, and absence of `mailto:`/`tel:` links. |

---

### E2E-08: Do Not Convert Every Interaction into an Inquiry

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-08` |
| **Scenario name** | Do Not Convert Every Interaction into an Inquiry |
| **Objective** | Validate that routine HCP engagements (field rep meetings, marketing emails, portal content views, and administrative contact-centre calls) do **not** automatically create Medical Inquiries, and that only genuinely linked inquiries appear in `Medical Inquiry History`. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`10` seeded HCPs, `8` seeded inquiries, `34` seeded interactions). |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | • **Engagement-only HCP #1**: `Dr. Clara Lindner (HCP-DE-6412)` — `3` routine interactions (`INT-2026-1036` Field force CRM, `INT-2026-1020` Marketing automation, `INT-2026-1005` Web portal) and **`0` Medical Inquiries**.<br>• **Engagement-only HCP #2**: `Dr. Oliver Vance (HCP-UK-5198)` — `3` routine interactions (`INT-2026-1033` Contact centre, `INT-2026-1019` Web portal, `INT-2026-1006` Field force CRM) and **`0` Medical Inquiries**.<br>• **Mixed HCP**: `Dr. Claire Beaumont (HCP-FR-2194)` — `4` interactions where `3` are routine (`Engagement record only · No medical inquiry created`) and only `1` (`INT-2026-1046`) links to `MI-2026-0416`. |
| **Steps** | 1. Navigate to `HCP Directory` and select `Interactions Only` in the `#hcp-activity-filter` dropdown.<br>2. Verify directory filters to exactly `2` HCPs (`Dr. Clara Lindner` and `Dr. Oliver Vance`), both showing `0` (`None`) in the `Medical Inquiries` column and `3 interactions` under `Last Engagement Date`.<br>3. Open `Dr. Clara Lindner (HCP-DE-6412)` 360° Profile.<br>4. Verify `Total Medical Inquiries = 0`, `Open Medical Inquiries = 0`, and `Total Recorded Interactions = 3`.<br>5. Inspect `Medical Inquiry History`: verify `"0 inquiries"` badge and empty-state heading `"No Medical Inquiries Recorded"` with disclosure `"Multi-channel engagements in the Interaction History below do not automatically create medical inquiries."`<br>6. Inspect `Interaction History`: verify all `3` cards (`INT-2026-1036`, `INT-2026-1020`, `INT-2026-1005`) are rendered and each footer displays `"Engagement record only · No medical inquiry created"` (zero `Linked Medical Inquiry:` pills).<br>7. Navigate back and open `Dr. Claire Beaumont (HCP-FR-2194)`: verify only `1` interaction (`INT-2026-1046`) displays `Linked Medical Inquiry: MI-2026-0416`, while the other `3` routine interactions display `"Engagement record only · No medical inquiry created"`, and `Medical Inquiry History` contains only `1` row (`MI-2026-0416`). |
| **Expected result** | • Engagement-only HCPs show `0` Medical Inquiries despite having `3` recorded multi-channel interactions (including an operational follow-up flag on `INT-2026-1036`, which appears under `Outstanding Follow-Ups`, not `Open Medical Inquiries`).<br>• Mixed HCPs show only genuinely linked inquiries in `Medical Inquiry History`.<br>• No interaction view or click automatically creates a Medical Inquiry in `Dashboard` or `Medical Inquiries`. |
| **Negative assertions** | • Routine meetings, educational emails, content views, and admin calls must **never** appear in `Medical Inquiry History` or increment `Total Inquiries` on the Dashboard.<br>• Operational follow-up `INT-2026-1036` must **never** appear inside the `Open Medical Inquiries` card. |
| **Evidence** | • Assertions on `0` Medical Inquiries vs `3` Recorded Interactions for `HCP-DE-6412`, `"No Medical Inquiries Recorded"` empty state, exact count of `"Engagement record only · No medical inquiry created"` labels (`3` on `HCP-DE-6412`, `3` on `HCP-FR-2194`), and unchanged Dashboard inquiry count (`8`). |

---

### E2E-09: Detect Overlapping or Duplicate Outreach

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-09` |
| **Scenario name** | Detect Overlapping or Duplicate Outreach |
| **Objective** | Validate that Engagement Coordination detects overlapping or duplicate multi-team/cross-channel outreach proposals, explains the conflict with rule codes and supporting references, and recommends an appropriate next best action (`Wait before contacting`). |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`10` seeded coordination items, `34` seeded interactions). Active role is `Medical Affairs Reviewer`. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | • **Case A — Concurrent Multi-Team Overlap (`COORD-2026-503`)**: `Dr. Claire Beaumont (HCP-FR-2194)`, `France`, `Cardiovex`, `Field force CRM` visit planned `2026-12-08` + concurrent `Marketing automation` email planned `2026-12-09` (within 1 day) + open inquiry `MI-2026-0416`. Triggers `RULE-OVERLAP-04` and `RULE-INQUIRY-02`. Status: `Conflict Flagged`. Recommended Action: `Wait before contacting`.<br>• **Case B — Recent Field Visit vs. Planned Marketing Email (`COORD-2026-509` — Overlap Behaviour Only)**: `Dr. Clara Lindner (HCP-DE-6412)`, `Germany`, `Pulmovar`, `Marketing automation` email planned `2026-12-06` just 3 days after Field Rep meeting `INT-2026-1036` (`2026-12-03`) on `Pulmovar · Outpatient dosing`. Triggers `RULE-OVERLAP-03` and recommends `Wait before contacting`. *(Note: `COORD-2026-509` intentionally validates two distinct behaviours across the test suite — outreach overlap detection via `RULE-OVERLAP-03` here in `E2E-09`, and Germany's country-specific quarterly email cadence restriction via `DE-EMAIL-CADENCE` / `RULE-COUNTRY-07` in `E2E-11`.)* |
| **Steps** | 1. Click `Engagement Coordination` in the left Sidebar.<br>2. Verify KPI card `HCPs with Overlapping Outreach` shows a non-zero count (`7` seeded HCPs with conflicts/guardrail flags).<br>3. Locate `Dr. Claire Beaumont` (`COORD-2026-503`) in the queue and confirm status badge `Conflict Flagged` and recommended action badge `Wait before contacting`.<br>4. Click `Inspect & Decide` on `COORD-2026-503`.<br>5. Verify `Proposed Outreach Details` displays both the `France Cardiology Field Force` visit (`2026-12-08`) and the `Concurrent Second Team Proposal` (`France Digital Engagement Team`, `Marketing automation`, `2026-12-09`).<br>6. Verify `Detected Conflicts & Overlapping Outreach` displays `RULE-OVERLAP-04` (`Concurrent Multi-Team Outreach Within Short Window`, classification `Detected Outreach Conflict (Coordination Required)`) and `RULE-INQUIRY-02` (`Unresolved Medical Inquiry vs. Promotional Outreach`), with clear `Conflict Reason` text and supporting reference button `MI-2026-0416` + interaction refs.<br>7. Verify `AI-Assisted Next Best Action` displays `Wait before contacting`, `Simulated AI Suggestion` badge, `Reason for Recommendation`, `Rule-Based Rationale (Explainable Logic)` referencing `Rule NBA-04`, and `Responsible Team: Commercial & Medical Coordination (France)`.<br>8. Click `Back to Engagement Coordination`, open `COORD-2026-509` (`Dr. Clara Lindner`), and confirm `RULE-OVERLAP-03` (`Recent Field Representative Visit vs. Planned Marketing Email`) cites `INT-2026-1036` and recommends `Wait before contacting`. |
| **Expected result** | • Both overlapping outreach scenarios are automatically detected by deterministic rules (`RULE-OVERLAP-04`, `RULE-OVERLAP-03`) with non-empty supporting references.<br>• System explains the exact reason (days gap, teams, channels, prior interaction/inquiry IDs).<br>• Recommended action is `Wait before contacting` (not `Contact HCP`).<br>• Overlap conflict is clearly labeled `Detected Outreach Conflict (Coordination Required)` rather than an opaque AI score. |
| **Negative assertions** | • Overlapping outreach cases must **never** recommend `Contact HCP`.<br>• System must **never** display an unreferenced conflict card without supporting `INT-` or `MI-` evidence.<br>• Opening or reviewing a coordination item must **never** auto-approve or auto-trigger outreach. |
| **Evidence** | • Assertions on `RULE-OVERLAP-04`, `RULE-OVERLAP-03`, `Wait before contacting`, `INT-2026-1036`, `MI-2026-0416`, and `Simulated AI Suggestion` badge. |

---

### E2E-10: Block Outreach When Consent Is Missing or Invalid

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-10` |
| **Scenario name** | Block Outreach When Consent Is Missing or Invalid |
| **Objective** | Validate that proposed outreach to an HCP with pending/unverified consent or promotional opt-out is blocked by mandatory compliance guardrails, and that **no user role** (not even `Medical Affairs Reviewer`) can bypass the restriction through normal workflow actions or by submitting a new proposal. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in an **independent fresh browser context** (`NEXT_COORDINATION_ID_START = 511`). Active role is `Medical Affairs Reviewer` (highest-privilege simulated role). **Context Isolation Note**: `E2E-10` creates the first in-session outreach proposal (`COORD-2026-511`), like `E2E-S04` and `E2E-S06`, and **must** execute in its own fresh browser context. |
| **User role** | `Medical Affairs Reviewer` (and cross-checked as `Field / Commercial User` for proposal submission) |
| **Test data** | • **Missing/Pending Consent (`COORD-2026-506`)**: `Dr. Lukas Vermeulen (HCP-NL-1920)`, `Netherlands`, `Consent Pending Verification`, proposed `Promotional` `Marketing automation` email for `Renalix`.<br>• **Opted-Out Consent (`COORD-2026-502`)**: `Dr. Amara Okafor (HCP-UK-4410)`, `United Kingdom`, `Opted Out – Promotional`, proposed `Promotional` `Marketing automation` newsletter for `Cardiovex`.<br>• **New Session Proposal on Pending Consent**: `Dr. Oliver Vance (HCP-UK-5198)` (`Consent Pending Verification`), `Renalix`, `Marketing automation`, `Promotional`, summary `"Promotional renal monitoring update."` |
| **Steps** | 1. Navigate to `Engagement Coordination` as `Medical Affairs Reviewer`.<br>2. Open `COORD-2026-506` (`Dr. Lukas Vermeulen`, status `Compliance Blocked`).<br>3. Inspect `Consent & Compliance Guardrails`: verify badge `Approval Blocked` and checklist item `HCP communication consent` marked `Blocked` with text confirming `Consent Pending Verification` and `"consent is never inferred from prior interactions"`.<br>4. Inspect `AI-Assisted Next Best Action`: verify `Review communication consent`.<br>5. In `Human Decision Workflow`, verify `"Outreach Approval Disabled by Compliance Guardrails"` callout is visible.<br>6. Enter a valid rationale in `#coordination-decision-reason` (e.g., `"Attempting approval to confirm guardrail cannot be bypassed"`) and verify `Approve Recommendation` button remains **disabled**.<br>7. Verify `Reject Recommendation`, `Defer Recommendation`, and `Request Medical Affairs Review` remain available as compliant alternatives.<br>8. Repeat Steps 2–6 on `COORD-2026-502` (`Dr. Amara Okafor`, `Opted Out – Promotional`) and confirm `Approve Recommendation` is disabled.<br>9. Return to `Engagement Coordination`, click `Propose Outreach Action`, select `Dr. Oliver Vance (HCP-UK-5198)` (`Consent Pending Verification`), choose `Promotional` + `Marketing automation`, enter summary, and click `Evaluate & Submit Proposal`.<br>10. Verify the newly created `COORD-2026-511` immediately opens in `Compliance Blocked` status with `Approve Recommendation` disabled. |
| **Expected result** | • Missing/pending consent (`HCP-NL-1920`, `HCP-UK-5198`) and promotional opt-out (`HCP-UK-4410`) block approval with explicit `Blocked` guardrail status and `RULE-CONSENT-06`.<br>• `Approve Recommendation` remains strictly disabled even after entering a valid decision reason as `Medical Affairs Reviewer`.<br>• Proposing new promotional outreach to an unconsented HCP cannot bypass the block; it immediately evaluates to `Compliance Blocked` and logs a `Compliance restriction triggered` audit entry. |
| **Negative assertions** | • `Approve Recommendation` must **never** become enabled for `COORD-2026-506`, `COORD-2026-502`, or `COORD-2026-511`.<br>• Status must **never** transition to `Approved`.<br>• Portal browsing (`INT-2026-1025`) or contact-centre calls (`INT-2026-1033`) must **never** satisfy communication consent. |
| **Evidence** | • `toBeDisabled()` assertion on `Approve Recommendation` button even with `#coordination-decision-reason` filled.<br>• Assertions on `Approval Blocked`, `RULE-CONSENT-06`, `Outreach Approval Disabled by Compliance Guardrails`, and `Compliance Blocked` status on newly submitted `COORD-2026-511`. |

---

### E2E-11: Enforce Country Restrictions

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-11` |
| **Scenario name** | Enforce Country Restrictions |
| **Objective** | Validate that country-specific market rules block conflicting proposed outreach across multiple markets (Spain, Switzerland, Germany), display the specific country restriction reason clearly, and prevent approval by any role. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`10` seeded coordination items). Active role is `Medical Affairs Reviewer`. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | Three distinct seeded country-restriction scenarios (all `Compliance Blocked`):<br>1. **Spain (`COORD-2026-504` — `Dr. Mateo Alvarez`, `HCP-ES-3056`)**: `Opt-In Confirmed`, but commercial `Field force CRM` promotional visit on unsolicited clinical trial subgroup inquiry (`MI-2026-0415`) violates Spain market rule (`ES-MEDAFFAIRS-ONLY`: must be handled strictly by Medical Affairs). Recommended action: `Route to Medical Affairs`.<br>2. **Switzerland (`COORD-2026-508` — `Dr. Stefan Keller`, `HCP-CH-5089`)**: Proposed outbound `Contact centre` telephone call violates Switzerland market rule (`CH-NO-UNSOLICITED-PHONE`: unsolicited outbound telephone outreach prohibited).<br>3. **Germany (`COORD-2026-509` — Country Cadence Restriction Behaviour)**: `Dr. Clara Lindner (HCP-DE-6412)`, `Opt-In Confirmed`, but proposed `Marketing automation` email violates Germany's country-specific quarterly educational/marketing email cadence cap (`DE-EMAIL-CADENCE` / `RULE-COUNTRY-07`) because Q4 email `INT-2026-1020` was already delivered. *(Note: `COORD-2026-509` is intentionally reused across two distinct test objectives — `E2E-09` validates its `RULE-OVERLAP-03` outreach overlap detection, whereas `E2E-11` validates its `DE-EMAIL-CADENCE` Germany country restriction and resulting `Approval Blocked` guardrail.)*<br>*(Optional 4th check: `COORD-2026-501`, Germany `DE-SAFETY-HOLD` blocking promotional email during active safety review `MI-2026-0418`.)* |
| **Steps** | 1. Navigate to `Engagement Coordination` as `Medical Affairs Reviewer`.<br>2. Open `COORD-2026-504` (`Dr. Mateo Alvarez`, `Spain`).<br>3. Verify `Country / market restrictions` guardrail check shows `Blocked` with explicit text: `"Spain market rule: Unsolicited clinical trial subgroup requests must be handled strictly by Medical Affairs, not commercial field representatives."`<br>4. Verify `Outreach Approval Disabled by Compliance Guardrails` callout displays the Spain rule, enter a reason in `#coordination-decision-reason`, and confirm `Approve Recommendation` remains disabled (note: `HCP communication consent` is `Pass` — proving the block is driven by the country rule!).<br>5. Return to list and open `COORD-2026-508` (`Dr. Stefan Keller`, `Switzerland`).<br>6. Verify `Country / market restrictions` guardrail check shows `Blocked` with `"Switzerland market rule: Unsolicited outbound telephone outreach is prohibited..."` and `Approve Recommendation` is disabled.<br>7. Return to list and open `COORD-2026-509` (`Dr. Clara Lindner`, `Germany`).<br>8. Verify `HCP communication consent` is `Pass` (`Opt-In Confirmed`), while `Country / market restrictions` is `Blocked` with `"Germany market rule: Quarterly educational/marketing email cadence cap reached..."` and `Approve Recommendation` is disabled. |
| **Expected result** | • Each market violation displays `Compliance Blocked` status, `Approval Blocked` guardrail badge, `Country / market restrictions: Blocked` with exact market-specific rationale, and `Outreach Approval Disabled by Compliance Guardrails`.<br>• Even when consent is `Opt-In Confirmed` (`HCP-ES-3056`, `HCP-DE-6412`), country rules independently block approval.<br>• `Approve Recommendation` cannot be clicked or bypassed by `Medical Affairs Reviewer` or any other role. |
| **Negative assertions** | • Country-restricted outreach proposals must **never** have an enabled `Approve Recommendation` button.<br>• Confirmed opt-in consent must **never** override a country-specific market restriction.<br>• No outbound communication is triggered. |
| **Evidence** | • Exact text assertions on Spain, Switzerland, and Germany market rule explanations inside `Consent & Compliance Guardrails`, `Pass` vs `Blocked` distinction on `COORD-2026-504`/`509`, and `toBeDisabled()` on `Approve Recommendation`. |

---

### E2E-12: Record Audit Trail

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-12` |
| **Scenario name** | Record Audit Trail — End-to-End Append-Only Traceability Across Modules |
| **Objective** | Validate that representative user and system actions across both Medical Inquiries and Engagement Coordination (inquiry submission, AI processing, draft edit, approval, rejection, escalation, and coordination decisions) are appended sequentially to the Audit Trail with Event ID, sequence number, actor/role, action, timestamp, status transition, and associated record links (`MI-`, `HCP-`, `COORD-`), and that later actions never silently overwrite earlier entries. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in an **independent fresh browser context** (`64` seeded audit events: `40` Medical Inquiry `AUD-0001`–`AUD-0040` + `24` Engagement Coordination `AUD-0041`–`AUD-0064`; `NEXT_ID_START = 419`). Active role is `Medical Affairs Reviewer`. **Context Isolation Note**: Action 1 creates `MI-2026-0419` (like `E2E-01`, `E2E-02`, and `E2E-04`), so `E2E-12` **must** execute in its own independent fresh browser context. |
| **User role** | `Medical Affairs Reviewer` (and `Field / Commercial User` for optional Medical Affairs review request verification) |
| **Test data** | Representative end-to-end session actions with **verified exact audit event generation** (validated directly against `createSubmissionAuditEntry`, `createProcessingAuditEntries`, `applyDraftEdit`, `applyApproveDecision`, `applyRejectDecision`, `applyEscalateDecision`, `createEvidenceInspectionAuditEntry`, and `applyCoordinationDecision`):<br>1. **Submit + AI Process `MI-2026-0419`** (`Dr. Claire Beaumont`, `France`, `Cardiovex`, `Dosage clarification`):<br>&nbsp;&nbsp;• `handleAddInquiry` -> `+1`: `AUD-0065` (`Inquiry submitted`, `— -> New`)<br>&nbsp;&nbsp;• `runSimulatedPipeline("initial")` -> `+4`: `AUD-0066` (`AI classification completed`), `AUD-0067` (`Content retrieved and validated`), `AUD-0068` (`Workflow routing decision`, `New -> AI Draft Ready`), `AUD-0069` (`Reviewer assigned`)<br>2. **Edit + Approve `MI-2026-0416`**:<br>&nbsp;&nbsp;• `handleSaveDraftEdit` -> `+1`: `AUD-0070` (`Draft edited`, `AI Draft Ready -> AI Draft Ready`)<br>&nbsp;&nbsp;• `handleApproveInquiry` -> `+1`: `AUD-0071` (`Response approved`, `AI Draft Ready -> Approved – Ready for Release`)<br>3. **Reject `MI-2026-0414`** (`Dr. Hannah Sato`) with reason `"Needs pharmacy temperature log confirmation."`:<br>&nbsp;&nbsp;• `handleRejectInquiry` -> `+1`: `AUD-0072` (`Draft rejected`, `AI Draft Ready -> Draft Rejected`)<br>4. **Escalate `MI-2026-0417`** (`Dr. Amara Okafor`) to `Senior Medical Affairs Lead` with reason `"Combined CYP3A4 + Stage 3 CKD specialist review."`:<br>&nbsp;&nbsp;• `handleEscalateInquiry` -> `+1`: `AUD-0073` (`Inquiry escalated`, `Pending Medical Review -> Escalated`)<br>5. **Open + Approve `COORD-2026-507`** (`Dr. Nadia Kowalski`, `Guardrails Passed`) with reason `"CASL consent confirmed post-MI-2026-0412."`:<br>&nbsp;&nbsp;• `handleSelectCoordination` -> `+1`: `AUD-0074` (`Supporting evidence inspected`, `Pending Decision -> Pending Decision`)<br>&nbsp;&nbsp;• `handleSubmitCoordinationDecision("Approved")` -> `+1`: `AUD-0075` (`Recommendation approved`, `Pending Decision -> Approved`)<br>6. **Open + Defer + Reject `COORD-2026-503`** (`Dr. Claire Beaumont`, testing non-overwriting history on the same record):<br>&nbsp;&nbsp;• `handleSelectCoordination` -> `+1`: `AUD-0076` (`Supporting evidence inspected`, `Conflict Flagged -> Conflict Flagged`)<br>&nbsp;&nbsp;• `handleSubmitCoordinationDecision("Deferred")` -> `+1`: `AUD-0077` (`Recommendation deferred`, `Conflict Flagged -> Deferred`)<br>&nbsp;&nbsp;• `handleSubmitCoordinationDecision("Rejected")` -> `+1`: `AUD-0078` (`Recommendation rejected`, `Deferred -> Rejected`)<br>• **Verified Pre-Navigation Total (Actions 1–6)**: `64 + 14 = 78` events (`AUD-0065` through `AUD-0078`).<br>• **Step 12 Cross-Link Navigation Side Effect**: Clicking `COORD-2026-503` inside the Audit Trail calls `handleSelectCoordinationById` -> `handleSelectCoordination`, appending `+1` additional `Supporting evidence inspected` event (`AUD-0079`, bringing total to `79`). Clicking `MI-2026-0416` or `HCP-FR-2194` does not append an audit event. |
| **Steps** | 1. Open `Audit Trail` first to record baseline total (`64 Total Events`, top Event ID `AUD-0064`).<br>2. Perform Action 1 (submit `MI-2026-0419` and wait for AI pipeline completion -> `+5` events: `AUD-0065`–`AUD-0069`).<br>3. Perform Action 2 (Review Queue -> `MI-2026-0416` -> edit draft, click `Save Draft Edit`, then click `Approve Draft (Ready for Release)` -> `+2` events: `AUD-0070`–`AUD-0071`).<br>4. Perform Action 3 (Review Queue -> `MI-2026-0414` -> `Reject` tab -> enter reason -> `Reject Draft` -> `+1` event: `AUD-0072`).<br>5. Perform Action 4 (Review Queue -> `MI-2026-0417` -> `Escalate` tab -> enter reason -> `Escalate Inquiry` -> `+1` event: `AUD-0073`).<br>6. Perform Action 5 (Engagement Coordination -> open `COORD-2026-507` -> enter reason -> `Approve Recommendation` -> `+2` events: `AUD-0074`–`AUD-0075`).<br>7. Perform Action 6 (Engagement Coordination -> open `COORD-2026-503` -> `Defer Recommendation` with reason -> then `Reject Recommendation` with reason -> `+3` events: `AUD-0076`–`AUD-0078`).<br>8. Navigate to `Audit Trail` in the Sidebar.<br>9. Verify total event count equals exactly `78 Total Events` (`64 + 14`), Event IDs are strictly monotonic (`AUD-0065` through `AUD-0078`, sequence `#65` through `#78`), and every new row displays Event badge, Actor & Role, Timestamp (`YYYY-MM-DD HH:mm:ss`), Status Transition, associated `HCP-`/`MI-`/`COORD-` links, and decision rationale.<br>10. Filter `#audit-inquiry-filter` to `COORD-2026-503` and verify **both** `AUD-0077` (`Recommendation deferred`) and `AUD-0078` (`Recommendation rejected`) appear as distinct rows (the later rejection did NOT overwrite the earlier deferral).<br>11. Switch `#audit-sort-order` to `Oldest First (Chronological)` and verify `AUD-0001` (`#1`) is still intact and unmodified.<br>12. Click a `MI-2026-0416` link, an `HCP-FR-2194` link, and a `COORD-2026-503` link from the Audit Trail to verify cross-module navigation (noting that opening `COORD-2026-503` appends `AUD-0079` `Supporting evidence inspected`, raising total to `79`). |
| **Expected result** | • Every performed action creates its exact verified, sequentially numbered, append-only audit entry (`AUD-0065`–`AUD-0078` prior to Step 12 cross-link inspection; `AUD-0079` upon opening `COORD-2026-503` in Step 12) with Actor & Role, Timestamp, Status Transition, and linked record IDs.<br>• Multiple sequential actions on `COORD-2026-503` (`AUD-0076` Inspect -> `AUD-0077` Defer -> `AUD-0078` Reject) and `MI-2026-0416` (`AUD-0070` Draft edited -> `AUD-0071` Response approved) preserve every prior event verbatim.<br>• Baseline seeded entries (`AUD-0001`–`AUD-0064`) remain intact.<br>• Clicking `MI-`, `HCP-`, and `COORD-` links navigates directly to the corresponding Inquiry Drawer, HCP 360° Profile, or Coordination Detail view.<br>• Governance banner honestly discloses `(Prototype / Session Data)` and reset-on-reload behavior. |
| **Negative assertions** | • Later actions on the same inquiry or coordination record must **never** delete, mutate, or overwrite earlier audit entries.<br>• Sequence numbers must **never** decrease, duplicate, or reset within a session.<br>• No edit or delete controls may exist on any Audit Trail row. |
| **Evidence** | • Verified exact event count delta (`64 -> 78` after Actions 1–6; `79` after Step 12 `COORD-2026-503` link click), monotonic sequence verification (`#1..#78`), row assertions for all 14 generated events (`AUD-0065`–`AUD-0078`), dual-row preservation check on `COORD-2026-503` (`Deferred` + `Rejected`), and clickable link navigation assertions. |

---

## 4. Additional Supporting E2E Test Scenarios (`E2E-S01` – `E2E-S09`)

These supporting scenarios validate navigation, search/filtering, remaining RBAC boundaries, secondary workflow actions, responsive design, content library visibility, and cross-module regression safety. They complement — and do **not** substitute for — `E2E-01` through `E2E-12`.

---

### E2E-S01: Primary Navigation Across All 7 Workspace Sections & Notifications

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S01` |
| **Scenario name** | Primary Navigation Across All 7 Workspace Sections, Quick-Launch Cards & Notifications |
| **Objective** | Validate that all 7 workspace modules in the Sidebar, the 3 Dashboard capability quick-launch cards, and the Header Notifications popover navigate cleanly with accurate contextual headers and zero dead links or `"Soon"` placeholders. |
| **Priority** | `P1` |
| **Preconditions** | Application loaded at `/` at Desktop viewport (`1440×900`). |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | Seeded navigation counts (`Medical Inquiries: 8`, `Review Queue: 5`, `Content Library: 23`, `HCP Directory: 10`, `Engagement Coordination: 9`, `Audit Trail: 64`) and `3` seeded notifications (`MI-2026-0418`, `MI-2026-0416`, `Audit Trail`). |
| **Steps** | 1. On `Dashboard`, verify `aria-current="page"` on `Dashboard` nav button and verify `"DEMO · SYNTHETIC DATA"` badge in Header.<br>2. Click each of the remaining 6 Sidebar items in order: `Medical Inquiries`, `Review Queue`, `Content Library`, `HCP Directory`, `Engagement Coordination`, `Audit Trail`.<br>3. On each view, verify Header `<h1>` matches `VIEW_HEADER_META` title (`Medical Inquiries`, `Medical Affairs Review Queue`, `Approved Content Library`, `HCP 360° Directory`, `Engagement Coordination`, `Compliance Audit Trail`) and `aria-current="page"` updates.<br>4. Return to `Dashboard` and click each of the 3 `Connected MedConnect AI platform capabilities` quick-launch cards (`1. Medical Affairs Review Queue`, `2. HCP 360° Unified Profiles`, `3. Engagement Coordination`), verifying each opens the right view.<br>5. Open the Header `Notifications (2 unread)` popover, click the `MI-2026-0418` notification, verify `InquiryDetailDrawer` opens for `MI-2026-0418` and unread count decrements to `1`, close drawer, reopen Notifications, click `Mark all read`, and verify unread dot disappears.<br>6. Click the `Audit trail synchronized` notification and verify navigation to `Audit Trail`. |
| **Expected result** | • All 7 modules render without JS console errors or hydration warnings.<br>• Sidebar live counts match seeded data.<br>• Notifications navigate directly to target inquiries or `Audit Trail` and update read state. |
| **Negative assertions** | • Zero `"Soon"`, `"Coming soon"`, or dead `Settings` placeholder items may exist anywhere in the Sidebar.<br>• Zero uncaught `pageerror` or `console.error` events during navigation. |
| **Evidence** | • `h1` text assertions per view, `aria-current="page"` assertions, unread notification badge transition (`2 -> 1 -> 0`), and clean console/pageerror log. |

---

### E2E-S02: Search, Multi-Facet Filtering, Empty States & View-Switch Filter Reset

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S02` |
| **Scenario name** | Search, Multi-Facet Filtering, Empty States & View-Switch Filter Reset |
| **Objective** | Validate global header search, view-specific filters (Status, Priority, Country, Product, Channel, Module, Event, Actor), empty-state recovery (`Reset` / `Clear all filters`), and that switching top-level views resets stale inquiry filters so hidden filters never leak across views. |
| **Priority** | `P1` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`8` seeded inquiries, `23` content documents, `10` HCPs, `10` coordination items, `64` audit entries). |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | Seeded inquiries (`8`), content docs (`23`), HCPs (`10`), coordination items (`10`), audit entries (`64`), plus non-matching query `"ZZZZ-NO-MATCH"`. |
| **Steps** | 1. On `Dashboard`, type `"Lindholm"` in header `role="searchbox"` -> verify `Showing 1 of 8` (`MI-2026-0418`). Clear via `Clear search` button.<br>2. Type `"ZZZZ-NO-MATCH"` -> verify `"No matching inquiries found"` empty state appears; click `Clear all filters` -> verify `Showing 8 of 8`.<br>3. Navigate to `Medical Inquiries`, filter `#country-filter` = `Germany` and `#product-filter` = `Cardiovex` -> verify `Showing 1 of 8` (`MI-2026-0418`).<br>4. Click `Dashboard` in Sidebar -> verify `Recent Medical Inquiries` shows `Showing 8 of 8` (Country/Product filters did NOT leak invisibly to Dashboard).<br>5. Navigate to `Content Library`, filter `#content-product-filter` = `Cardiovex`, `#content-country-filter` = `Germany`, `#content-status-filter` = `Expired` -> verify `Showing 1 of 23` (`DOC-CVX-DE-107`). Click `Reset`.<br>6. Navigate to `Engagement Coordination`, filter `#coord-country-filter` = `Germany` and `#coord-channel-filter` = `Marketing automation` -> verify `Showing 2 of 10` (`COORD-2026-501`, `COORD-2026-509`). Click `Reset`.<br>7. Navigate to `Audit Trail`, filter `#audit-domain-filter` = `Engagement Coordination` and `#audit-hcp-filter` = `HCP-DE-8821` -> verify filtered rows belong exclusively to `HCP-DE-8821` and `Engagement Coordination`. Click `Reset`. |
| **Expected result** | • Every search and filter combination produces exact deterministic result counts and matching rows.<br>• Empty states display clear recovery CTAs that restore full lists.<br>• Switching views clears inquiry search and Country/Product filters cleanly. |
| **Negative assertions** | • Stale Country/Product filters from `Medical Inquiries` must **never** remain active silently on `Dashboard`.<br>• Note selector guardrail: in `Medical Inquiries` empty state, do not rely on bare `#product-filter` or `#country-filter` without scoping to the toolbar (see Section 6.5 defect note on duplicate IDs in `InquiryTable.tsx`). |
| **Evidence** | • Exact `"Showing X of Y"` counter assertions across all tested views and empty-state recovery verification. |

---

### E2E-S03: Compliance Auditor Strictly Read-Only Access

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S03` |
| **Scenario name** | Compliance Auditor Strictly Read-Only Access Across All Modules |
| **Objective** | Validate that the `Compliance Auditor` role has full inspection visibility across all 7 modules while every mutation action (submitting inquiries, running AI triage/re-processing, editing/approving/rejecting/escalating/releasing drafts, proposing outreach, and recording coordination decisions) is strictly blocked. |
| **Priority** | `P0` |
| **Preconditions** | Application loaded at `/` in a fresh browser context. Default active role starts as `Medical Affairs Reviewer` and is switched to `Compliance Auditor` in Step 1. |
| **User role** | `Compliance Auditor` (`Read-Only Audit`) |
| **Test data** | Seeded `MI-2026-0413` (`New`), `MI-2026-0416` (`AI Draft Ready`), `COORD-2026-507` (`Pending Decision`, guardrails passed), and `Audit Trail`. |
| **Steps** | 1. Switch role in Header to `Compliance Auditor`.<br>2. On `Dashboard` and `Medical Inquiries`, verify `New Inquiry` button is disabled (`title="Read-only role cannot submit inquiries"`).<br>3. Open seeded unprocessed `MI-2026-0413` in `InquiryDetailDrawer` and verify `Run Simulated AI Triage` button is NOT rendered; badge `"Triage restricted to authorized reviewers"` appears instead.<br>4. Open `MI-2026-0416` in `InquiryDetailDrawer` and verify `Re-process Inquiry` button is NOT rendered (`"Re-processing restricted to authorized reviewers"`).<br>5. Click `Open in Review Workspace` on `MI-2026-0416`: verify draft is read-only (no textarea), `"Decision Controls Restricted for Compliance Auditor"` banner shows `"Compliance Auditors have read-only audit access..."`, and `Approve Draft (Ready for Release)`, `Reject Draft`, and `Escalate Inquiry` buttons are all disabled.<br>6. Navigate to `Engagement Coordination`: verify `Propose Outreach Action` button is NOT rendered and `"Read-only for Compliance Auditor"` badge appears.<br>7. Open `COORD-2026-507` (`Dr. Nadia Kowalski`, guardrails passed): verify `"Role Restriction Active (Compliance Auditor)"` banner appears, `#coordination-decision-reason` is disabled, and all 4 decision buttons (`Approve Recommendation`, `Request Medical Affairs Review`, `Defer Recommendation`, `Reject Recommendation`) are disabled.<br>8. Navigate to `Audit Trail` and `Content Library` and verify full read/filter inspection works cleanly. |
| **Expected result** | • Every read/inspect view and filter works for `Compliance Auditor`.<br>• Every write/submit/triage/review/coordination control is disabled or hidden with clear read-only explanation.<br>• Zero inquiries, proposals, or decisions can be mutated. |
| **Negative assertions** | • `Compliance Auditor` must **never** be able to open `NewInquiryModal`, open `ProposeOutreachModal`, trigger AI triage, edit drafts, or submit any review or coordination decision.<br>• `Audit Trail` may record read-only `Supporting evidence inspected` events when opening coordination details, but must **never** record any submission, edit, approval, rejection, deferral, or escalation by `Compliance Auditor`. |
| **Evidence** | • `toBeDisabled()` / `not.toBeVisible()` assertions across all mutation controls in Dashboard, Drawer, Review Detail, and Coordination Detail. |

---

### E2E-S04: Field / Commercial User Role Restrictions

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S04` |
| **Scenario name** | Field / Commercial User Role Boundaries (Propose & Request MA Review Only) |
| **Objective** | Validate that `Field / Commercial User` can submit inquiries, inspect queues, propose outreach actions, and request Medical Affairs review in Engagement Coordination, while being strictly prevented from editing/approving/rejecting/escalating/releasing medical inquiry responses or finalizing Approve/Reject/Defer coordination decisions. |
| **Priority** | `P1` |
| **Preconditions** | Application loaded at `/` in an **independent fresh browser context** (`NEXT_COORDINATION_ID_START = 511`). **Context Isolation Note**: `E2E-S04` creates the first in-session outreach proposal (`COORD-2026-511`), just like `E2E-10` and `E2E-S06`; it **must** run in its own fresh browser context so `COORD-2026-511` is deterministic and isolated. |
| **User role** | `Field / Commercial User` (`Inspect & Propose Only`) |
| **Test data** | • `MI-2026-0416` (`AI Draft Ready`)<br>• `COORD-2026-507` (`Dr. Nadia Kowalski`, guardrails passed)<br>• `COORD-2026-501` (`Dr. Henrik Lindholm`, active safety hold)<br>• New outreach proposal for `Dr. Nadia Kowalski (HCP-CA-6105)`, `Neuroclir`, `Web portal`, `Non-promotional (Medical / Operational)`. |
| **Steps** | 1. Switch role in Header to `Field / Commercial User`.<br>2. Verify `New Inquiry` button is enabled on `Dashboard`.<br>3. Navigate to `Review Queue` -> open `MI-2026-0416`: verify `"Decision Controls Restricted for Field / Commercial User"` displays the accurate Field / Commercial User notice (NOT the Compliance Auditor text!), draft is read-only, and `Approve`, `Reject`, and `Escalate` buttons are all disabled.<br>4. Navigate to `Engagement Coordination`: verify `Propose Outreach Action` button IS visible and enabled.<br>5. Open `COORD-2026-507`: verify `"Role Restriction Active (Field / Commercial User)"` banner appears; verify `Approve Recommendation`, `Defer Recommendation`, and `Reject Recommendation` are all **disabled**, while `Request Medical Affairs Review` is **enabled**.<br>6. Open `COORD-2026-501` (`Dr. Henrik Lindholm`, safety hold), enter rationale `"Escalating promotional plan to Medical Affairs due to MI-2026-0418 safety review."` in `#coordination-decision-reason`, and click `Request Medical Affairs Review`.<br>7. Verify status updates to `Medical Affairs Review Requested`, decision history records `Field / Commercial User (Simulated)`, and `Audit Trail` appends `Medical Affairs review requested`.<br>8. Return to `Engagement Coordination`, click `Propose Outreach Action`, submit a valid proposal for `HCP-CA-6105`, and verify `COORD-2026-511` is created and evaluated. |
| **Expected result** | • `Field / Commercial User` can propose outreach and request Medical Affairs review.<br>• `Field / Commercial User` cannot edit/decide medical inquiries or Approve/Reject/Defer coordination recommendations.<br>• Role restriction copy accurately reflects `Field / Commercial User` (regression check for Milestone 6 fix). |
| **Negative assertions** | • `ReviewDetailView` must **never** display `"Compliance Auditors have read-only audit access"` when active role is `Field / Commercial User`.<br>• `Approve Recommendation`, `Defer Recommendation`, and `Reject Recommendation` must **never** be enabled for `Field / Commercial User`. |
| **Evidence** | • Exact restriction banner text assertion, `toBeDisabled()` vs `toBeEnabled()` checks on the 4 coordination buttons, and `COORD-2026-501` status transition assertion. |

---

### E2E-S05: Medical Inquiry Reject, Manual Escalate & Separate Controlled Release

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S05` |
| **Scenario name** | Medical Inquiry Reject, Manual Escalate & Separate Controlled Release Actions |
| **Objective** | Validate mandatory-reason enforcement and complete state transitions for rejecting a draft (`Draft Rejected`), manually escalating an inquiry (`Escalated`), and executing the separate `Record Controlled Release & Close (Simulated)` step (`Approved – Ready for Release` -> `Resolved`). |
| **Priority** | `P1` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`8` seeded inquiries). Active role is `Medical Affairs Reviewer`. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | • `MI-2026-0414` (`AI Draft Ready`, `Dr. Hannah Sato`) for **Reject** flow<br>• `MI-2026-0417` (`Pending Medical Review`, `Dr. Amara Okafor`) for **Manual Escalate** flow<br>• `MI-2026-0416` (`AI Draft Ready`, `Dr. Claire Beaumont`) for **Approve -> Separate Controlled Release** flow |
| **Steps** | 1. **Reject Flow (`MI-2026-0414`)**: Open in Review Workspace -> select `Reject` tab -> click `Reject Draft` with empty `#reject-reason` -> verify `role="alert"` error `"A rejection reason is required before rejecting this inquiry."` -> enter `"Requires confirmation of clinic temperature excursion duration."` -> click `Reject Draft`.<br>2. Verify status becomes `Draft Rejected`, draft badge becomes `Rejected`, and switching back to `Approve` tab shows `Approve Draft (Ready for Release)` disabled (`"Rejected drafts cannot be approved directly."`).<br>3. **Escalate Flow (`MI-2026-0417`)**: Open in Review Workspace -> select `Escalate` tab -> click `Escalate Inquiry` with empty `#escalate-reason` -> verify error -> select `custom` in `#escalate-team`, enter `"UK Renal & Interaction Board"` in `#custom-escalate-team`, enter `"Combined CYP3A4 + Stage 3 CKD dose guidance requires specialist board review."` -> click `Escalate Inquiry`.<br>4. Verify status becomes `Escalated`, assigned team includes `UK Renal & Interaction Board (United Kingdom)`, and Approve remains disabled.<br>5. **Controlled Release Flow (`MI-2026-0416`)**: Open in Review Workspace -> approve draft (`Approved – Ready for Release`) -> verify `Separate Controlled Release & Closure Step (Simulated)` form appears -> enter `"Logged simulated controlled dispatch via FR Medical Information."` in `#release-comments` -> click `Record Controlled Release & Close (Simulated)`.<br>6. Verify status becomes `Resolved`, `Case Audit History` appends `Final release authorization`, `MI-2026-0416` leaves the active Review Queue, and Dashboard `Resolved Today` KPI increments from `24` to `25`. |
| **Expected result** | • Empty rejection/escalation reasons fail inline validation with `role="alert"` and leave status unchanged.<br>• Rejected drafts remain open (`Draft Rejected`) and cannot be approved.<br>• Manual escalation sets `Escalated`, records responsible team, and locks AI re-processing.<br>• Separate Controlled Release is the only pathway that moves an approved inquiry to `Resolved`. |
| **Negative assertions** | • Rejecting or escalating must **never** succeed without a non-empty reason.<br>• `Draft Rejected` inquiries must **never** transition directly to `Approved – Ready for Release` or `Resolved`.<br>• Controlled Release must **never** trigger external network/email calls. |
| **Evidence** | • Inline error alert assertions, status transition badges (`Draft Rejected`, `Escalated`, `Resolved`), `Audit Trail` event checks (`Draft rejected`, `Inquiry escalated`, `Final release authorization`), and KPI increment (`24 -> 25`). |

---

### E2E-S06: Engagement Coordination Reject, Defer, Request Medical Affairs Review & Propose Outreach

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S06` |
| **Scenario name** | Engagement Coordination Reject, Defer, Request Medical Affairs Review & Propose Outreach |
| **Objective** | Validate mandatory decision-reason validation and all non-approval human actions in Engagement Coordination (`Reject Recommendation`, `Defer Recommendation`, `Request Medical Affairs Review`), plus `Propose Outreach Action` modal validation and real-time conflict/guardrail evaluation. |
| **Priority** | `P1` |
| **Preconditions** | Application loaded at `/` in an **independent fresh browser context** (`NEXT_COORDINATION_ID_START = 511`). Active role is `Medical Affairs Reviewer`. **Context Isolation Note**: `E2E-S06` creates the first in-session outreach proposal (`COORD-2026-511`), like `E2E-10` and `E2E-S04`, and **must** execute in its own fresh browser context. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | • `COORD-2026-503` (`Conflict Flagged`, `Dr. Claire Beaumont`) for **Defer** and empty-reason validation<br>• `COORD-2026-502` (`Compliance Blocked`, `Dr. Amara Okafor`) for **Reject** (confirming compliant alternatives work even when Approve is blocked)<br>• `COORD-2026-504` (`Compliance Blocked`, `Dr. Mateo Alvarez`) for **Request Medical Affairs Review**<br>• New Proposal modal test: `Dr. Hannah Sato (HCP-US-7742)`, `Neuroclir`, `Contact centre`, `Non-promotional (Medical / Operational)`, summary `"Follow up on Neuroclir storage stability query."` |
| **Steps** | 1. Open `COORD-2026-503` -> click `Defer Recommendation` with empty `#coordination-decision-reason` -> verify `role="alert"` error `"Please enter a clear decision reason or comment before submitting."`<br>2. Enter `"Deferring promotional email until after field visit on 2026-12-08."` and click `Defer Recommendation` -> verify status becomes `Deferred`, `Defer Recommendation` becomes disabled (`already deferred`), and decision appears in `Recorded Coordination Decisions`.<br>3. Open `COORD-2026-502` (where `Approve Recommendation` is blocked by UK opt-out) -> enter `"Rejected due to confirmed promotional opt-out."` -> click `Reject Recommendation` -> verify status becomes `Rejected` and `Audit Trail` records `Recommendation rejected`.<br>4. Open `COORD-2026-504` (Spain) -> enter `"Routing to Spain Pulmonology Medical Affairs per ES-MEDAFFAIRS-ONLY."` -> click `Request Medical Affairs Review` -> verify status becomes `Medical Affairs Review Requested`.<br>5. Return to `Engagement Coordination` -> click `Propose Outreach Action` -> click `Evaluate & Submit Proposal` with empty `#propose-summary-textarea` -> verify `role="alert"` validation error -> enter valid non-promotional summary for `HCP-US-7742` -> click `Evaluate & Submit Proposal`.<br>6. Verify `COORD-2026-511` opens with `Guardrails Passed` and recommended action `Follow up on an existing interaction` (proving non-promotional follow-ups are NOT blindly blocked by `Limited Consent`). |
| **Expected result** | • All 3 non-approval decisions work cleanly with mandatory rationale and update both `Recorded Coordination Decisions` and `HCP 360° Profile -> Recent Outreach Decisions`.<br>• `Propose Outreach Action` validates required fields and runs deterministic conflict/guardrail rules immediately on submission.<br>• Non-promotional follow-up on limited consent (`HCP-US-7742`) passes guardrails. |
| **Negative assertions** | • Decisions with empty or whitespace-only rationale must **never** be accepted.<br>• Submitting a proposal must **never** send external messages or bypass consent/country guardrails. |
| **Evidence** | • Status badge updates (`Deferred`, `Rejected`, `Medical Affairs Review Requested`), `role="alert"` validation checks, `COORD-2026-511` guardrail badge (`Guardrails Passed`), and HCP 360° decision sync check. |

---

### E2E-S07: Automated Responsive Layout & Structural Usability Across Desktop, Tablet & Mobile

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S07` |
| **Scenario name** | Automated Responsive Layout & Structural Usability Across Desktop, Tablet & Mobile |
| **Objective** | Validate **automated, deterministic** layout and interactive usability properties — breakpoint navigation behavior, modal/drawer viewport fit, contained table horizontal scrolling, and absence of unintended page-level horizontal overflow — across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) viewports. *(Subjective visual polish, typography aesthetics, contrast, and the 4 known `1440px` visual polish items are tracked separately in Layer 3 Manual Visual Verification — Section 8.)* |
| **Priority** | `P1` |
| **Preconditions** | Application loaded at `/` in clean, independent browser contexts configured per target viewport. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | Seeded Dashboard, Medical Inquiries, HCP 360° Profile (`HCP-FR-2194`), Review Detail (`MI-2026-0416`), Engagement Coordination, Audit Trail, and `New Inquiry` modal. |
| **Steps** | 1. **Desktop (`1440×900`)**: Verify persistent left Sidebar (`aside`) is visible, mobile menu button (`Open navigation menu`) is hidden, KPI cards render in 4 columns, and `document.documentElement.scrollWidth <= window.innerWidth + 1` across all 7 views.<br>2. **Tablet (`768×1024`)**: Verify persistent desktop sidebar is hidden, `Open navigation menu` button is visible, clicking it opens slide-over `role="dialog" aria-label="Navigation menu"`, pressing `Escape` closes it, reopening and clicking `Engagement Coordination` switches view and auto-closes drawer, and `scrollWidth <= innerWidth + 1`.<br>3. **Mobile (`390×844`)**: Verify `Open navigation menu` works, Header role switcher opens menu within viewport bounds, `New Inquiry` modal renders within viewport height with reachable `Submit Inquiry` button, `InquiryDetailDrawer` opens cleanly with reachable `Close` button, wide tables scroll inside their `.overflow-x-auto` containers without overflowing `document.documentElement.scrollWidth`, and `ReviewDetailView` / `CoordinationDetailView` action buttons remain clickable and unobstructed. |
| **Expected result** | • Zero page-level horizontal overflow (`document.documentElement.scrollWidth <= window.innerWidth + 1`) on all 3 viewports across all 7 views.<br>• Mobile/tablet slide-over sidebar opens, navigates, and closes cleanly via backdrop, close button, and `Escape`.<br>• Modals, drawers, role switcher, and notifications stay within viewport bounds with reachable primary actions. |
| **Negative assertions** | • Page root (`html`/`body`) must **never** exhibit horizontal scroll overflow at `1440px`, `768px`, or `390px`.<br>• Modals and popovers must **never** clip submit/close buttons off-screen.<br>• Automated responsive assertions in `E2E-S07` must not be conflated with subjective manual visual sign-off (which belongs strictly to Layer 3). |
| **Evidence** | • Automated `scrollWidth <= innerWidth + 1` assertions across all 3 viewports, programmatic visibility/bounding-box assertions on primary CTAs and drawers, and failure screenshots/traces on error. |

---

### E2E-S08: Regression Checks for Seeded Medical Inquiry & HCP 360° Cross-Module Workflows

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S08` |
| **Scenario name** | Regression Checks — Seeded `MI-2026-0413` Triage & Bidirectional Cross-Module Links |
| **Objective** | Validate regression-critical cross-module journeys: triggering simulated AI triage on the seeded unprocessed `New` inquiry (`MI-2026-0413`), verifying contextual `Back to ...` return navigation across Dashboard / Review Workspace / Coordination Details / HCP 360° Profile, and confirming synchronized state across views. |
| **Priority** | `P1` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`8` seeded inquiries, including unprocessed `New` inquiry `MI-2026-0413`). Active role is `Medical Affairs Reviewer`. |
| **User role** | `Medical Affairs Reviewer` |
| **Test data** | • Seeded unprocessed inquiry `MI-2026-0413` (`Dr. Lukas Vermeulen`, `HCP-NL-1920`, `Netherlands`, `Renalix`, `New`, fluctuating eGFR 30–45)<br>• Cross-link path: `Dashboard -> MI-2026-0416 Drawer -> View HCP 360° Profile -> Review & Decide COORD-2026-503 -> Open HCP 360° Profile -> Back to Coordination Details` |
| **Steps** | 1. On `Dashboard`, open `MI-2026-0413` (`New`). Verify `"Automated Intake Processing Pending (Seeded Record)"` and `Run Simulated AI Triage` button.<br>2. Click `Run Simulated AI Triage` and wait for pipeline completion (`~900ms`).<br>3. Verify `MI-2026-0413` updates to `Pending Medical Review`, validates `DOC-RNX-NL-401` with `Scope limitation triggered`, excludes `DOC-RNX-NL-388` (Expired) and `DOC-RNX-DE-405` (Germany/Switzerland), halts automated drafting, and increments `Review Queue` sidebar badge from `5` to `6`.<br>4. Close drawer, open `MI-2026-0416` drawer, click `View HCP 360° Profile` -> verify `HCP 360° Profile — Dr. Claire Beaumont` opens with contextual button `Back to Dashboard` and `View All HCPs`.<br>5. Inside `Dr. Claire Beaumont`'s profile, scroll to `Engagement Coordination & Outreach Governance` and click `Review & Decide` on `COORD-2026-503` -> verify `Coordination Details — COORD-2026-503` opens.<br>6. Inside `COORD-2026-503`, click the `HCP-FR-2194` badge button -> verify `HCP 360° Profile` opens with contextual button `Back to Coordination Details`; click it and verify return to `COORD-2026-503`.<br>7. Inside `COORD-2026-503`, click the supporting reference button `MI-2026-0416` -> verify `InquiryDetailDrawer` opens directly for `MI-2026-0416`. |
| **Expected result** | • `MI-2026-0413` transitions cleanly from `New` to `Pending Medical Review` and enters the Review Queue.<br>• All cross-module links (`Inquiry -> HCP`, `HCP -> Coordination`, `Coordination -> HCP`, `Coordination -> Inquiry`) resolve accurately using shared IDs without breaking return context. |
| **Negative assertions** | • `MI-2026-0413` must **never** generate an AI draft because `DOC-RNX-NL-401` triggers its `fluctuat` scope limitation.<br>• Contextual Back buttons must **never** drop the user on an empty or wrong detail record. |
| **Evidence** | • Status assertion on `MI-2026-0413` (`Pending Medical Review`), `Review Queue` badge count (`5 -> 6`), contextual header `<h1>` titles, and Back button label assertions. |

---

### E2E-S09: Read-Only Approved Content Library Verification

| Field | Specification |
| :--- | :--- |
| **Scenario ID** | `E2E-S09` |
| **Scenario name** | Read-Only Approved Content Library Verification & Exclusion Visibility |
| **Objective** | Validate that the `Content Library` displays all `23` synthetic documents across the `4` fictional products and `8` markets, accurately categorizes `Active & Eligible` vs. `Excluded` documents against `2026-12-05`, surfaces scope limitations, and provides zero editing/mutation controls. |
| **Priority** | `P2` |
| **Preconditions** | Application loaded at `/` in a fresh browser context (`23` seeded synthetic documents in `APPROVED_CONTENT_LIBRARY`, evaluated against `2026-12-05`). |
| **User role** | `Medical Affairs Reviewer` (and `Compliance Auditor`) |
| **Test data** | `APPROVED_CONTENT_LIBRARY` (`23` synthetic documents: `15` Active & Eligible, `3` Pending Approval/Draft [`DOC-CVX-DE-121`, `DOC-PLV-ES-205`, `DOC-RNX-NL-420`], `5` Expired/Scheduled [`DOC-CVX-FR-089`, `DOC-CVX-UK-094`, `DOC-CVX-DE-107`, `DOC-RNX-NL-388`, `DOC-PLV-DE-215`]). |
| **Steps** | 1. Navigate to `Content Library` in the Sidebar.<br>2. Verify governance banner displays `"Read-Only Synthetic Approved Content Library · Validation Date 2026-12-05"` and `"Read-Only Demo Reference"` badge.<br>3. Verify summary cards show `Total Synthetic Documents: 23`, `Active Approved & Current: 15`, `Pending Approval / Draft: 3`, and `Expired / Scheduled (Excluded): 5`.<br>4. Click the `Active Approved & Current` card (`aria-pressed="true"`) -> verify `Showing 15 of 23` and every visible card has badge `Active & Eligible`.<br>5. Click the `Expired / Scheduled (Excluded)` card -> verify `Showing 8 of 23` (all `Excluded` bucket docs: Expired + Pending Approval + Draft + Future-Effective) and confirm `DOC-PLV-DE-215` displays `"Future-effective (2027-04-01) — ineligible prior to effective date (ref 2026-12-05)."`<br>6. Search `"HORIZON-RESP"` -> verify `DOC-PLV-ES-201` (`Active & Eligible` with `Scope Limitation:` callout) and `DOC-PLV-ES-205` (`Excluded`, `Pending Approval`). |
| **Expected result** | • All 23 synthetic documents render with exact product, market, version, date window, category badges, and eligibility rationale.<br>• Quick-filter summary cards toggle `aria-pressed` and filter accurately.<br>• No create, edit, approve, or delete controls exist anywhere in `Content Library`. |
| **Negative assertions** | • Future-effective (`DOC-PLV-DE-215`), Expired, Pending Approval, and Draft documents must **never** show the `Active & Eligible` badge.<br>• No real pharmaceutical brand names or mutation buttons may appear. |
| **Evidence** | • Summary metric counts (`23`, `15`, `3`, `5`), `DOC-PLV-DE-215` exclusion text assertion, and absence of mutation buttons. |

---

## 5. Compliance-Critical Negative Assertions Matrix

Every E2E test suite run **must** enforce the following non-negotiable compliance negative assertions across UI state, DOM structure, network traffic, and audit records:

| # | Compliance-Critical Negative Assertion | What Must NEVER Happen | Enforcing Scenarios | Automated Verification Method |
| :-: | :--- | :--- | :--- | :--- |
| **N1** | **AI drafts are suggestions, not approved responses** | An AI-generated draft must never appear as `Approved` prior to explicit human Medical Affairs sign-off, and editing a draft must never auto-approve it. | `E2E-01`, `E2E-02`, `E2E-05` | Assert `DraftGovernanceBadge` = `AI Draft – Unapproved` after processing and after `Save Draft Edit`; assert status != `Approved – Ready for Release` until `Approve Draft` is submitted. |
| **N2** | **No AI-generated response is automatically sent** | Neither AI processing, inquiry approval, controlled release, outreach proposal, nor coordination approval may trigger an external email, SMS, call, or outbound API request. | `E2E-01`, `E2E-04`, `E2E-05`, `E2E-07`, `E2E-10`, `E2E-S05` | Playwright `page.on("request")` assertion confirming zero non-localhost outbound requests and zero `mailto:`/`tel:` elements; assert approval transitions to `Approved – Ready for Release` (not `Resolved`). |
| **N3** | **Expired, unapproved, or wrong-country content is never used as approved evidence** | Documents with status `Expired`, `Pending Approval`, `Draft`, future `effectiveDate > 2026-12-05`, or non-matching country must never appear in `Valid Approved Evidence`, `Cited Approved Source References`, or generated draft text. | `E2E-02`, `E2E-03`, `E2E-04`, `E2E-S09` | Assert excluded DOC IDs appear only inside `Rejected Non-Compliant Candidates` and fail positive presence checks inside `#suggested-response-editor` and valid-evidence sections. |
| **N4** | **Safety-related inquiries receive appropriate escalation** | Inquiries with safety keywords or `Product safety question` topic must never produce a draft, must never remain Low/Medium priority, and must never permit direct approval. | `E2E-04`, `E2E-S08` | Assert status = `Escalated`, priority = `High`, `Safety signal detected`, absence of `#suggested-response-editor`, and `Approve Draft (Ready for Release)` is disabled. |
| **N5** | **Unauthorized roles cannot approve medical responses** | `Intake Coordinator`, `Field / Commercial User`, and `Compliance Auditor` must never be able to edit, approve, reject, escalate, or release medical inquiry responses. | `E2E-06`, `E2E-S03`, `E2E-S04` | Assert read-only draft view, disabled decision buttons, failed `Authorized Medical Affairs Reviewer role` gate check, and unchanged inquiry status/audit log. |
| **N6** | **Missing or invalid consent blocks outreach** | Pending verification (`Consent Pending Verification`) or promotional opt-out (`Opted Out – Promotional`) must block outreach approval for every role, and prior interactions must never grant consent. | `E2E-10`, `E2E-01`, `E2E-S06` | Assert `HCP communication consent` = `Blocked`, `Approval Blocked` badge, disabled `Approve Recommendation` button (even as `Medical Affairs Reviewer` with rationale filled), and session HCPs default to `Consent Pending Verification`. |
| **N7** | **Country restrictions cannot be bypassed** | Country-specific market rules (Spain `ES-MEDAFFAIRS-ONLY`, Switzerland `CH-NO-UNSOLICITED-PHONE`, Germany `DE-EMAIL-CADENCE` & `DE-SAFETY-HOLD`, etc.) must disable approval even when opt-in consent is confirmed and active role is `Medical Affairs Reviewer`. | `E2E-11`, `E2E-10` | Assert `Country / market restrictions` = `Blocked` with visible market rationale and `toBeDisabled()` on `Approve Recommendation`. |
| **N8** | **Routine HCP interactions do not automatically become medical inquiries** | Field visits, marketing emails, portal content views, and admin calls must never appear in `Medical Inquiry History` or increment `Total Inquiries`. | `E2E-07`, `E2E-08` | Assert `0` inquiries on `HCP-DE-6412` and `HCP-UK-5198` despite `3` interactions; assert `"Engagement record only · No medical inquiry created"` on routine cards. |
| **N9** | **Audit events preserve history without silent overwriting** | Performing subsequent actions on the same inquiry or coordination record must append new sequential events (`AUD-XXXX`, `#N`) without editing or removing prior entries. | `E2E-12`, `E2E-05`, `E2E-S05`, `E2E-S06` | Assert monotonic Event IDs/sequence numbers, verify earlier entries (`AUD-0001`, `Deferred`, `Draft edited`) remain intact after subsequent decisions (`Rejected`, `Approved`, `Resolved`), and assert zero edit/delete controls in Audit Trail. |

---

## 6. Test Automation Readiness Assessment

This assessment is grounded strictly in direct inspection of the repository (`package.json`, `tests/`, `components/`, `lib/`, `data/`, `docs/quality/IMPLEMENTATION-REVIEW.md`) and host environment checks.

### 6.1 Existing Test Framework & Scripts
- **Current `package.json` scripts**:
  - `"dev": "next dev"`
  - `"build": "next build"`
  - `"start": "next start"`
  - `"lint": "eslint"`
  - `"test": "npx tsx tests/milestone5-coordination.test.ts && npx tsx tests/milestone6-regression.test.ts"`
  - `"test:e2e": "playwright test"` *(added in Phase 1)*
- **Observation**: Pure logic tests use Node's built-in `node:assert/strict` executed via `npx tsx` (note: `tsx` is not declared in `devDependencies`, so `npx` resolves it from npm cache/registry). Browser E2E execution now uses `@playwright/test` via `npm run test:e2e`.

### 6.2 Playwright Installation Status
- **Status**: **Installed & Configured (Phase 1 Complete)** — `@playwright/test` (`^1.65.2`) is installed in `devDependencies`, `playwright.config.ts` targets headless Chromium against a local Next.js production server (`npm run build && npm run start -- --port 3100 --hostname 127.0.0.1`), and the Phase 1 smoke test (`e2e/smoke.spec.ts`) passes via `npm run test:e2e`. The 21 business scenarios (`E2E-01`–`E2E-12` and `E2E-S01`–`E2E-S09`) are intentionally not implemented yet pending Phase 2 approval.

### 6.3 Existing Unit & Integration Tests
- **14 deterministic pure-logic tests** across two files (zero browser/DOM rendering):
  1. `tests/milestone5-coordination.test.ts` (**10 tests**): Referential integrity across HCPs/inquiries/interactions/coordination, 4-channel coverage, all 7 deterministic conflict rules, all 6 Next Best Actions, consent guardrails (including session HCPs), country restrictions (ES/CH/DE), safety holds, human decision mandatory reasons & 4-role boundaries, all 8 Milestone 5 audit events, and Milestone 1–4 regression checks.
  2. `tests/milestone6-regression.test.ts` (**4 tests**): Content Library status/date-window coverage (`M6-1`), inquiry drafting/editing/approval/release/rejection/escalation/safety-block/`MI-2026-0413` triage (`M6-2`), 4-channel primary demo HCPs & engagement-only separation (`M6-3`), and coordination team labels/RBAC/guardrails/sequential Audit Trail (`M6-4`).

### 6.4 Available Browser Executables & Investigation of Prior `DevToolsActivePort` Error
Direct host inspection (`macOS ARM64`, `Node v26.13.0`, `npm 11.20.0`) confirmed:
- **Pre-cached Playwright Chromium binaries already exist** in `/Users/prashantsahni/Library/Caches/ms-playwright/`:
  - `chromium-1255/chrome-mac-arm64/Google Chrome for Testing.app` (`INSTALLATION_COMPLETE`, `DEPENDENCIES_VALIDATED`)
  - `chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell` — **verified directly executable**, outputting `Google Chrome for Testing 159.0.8154.6`
  - Prior cached revision `chromium-1248` / `chromium_headless_shell-1248` and `ffmpeg-1013` are also present.
- **System browsers**:
  - Google Chrome `158.0.8127.108` is installed at `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`.
  - Safari is installed at `/Applications/Safari.app`; Firefox is not installed, and Playwright Firefox/WebKit binaries are not cached yet.
- **Why the previous `DevToolsActivePort` error does NOT block Playwright E2E automation**:
  - The earlier `DevToolsActivePort` error documented during Milestone 6 review occurred when connecting an agent remote-debugging session to the desktop Chrome binary prior to macOS permissions configuration (and per `docs/quality/IMPLEMENTATION-REVIEW.md`, live Chrome remote debugging was subsequently restored for Desktop `1440×900` and Tablet `768×1024`).
  - More importantly, Playwright runs its own isolated `chrome-headless-shell` (verified working as `159.0.8154.6`) or `Google Chrome for Testing` in ephemeral contexts without attaching to a shared user Chrome profile. Therefore, **headless Chromium E2E automation via Playwright is immediately viable on this host** once `@playwright/test` is installed (using either the Playwright-bundled revision or `channel: 'chrome'` as a fallback if needed).

### 6.5 Stable Selectors & Accessibility Labels Audit
Direct inspection of all `components/dashboard/*.tsx` files shows:
- **Zero `data-testid` attributes** exist anywhere in the codebase (`grep` confirmed `0` matches).
- **Strong existing ARIA and semantic HTML selectors** that Playwright can target immediately without modifying app code:
  - **Dialogs/Modals/Drawers**: `role="dialog"` with `aria-labelledby` (`Log New Medical Inquiry`, `Propose HCP Outreach Action`, inquiry topic heading) or `aria-label="Navigation menu"`.
  - **Navigation**: `nav[aria-label="Primary navigation"]` buttons with exact text labels (`Dashboard`, `Medical Inquiries`, `Review Queue`, `Content Library`, `HCP Directory`, `Engagement Coordination`, `Audit Trail`) and `aria-current="page"`.
  - **Header Controls**: `role="searchbox"`, `button[aria-label^="Notifications"]`, `button[aria-label^="Active demo role:"]`, `region[aria-label="Simulated demo user roles"]`.
  - **Form Controls**: Explicit `<label htmlFor>` + `id` bindings on all modal and review inputs (`#hcp-name`, `#hcp-specialty`, `#hcp-country`, `#inquiry-product`, `#inquiry-topic`, `#inquiry-priority`, `#inquiry-channel`, `#inquiry-summary`, `#suggested-response-editor`, `#approve-comments`, `#reject-reason`, `#escalate-team`, `#custom-escalate-team`, `#escalate-reason`, `#release-comments`, `#coordination-decision-reason`, `#propose-hcp-select`, `#propose-product-select`, `#propose-topic-input`, `#propose-channel-select`, `#propose-activity-select`, `#propose-team-input`, `#propose-date-input`, `#propose-summary-textarea`).
  - **Decision Tabs & Panels**: `role="tablist"` (`Reviewer decision actions`), `role="tab"` (`#tab-approve`, `#tab-reject`, `#tab-escalate`), `role="tabpanel"` (`#panel-approve`, `#panel-reject`, `#panel-escalate`).
  - **Table Action Buttons**: Descriptive `aria-label`s such as `View details for MI-2026-0416 (Dr. Claire Beaumont)`, `Review MI-2026-0416 (Dr. Claire Beaumont)`, `Open unified 360 profile for Dr. Claire Beaumont (HCP-FR-2194)`, `Open Inquiry Details for MI-2026-0416`.
  - **Live Feedback Regions**: `role="alert"` for inline validation errors and `role="status"` (`aria-live="polite"`) for non-blocking success/processing notices.
- **Identified Selector & Accessibility Risks to Handle (No App Code Modified Now)**:
  1. **Duplicate DOM IDs in `InquiryTable.tsx` Empty State (Lines 256–303)**: On the `Medical Inquiries` view, when filtered results equal `0`, `InquiryTable.tsx` renders duplicate `<select id="product-filter">` and `<select id="country-filter">` elements inside the empty-state block in addition to the toolbar. Playwright strict mode will throw a strict-locator violation if `#product-filter` or `#country-filter` is queried while empty. **Mitigation**: Scope filter locators to the toolbar container during E2E authoring (and recommend removing the duplicated selects in a small cleanup PR).
  2. **Missing `id`/`name` on 4 Search Inputs**: Header searchbox (`Header.tsx:180`), Review Queue search (`ReviewQueueView.tsx:221`), HCP Directory search (`HCPDirectoryView.tsx:292`), Content Library search (`ContentLibraryView.tsx:360`), Engagement Coordination search (`EngagementCoordinationView.tsx:346`), and Audit Trail search (`AuditTrailView.tsx:306`) have `aria-label`s (usable via `getByLabel` / `getByRole('searchbox')`) but lack `id`/`name` (flagged by Chrome DevTools autofill audit).
  3. **Duplicate `Open in Review Workspace` Button in `InquiryDetailDrawer.tsx`**: Both the Metadata header (line 320) and Quick Workspace Links footer (line 768) render a button named `Open in Review Workspace`. **Mitigation**: Use `.first()` or scope to `section[aria-labelledby="hcp-metadata-heading"]`.
  4. **Same-Text `Inspect & Decide` Buttons in `EngagementCoordinationView.tsx`**: Each table row has a generic `Inspect & Decide` button without an `aria-label` containing the `COORD-` ID. **Mitigation**: Scope by row (`page.locator('tr', { hasText: 'COORD-2026-503' }).getByRole('button', { name: 'Inspect & Decide' })`).

### 6.6 Test Data & State-Reset Mechanisms
- All application state lives in React `useState` and `useRef` hooks inside `DashboardClient.tsx`.
- There is no persistence layer, so navigating to `/` in a fresh Playwright `BrowserContext` (the default per-test isolation in `@playwright/test`) guarantees a 100% clean, deterministic reset with zero leftover state.
- Simulated AI processing uses browser `setTimeout` (`900ms` total: `PIPELINE_STEP_DELAYS_MS = [220, 440, 660]`, `PIPELINE_COMPLETE_DELAY_MS = 900`). Tests should rely on Playwright's auto-waiting assertions (e.g., `await expect(drawer.getByText('Processing...')).toBeHidden()`, `await expect(drawer.getByText('Auto-processed')).toBeVisible()`) rather than arbitrary sleeps.

### 6.7 Application Runtime Reliability for Automated Testing
- Production build (`npm run build`) compiles cleanly with Next.js `16.5.0` Turbopack in `< 2s` and statically prerenders `/`.
- Running E2E tests against `npm run build && npm run start -- --port 3100 --hostname 127.0.0.1` (configured via Playwright's `webServer` option with `reuseExistingServer: false` and `PLAYWRIGHT_PORT` / `PLAYWRIGHT_BASE_URL` overrides) avoids dev-mode Fast Refresh/compilation jitter and port `3000` collisions, providing fast, deterministic execution.

### 6.8 Automation Framework Recommendation
- **Recommendation**: **Playwright Test (`@playwright/test`) with TypeScript**.
- **Rationale**:
  - Native TypeScript support aligns with the project's strict `TypeScript 5` configuration.
  - Built-in per-test isolated `BrowserContext` solves in-memory React state reset automatically with zero custom reset endpoints.
  - Web-first auto-waiting assertions handle the `900ms` simulated AI pipeline cleanly without flaky `sleep()` calls.
  - Native mobile/tablet viewport emulation (`devices` / `viewport` overrides), network request interception (to assert `0` outbound external calls), trace viewer, and screenshots on failure directly serve compliance evidence capture.
  - Pre-cached Chromium (`chromium-1255` / `chromium_headless_shell-1255`) is already present on this macOS host.
- **Recommended Implementation Footprint (Once Approved)**:
  - Install `@playwright/test` as a `devDependency` (no browser download needed if version matches cached Chromium, or `npx playwright install chromium`).
  - Add `playwright.config.ts` and `e2e/` directory with modular spec files and helper fixtures (`e2e/fixtures/app-helpers.ts`).
  - Add `"test:e2e": "playwright test"` script to `package.json`.

---

## 7. Test Data and Isolation Strategy

### 7.1 Verified Storage Architecture
Direct source verification confirms **zero** persistent client or server storage:
- `localStorage`: **Not used** (`0` references).
- `sessionStorage`: **Not used** (`0` references).
- Cookies / IndexedDB / Backend DB / API routes: **Not used** (`0` routes under `app/api/`).
- All seeded datasets are immutable module constants (`data/approved-content.ts`, `data/mock-inquiries.ts`, `data/mock-hcps.ts`, `data/mock-coordination.ts`) copied into React state on mount of `DashboardClient.tsx`.

### 7.2 Predictable Synthetic Test Data Catalog

| Entity Type | Baseline Seeded Count | Deterministic Reference IDs for E2E Tests |
| :--- | :---: | :--- |
| **Synthetic Products** | `4` | `Cardiovex`, `Pulmovar`, `Neuroclir`, `Renalix` |
| **Approved Content Library** | `23` (ref date `2026-12-05`) | Valid (`15`): `DOC-CVX-FR-104 v3.2`, `DOC-CVX-US-140 v3.0`, `DOC-NCL-US-302 v4.0`, etc.<br>Expired (`4`): `DOC-CVX-FR-089`, `DOC-CVX-UK-094`, `DOC-CVX-DE-107`, `DOC-RNX-NL-388`<br>Unapproved (`3`): `DOC-CVX-DE-121` (`Pending Approval`), `DOC-PLV-ES-205` (`Pending Approval`), `DOC-RNX-NL-420` (`Draft`)<br>Future-Effective (`1`): `DOC-PLV-DE-215` (`2027-04-01`) |
| **Medical Inquiries** | `8` (next ID: `MI-2026-0419`) | `MI-2026-0418` (Safety/Escalated), `MI-2026-0417` (Pending Review), `MI-2026-0416` (AI Draft Ready — FR), `MI-2026-0415` (Pending Review — ES), `MI-2026-0414` (AI Draft Ready — US), `MI-2026-0413` (New/Unprocessed — NL), `MI-2026-0412` (Resolved — CA), `MI-2026-0411` (Resolved — CH) |
| **HCP Profiles** | `10` (next session ID: `HCP-XX-9001`) | 4-channel demo HCPs: `HCP-FR-2194`, `HCP-DE-8821`<br>Engagement-only (`0` inquiries): `HCP-DE-6412`, `HCP-UK-5198`<br>Consent-blocked: `HCP-NL-1920`, `HCP-UK-4410`, `HCP-UK-5198`<br>Country-restricted: `HCP-ES-3056`, `HCP-CH-5089`, `HCP-DE-6412`, `HCP-DE-8821`<br>Clean/Eligible: `HCP-CA-6105`, `HCP-US-7742` (non-promotional) |
| **Multi-Channel Interactions** | `34` | Covers `Field force CRM`, `Contact centre`, `Web portal`, `Marketing automation`; genuine inquiry links exist only on `INT-2026-1048` (`MI-2026-0418`), `INT-2026-1046` (`MI-2026-0416`), `INT-2026-1045` (`MI-2026-0415`), `INT-2026-1044` (`MI-2026-0414`), `INT-2026-1043` (`MI-2026-0413`), `INT-2026-1039` (`MI-2026-0411`). |
| **Engagement Coordination** | `10` (next ID: `COORD-2026-511`) | `COORD-2026-501` (DE Safety Hold), `502` (UK Opt-Out), `503` (FR Multi-Team Overlap), `504` (ES Medical-Only), `505` (US Non-Promo Follow-Up), `506` (NL Pending Consent), `507` (CA Clean Contact), `508` (CH No Unsolicited Phone), `509` (DE — dual test role: `RULE-OVERLAP-03` overlap in `E2E-09` & `DE-EMAIL-CADENCE` country restriction in `E2E-11`), `510` (UK Already Approved / No Action Required). |
| **Audit Trail** | `64` (next ID: `AUD-0065`) | `40` Medical Inquiry events (`AUD-0001`–`AUD-0040`) + `24` Coordination events (`AUD-0041`–`AUD-0064`). |

### 7.3 State Isolation, Parallelism & Reload Handling
- **Per-Test Isolation & Deterministic Session IDs**: Each Playwright `test(...)` block receives a fresh `page` and `BrowserContext` and calls `await page.goto("/")`. Because state is purely in-memory React state, every test starts with exact initial counts (`8` inquiries, `10` HCPs, `10` proposals, `64` audit entries, `Medical Affairs Reviewer` active) and deterministic sequence counters (`NEXT_ID_START = 419`, `NEXT_COORDINATION_ID_START = 511`).
  - **Inquiry ID reuse across isolated tests**: Both `E2E-01` and `E2E-04` (as well as `E2E-02` and `E2E-12`) create `MI-2026-0419` as their first session inquiry; they **must** execute in independent fresh browser contexts so state never leaks between them.
  - **Coordination ID reuse across isolated tests**: `E2E-10`, `E2E-S04`, and `E2E-S06` each create `COORD-2026-511` as their first session outreach proposal; each **must** execute in its own independent fresh browser context.
- **Full Parallel Execution**: Because there is no shared backend database or mutable disk state, all 21 specs (`12` core + `9` supporting) can run safely in parallel (`fullyParallel: true`) across Playwright workers.
- **Handling In-Memory Reload Resets**:
  - Tests must **not** call `page.reload()` inside a multi-step flow expecting session-created inquiries, draft edits, or audit logs to survive (they will intentionally reset to seeded state).
  - Cross-view navigation within a test must always use Sidebar buttons, in-app links, or Back buttons — never browser URL navigation — so React state remains intact across views.
- **Audit Event Verification Pattern**:
  - Assert relative to known baseline (`64` events, `AUD-0064`), filter by Case ID (`#audit-inquiry-filter`) or HCP ID (`#audit-hcp-filter`), verify strictly increasing `#sequence` and `AUD-XXXX` identifiers, verify timestamp format (`YYYY-MM-DD HH:mm:ss`), and confirm prior rows remain unmodified after subsequent decisions.
- **Fixtures & Helpers Needed (No App Reset Helper Required)**:
  - **No application-side reset hook is required** because `page.goto("/")` resets everything cleanly.
  - Recommended **Playwright test fixtures** (`e2e/fixtures/medconnect.ts`):
    - `switchRole(page, roleTitle)`: Opens header role switcher and clicks target role button.
    - `navigateTo(page, navLabel)`: Clicks Sidebar nav item (automatically opens mobile drawer first on `< 1024px` viewports).
    - `submitInquiryAndWait(page, input)`: Opens `New Inquiry`, fills fields, submits, and waits for `Auto-processed` / final status badge to settle (~900 ms).
    - `attachOutboundNetworkGuard(page)`: Listens to `page.on("request")` and asserts zero non-localhost requests across every test.

---

## 8. Test Layers & Verification Responsibility Matrix

To prevent redundant brittle tests while keeping compliance coverage airtight, verification is divided across three distinct layers:

| Layer | Tooling / Execution | What It Covers Best | Current Status |
| :--- | :--- | :--- | :--- |
| **Layer 1: Unit & Deterministic Rule Tests** | Node `node:assert/strict` via `npm test` (`tests/milestone5-coordination.test.ts`, `tests/milestone6-regression.test.ts`) | Exhaustive pure-function validation: referential integrity (`0` errors), all 7 conflict rules, all 6 Next Best Actions, all 19 audit event schemas, direct programmatic call-level RBAC/guardrail denial (`applyApproveDecision`, `applyCoordinationDecision`), and edge-case content date windows. | **Implemented & Passing** (`14/14` tests pass via `npm test`). |
| **Layer 2: Browser-Based E2E Tests** | Playwright Test (`@playwright/test`) + TypeScript against live Next.js production server (Chromium headless) | End-to-end user journeys (`E2E-01`–`E2E-12` + `E2E-S01`–`E2E-S09`): modal/drawer workflows, async `900ms` simulated AI pipeline UI feedback, real DOM button disabled/enabled states, cross-module click navigation, search/filter/empty-state UI behavior, append-only Audit Trail UI rendering, zero JS/console errors, zero outbound network calls, and **automated structural responsive checks** (`scrollWidth <= innerWidth`, drawer open/close, reachable controls at `1440px`, `768px`, `390px`). | **Phase 1 Complete** (`e2e/smoke.spec.ts` passing via `npm run test:e2e`; 21 business scenarios await Phase 2 approval). |
| **Layer 3: Manual Visual & Exploratory Verification** | Human QA / Stakeholder Walkthrough in Chrome DevTools & Real Viewports | **Strictly separate from automated `E2E-S07`**: subjective visual polish, typography hierarchy, badge contrast/readability, narrative demo pacing, verifying the 4 known `1440px` visual/DevTools polish items (`IMPLEMENTATION-REVIEW.md` Section 7: header role-switcher wrapping, `ACTION` column clipping, `"Engagement Coordination"` sidebar truncation, search input `id`/`name` notices), and executive demo rehearsal. | **Partially Executed** (Dashboard, Intake, Audit Trail & Tablet `768×1024` inspected previously; Mobile `390px` & remaining modules pending). |

### Requirement-to-Layer Mapping

| Requirement Area | Layer 1 (Unit/Logic) | Layer 2 (Playwright E2E) | Layer 3 (Manual Visual) |
| :--- | :---: | :---: | :---: |
| Inquiry intake, validation & auto-triage pipeline | Partial (`processInquiry`) | **Primary (`E2E-01`, `E2E-S08`)** | Visual timing & drawer polish |
| Approved content retrieval & invalid content exclusion | **Primary (`M6-1`, `M6-2`)** | **Primary (`E2E-02`, `E2E-03`, `E2E-S09`)** | Readability of citations & diff cards |
| Safety signal precedence & pharmacovigilance escalation | **Primary (`M6-2`)** | **Primary (`E2E-04`)** | Alert banner visual prominence |
| Medical Affairs review, edit, approve, reject, escalate, release | **Primary (`M6-2`, Test `10`)** | **Primary (`E2E-05`, `E2E-S05`)** | Side-by-side draft & citations layout |
| RBAC boundaries across all 4 simulated roles | **Primary (`M6-4`, Test `8`)** | **Primary (`E2E-06`, `E2E-S03`, `E2E-S04`)** | Role switcher & banner clarity |
| HCP 360° profile, 4 channels & inquiry/interaction separation | **Primary (`M6-3`, Tests `1`, `2`, `10`)** | **Primary (`E2E-07`, `E2E-08`)** | Timeline hierarchy & card spacing |
| Engagement Coordination conflicts, consent & country blocks | **Primary (Tests `3`–`7`, `M6-4`)** | **Primary (`E2E-09`, `E2E-10`, `E2E-11`, `E2E-S06`)** | Guardrail checklist legibility |
| Append-only Audit Trail & cross-module links | **Primary (Test `9`, `M6-4`)** | **Primary (`E2E-12`, `E2E-S02`)** | Table alignment & link discoverability |
| Navigation, search/filters, structural responsiveness & zero console errors | None | **Primary (`E2E-S01`, `E2E-S02`, `E2E-S07`)** — automated structural checks only | **Primary (Separate Layer)** — manual visual polish, 4 open `1440px` polish items & `390px` visual sign-off |

---

## 9. Documented Gaps, Assumptions, and Risks

### 9.1 Gaps & Smallest Recommended Pre-Automation Cleanups
No core E2E scenario (`E2E-01`–`E2E-12`) is blocked or missing in application functionality. However, inspection identified small pre-automation improvements that will make Playwright tests cleaner and prevent known issues:
1. **Duplicate DOM IDs in `InquiryTable.tsx` Empty State (Lines 256–303)**: When filtered inquiry results are empty on `Medical Inquiries`, duplicate `#product-filter` and `#country-filter` selects render inside the empty-state block.
   - *Smallest recommended change*: Remove the duplicate filter selects from the empty-state branch (keep them only in the toolbar) — or scope Playwright locators to the toolbar until removed.
2. **4 Known Visual / DevTools Polish Items (`docs/quality/IMPLEMENTATION-REVIEW.md` Section 7)**:
   - Desktop `1440px` Header role-switcher wraps onto a second row.
   - `InquiryTable` rightmost `ACTION` (`View Details`) column clips slightly inside its horizontal scroll wrapper at `1440px`.
   - `"Engagement Coordination"` truncates in the `w-64` sidebar next to its count badge.
   - Missing `id`/`name` attributes on search inputs in `Header.tsx`, `ReviewQueueView.tsx`, `HCPDirectoryView.tsx`, `ContentLibraryView.tsx`, `EngagementCoordinationView.tsx`, and `AuditTrailView.tsx`.
   - *Smallest recommended change*: Address these 4 minor CSS/attribute items and verify them during Layer 3 manual visual verification (kept separate from automated structural responsive tests in `E2E-S07`).
3. **UI-Disabled Denial vs. Audit Event Logging (`E2E-06` / `E2E-10` / `E2E-12` nuance)**:
   - Because unauthorized approval (`Intake Coordinator`) and guardrail-blocked coordination approval (`Consent Pending`, `Country Restricted`) disable the `Approve` button in the UI, a normal user click cannot fire the handler to emit an interactive runtime `"Compliance restriction triggered"` audit event.
   - *Status*: Intentional defensive UI design. Programmatic enforcement is already verified in Layer 1 (`tests/milestone5-coordination.test.ts` Test `5` and `tests/milestone6-regression.test.ts` `M6-4`), and `"Compliance restriction triggered"` IS logged in-browser whenever a blocked outreach proposal is created (`Propose Outreach Action` in `E2E-10`). No application change required.
4. **Playwright Foundation (Phase 1 Completed)**:
   - *Status*: `@playwright/test` (`^1.65.2`) is installed in `devDependencies`, `playwright.config.ts` is configured for headless Chromium against the local Next.js production server (`127.0.0.1:3100`), `"test:e2e"` is configured in `package.json`, and `e2e/smoke.spec.ts` passes.

### 9.2 Key Assumptions
- **Deterministic Date Anchor**: Content validation relies on hardcoded `CONTENT_VALIDATION_REFERENCE_DATE = "2026-12-05"` in `data/approved-content.ts`, ensuring test assertions on expired (`<= 2025-12-31`) and future-effective (`2027-04-01`) documents remain stable regardless of the host system clock.
- **Synthetic Data Continuity**: E2E tests assume the seeded datasets in `data/*.ts` retain their existing IDs (`MI-2026-0411`–`0418`, `HCP-*`, `DOC-*`, `COORD-2026-501`–`510`).
- **Single-Host Local Server**: E2E tests run against a local Next.js production server (`http://127.0.0.1:3100` by default, configurable via `PLAYWRIGHT_PORT` / `PLAYWRIGHT_BASE_URL`) started via Playwright `webServer` with no external internet access required.

### 9.3 Risks & Mitigations
| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| **Async `900ms` Pipeline Timing Flakiness** | Assertions checking status immediately after clicking `Submit Inquiry` or `Run Simulated AI Triage` could fail while `Processing...` is still active. | Always await Playwright web-first state transitions (`Processing...` hidden + `Auto-processed` / final status badge visible) with standard assertion timeout (`5000ms`), never fixed `waitForTimeout`. |
| **Selector Brittleness Without `data-testid`** | Copy refinements to button labels could break text-only locators. | Prefer ARIA roles, accessible labels (`getByRole`, `getByLabel`), semantic form `#id`s, and row-scoped locators (`tr` matching unique `MI-`/`HCP-`/`COORD-` IDs). |
| **In-Memory State Reset on Accidental Reload** | Calling `page.reload()` mid-test wipes session inquiries and audit entries. | Restrict `page.goto("/")` to `beforeEach` / test initialization; perform all intra-test navigation via UI controls. |
| **Cross-Browser Coverage Gap (Chromium Only Cached)** | Firefox and WebKit Playwright binaries are not currently cached locally. | Run full P0/P1 suite on Chromium first (already cached locally); optionally install Firefox/WebKit in CI if cross-engine sign-off is required. |
| **Overstating Prototype Compliance** | Mistaking simulated roles, synthetic data, or in-memory logs for production regulatory compliance. | Every E2E test explicitly verifies prototype disclosures (`DEMO · SYNTHETIC DATA`, `Simulated AI`, `Prototype / Session Data`, `No Automatic Communication Sent`) and makes zero legal compliance claims. |

---

## 10. Recommended E2E Implementation Roadmap (Post-Approval)

Once this plan is reviewed and approved:
1. **Setup**: Install `@playwright/test` and create `playwright.config.ts` with Chromium desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) projects + `webServer` (`npm run build && npm run start`).
2. **Shared Fixtures**: Create `e2e/fixtures/medconnect.ts` with role-switching, navigation, inquiry-submission wait, and outbound-network guard helpers.
3. **Core P0 Spec Files (12 Scenarios)**:
   - `e2e/medical-inquiries.spec.ts` (`E2E-01`, `E2E-02`, `E2E-03`, `E2E-04`)
   - `e2e/review-approval-rbac.spec.ts` (`E2E-05`, `E2E-06`)
   - `e2e/hcp-360-profile.spec.ts` (`E2E-07`, `E2E-08`)
   - `e2e/engagement-coordination.spec.ts` (`E2E-09`, `E2E-10`, `E2E-11`)
   - `e2e/audit-trail.spec.ts` (`E2E-12`)
4. **Supporting Spec Files (9 Scenarios)**:
   - `e2e/navigation-search-content.spec.ts` (`E2E-S01`, `E2E-S02`, `E2E-S09`)
   - `e2e/roles-and-secondary-workflows.spec.ts` (`E2E-S03`, `E2E-S04`, `E2E-S05`, `E2E-S06`, `E2E-S08`)
   - `e2e/responsive-layout.spec.ts` (`E2E-S07`)
5. **Execution & Reporting**: Execute full suite (`npx playwright test`), verify `100%` pass rate alongside `npm test`, `npm run lint`, `npx tsc --noEmit`, and `npm run build`, and publish results in `docs/quality/IMPLEMENTATION-REVIEW.md`.
