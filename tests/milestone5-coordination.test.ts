import assert from "node:assert/strict";
import {
  INITIAL_COORDINATION_DECISIONS,
  INITIAL_PROPOSED_OUTREACHES,
  NEXT_BEST_ACTIONS,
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
  buildCoordinationItem,
  buildSeededCoordinationAuditEntries,
  createEvidenceInspectionAuditEntry,
  createProposalAuditEntries,
  createSessionProposedOutreach,
  evaluateCoordinationActionPermissions,
  validateCoordinationDataConsistency,
} from "@/lib/engagement-coordination";
import {
  computeHCPEngagementInsights,
  computeHCPEngagementSummary,
  createSessionHCPProfile,
  getHCPInquiries,
  getHCPInteractions,
  validateHCPDataConsistency,
} from "@/lib/hcp-insights";
import { evaluateInquiryProcessing } from "@/lib/inquiry-processor";
import {
  applyApproveDecision,
  applyControlledRelease,
  evaluateApprovalEligibility,
} from "@/lib/review-workflow";
import type { AuditEventType } from "@/types/inquiry";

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

const seededItems = buildAllCoordinationItems({
  proposals: INITIAL_PROPOSED_OUTREACHES,
  hcps: INITIAL_MOCK_HCPS,
  inquiries: INITIAL_MOCK_INQUIRIES,
  interactions: INITIAL_MOCK_INTERACTIONS,
  decisionsByCoordId: INITIAL_COORDINATION_DECISIONS,
});

runTest("1. Data consistency across HCPs, Inquiries, Interactions, and Coordination", () => {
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
      seededItems,
      INITIAL_MOCK_HCPS,
      INITIAL_MOCK_INQUIRIES,
      INITIAL_MOCK_INTERACTIONS
    ).length,
    0
  );
  assert.equal(seededItems.length, 10);
});

runTest("2. All 4 engagement channels represented in interactions and proposals", () => {
  const interactionChannels = new Set(
    INITIAL_MOCK_INTERACTIONS.map((i) => i.channel)
  );
  const proposedChannels = new Set(
    INITIAL_PROPOSED_OUTREACHES.map((p) => p.proposedChannel)
  );
  for (const ch of INTERACTION_CHANNELS) {
    assert.ok(interactionChannels.has(ch), `Missing interaction channel: ${ch}`);
    assert.ok(proposedChannels.has(ch), `Missing proposed channel: ${ch}`);
  }
});

runTest("3. Deterministic conflict detection rules and supporting references (M5-AC4, M5-AC5)", () => {
  const deSafety = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-DE-8821"),
    "HCP-DE-8821"
  );
  assert.ok(deSafety.conflicts.some((c) => c.ruleCode === "RULE-SAFETY-01"));
  assert.ok(
    deSafety.conflicts[0].supportingReferences.some(
      (r) => r.kind === "Medical Inquiry" && r.id === "MI-2026-0418"
    )
  );

  const frMulti = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-FR-2194"),
    "HCP-FR-2194"
  );
  assert.ok(frMulti.conflicts.some((c) => c.ruleCode === "RULE-OVERLAP-04"));
  assert.ok(
    frMulti.conflicts.some(
      (c) =>
        c.classification ===
        "Detected Outreach Conflict (Coordination Required)"
    )
  );

  const deFieldMkt = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-DE-6412"),
    "HCP-DE-6412"
  );
  assert.ok(
    deFieldMkt.conflicts.some((c) => c.ruleCode === "RULE-OVERLAP-03")
  );
  assert.ok(
    deFieldMkt.conflicts.some((c) =>
      c.supportingReferences.some((r) => r.id === "INT-2026-1036")
    )
  );

  const ukOptOut = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-UK-4410"),
    "HCP-UK-4410"
  );
  assert.ok(
    ukOptOut.conflicts.some((c) => c.ruleCode === "RULE-CONTACT-05")
  );

  // Every detected conflict across all items must have >= 1 supporting reference
  for (const item of seededItems) {
    for (const conflict of item.conflicts) {
      assert.ok(
        conflict.supportingReferences.length > 0,
        `Conflict ${conflict.id} lacks supporting references`
      );
    }
  }
});

runTest("4. All 6 AI-Assisted Next Best Actions covered with rationale & responsible team (M5-AC6)", () => {
  const actionsSeen = new Set(
    seededItems.map((i) => i.recommendation.recommendedAction)
  );
  for (const action of NEXT_BEST_ACTIONS) {
    assert.ok(actionsSeen.has(action), `Missing Next Best Action: ${action}`);
  }
  for (const item of seededItems) {
    assert.equal(item.recommendation.isSimulatedAI, true);
    assert.ok(item.recommendation.reason.length > 10);
    assert.ok(item.recommendation.responsibleTeam.length > 5);
    assert.ok(item.recommendation.ruleBasedRationale.length > 10);
  }
});

