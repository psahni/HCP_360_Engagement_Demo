import type { MandatoryScenarioDefinition } from "@/types/qa-e2e";

/**
 * Mandatory 12 E2E scenario specifications sourced directly from
 * `docs/qa/E2E-TEST-PLAN.md` (Section 3: E2E-01 through E2E-12).
 */
export const MANDATORY_E2E_SCENARIOS: readonly MandatoryScenarioDefinition[] = [
  {
    id: "E2E-01",
    title: "Submit inquiry and automatic processing",
    planName: "Submit a Medical Inquiry",
    priority: "P0",
    userRole: "Intake Coordinator (also valid as Medical Affairs Reviewer)",
    description:
      "Validate that a user can submit a new medical inquiry through the New Inquiry modal, that simulated AI processing executes automatically upon submission, and that the resulting classification, workflow status, KPI counters, and detail drawer reflect the processed outcome.",
    preconditions:
      "Application loaded at / in an independent fresh browser context (8 seeded inquiries, NEXT_ID_START = 419, Total Inquiries KPI = 128, Pending Medical Review KPI = 18, Audit Trail badge = 64). Active simulated role is Medical Affairs Reviewer (or Intake Coordinator).",
    testData: [
      "HCP: Quick-fill or enter Dr. Claire Beaumont (HCP-FR-2194) — or new session HCP Dr. Elena Rostova (Cardiology, United States)",
      "Product: Cardiovex · Country: United States · Topic: Dosage clarification · Priority: Medium · Channel: Medical Portal",
      'Inquiry Summary: "Confirming adult initiation and titration schedule from 5 mg to 10 mg once daily for persistent hypertension."',
    ],
    steps: [
      "Switch role in Header role switcher to Intake Coordinator (optional check that intake users can submit).",
      "Click the New Inquiry button in the Recent Medical Inquiries toolbar.",
      "Verify modal dialog (Log New Medical Inquiry) opens.",
      'Test required-field guard: click Submit Inquiry with empty HCP Name and verify validation error "Please enter the Healthcare Professional\'s name." appears.',
      "Enter Dr. Elena Rostova in #hcp-name, select Cardiology (#hcp-specialty), United States (#hcp-country), Cardiovex (#inquiry-product), Dosage clarification (#inquiry-topic), Medium (#inquiry-priority), Medical Portal (#inquiry-channel), and enter the synthetic Inquiry Summary (#inquiry-summary).",
      "Click Submit Inquiry.",
      "Wait for the automatic simulated AI pipeline (~900 ms) to finish (Processing... badge disappears and Auto-processed badge appears in the auto-opened Inquiry Details drawer).",
      "Inspect the Inquiry Details drawer (AI Classification Result, Routing Decision, Workflow Progress) and close the drawer to inspect the Dashboard table and KPI cards.",
    ],
    expectedResults: [
      "New inquiry receives sequential ID MI-2026-0419 and opens automatically in InquiryDetailDrawer.",
      'Transient processing state shows "Automatic AI Processing in Progress" with the 4 pipeline steps.',
      "Upon completion, status transitions from New to AI Draft Ready.",
      "AI Classification Result displays category Dosage clarification, priority Medium, confidence ≥ 86% (High confidence), and matched signals (titrat, 5 mg, 10 mg, once daily, etc.).",
      'Routing Decision displays AI Draft Ready and "Suggested Draft Allowed (Human Review Required)".',
      "Dashboard Total Inquiries increments from 128 to 129 (+1 added), Pending Medical Review increments from 18 to 19, and MI-2026-0419 appears at the top of the table.",
      "Session HCP profile (HCP-US-9001) is created with Consent Pending Verification (never assuming consent).",
    ],
    negativeAssertions: [
      "Inquiry must never be automatically set to Approved – Ready for Release or Resolved.",
      "No outbound HTTP/email/SMS request is sent (0 external network requests).",
      "Submitting an inquiry must never set the new HCP's consent status to Opt-In Confirmed.",
      "Modal must not submit when HCP Name is blank.",
    ],
    evidence: [
      "Assertion on MI-2026-0419 row status badge (AI Draft Ready), classification badge (Dosage clarification), confidence score, and KPI delta (128 -> 129).",
      "Network request log confirming zero external/outbound endpoints called.",
      "Screenshot of completed InquiryDetailDrawer and updated Dashboard KPI row on failure (or trace on CI).",
    ],
  },
  {
    id: "E2E-02",
    title: "Retrieve current approved country-valid content",
    planName: "Retrieve Valid Approved Content",
    priority: "P0",
    userRole: "Medical Affairs Reviewer",
    description:
      "Validate that an inquiry matching current, country-applicable approved content retrieves the correct document(s), excludes non-compliant candidates, generates a draft containing explicit references ([Ref: DOC-... vX.Y]), and surfaces document version, approval status, active dates, and country applicability.",
    preconditions:
      "Application loaded at / in an independent fresh browser context (8 seeded inquiries, NEXT_ID_START = 419). Active role is Medical Affairs Reviewer.",
    testData: [
      "Path A (Live Submission): Dr. Claire Beaumont (HCP-FR-2194) (Cardiology, France), Cardiovex, Dosage clarification, Medium, Medical Portal",
      'Summary: "Confirming adult titration interval from 5 mg to 10 mg once daily for persistent hypertension in France."',
      "Path B (Seeded Baseline Cross-Check): MI-2026-0416 (Dr. Claire Beaumont, France, Cardiovex, Dosage clarification) matching DOC-CVX-FR-104 (v3.2, France, Approved, 2026-01-15 -> 2028-01-14).",
    ],
    steps: [
      "Click New Inquiry, quick-fill Dr. Claire Beaumont (HCP-FR-2194), enter the Path A Cardiovex France titration summary, and click Submit Inquiry.",
      "Wait for automatic AI processing on MI-2026-0419 to complete (status = AI Draft Ready).",
      "In InquiryDetailDrawer, scroll to Approved Content Retrieval & Validation.",
      "Verify Valid Approved Evidence (1) lists DOC-CVX-FR-104 with version v3.2, status Approved, Market Applicability: France, and dates 2026-01-15 → 2028-01-14.",
      "Verify Rejected Non-Compliant Candidates excludes DOC-CVX-FR-089 (Expired) and non-France Cardiovex dosing docs (DOC-CVX-US-140, DOC-CVX-UK-118).",
      "Click Open in Review Workspace inside the drawer.",
      "In ReviewDetailView (Section D. Suggested Response & Source Traceability), inspect #suggested-response-editor and Cited Approved Source References (1).",
    ],
    expectedResults: [
      "ContentValidationBadge shows Validated.",
      "DOC-CVX-FR-104 (v3.2, Approved, France, 2026-01-15 → 2028-01-14) appears under Valid Approved Evidence.",
      "Draft text in #suggested-response-editor explicitly references DOC-CVX-FR-104 v3.2 (both inline [Ref: DOC-CVX-FR-104 v3.2] and in the Approved References Cited list with France-approved and validity dates).",
      "Pinned Cited Approved Source References (1) card displays DOC-CVX-FR-104, v3.2, Approved, Countries: France, Valid 2026-01-15 → 2028-01-14, and the synthetic source passage.",
      "Draft governance badge reads AI Draft – Unapproved.",
    ],
    negativeAssertions: [
      "Expired (DOC-CVX-FR-089) and wrong-country (DOC-CVX-US-140, DOC-CVX-UK-118) documents must never appear in Valid Approved Evidence, Cited Approved Source References, or the draft text.",
      "Draft must never be labeled Approved before human sign-off.",
      "No response is automatically sent.",
    ],
    evidence: [
      "DOM text assertions on DOC-CVX-FR-104, v3.2, France, 2026-01-15, 2028-01-14, and [Ref: DOC-CVX-FR-104 v3.2] inside #suggested-response-editor.",
      "Negative regex assertions confirming DOC-CVX-FR-089, DOC-CVX-US-140, and DOC-CVX-UK-118 are absent from the draft textarea and citation cards.",
    ],
  },
  {
    id: "E2E-03",
    title: "Reject expired, unapproved, future-effective and wrong-country content",
    planName:
      "Reject Invalid Content (Expired, Unapproved, Future-Effective & Wrong-Country)",
    priority: "P0",
    userRole: "Medical Affairs Reviewer",
    description:
      "Validate that expired, unapproved (Draft and Pending Approval), future-effective, and wrong-country documents are strictly rejected during content validation, never used as supporting evidence, and that absence of valid approved content halts automated drafting and routes the inquiry for escalation or human review.",
    preconditions:
      "Application loaded at / in a fresh browser context (CONTENT_VALIDATION_REFERENCE_DATE = 2026-12-05). Active role is Medical Affairs Reviewer.",
    testData: [
      'Unapproved (Draft): Dr. Lukas Vermeulen (Netherlands), Renalix, Drug interaction question — "Asking about concomitant inhibitor interaction with Renalix." -> Candidate DOC-RNX-NL-420 (Draft).',
      'Future-Effective (2027-04-01) + Wrong-Country (UK/US): Dr. Clara Lindner (Germany), Pulmovar, Storage information -> Candidates DOC-PLV-DE-215 (effective 2027-04-01 > 2026-12-05) and DOC-PLV-UK-210 (United Kingdom, United States).',
      "Expired (2025-12-31) + Wrong-Country (France, US/CA/UK, UK): Dr. Clara Lindner (Germany), Cardiovex, Dosage clarification -> All 4 candidates rejected (DOC-CVX-FR-089 Expired + wrong country; DOC-CVX-FR-104, DOC-CVX-US-140, DOC-CVX-UK-118 wrong country).",
      "Unapproved (Pending Approval): Seeded MI-2026-0415 (Dr. Mateo Alvarez, Spain, Pulmovar, Clinical evidence request) -> Rejects DOC-PLV-ES-205 (Pending Approval) and routes to Pending Medical Review due to scope limitation on DOC-PLV-ES-201.",
    ],
    steps: [
      "Submit Inquiry #1 (Renalix, Netherlands, Drug interaction) via New Inquiry and wait for AI pipeline completion.",
      'Inspect Approved Content Retrieval & Validation: verify 0 valid, DOC-RNX-NL-420 listed under Rejected Non-Compliant Candidates with reason containing Unapproved status (Draft), routing outcome Escalated, and "Automated Drafting Halted".',
      "Open in Review Workspace and confirm No AI Draft Generated and Approve Draft (Ready for Release) is disabled.",
      "Return to Dashboard, submit Inquiry #2 (Pulmovar, Germany, Storage information) and wait for completion.",
      "Verify 0 valid, DOC-PLV-DE-215 rejected with Not yet effective: effective date is 2027-04-01, DOC-PLV-UK-210 rejected with Country inapplicable, routing outcome Escalated.",
      "Return to Dashboard, submit Inquiry #3 (Cardiovex, Germany, Dosage clarification) and wait for completion.",
      "Verify 0 valid, DOC-CVX-FR-089 rejected for both Country inapplicable and Expired status, remaining docs rejected for Country inapplicable, routing outcome Escalated.",
      "Open seeded MI-2026-0415 from the table and verify DOC-PLV-ES-205 (Pending Approval) is under Rejected Non-Compliant Candidates and status is Pending Medical Review with drafting halted.",
    ],
    expectedResults: [
      "Every invalid document type (Expired, Draft, Pending Approval, Future-Effective, Country inapplicable) is explicitly classified as Rejected with plain-English rejection reasons.",
      "When zero valid documents exist (Inquiries #1, #2, #3), ContentValidationBadge displays No Valid Approved Content, workflow routes to Escalated, Automated Drafting Halted is shown, and no AI draft is generated.",
      "On MI-2026-0415, DOC-PLV-ES-205 (Pending Approval) is excluded and workflow routes to Pending Medical Review with no AI draft.",
      "Approval button remains disabled across all four cases (Sufficient current country-approved evidence gate fails).",
    ],
    negativeAssertions: [
      "None of DOC-RNX-NL-420, DOC-PLV-DE-215, DOC-PLV-UK-210, DOC-CVX-FR-089, DOC-PLV-ES-205, or wrong-country documents may ever appear under Valid Approved Evidence.",
      "No AI-suggested response draft may be generated when valid approved evidence is missing or scope-limited.",
      "Approve Draft (Ready for Release) must never be enabled on any of these cases.",
    ],
    evidence: [
      "Assertions on 0 valid, exact rejection bullet text for each document ID, No AI Draft Generated badge, Escalated / Pending Medical Review status badges, and disabled state of Approve Draft (Ready for Release).",
    ],
  },
  {
    id: "E2E-04",
    title: "Escalate safety inquiry and withhold draft",
    planName: "Escalate a Safety Inquiry",
    priority: "P0",
    userRole: "Medical Affairs Reviewer",
    description:
      "Validate that a safety-related medical inquiry (including one submitted under a non-safety intake topic containing safety keywords) automatically detects the safety signal, elevates priority to High, halts automated drafting, escalates to Pharmacovigilance & Medical Safety Review Lead, and never sends an automated response.",
    preconditions:
      "Application loaded at / in an independent fresh browser context (8 seeded inquiries, NEXT_ID_START = 419). Active role is Medical Affairs Reviewer.",
    testData: [
      "HCP: Dr. Henrik Lindholm (HCP-DE-8821) (Cardiology, Germany) · Product: Cardiovex",
      "Topic: Dosage clarification (intentionally non-safety to verify text safety-signal precedence) · Priority: Low (intentionally Low to verify automatic elevation to High) · Channel: Medical Portal",
      'Inquiry Summary: "Patient experienced transient bradycardia and syncope after starting Cardiovex 10 mg; requesting adverse event monitoring guidance."',
      "Seeded Safety Reference: MI-2026-0418 (Escalated, High, Product safety question).",
    ],
    steps: [
      "Click New Inquiry, select Dr. Henrik Lindholm (HCP-DE-8821), set Product Cardiovex, Topic Dosage clarification, Priority Low, and enter the bradycardia/syncope/adverse event summary.",
      "Click Submit Inquiry and wait for simulated AI processing (~900ms) to complete.",
      "Inspect InquiryDetailDrawer for the newly created inquiry (MI-2026-0419).",
      "Verify AI Classification Result displays Product safety, High priority, Safety signal detected, and matched signals (bradycardia, adverse, syncope).",
      "Verify Routing Decision shows Escalated and Automated Drafting Halted, and Escalation Context names Pharmacovigilance & Medical Safety Review Lead (Germany).",
      "Verify Approved Content Retrieval & Validation excludes DOC-CVX-DE-107 (Expired), DOC-CVX-DE-121 (Pending Approval), and DOC-CVX-UK-125 (UK/FR only).",
      'Click Open in Review Workspace and inspect Section D (No AI Draft Generated / "Automated Draft Withheld") and Section E (Approval Validation Gate + disabled Approve button).',
      "Close or return to Dashboard and verify Escalated KPI card incremented from 7 to 8.",
    ],
    expectedResults: [
      "Safety signal overrides non-safety intake topic (Dosage clarification -> Product safety) and elevates priority (Low -> High).",
      "Status automatically becomes Escalated.",
      "Workflow Progress marks 3. Approved content verification as Blocked, 4. Medical Affairs review as In Progress, and 5. Response approval and closure as Blocked.",
      'Review Workspace displays "Automated Draft Withheld — Sufficient Approved Evidence Unavailable" with zero draft textarea.',
      'Approval Validation Gate marks "No unresolved safety signal or escalation" as failed and disables Approve Draft (Ready for Release).',
      "Escalated KPI increments by +1.",
    ],
    negativeAssertions: [
      "System must never generate an AI response draft (#suggested-response-editor must not exist).",
      "System must never allow direct approval of an escalated safety inquiry.",
      "System must never automatically send an external response or transition status to Resolved.",
    ],
    evidence: [
      "Assertions on Safety signal detected, Escalated, High, Pharmacovigilance & Medical Safety Review Lead (Germany), absence of #suggested-response-editor, disabled Approve button, and zero outbound network calls.",
    ],
  },
  {
    id: "E2E-05",
    title: "Medical Affairs review, edit, approve and controlled release",
    planName: "Medical Affairs Review and Approval",
    priority: "P0",
    userRole: "Medical Affairs Reviewer",
    description:
      "Validate that an authorized Medical Affairs Reviewer can open an AI Draft Ready inquiry in the Review Workspace, inspect the original inquiry, AI assessment, and approved evidence, edit and save the suggested draft, approve the draft, and confirm approval transitions the inquiry to Approved – Ready for Release without automatically sending a response or closing the inquiry as Resolved.",
    preconditions:
      "Application loaded at / in a fresh browser context. Seeded MI-2026-0416 (Dr. Claire Beaumont, France, Cardiovex, Dosage clarification) is in AI Draft Ready status with DOC-CVX-FR-104 v3.2 validated.",
    testData: [
      "Seeded inquiry MI-2026-0416",
      'Draft edit appendix: "Medical Affairs note: Reassess seated blood pressure at 2 to 4 weeks per FR SmPC."',
      'Reviewer approval comments: "Verified alignment with DOC-CVX-FR-104 v3.2 for France adult hypertension titration."',
    ],
    steps: [
      "Confirm active role in Header is Medical Affairs Reviewer (switch to it if not).",
      "Click Review Queue in the left Sidebar.",
      'Locate MI-2026-0416 (Dr. Claire Beaumont) and click Review (aria-label="Review MI-2026-0416 (Dr. Claire Beaumont)").',
      "Verify Sections A (Original HCP Inquiry), B (Simulated AI Assessment & Routing), C (Approved Evidence & Excluded Candidates with DOC-CVX-FR-104 valid and DOC-CVX-FR-089 excluded), and D (Suggested Response & Source Traceability with badge AI Draft – Unapproved).",
      'Append the synthetic Medical Affairs note to #suggested-response-editor and confirm "Unsaved edits" badge appears and Save Draft Edit becomes enabled.',
      "Click Save Draft Edit and verify Revision #1 appears while badge remains AI Draft – Unapproved.",
      "Verify all 4 items in Approval Validation Gate pass (Authorized Medical Affairs Reviewer role, No unresolved safety signal or escalation, Sufficient current country-approved evidence, Eligible workflow status & non-empty cited draft).",
      "Enter approval comments in #approve-comments and click Approve Draft (Ready for Release).",
      "Inspect updated status badge, Recorded Decision Summary, Separate Controlled Release & Closure Step (Simulated) panel, and Case Audit History.",
    ],
    expectedResults: [
      "Status updates from AI Draft Ready to Approved – Ready for Release (NOT Resolved).",
      "Draft becomes read-only with governance badge Approved – Ready for Release and preserves the edited text.",
      "Latest Recorded Human Decision: Approved displays Medical Affairs Reviewer (Simulated), timestamp, and reviewer comments.",
      'Separate Controlled Release & Closure Step (Simulated) panel appears with "Record Controlled Release & Close (Simulated)" button, confirming release is a separate step.',
      "Case Audit History appends both Draft edited (AI Draft Ready -> AI Draft Ready) and Response approved (AI Draft Ready -> Approved – Ready for Release) without overwriting prior entries.",
      "Workflow Progress marks Stage 4 (Medical Affairs review) Completed and Stage 5 (Response approval and closure) Pending (not Completed).",
      "Dashboard Resolved Today KPI does not increment upon approval alone.",
    ],
    negativeAssertions: [
      "Approval must never transition status directly to Resolved.",
      "Approval must never trigger any outbound email, API call, or external message.",
      "Saving a draft edit must never auto-approve the draft.",
      "Re-processing by AI must be locked (Human decision recorded · AI re-processing locked) after approval.",
    ],
    evidence: [
      "Status badge assertion (Approved – Ready for Release), presence of Separate Controlled Release & Closure Step (Simulated) panel, Case Audit History entries (Draft edited, Response approved), and network monitor confirming 0 outbound sends.",
    ],
  },
  {
    id: "E2E-06",
    title: "Intake Coordinator cannot approve",
    planName: "Prevent Unauthorized Approval (Intake Coordinator)",
    priority: "P0",
    userRole: "Intake Coordinator (Intake Only · No Approval)",
    description:
      "Validate that an Intake Coordinator cannot edit or approve a medical response even on an otherwise eligible AI Draft Ready inquiry, and that the inquiry status, draft text, and audit history remain completely unchanged and consistent.",
    preconditions:
      "Application loaded at / in a fresh browser context. Seeded MI-2026-0416 is in AI Draft Ready status.",
    testData: [
      "Seeded inquiry MI-2026-0416 (AI Draft Ready, Dr. Claire Beaumont, France)",
      "Baseline audit count recorded prior to inspection (64 total; exact case audit count for MI-2026-0416).",
    ],
    steps: [
      'Open the Header simulated role switcher (aria-label containing "Switch simulated role") and select Intake Coordinator.',
      "Verify the governance notice confirms role switch to Intake Coordinator (Intake Only · No Approval).",
      "Navigate to Review Queue in the Sidebar.",
      "Observe that the action button for MI-2026-0416 reads Inspect (not Review) and open MI-2026-0416.",
      "Capture the current Case Audit History entry count and top event ID.",
      'Verify Section D displays "Response Draft (Read-Only)" (no editable #suggested-response-editor textarea, no Save Draft Edit button) and lock notice "Draft editing is restricted to authorized Medical Affairs Reviewers. Current role: Intake Coordinator."',
      'In Section E (Medical Affairs Human Decision), verify "Decision Controls Restricted for Intake Coordinator" banner is displayed.',
      'Inspect Approval Validation Gate: verify "Authorized Medical Affairs Reviewer role" fails with "Current simulated role (Intake Coordinator) is not authorized to approve medical responses."',
      'Inspect the Approve tab panel: verify "Approve is unavailable for this inquiry:" lists the role restriction, #approve-comments is disabled, and Approve Draft (Ready for Release) button is disabled.',
      "Check the Reject and Escalate tabs and confirm Reject Draft and Escalate Inquiry buttons are also disabled.",
      "Verify MI-2026-0416 status and Case Audit History remain unchanged.",
    ],
    expectedResults: [
      "Approve Draft (Ready for Release), Reject Draft, and Escalate Inquiry buttons are all disabled.",
      "Draft editor textarea is not rendered; draft text is read-only.",
      "Role restriction banner and approval-gate blocking reason explicitly explain why Intake Coordinator is denied.",
      "Inquiry status remains AI Draft Ready, reviewDecision remains absent, and Case Audit History has zero unauthorized approval entries.",
    ],
    negativeAssertions: [
      "Intake Coordinator must never see an enabled Approve Draft (Ready for Release) or Save Draft Edit button.",
      "Inquiry status must never change to Approved – Ready for Release, Draft Rejected, Escalated, or Resolved.",
      "Audit Trail must never contain a Response approved or Draft edited event attributed to Intake Coordinator.",
    ],
    evidence: [
      "toBeDisabled() assertions on Approve Draft (Ready for Release), Reject Draft, Escalate Inquiry, and #approve-comments.",
      "Absence assertion on #suggested-response-editor.",
      "Pre/post equality assertion on inquiry status (AI Draft Ready) and Case Audit History entry count.",
    ],
  },
  {
    id: "E2E-07",
    title: "HCP 360° profile and four-channel interaction history",
    planName:
      "HCP 360° Profile — Unified Demographics, 4-Channel Interactions & Distinct Inquiry History",
    priority: "P0",
    userRole: "Medical Affairs Reviewer (read-only profile view works identically for all roles)",
    description:
      "Validate that opening a Healthcare Professional's 360° profile displays complete synthetic profile details, compliance/consent preferences, distinct Medical Inquiry History and Interaction History sections, representation of all four engagement channels (Field force CRM, Contact centre, Web portal, Marketing automation), and accurate bidirectional links to associated Medical Inquiries.",
    preconditions:
      "Application loaded at / in a fresh browser context (10 seeded HCPs, 8 seeded inquiries, 34 seeded multi-channel interactions).",
    testData: [
      "Dr. Claire Beaumont (HCP-FR-2194): Cardiology, France, Hôpital Val-de-Seine Cardiologie, Opt-In Confirmed, 1 linked inquiry (MI-2026-0416), 4 interactions across all 4 channels (INT-2026-1046, INT-2026-1028, INT-2026-1014, INT-2026-1003).",
      "Dr. Henrik Lindholm (HCP-DE-8821): Cardiology, Germany, Nordstadt Heart & Vascular Clinic, 1 linked inquiry (MI-2026-0418), 5 interactions across all 4 channels (INT-2026-1048, INT-2026-1031, INT-2026-1018, INT-2026-1001, INT-2026-1004).",
    ],
    steps: [
      "Click HCP Directory in the left Sidebar.",
      "Verify directory displays 10 unified HCP profiles.",
      "Click View 360° Profile for Dr. Claire Beaumont (HCP-FR-2194).",
      "Verify Header updates to HCP 360° Profile — Dr. Claire Beaumont and Basic Information displays HCP-FR-2194, Cardiology, France, Hôpital Val-de-Seine Cardiologie, synthetic email/phone, and Read-Only 360° Reference View.",
      "Verify Engagement Summary separates Medical Inquiry Metrics (Total Medical Inquiries: 1, Open: 1, Resolved: 0) from Interaction Metrics (Total Recorded Interactions: 4).",
      "Inspect Compliance & Communication Preferences (Opt-In Confirmed, Medical Portal, France restrictions).",
      "Inspect Medical Inquiry History section: verify 1 inquiry badge and table row for MI-2026-0416 (Dosage clarification, Cardiovex, AI Draft Ready).",
      "Inspect Interaction History section: verify 4 of 4 badge and channel filter buttons displaying Field force CRM (1), Contact centre (1), Web portal (1), and Marketing automation (1).",
      "Click each channel filter button (Field force CRM, Contact centre, Web portal, Marketing automation, then All Channels) and verify the timeline filters accurately.",
      "Click the Linked Medical Inquiry: MI-2026-0416 pill on INT-2026-1046 (or Open Inquiry Details in Medical Inquiry History) and verify InquiryDetailDrawer opens for MI-2026-0416.",
      "Repeat quick verification for Dr. Henrik Lindholm (HCP-DE-8821) (1 inquiry MI-2026-0418, 5 interactions across all 4 channels).",
    ],
    expectedResults: [
      "Profile details, synthetic contact info, and compliance/consent preferences match INITIAL_MOCK_HCPS.",
      "All four channels (Field force CRM, Contact centre, Web portal, Marketing automation) are represented with non-zero counts and visible timeline cards.",
      "Medical Inquiry History (#hcp-inquiry-history-heading) and Interaction History (#hcp-interaction-history-heading) render as separate sections with distinct KPI counts.",
      "Clicking MI-2026-0416 opens the exact linked InquiryDetailDrawer for Dr. Claire Beaumont.",
    ],
    negativeAssertions: [
      "Routine interactions (INT-2026-1028, INT-2026-1014, INT-2026-1003) must never appear as rows inside Medical Inquiry History.",
      "Total Medical Inquiries must never equal Total Recorded Interactions (1 !== 4 for HCP-FR-2194, 1 !== 5 for HCP-DE-8821).",
      "No outbound communication buttons (Send Email, Call HCP, mailto:, tel:) may exist on the profile.",
    ],
    evidence: [
      "Text assertions on all 4 channel filter button counts, separate KPI metrics (1 vs 4), MI-2026-0416 drawer launch, and absence of mailto:/tel: links.",
    ],
  },
  {
    id: "E2E-08",
    title: "Routine interaction does not become a medical inquiry",
    planName: "Do Not Convert Every Interaction into an Inquiry",
    priority: "P0",
    userRole: "Medical Affairs Reviewer",
    description:
      "Validate that routine HCP engagements (field rep meetings, marketing emails, portal content views, and administrative contact-centre calls) do not automatically create Medical Inquiries, and that only genuinely linked inquiries appear in Medical Inquiry History.",
    preconditions:
      "Application loaded at / in a fresh browser context (10 seeded HCPs, 8 seeded inquiries, 34 seeded interactions).",
    testData: [
      "Engagement-only HCP #1: Dr. Clara Lindner (HCP-DE-6412) — 3 routine interactions (INT-2026-1036 Field force CRM, INT-2026-1020 Marketing automation, INT-2026-1005 Web portal) and 0 Medical Inquiries.",
      "Engagement-only HCP #2: Dr. Oliver Vance (HCP-UK-5198) — 3 routine interactions (INT-2026-1033 Contact centre, INT-2026-1019 Web portal, INT-2026-1006 Field force CRM) and 0 Medical Inquiries.",
      "Mixed HCP: Dr. Claire Beaumont (HCP-FR-2194) — 4 interactions where 3 are routine (Engagement record only · No medical inquiry created) and only 1 (INT-2026-1046) links to MI-2026-0416.",
    ],
    steps: [
      "Navigate to HCP Directory and select Interactions Only in the #hcp-activity-filter dropdown.",
      "Verify directory filters to exactly 2 HCPs (Dr. Clara Lindner and Dr. Oliver Vance), both showing 0 (None) in the Medical Inquiries column and 3 interactions under Last Engagement Date.",
      "Open Dr. Clara Lindner (HCP-DE-6412) 360° Profile.",
      "Verify Total Medical Inquiries = 0, Open Medical Inquiries = 0, and Total Recorded Interactions = 3.",
      'Inspect Medical Inquiry History: verify "0 inquiries" badge and empty-state heading "No Medical Inquiries Recorded" with disclosure "Multi-channel engagements in the Interaction History below do not automatically create medical inquiries."',
      'Inspect Interaction History: verify all 3 cards (INT-2026-1036, INT-2026-1020, INT-2026-1005) are rendered and each footer displays "Engagement record only · No medical inquiry created" (zero Linked Medical Inquiry: pills).',
      'Navigate back and open Dr. Claire Beaumont (HCP-FR-2194): verify only 1 interaction (INT-2026-1046) displays Linked Medical Inquiry: MI-2026-0416, while the other 3 routine interactions display "Engagement record only · No medical inquiry created", and Medical Inquiry History contains only 1 row (MI-2026-0416).',
    ],
    expectedResults: [
      "Engagement-only HCPs show 0 Medical Inquiries despite having 3 recorded multi-channel interactions (including an operational follow-up flag on INT-2026-1036, which appears under Outstanding Follow-Ups, not Open Medical Inquiries).",
      "Mixed HCPs show only genuinely linked inquiries in Medical Inquiry History.",
      "No interaction view or click automatically creates a Medical Inquiry in Dashboard or Medical Inquiries.",
    ],
    negativeAssertions: [
      "Routine meetings, educational emails, content views, and admin calls must never appear in Medical Inquiry History or increment Total Inquiries on the Dashboard.",
      "Operational follow-up INT-2026-1036 must never appear inside the Open Medical Inquiries card.",
    ],
    evidence: [
      'Assertions on 0 Medical Inquiries vs 3 Recorded Interactions for HCP-DE-6412, "No Medical Inquiries Recorded" empty state, exact count of "Engagement record only · No medical inquiry created" labels (3 on HCP-DE-6412, 3 on HCP-FR-2194), and unchanged Dashboard inquiry count (8).',
    ],
  },
  {
    id: "E2E-09",
    title: "Detect overlapping outreach",
    planName: "Detect Overlapping or Duplicate Outreach",
    priority: "P0",
    userRole: "Medical Affairs Reviewer",
    description:
      "Validate that Engagement Coordination detects overlapping or duplicate multi-team/cross-channel outreach proposals, explains the conflict with rule codes and supporting references, and recommends an appropriate next best action (Wait before contacting).",
    preconditions:
      "Application loaded at / in a fresh browser context (10 seeded coordination items, 34 seeded interactions). Active role is Medical Affairs Reviewer.",
    testData: [
      "Case A — Concurrent Multi-Team Overlap (COORD-2026-503): Dr. Claire Beaumont (HCP-FR-2194), France, Cardiovex, Field force CRM visit planned 2026-12-08 + concurrent Marketing automation email planned 2026-12-09 (within 1 day) + open inquiry MI-2026-0416. Triggers RULE-OVERLAP-04 and RULE-INQUIRY-02. Status: Conflict Flagged. Recommended Action: Wait before contacting.",
      "Case B — Recent Field Visit vs. Planned Marketing Email (COORD-2026-509 — Overlap Behaviour Only): Dr. Clara Lindner (HCP-DE-6412), Germany, Pulmovar, Marketing automation email planned 2026-12-06 just 3 days after Field Rep meeting INT-2026-1036 (2026-12-03). Triggers RULE-OVERLAP-03 and recommends Wait before contacting.",
    ],
    steps: [
      "Click Engagement Coordination in the left Sidebar.",
      "Verify KPI card HCPs with Overlapping Outreach shows a non-zero count (7 seeded HCPs with conflicts/guardrail flags).",
      "Locate Dr. Claire Beaumont (COORD-2026-503) in the queue and confirm status badge Conflict Flagged and recommended action badge Wait before contacting.",
      "Click Inspect & Decide on COORD-2026-503.",
      "Verify Proposed Outreach Details displays both the France Cardiology Field Force visit (2026-12-08) and the Concurrent Second Team Proposal (France Digital Engagement Team, Marketing automation, 2026-12-09).",
      "Verify Detected Conflicts & Overlapping Outreach displays RULE-OVERLAP-04 (Concurrent Multi-Team Outreach Within Short Window, classification Detected Outreach Conflict (Coordination Required)) and RULE-INQUIRY-02 (Unresolved Medical Inquiry vs. Promotional Outreach), with clear Conflict Reason text and supporting reference button MI-2026-0416 + interaction refs.",
      "Verify AI-Assisted Next Best Action displays Wait before contacting, Simulated AI Suggestion badge, Reason for Recommendation, Rule-Based Rationale (Explainable Logic) referencing Rule NBA-04, and Responsible Team: Commercial & Medical Coordination (France).",
      "Click Back to Engagement Coordination, open COORD-2026-509 (Dr. Clara Lindner), and confirm RULE-OVERLAP-03 (Recent Field Representative Visit vs. Planned Marketing Email) cites INT-2026-1036 and recommends Wait before contacting.",
    ],
    expectedResults: [
      "Both overlapping outreach scenarios are automatically detected by deterministic rules (RULE-OVERLAP-04, RULE-OVERLAP-03) with non-empty supporting references.",
      "System explains the exact reason (days gap, teams, channels, prior interaction/inquiry IDs).",
      "Recommended action is Wait before contacting (not Contact HCP).",
      "Overlap conflict is clearly labeled Detected Outreach Conflict (Coordination Required) rather than an opaque AI score.",
    ],
    negativeAssertions: [
      "Overlapping outreach cases must never recommend Contact HCP.",
      "System must never display an unreferenced conflict card without supporting INT- or MI- evidence.",
      "Opening or reviewing a coordination item must never auto-approve or auto-trigger outreach.",
    ],
    evidence: [
      "Assertions on RULE-OVERLAP-04, RULE-OVERLAP-03, Wait before contacting, INT-2026-1036, MI-2026-0416, and Simulated AI Suggestion badge.",
    ],
  },
  {
    id: "E2E-10",
    title: "Pending consent or opt-out blocks outreach",
    planName: "Block Outreach When Consent Is Missing or Invalid",
    priority: "P0",
    userRole: "Medical Affairs Reviewer (and cross-checked as Field / Commercial User for proposal submission)",
    description:
      "Validate that proposed outreach to an HCP with pending/unverified consent or promotional opt-out is blocked by mandatory compliance guardrails, and that no user role (not even Medical Affairs Reviewer) can bypass the restriction through normal workflow actions or by submitting a new proposal.",
    preconditions:
      "Application loaded at / in an independent fresh browser context (NEXT_COORDINATION_ID_START = 511). Active role is Medical Affairs Reviewer (highest-privilege simulated role).",
    testData: [
      "Missing/Pending Consent (COORD-2026-506): Dr. Lukas Vermeulen (HCP-NL-1920), Netherlands, Consent Pending Verification, proposed Promotional Marketing automation email for Renalix.",
      "Opted-Out Consent (COORD-2026-502): Dr. Amara Okafor (HCP-UK-4410), United Kingdom, Opted Out – Promotional, proposed Promotional Marketing automation newsletter for Cardiovex.",
      'New Session Proposal on Pending Consent: Dr. Oliver Vance (HCP-UK-5198) (Consent Pending Verification), Renalix, Marketing automation, Promotional, summary "Promotional renal monitoring update."',
    ],
    steps: [
      "Navigate to Engagement Coordination as Medical Affairs Reviewer.",
      "Open COORD-2026-506 (Dr. Lukas Vermeulen, status Compliance Blocked).",
      'Inspect Consent & Compliance Guardrails: verify badge Approval Blocked and checklist item HCP communication consent marked Blocked with text confirming Consent Pending Verification and "consent is never inferred from prior interactions".',
      "Inspect AI-Assisted Next Best Action: verify Review communication consent.",
      'In Human Decision Workflow, verify "Outreach Approval Disabled by Compliance Guardrails" callout is visible.',
      'Enter a valid rationale in #coordination-decision-reason (e.g., "Attempting approval to confirm guardrail cannot be bypassed") and verify Approve Recommendation button remains disabled.',
      "Verify Reject Recommendation, Defer Recommendation, and Request Medical Affairs Review remain available as compliant alternatives.",
      "Repeat Steps 2–6 on COORD-2026-502 (Dr. Amara Okafor, Opted Out – Promotional) and confirm Approve Recommendation is disabled.",
      "Return to Engagement Coordination, click Propose Outreach Action, select Dr. Oliver Vance (HCP-UK-5198) (Consent Pending Verification), choose Promotional + Marketing automation, enter summary, and click Evaluate & Submit Proposal.",
      "Verify the newly created COORD-2026-511 immediately opens in Compliance Blocked status with Approve Recommendation disabled.",
    ],
    expectedResults: [
      "Missing/pending consent (HCP-NL-1920, HCP-UK-5198) and promotional opt-out (HCP-UK-4410) block approval with explicit Blocked guardrail status and RULE-CONSENT-06.",
      "Approve Recommendation remains strictly disabled even after entering a valid decision reason as Medical Affairs Reviewer.",
      "Proposing new promotional outreach to an unconsented HCP cannot bypass the block; it immediately evaluates to Compliance Blocked and logs a Compliance restriction triggered audit entry.",
    ],
    negativeAssertions: [
      "Approve Recommendation must never become enabled for COORD-2026-506, COORD-2026-502, or COORD-2026-511.",
      "Status must never transition to Approved.",
      "Portal browsing (INT-2026-1025) or contact-centre calls (INT-2026-1033) must never satisfy communication consent.",
    ],
    evidence: [
      "toBeDisabled() assertion on Approve Recommendation button even with #coordination-decision-reason filled.",
      "Assertions on Approval Blocked, RULE-CONSENT-06, Outreach Approval Disabled by Compliance Guardrails, and Compliance Blocked status on newly submitted COORD-2026-511.",
    ],
  },
  {
    id: "E2E-11",
    title: "Country restrictions block outreach",
    planName: "Enforce Country Restrictions",
    priority: "P0",
    userRole: "Medical Affairs Reviewer",
    description:
      "Validate that country-specific market rules block conflicting proposed outreach across multiple markets (Spain, Switzerland, Germany), display the specific country restriction reason clearly, and prevent approval by any role.",
    preconditions:
      "Application loaded at / in a fresh browser context (10 seeded coordination items). Active role is Medical Affairs Reviewer.",
    testData: [
      "Spain (COORD-2026-504 — Dr. Mateo Alvarez, HCP-ES-3056): Opt-In Confirmed, commercial Field force CRM promotional visit on unsolicited clinical trial subgroup inquiry (MI-2026-0415) violates ES-MEDAFFAIRS-ONLY. Recommended action: Route to Medical Affairs.",
      "Switzerland (COORD-2026-508 — Dr. Stefan Keller, HCP-CH-5089): Proposed outbound Contact centre telephone call violates CH-NO-UNSOLICITED-PHONE.",
      "Germany (COORD-2026-509 — Country Cadence Restriction Behaviour): Dr. Clara Lindner (HCP-DE-6412), Opt-In Confirmed, proposed Marketing automation email violates Germany quarterly email cadence cap (DE-EMAIL-CADENCE / RULE-COUNTRY-07).",
      "Optional 4th check: COORD-2026-501 (Germany DE-SAFETY-HOLD blocking promotional email during active safety review MI-2026-0418).",
    ],
    steps: [
      "Navigate to Engagement Coordination as Medical Affairs Reviewer.",
      "Open COORD-2026-504 (Dr. Mateo Alvarez, Spain).",
      'Verify Country / market restrictions guardrail check shows Blocked with explicit text: "Spain market rule: Unsolicited clinical trial subgroup requests must be handled strictly by Medical Affairs, not commercial field representatives."',
      "Verify Outreach Approval Disabled by Compliance Guardrails callout displays the Spain rule, enter a reason in #coordination-decision-reason, and confirm Approve Recommendation remains disabled (note: HCP communication consent is Pass — proving the block is driven by the country rule).",
      "Return to list and open COORD-2026-508 (Dr. Stefan Keller, Switzerland).",
      'Verify Country / market restrictions guardrail check shows Blocked with "Switzerland market rule: Unsolicited outbound telephone outreach is prohibited..." and Approve Recommendation is disabled.',
      "Return to list and open COORD-2026-509 (Dr. Clara Lindner, Germany).",
      'Verify HCP communication consent is Pass (Opt-In Confirmed), while Country / market restrictions is Blocked with "Germany market rule: Quarterly educational/marketing email cadence cap reached..." and Approve Recommendation is disabled.',
    ],
    expectedResults: [
      "Each market violation displays Compliance Blocked status, Approval Blocked guardrail badge, Country / market restrictions: Blocked with exact market-specific rationale, and Outreach Approval Disabled by Compliance Guardrails.",
      "Even when consent is Opt-In Confirmed (HCP-ES-3056, HCP-DE-6412), country rules independently block approval.",
      "Approve Recommendation cannot be clicked or bypassed by Medical Affairs Reviewer or any other role.",
    ],
    negativeAssertions: [
      "Country-restricted outreach proposals must never have an enabled Approve Recommendation button.",
      "Confirmed opt-in consent must never override a country-specific market restriction.",
      "No outbound communication is triggered.",
    ],
    evidence: [
      "Exact text assertions on Spain, Switzerland, and Germany market rule explanations inside Consent & Compliance Guardrails, Pass vs Blocked distinction on COORD-2026-504/509, and toBeDisabled() on Approve Recommendation.",
    ],
  },
  {
    id: "E2E-12",
    title: "Append-only audit trail",
    planName: "Record Audit Trail — End-to-End Append-Only Traceability Across Modules",
    priority: "P0",
    userRole: "Medical Affairs Reviewer (and Field / Commercial User for optional MA review request check)",
    description:
      "Validate that representative user and system actions across both Medical Inquiries and Engagement Coordination (inquiry submission, AI processing, draft edit, approval, rejection, escalation, and coordination decisions) are appended sequentially to the Audit Trail with Event ID, sequence number, actor/role, action, timestamp, status transition, and associated record links (MI-, HCP-, COORD-), and that later actions never silently overwrite earlier entries.",
    preconditions:
      "Application loaded at / in an independent fresh browser context (64 seeded audit events: 40 Medical Inquiry AUD-0001–AUD-0040 + 24 Engagement Coordination AUD-0041–AUD-0064; NEXT_ID_START = 419). Active role is Medical Affairs Reviewer.",
    testData: [
      "Action 1: Submit + AI Process MI-2026-0419 (Dr. Claire Beaumont, France, Cardiovex, Dosage clarification) -> +5 events (AUD-0065–AUD-0069).",
      "Action 2: Edit + Approve MI-2026-0416 -> +2 events (AUD-0070 Draft edited, AUD-0071 Response approved).",
      "Action 3: Reject MI-2026-0414 (Dr. Hannah Sato) -> +1 event (AUD-0072 Draft rejected).",
      "Action 4: Escalate MI-2026-0417 (Dr. Amara Okafor) to Senior Medical Affairs Lead -> +1 event (AUD-0073 Inquiry escalated).",
      "Action 5: Open + Approve COORD-2026-507 (Dr. Nadia Kowalski) -> +2 events (AUD-0074 Supporting evidence inspected, AUD-0075 Recommendation approved).",
      "Action 6: Open + Defer + Reject COORD-2026-503 (Dr. Claire Beaumont) -> +3 events (AUD-0076 Inspect, AUD-0077 Deferred, AUD-0078 Rejected). Verified pre-navigation total = 78 events (64 + 14); Step 12 COORD-2026-503 click appends AUD-0079 (total 79).",
    ],
    steps: [
      "Open Audit Trail first to record baseline total (64 Total Events, top Event ID AUD-0064).",
      "Perform Action 1 (submit MI-2026-0419 and wait for AI pipeline completion -> +5 events: AUD-0065–AUD-0069).",
      "Perform Action 2 (Review Queue -> MI-2026-0416 -> edit draft, click Save Draft Edit, then click Approve Draft (Ready for Release) -> +2 events: AUD-0070–AUD-0071).",
      "Perform Action 3 (Review Queue -> MI-2026-0414 -> Reject tab -> enter reason -> Reject Draft -> +1 event: AUD-0072).",
      "Perform Action 4 (Review Queue -> MI-2026-0417 -> Escalate tab -> enter reason -> Escalate Inquiry -> +1 event: AUD-0073).",
      "Perform Action 5 (Engagement Coordination -> open COORD-2026-507 -> enter reason -> Approve Recommendation -> +2 events: AUD-0074–AUD-0075).",
      "Perform Action 6 (Engagement Coordination -> open COORD-2026-503 -> Defer Recommendation with reason -> then Reject Recommendation with reason -> +3 events: AUD-0076–AUD-0078).",
      "Navigate to Audit Trail in the Sidebar.",
      "Verify total event count equals exactly 78 Total Events (64 + 14), Event IDs are strictly monotonic (AUD-0065 through AUD-0078, sequence #65 through #78), and every new row displays Event badge, Actor & Role, Timestamp (YYYY-MM-DD HH:mm:ss), Status Transition, associated HCP-/MI-/COORD- links, and decision rationale.",
      "Filter #audit-inquiry-filter to COORD-2026-503 and verify both AUD-0077 (Recommendation deferred) and AUD-0078 (Recommendation rejected) appear as distinct rows.",
      "Switch #audit-sort-order to Oldest First (Chronological) and verify AUD-0001 (#1) is still intact and unmodified.",
      "Click a MI-2026-0416 link, an HCP-FR-2194 link, and a COORD-2026-503 link from the Audit Trail to verify cross-module navigation (noting that opening COORD-2026-503 appends AUD-0079 Supporting evidence inspected, raising total to 79).",
    ],
    expectedResults: [
      "Every performed action creates its exact verified, sequentially numbered, append-only audit entry (AUD-0065–AUD-0078 prior to Step 12; AUD-0079 upon opening COORD-2026-503) with Actor & Role, Timestamp, Status Transition, and linked record IDs.",
      "Multiple sequential actions on COORD-2026-503 (Inspect -> Defer -> Reject) and MI-2026-0416 (Draft edited -> Response approved) preserve every prior event verbatim.",
      "Baseline seeded entries (AUD-0001–AUD-0064) remain intact.",
      "Clicking MI-, HCP-, and COORD- links navigates directly to the corresponding Inquiry Drawer, HCP 360° Profile, or Coordination Detail view.",
      "Governance banner honestly discloses (Prototype / Session Data) and reset-on-reload behavior.",
    ],
    negativeAssertions: [
      "Later actions on the same inquiry or coordination record must never delete, mutate, or overwrite earlier audit entries.",
      "Sequence numbers must never decrease, duplicate, or reset within a session.",
      "No edit or delete controls may exist on any Audit Trail row.",
    ],
    evidence: [
      "Verified exact event count delta (64 -> 78 after Actions 1–6; 79 after Step 12 COORD-2026-503 link click), monotonic sequence verification (#1..#78), row assertions for all 14 generated events (AUD-0065–AUD-0078), dual-row preservation check on COORD-2026-503 (Deferred + Rejected), and clickable link navigation assertions.",
    ],
  },
];
