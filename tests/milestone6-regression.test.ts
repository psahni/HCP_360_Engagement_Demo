import assert from "node:assert/strict";
import {
  APPROVED_CONTENT_LIBRARY,
  CONTENT_VALIDATION_REFERENCE_DATE,
} from "@/data/approved-content";
import {
  INITIAL_COORDINATION_DECISIONS,
  INITIAL_PROPOSED_OUTREACHES,
} from "@/data/mock-coordination";
import {
  INITIAL_MOCK_HCPS,
  INITIAL_MOCK_INTERACTIONS,
  INTERACTION_CHANNELS,
} from "@/data/mock-hcps";
import {
  DEMO_USER_PROFILES,
  INITIAL_AUDIT_LOG,
  INITIAL_MOCK_INQUIRIES,
} from "@/data/mock-inquiries";
import {
  applyCoordinationDecision,
  buildAllCoordinationItems,
  buildSeededCoordinationAuditEntries,
  validateCoordinationDataConsistency,
} from "@/lib/engagement-coordination";
import {
  computeHCPEngagementSummary,
  getHCPInquiries,
  getHCPInteractions,
  validateHCPDataConsistency,
} from "@/lib/hcp-insights";
import {
  classifyInquiry,
  determineRoutingDecision,
  processInquiry,
  retrieveAndValidateContent,
} from "@/lib/inquiry-processor";
import {
  applyApproveDecision,
  applyControlledRelease,
  applyDraftEdit,
  applyEscalateDecision,
  applyRejectDecision,
  canReprocessInquiryRecord,
  evaluateApprovalEligibility,
} from "@/lib/review-workflow";

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

function requireFound<T>(value: T | undefined, label: string): T {
  assert.ok(value !== undefined, `Expected to find ${label}`);
  return value;
}

const medicalReviewer = requireFound(
  DEMO_USER_PROFILES.find((u) => u.id === "medical-affairs-reviewer"),
  "medical-affairs-reviewer"
);
const fieldCommercial = requireFound(
  DEMO_USER_PROFILES.find((u) => u.id === "field-commercial-user"),
  "field-commercial-user"
);
const intakeCoordinator = requireFound(
  DEMO_USER_PROFILES.find((u) => u.id === "intake-coordinator"),
  "intake-coordinator"
);
const complianceAuditor = requireFound(
  DEMO_USER_PROFILES.find((u) => u.id === "compliance-auditor"),
  "compliance-auditor"
);

runTest("M6-1. Content Library includes active approved plus expired, pending, draft, and future-effective exclusions", () => {
  assert.ok(APPROVED_CONTENT_LIBRARY.length >= 15);
  const statuses = new Set(APPROVED_CONTENT_LIBRARY.map((d) => d.approvalStatus));
  assert.ok(statuses.has("Approved"));
  assert.ok(statuses.has("Expired"));
  assert.ok(statuses.has("Pending Approval"));
  assert.ok(statuses.has("Draft"));

  const hasFutureEffective = APPROVED_CONTENT_LIBRARY.some(
    (d) => d.approvalStatus === "Approved" && d.effectiveDate > CONTENT_VALIDATION_REFERENCE_DATE
  );
  assert.ok(hasFutureEffective, "Expected a future-effective document for date-window validation");
});