runTest("5. Consent guardrails block missing/invalid/opted-out promotional outreach (M5-AC9)", () => {
  // Pending consent (Netherlands)
  const nlPending = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-NL-1920"),
    "HCP-NL-1920"
  );
  assert.equal(nlPending.guardrails.consentBlocked, true);
  assert.equal(nlPending.guardrails.approvalPermitted, false);
  const nlAttempt = applyCoordinationDecision({
    item: nlPending,
    decision: "Approved",
    reason: "Attempting approval despite pending consent",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:00:00",
    nextAuditSequence: 200,
    decisionIndex: 10,
  });
  assert.equal(nlAttempt.ok, false);
  assert.equal(
    nlAttempt.newAuditEntries[0]?.event,
    "Compliance restriction triggered"
  );

  // Opted out promotional (UK)
  const ukOptOut = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-UK-4410"),
    "HCP-UK-4410"
  );
  assert.equal(ukOptOut.guardrails.consentBlocked, true);
  assert.equal(ukOptOut.guardrails.approvalPermitted, false);

  // Non-promotional follow-up on limited consent (US) is NOT blindly blocked
  const usFollowUp = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-US-7742"),
    "HCP-US-7742"
  );
  assert.equal(usFollowUp.guardrails.approvalPermitted, true);
  assert.equal(
    usFollowUp.recommendation.recommendedAction,
    "Follow up on an existing interaction"
  );

  // Session-created HCP defaults to pending consent and blocks approval
  const sessionHcp = createSessionHCPProfile({
    hcpName: "Dr. Session Test",
    specialty: "Cardiology",
    country: "Germany",
    sequenceNumber: 1,
  });
  const created = createSessionProposedOutreach({
    input: {
      hcpId: sessionHcp.hcpId,
      productName: "Cardiovex",
      topic: "Hypertension",
      proposedChannel: "Marketing automation",
      proposingTeam: "Commercial Team",
      activityType: "Promotional",
      plannedDate: "2026-12-08",
      summary: "Test promotional campaign",
    },
    actor: fieldCommercial,
    timestamp: "2026-12-06 10:05:00",
    sequenceNumber: 600,
  });
  assert.equal(created.ok, true);
  const evalSession = buildCoordinationItem({
    proposal: requireFound(created.proposal, "created proposal"),
    profile: sessionHcp,
    inquiries: [],
    interactions: [],
    decisionHistory: [],
  });
  assert.equal(evalSession.guardrails.consentBlocked, true);
  assert.equal(evalSession.guardrails.approvalPermitted, false);
});

runTest("6. Country restrictions prevent conflicting outreach approval (M5-AC10)", () => {
  // Spain: commercial field rep blocked on unsolicited clinical evidence subgroup inquiry
  const esItem = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-ES-3056"),
    "HCP-ES-3056"
  );
  assert.equal(esItem.guardrails.countryRestrictionBlocked, true);
  assert.equal(esItem.guardrails.approvalPermitted, false);

  // Switzerland: unsolicited Contact centre telephone outreach blocked
  const chItem = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-CH-5089"),
    "HCP-CH-5089"
  );
  assert.equal(chItem.guardrails.countryRestrictionBlocked, true);
  assert.equal(chItem.guardrails.approvalPermitted, false);

  // Germany: quarterly email cadence cap blocks additional marketing email
  const deCadence = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-DE-6412"),
    "HCP-DE-6412"
  );
  assert.equal(deCadence.guardrails.countryRestrictionBlocked, true);
  assert.equal(deCadence.guardrails.approvalPermitted, false);
});

runTest("7. Unresolved safety inquiry triggers Medical Affairs review and blocks promotional approval (M5-AC11)", () => {
  const deSafety = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-DE-8821"),
    "HCP-DE-8821"
  );
  assert.equal(deSafety.guardrails.safetyHoldBlocked, true);
  assert.equal(deSafety.guardrails.approvalPermitted, false);
  assert.equal(
    deSafety.recommendation.recommendedAction,
    "Route to Medical Affairs"
  );

  // Field/Commercial user CAN request Medical Affairs review with reason
  const maReq = applyCoordinationDecision({
    item: deSafety,
    decision: "Medical Affairs Review Requested",
    reason: "Routing to Medical Affairs due to escalated bradycardia inquiry MI-2026-0418.",
    actor: fieldCommercial,
    timestamp: "2026-12-06 10:10:00",
    nextAuditSequence: 210,
    decisionIndex: 11,
  });
  assert.equal(maReq.ok, true);
  assert.equal(
    maReq.decisionRecord?.newStatus,
    "Medical Affairs Review Requested"
  );
  assert.equal(
    maReq.newAuditEntries[0]?.event,
    "Medical Affairs review requested"
  );
});

runTest("8. Human decisions (Approve/Reject/Defer/Request MA Review) require reason and enforce roles (M5-AC7, M5-AC8)", () => {
  const caClean = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-CA-6105"),
    "HCP-CA-6105"
  );
  assert.equal(caClean.guardrails.approvalPermitted, true);

  // Missing reason rejected
  const emptyReason = applyCoordinationDecision({
    item: caClean,
    decision: "Approved",
    reason: "   ",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:15:00",
    nextAuditSequence: 220,
    decisionIndex: 12,
  });
  assert.equal(emptyReason.ok, false);

  // Compliance Auditor is strictly read-only
  const auditorPerms = evaluateCoordinationActionPermissions(
    caClean,
    complianceAuditor
  );
  assert.equal(auditorPerms.canApprove, false);
  assert.equal(auditorPerms.canReject, false);
  assert.equal(auditorPerms.canDefer, false);
  assert.equal(auditorPerms.canRequestMedicalReview, false);
  const auditorPropose = createSessionProposedOutreach({
    input: {
      hcpId: "HCP-CA-6105",
      productName: "Neuroclir",
      topic: "Test",
      proposedChannel: "Web portal",
      proposingTeam: "Team",
      activityType: "Non-promotional (Medical / Operational)",
      plannedDate: "2026-12-10",
      summary: "Test",
    },
    actor: complianceAuditor,
    timestamp: "2026-12-06 10:16:00",
    sequenceNumber: 601,
  });
  assert.equal(auditorPropose.ok, false);

  // Field/Commercial user can propose and request Medical Affairs review, cannot finalize Approve/Reject/Defer
  const fcPerms = evaluateCoordinationActionPermissions(
    caClean,
    fieldCommercial
  );
  assert.equal(fcPerms.canApprove, false);
  assert.equal(fcPerms.canReject, false);
  assert.equal(fcPerms.canDefer, false);
  assert.equal(fcPerms.canRequestMedicalReview, true);

  // Intake Coordinator is read-only for coordination
  const icPerms = evaluateCoordinationActionPermissions(
    caClean,
    intakeCoordinator
  );
  assert.equal(icPerms.canApprove, false);
  assert.equal(icPerms.canRequestMedicalReview, false);

  // Medical Affairs Reviewer can Approve, Reject, Defer, and Request MA Review on eligible items
  const approveOk = applyCoordinationDecision({
    item: caClean,
    decision: "Approved",
    reason: "Confirmed CASL consent and resolved MI-2026-0412.",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:17:00",
    nextAuditSequence: 221,
    decisionIndex: 13,
  });
  assert.equal(approveOk.ok, true);
  assert.equal(approveOk.newAuditEntries[0]?.event, "Recommendation approved");

  const deferOk = applyCoordinationDecision({
    item: caClean,
    decision: "Deferred",
    reason: "Deferring to next clinic review cycle.",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:18:00",
    nextAuditSequence: 222,
    decisionIndex: 14,
  });
  assert.equal(deferOk.ok, true);
  assert.equal(deferOk.newAuditEntries[0]?.event, "Recommendation deferred");

  const rejectOk = applyCoordinationDecision({
    item: caClean,
    decision: "Rejected",
    reason: "Not required this quarter.",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:19:00",
    nextAuditSequence: 223,
    decisionIndex: 15,
  });
  assert.equal(rejectOk.ok, true);
  assert.equal(rejectOk.newAuditEntries[0]?.event, "Recommendation rejected");
});