runTest("M6-2. Stakeholder Journey Step 2 — Medical Inquiry Handling: Draftable vs Escalated vs Reject/Escalate & No Auto-Send", () => {
  // 1) Draftable case (MI-2026-0416 — Dr. Claire Beaumont, France, Cardiovex Dosage)
  const draftable = requireFound(
    INITIAL_MOCK_INQUIRIES.find((i) => i.id === "MI-2026-0416"),
    "MI-2026-0416"
  );
  const cls = classifyInquiry(draftable);
  const val = retrieveAndValidateContent(draftable, cls);
  const route = determineRoutingDecision(draftable, cls, val);
  assert.equal(route.outcome, "AI Draft Ready");
  assert.equal(route.automatedDraftingAllowed, true);
  assert.ok(val.validDocuments.some((d) => d.document.id === "DOC-CVX-FR-104"));
  assert.ok(val.rejectedDocuments.some((d) => d.document.id === "DOC-CVX-FR-089"));

  // Draft edit -> Approve -> Separate Controlled Release -> Resolved
  const edited = applyDraftEdit(
    draftable,
    `${draftable.suggestedDraft?.currentText ?? ""}\n\nReviewed by Cardiology Medical Affairs.`,
    medicalReviewer,
    "2026-12-06 11:00:00",
    500
  );
  assert.equal(edited.ok, true);
  assert.equal(edited.newAuditEntries[0]?.event, "Draft edited");

  const approved = applyApproveDecision(
    requireFound(edited.updatedInquiry, "edited inquiry"),
    "Confirmed FR SmPC citation and dosing window.",
    medicalReviewer,
    "2026-12-06 11:01:00",
    501
  );
  assert.equal(approved.ok, true);
  assert.equal(approved.updatedInquiry?.status, "Approved – Ready for Release");

  const released = applyControlledRelease(
    requireFound(approved.updatedInquiry, "approved inquiry"),
    "Simulated controlled release recorded; no external email sent.",
    medicalReviewer,
    "2026-12-06 11:02:00",
    502
  );
  assert.equal(released.ok, true);
  assert.equal(released.updatedInquiry?.status, "Resolved");

  // 2) Rejection & Escalation paths with mandatory reason
  const rejectEmpty = applyRejectDecision(
    draftable,
    "   ",
    medicalReviewer,
    "2026-12-06 11:03:00",
    503
  );
  assert.equal(rejectEmpty.ok, false);

  const rejected = applyRejectDecision(
    draftable,
    "Requires bespoke patient-subgroup wording from Cardiology lead.",
    medicalReviewer,
    "2026-12-06 11:04:00",
    504
  );
  assert.equal(rejected.ok, true);
  assert.equal(rejected.updatedInquiry?.status, "Draft Rejected");

  const escalated = applyEscalateDecision(
    draftable,
    "Escalating to Senior Medical Affairs Lead for additional safety verification.",
    "Senior Medical Affairs Lead",
    medicalReviewer,
    "2026-12-06 11:05:00",
    505
  );
  assert.equal(escalated.ok, true);
  assert.equal(escalated.updatedInquiry?.status, "Escalated");

  // 3) Safety inquiry (MI-2026-0418) cannot be drafted or approved
  const safetyCase = requireFound(
    INITIAL_MOCK_INQUIRIES.find((i) => i.id === "MI-2026-0418"),
    "MI-2026-0418"
  );
  assert.equal(safetyCase.suggestedDraft, undefined);
  const safetyElig = evaluateApprovalEligibility(safetyCase, medicalReviewer);
  assert.equal(safetyElig.eligible, false);

  // 4) Unprocessed seeded New inquiry (MI-2026-0413) can be triaged by authorized reviewer, not auditor
  const newCase = requireFound(
    INITIAL_MOCK_INQUIRIES.find((i) => i.id === "MI-2026-0413"),
    "MI-2026-0413"
  );
  assert.equal(canReprocessInquiryRecord(newCase, medicalReviewer), true);
  assert.equal(canReprocessInquiryRecord(newCase, complianceAuditor), false);
  const triagedNew = processInquiry(newCase, {
    triggerType: "automatic",
    processedTimestamp: "2026-12-06 11:06:00",
  });
  assert.equal(triagedNew.status, "Pending Medical Review");
  assert.equal(triagedNew.aiProcessing?.routing.automatedDraftingAllowed, false);
});

runTest("M6-3. Stakeholder Journey Step 3 — Primary demo HCPs show 4 distinct channels & separate Inquiry vs Interaction histories", () => {
  for (const hcpId of ["HCP-DE-8821", "HCP-FR-2194"]) {
    const hcpInquiries = getHCPInquiries(hcpId, INITIAL_MOCK_INQUIRIES);
    const hcpInteractions = getHCPInteractions(
      hcpId,
      INITIAL_MOCK_INTERACTIONS,
      INITIAL_MOCK_INQUIRIES
    );
    const summary = computeHCPEngagementSummary(hcpInquiries, hcpInteractions);
    assert.ok(summary.totalMedicalInquiries >= 1, `${hcpId} should have linked inquiries`);
    assert.ok(summary.totalRecordedInteractions >= 4, `${hcpId} should have >= 4 interactions`);

    const observedChannels = new Set(hcpInteractions.map((i) => i.channel));
    for (const ch of INTERACTION_CHANNELS) {
      assert.ok(
        observedChannels.has(ch),
        `Primary demo HCP ${hcpId} is missing channel "${ch}"`
      );
    }
  }

  // Engagement-only HCPs prove interactions do NOT create inquiries
  for (const hcpId of ["HCP-DE-6412", "HCP-UK-5198"]) {
    const hcpInquiries = getHCPInquiries(hcpId, INITIAL_MOCK_INQUIRIES);
    const hcpInteractions = getHCPInteractions(
      hcpId,
      INITIAL_MOCK_INTERACTIONS,
      INITIAL_MOCK_INQUIRIES
    );
    assert.equal(hcpInquiries.length, 0);
    assert.ok(hcpInteractions.length >= 3);
  }
});