runTest("9. All 8 Milestone 5 Audit Trail event types recorded with required metadata (M5-AC12)", () => {
  const seededCoordAudit = buildSeededCoordinationAuditEntries(
    seededItems,
    INITIAL_AUDIT_LOG.length + 1
  );
  const caClean = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-CA-6105"),
    "HCP-CA-6105"
  );
  const deSafety = requireFound(
    seededItems.find((i) => i.hcpId === "HCP-DE-8821"),
    "HCP-DE-8821"
  );

  const inspected = createEvidenceInspectionAuditEntry({
    item: deSafety,
    actor: complianceAuditor,
    timestamp: "2026-12-06 10:20:00",
    sequence: 300,
    inspectionContext: "Audit inspection of safety hold",
  });
  const approved = applyCoordinationDecision({
    item: caClean,
    decision: "Approved",
    reason: "Approved next step",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:21:00",
    nextAuditSequence: 301,
    decisionIndex: 20,
  });
  const rejected = applyCoordinationDecision({
    item: deSafety,
    decision: "Rejected",
    reason: "Rejected promotional campaign during safety review",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:22:00",
    nextAuditSequence: 302,
    decisionIndex: 21,
  });
  const deferred = applyCoordinationDecision({
    item: deSafety,
    decision: "Deferred",
    reason: "Deferred pending PV clearance",
    actor: medicalReviewer,
    timestamp: "2026-12-06 10:23:00",
    nextAuditSequence: 303,
    decisionIndex: 22,
  });
  const maReq = applyCoordinationDecision({
    item: deSafety,
    decision: "Medical Affairs Review Requested",
    reason: "Escalated to Medical Affairs",
    actor: fieldCommercial,
    timestamp: "2026-12-06 10:24:00",
    nextAuditSequence: 304,
    decisionIndex: 23,
  });
  const proposalEntries = createProposalAuditEntries({
    item: deSafety,
    actor: fieldCommercial,
    timestamp: "2026-12-06 10:25:00",
    startSequence: 305,
  });

  const allAudit = [
    ...seededCoordAudit,
    inspected,
    ...approved.newAuditEntries,
    ...rejected.newAuditEntries,
    ...deferred.newAuditEntries,
    ...maReq.newAuditEntries,
    ...proposalEntries,
  ];

  const requiredEvents: AuditEventType[] = [
    "Coordination recommendation generated",
    "Conflict detected",
    "Supporting evidence inspected",
    "Recommendation approved",
    "Recommendation rejected",
    "Recommendation deferred",
    "Medical Affairs review requested",
    "Compliance restriction triggered",
  ];

  const observed = new Set(allAudit.map((e) => e.event));
  for (const evt of requiredEvents) {
    assert.ok(observed.has(evt), `Missing required audit event: ${evt}`);
  }

  for (const entry of allAudit) {
    assert.ok(entry.id.startsWith("AUD-"), `Missing Event ID on ${entry.event}`);
    assert.ok(entry.hcpId, `Missing hcpId on ${entry.event}`);
    assert.ok(entry.actor.length > 0, `Missing actor on ${entry.event}`);
    assert.ok(entry.timestamp.length > 0, `Missing timestamp on ${entry.event}`);
    assert.ok(entry.details.length > 0, `Missing details on ${entry.event}`);
  }
});

runTest("10. Existing Milestone 1-4 Medical Inquiry & HCP 360 functionality remains intact (M5-AC15)", () => {
  // M2/M3: Inquiry processing & approval workflow
  const frInquiry = requireFound(
    INITIAL_MOCK_INQUIRIES.find((i) => i.id === "MI-2026-0416"),
    "MI-2026-0416"
  );
  const aiEval = evaluateInquiryProcessing(frInquiry);
  assert.equal(aiEval.routing.outcome, "AI Draft Ready");
  const elig = evaluateApprovalEligibility(frInquiry, medicalReviewer);
  assert.equal(elig.eligible, true);
  const approvedInq = applyApproveDecision(
    frInquiry,
    "Verified FR SmPC",
    medicalReviewer,
    "2026-12-06 10:30:00",
    400
  );
  assert.equal(approvedInq.ok, true);
  assert.equal(
    approvedInq.updatedInquiry?.status,
    "Approved – Ready for Release"
  );
  const released = applyControlledRelease(
    requireFound(approvedInq.updatedInquiry, "updated inquiry"),
    "Controlled release simulated",
    medicalReviewer,
    "2026-12-06 10:31:00",
    401
  );
  assert.equal(released.ok, true);
  assert.equal(released.updatedInquiry?.status, "Resolved");

  // M4: HCP 360° summary & insights keep inquiries separate from interactions
  const lindholmInquiries = getHCPInquiries(
    "HCP-DE-8821",
    INITIAL_MOCK_INQUIRIES
  );
  const lindholmInteractions = getHCPInteractions(
    "HCP-DE-8821",
    INITIAL_MOCK_INTERACTIONS,
    INITIAL_MOCK_INQUIRIES
  );
  const summary = computeHCPEngagementSummary(
    lindholmInquiries,
    lindholmInteractions
  );
  assert.equal(summary.totalMedicalInquiries, 1);
  assert.equal(summary.totalRecordedInteractions, 5);

  const insights = computeHCPEngagementInsights(
    lindholmInquiries,
    lindholmInteractions
  );
  assert.equal(insights.openMedicalInquiries.length, 1);
  assert.equal(insights.outstandingFollowUps.length, 1);
});

console.log("\nAll 10 Milestone 5 & Regression deterministic tests PASSED.");