runTest("M6-4. Stakeholder Journey Step 4 & 5 — Coordination guardrails, clean team names, role boundaries, and Audit Trail traceability", () => {
  const items = buildAllCoordinationItems({
    proposals: INITIAL_PROPOSED_OUTREACHES,
    hcps: INITIAL_MOCK_HCPS,
    inquiries: INITIAL_MOCK_INQUIRIES,
    interactions: INITIAL_MOCK_INTERACTIONS,
    decisionsByCoordId: INITIAL_COORDINATION_DECISIONS,
  });

  // Zero data consistency errors
  assert.equal(
    validateHCPDataConsistency(
      INITIAL_MOCK_HCPS,
      INITIAL_MOCK_INQUIRIES,
      INITIAL_MOCK_INTERACTIONS
    ).length,
    0
  );
  assert.equal(
    validateCoordinationDataConsistency(
      items,
      INITIAL_MOCK_HCPS,
      INITIAL_MOCK_INQUIRIES,
      INITIAL_MOCK_INTERACTIONS
    ).length,
    0
  );

  // Responsible team strings never duplicate country name like "United Kingdom ... (United Kingdom)"
  for (const item of items) {
    const team = item.recommendation.responsibleTeam;
    const countryCount = team.split(item.country).length - 1;
    assert.ok(
      countryCount <= 1,
      `Duplicate country in responsibleTeam for ${item.id}: "${team}"`
    );
  }

  // Non-authorized roles cannot approve medical inquiries
  const draftable = requireFound(
    INITIAL_MOCK_INQUIRIES.find((i) => i.id === "MI-2026-0416"),
    "MI-2026-0416"
  );
  for (const role of [fieldCommercial, intakeCoordinator, complianceAuditor]) {
    const res = applyApproveDecision(
      draftable,
      "Unauthorized attempt",
      role,
      "2026-12-06 11:10:00",
      600
    );
    assert.equal(res.ok, false, `${role.roleTitle} should not be able to approve inquiries`);
  }

  // Compliance Auditor is strictly read-only everywhere
  assert.equal(complianceAuditor.canSubmitInquiry, false);
  assert.equal(complianceAuditor.canReprocessInquiry, false);
  assert.equal(complianceAuditor.canEditDraft, false);
  assert.equal(complianceAuditor.canApproveResponse, false);
  assert.equal(complianceAuditor.canRejectDraft, false);
  assert.equal(complianceAuditor.canEscalateInquiry, false);
  assert.equal(complianceAuditor.canAuthorizeRelease, false);
  assert.equal(complianceAuditor.canProposeCoordination, false);
  assert.equal(complianceAuditor.canDecideCoordination, false);
  assert.equal(complianceAuditor.canRequestMedicalAffairsReview, false);

  // Consent & country restrictions cannot be bypassed even by Medical Affairs Reviewer
  for (const blockedHcpId of ["HCP-DE-8821", "HCP-UK-4410", "HCP-ES-3056", "HCP-NL-1920", "HCP-CH-5089", "HCP-DE-6412"]) {
    const item = requireFound(
      items.find((i) => i.hcpId === blockedHcpId),
      blockedHcpId
    );
    const attempt = applyCoordinationDecision({
      item,
      decision: "Approved",
      reason: "Attempt to bypass guardrail",
      actor: medicalReviewer,
      timestamp: "2026-12-06 11:15:00",
      nextAuditSequence: 610,
      decisionIndex: 50,
    });
    assert.equal(attempt.ok, false, `Expected ${blockedHcpId} approval to be blocked`);
  }

  // Combined seeded Audit Trail preserves sequential Event IDs and cross-module traceability
  const combinedAudit = [
    ...INITIAL_AUDIT_LOG,
    ...buildSeededCoordinationAuditEntries(items, INITIAL_AUDIT_LOG.length + 1),
  ];
  assert.ok(combinedAudit.length > INITIAL_AUDIT_LOG.length);
  for (let i = 0; i < combinedAudit.length; i++) {
    assert.equal(combinedAudit[i].sequence, i + 1);
  }
});

console.log("\nAll Milestone 6 & Full-Platform Regression tests PASSED.");
