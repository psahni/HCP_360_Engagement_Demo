import type {
  ApprovalEligibilityResult,
  AuditEventType,
  AuditLogEntry,
  ContentValidationResult,
  DemoUserProfile,
  DraftSourceCitation,
  InquiryStatus,
  InquiryWorkflowDetails,
  MedicalInquiry,
  ReviewDecisionRecord,
  SuggestedResponseDraft,
  WorkflowStage,
} from "@/types/inquiry";

/**
 * Inquiry statuses that require human Medical Affairs attention or follow-up.
 * Excludes closed ("Resolved") records and unprocessed ("New") intake records.
 */
export const REVIEW_QUEUE_STATUSES: readonly InquiryStatus[] = [
  "AI Draft Ready",
  "Pending Medical Review",
  "Escalated",
  "Draft Rejected",
  "Approved – Ready for Release",
];

export const ESCALATION_TARGET_ROLES: readonly string[] = [
  "Pharmacovigilance & Medical Safety Review Lead",
  "Senior Medical Affairs Lead",
  "Medical Information & Content Governance Lead",
  "Regional Regulatory Affairs Liaison",
  "Product Quality & Stability Specialist",
];

export function isInquiryInReviewQueue(inquiry: MedicalInquiry): boolean {
  return REVIEW_QUEUE_STATUSES.includes(inquiry.status);
}

/**
 * Returns the assigned human reviewer or responsible specialist role for an inquiry.
 */
export function getAssignedReviewer(inquiry: MedicalInquiry): string {
  if (inquiry.assignedReviewer) {
    return inquiry.assignedReviewer;
  }
  if (inquiry.workflow?.escalationContext?.responsibleTeam) {
    return inquiry.workflow.escalationContext.responsibleTeam;
  }
  if (inquiry.workflow?.nextAction?.responsible) {
    return inquiry.workflow.nextAction.responsible;
  }
  if (inquiry.status === "Escalated") {
    return `Medical Safety & Senior Medical Affairs (${inquiry.country})`;
  }
  if (inquiry.status === "Resolved") {
    return `Closed — Medical Affairs (${inquiry.country})`;
  }
  return `Medical Affairs Reviewer — ${inquiry.specialty} (${inquiry.country})`;
}

/**
 * Formats a concise human-readable local timestamp for in-session user actions.
 * Call only inside client event handlers (never during initial SSR render).
 */
export function formatSessionTimestamp(date: Date = new Date()): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  const hh = String(date.getHours()).padStart(2, "0");
  const min = String(date.getMinutes()).padStart(2, "0");
  const sec = String(date.getSeconds()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd} ${hh}:${min}:${sec}`;
}

/**
 * Determines whether an inquiry can be processed or re-processed by the simulated AI pipeline.
 * AI is never permitted to overwrite a human reviewer decision or a closed record.
 */
export function canReprocessInquiryRecord(
  inquiry: MedicalInquiry,
  activeUser: DemoUserProfile
): boolean {
  if (!activeUser.canReprocessInquiry) return false;
  if (
    inquiry.status === "Resolved" ||
    inquiry.status === "Approved – Ready for Release" ||
    inquiry.status === "Draft Rejected"
  ) {
    return false;
  }
  // Prevent AI re-processing from overwriting an explicit human escalation decision
  if (inquiry.reviewDecision) {
    return false;
  }
  return true;
}

/**
 * Deterministically builds a synthetic AI-generated response draft grounded strictly
 * in validated, current, country-approved documents.
 * Returns undefined whenever sufficient approved evidence is unavailable.
 */
export function buildSuggestedDraft(
  inquiry: MedicalInquiry,
  contentValidation: ContentValidationResult,
  automatedDraftingAllowed: boolean
): SuggestedResponseDraft | undefined {
  if (
    !automatedDraftingAllowed ||
    contentValidation.status !== "Validated" ||
    contentValidation.validDocuments.length === 0
  ) {
    return undefined;
  }

  const citations: DraftSourceCitation[] = contentValidation.validDocuments.map(
    (evaluation) => ({
      documentId: evaluation.document.id,
      title: evaluation.document.title,
      version: evaluation.document.version,
      approvalStatus: evaluation.document.approvalStatus,
      applicableCountries: evaluation.document.applicableCountries,
      effectiveDate: evaluation.document.effectiveDate,
      expiryDate: evaluation.document.expiryDate,
      sourcePassage: evaluation.document.sourcePassage,
      supportExplanation: evaluation.supportExplanation,
    })
  );

  const primary = citations[0];
  const passageBlocks = citations
    .map(
      (citation) =>
        `${citation.sourcePassage.replace(/^\[Synthetic Excerpt — [^\]]+\]\s*/, "")} [Ref: ${citation.documentId} ${citation.version}]`
    )
    .join("\n\n");

  const referenceSummary = citations
    .map(
      (citation) =>
        `- ${citation.title} (${citation.documentId}, ${citation.version}, ${inquiry.country}-approved, valid ${citation.effectiveDate} to ${citation.expiryDate})`
    )
    .join("\n");

  const aiGeneratedText = [
    `Dear ${inquiry.hcpName},`,
    "",
    `Thank you for contacting Medical Information regarding ${inquiry.productName} (${inquiry.topic}) in ${inquiry.country}. Based on currently approved ${inquiry.country} Medical Information documentation (${primary.documentId} ${primary.version}), please find the relevant scientific information below:`,
    "",
    passageBlocks,
    "",
    "Approved References Cited (Synthetic Demo Library):",
    referenceSummary,
    "",
    "This synthetic response is provided in response to your unsolicited medical inquiry and does not replace individualized clinical judgment or current local prescribing information.",
  ].join("\n");

  return {
    aiGeneratedText,
    currentText: aiGeneratedText,
    citations,
    editCount: 0,
    draftStatus: "AI Draft – Unapproved",
  };
}

/**
 * Evaluates whether the Approve action is permitted for a given inquiry and user role.
 * Enforces role permissions, approved evidence validation, safety gates, and status guards.
 */
export function evaluateApprovalEligibility(
  inquiry: MedicalInquiry,
  activeUser: DemoUserProfile,
  pendingDraftText?: string
): ApprovalEligibilityResult {
  const ai = inquiry.aiProcessing;
  const effectiveDraftText = (
    pendingDraftText ??
    inquiry.suggestedDraft?.currentText ??
    ""
  ).trim();

  const isAuthorizedRole = activeUser.canApproveResponse;
  const isAiProcessed = Boolean(ai);
  const noSafetySignal = Boolean(
    ai &&
      !ai.classification.safetySignalDetected &&
      ai.classification.category !== "Product safety"
  );
  const hasValidatedEvidence = Boolean(
    ai &&
      ai.contentValidation.status === "Validated" &&
      ai.contentValidation.validDocuments.length > 0 &&
      ai.routing.automatedDraftingAllowed
  );
  const statusAllowsApproval = inquiry.status === "AI Draft Ready";
  const hasDraftText = Boolean(inquiry.suggestedDraft && effectiveDraftText.length > 0);

  const checklist = [
    {
      label: "Authorized Medical Affairs Reviewer role",
      passed: isAuthorizedRole,
      detail: isAuthorizedRole
        ? `Signed in as simulated ${activeUser.roleTitle}.`
        : `Current simulated role (${activeUser.roleTitle}) is not authorized to approve medical responses.`,
    },
    {
      label: "No unresolved safety signal or escalation",
      passed: noSafetySignal && inquiry.status !== "Escalated",
      detail:
        inquiry.status === "Escalated"
          ? "Escalated inquiries cannot be approved directly."
          : noSafetySignal
            ? "No product safety or pharmacovigilance signal detected."
            : "Safety signal detected or AI screening incomplete.",
    },
    {
      label: "Sufficient current country-approved evidence",
      passed: hasValidatedEvidence,
      detail: hasValidatedEvidence
        ? `${ai?.contentValidation.validDocuments.length ?? 0} validated ${inquiry.country}-approved document(s) with no triggered scope limitations.`
        : ai?.contentValidation.status === "Partial / Scope Review Required"
          ? "Clinical scope limitation triggered — specialist review/escalation required rather than standard approval."
          : "No sufficient validated country-approved evidence available to support approval.",
    },
    {
      label: "Eligible workflow status & non-empty cited draft",
      passed: statusAllowsApproval && hasDraftText,
      detail:
        inquiry.status === "Draft Rejected"
          ? "Rejected drafts cannot be approved directly."
          : inquiry.status === "Approved – Ready for Release"
            ? "Draft is already approved and awaiting controlled release."
            : inquiry.status === "Resolved"
              ? "Inquiry is closed (Resolved)."
              : statusAllowsApproval && hasDraftText
                ? "AI-generated draft is ready for Medical Affairs sign-off."
                : !isAiProcessed
                  ? "Automated processing has not completed."
                  : "A non-empty cited draft is required before approval.",
    },
  ];

  const blockingReasons = checklist
    .filter((item) => !item.passed)
    .map((item) => item.detail);

  return {
    eligible: blockingReasons.length === 0,
    blockingReasons,
    checklist,
  };
}

function makeAuditEntry(
  sequence: number,
  params: {
    inquiryId: string;
    hcpId?: string;
    event: AuditEventType;
    actor: string;
    actorType: AuditLogEntry["actorType"];
    timestamp: string;
    previousStatus?: InquiryStatus;
    newStatus?: InquiryStatus;
    details: string;
  }
): AuditLogEntry {
  return {
    id: `AUD-${String(sequence).padStart(4, "0")}`,
    sequence,
    domain: "Medical Inquiry",
    ...params,
  };
}

function preserveOrBuildBaseStages(inquiry: MedicalInquiry): WorkflowStage[] {
  const existing = inquiry.workflow?.stages;
  if (existing && existing.length >= 3) {
    return existing.slice(0, 3).map((stage) => ({ ...stage }));
  }

  return [
    {
      id: "inquiry_received",
      label: "Inquiry received",
      status: "Completed",
      actor: "System Intake",
      timestamp: inquiry.receivedAt,
      explanation: `Logged via ${inquiry.channel} for ${inquiry.productName} (${inquiry.country}) and assigned case ID ${inquiry.id}.`,
    },
    {
      id: "initial_classification",
      label: "Initial classification",
      status: "Completed",
      actor: "Simulated AI",
      explanation: inquiry.aiProcessing
        ? `Simulated AI classified this inquiry as ${inquiry.aiProcessing.classification.category} (${inquiry.aiProcessing.classification.confidence}% confidence).`
        : `Categorized as ${inquiry.topic}.`,
    },
    {
      id: "approved_content_verification",
      label: "Approved content verification",
      status:
        inquiry.aiProcessing?.contentValidation.validDocuments.length
          ? "Completed"
          : "Blocked",
      actor: "Simulated AI",
      explanation:
        inquiry.aiProcessing?.contentValidation.summary ??
        `Checked ${inquiry.country}-approved ${inquiry.productName} content.`,
    },
  ];
}

export interface ReviewActionResult {
  ok: boolean;
  error?: string;
  updatedInquiry?: MedicalInquiry;
  newAuditEntries: AuditLogEntry[];
}

/**
 * Records a human edit to an AI-generated draft (only permitted for authorized
 * Medical Affairs reviewers on eligible AI Draft Ready inquiries).
 */
export function applyDraftEdit(
  inquiry: MedicalInquiry,
  updatedText: string,
  actor: DemoUserProfile,
  timestamp: string,
  nextSequence: number
): ReviewActionResult {
  if (!actor.canEditDraft) {
    return {
      ok: false,
      error: `${actor.roleTitle} is not authorized to edit medical response drafts.`,
      newAuditEntries: [],
    };
  }

  if (inquiry.status !== "AI Draft Ready" || !inquiry.suggestedDraft) {
    return {
      ok: false,
      error: "Draft editing is only available when a valid unapproved AI draft exists.",
      newAuditEntries: [],
    };
  }

  const trimmed = updatedText.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: "Response draft cannot be empty.",
      newAuditEntries: [],
    };
  }

  if (updatedText === inquiry.suggestedDraft.currentText) {
    return {
      ok: false,
      error: "No changes detected in the draft.",
      newAuditEntries: [],
    };
  }

  const nextEditCount = inquiry.suggestedDraft.editCount + 1;
  const updatedDraft: SuggestedResponseDraft = {
    ...inquiry.suggestedDraft,
    currentText: updatedText,
    editCount: nextEditCount,
    lastEditedBy: `${actor.roleTitle} (Simulated)`,
    lastEditedAt: timestamp,
    draftStatus: "AI Draft – Unapproved",
  };

  const updatedInquiry: MedicalInquiry = {
    ...inquiry,
    suggestedDraft: updatedDraft,
  };

  const entry = makeAuditEntry(nextSequence, {
    inquiryId: inquiry.id,
    hcpId: inquiry.hcpId,
    event: "Draft edited",
    actor: `${actor.roleTitle} (Simulated)`,
    actorType: "Human Reviewer",
    timestamp,
    previousStatus: inquiry.status,
    newStatus: inquiry.status,
    details: `Saved draft revision #${nextEditCount} grounded in ${updatedDraft.citations.map((c) => `${c.documentId} ${c.version}`).join(", ")}. Draft remains unapproved until explicit sign-off.`,
  });

  return {
    ok: true,
    updatedInquiry,
    newAuditEntries: [entry],
  };
}

/**
 * Approves a verified draft response. Moves inquiry to "Approved – Ready for Release"
 * (never directly to "Resolved" and never sends automatically).
 */
export function applyApproveDecision(
  inquiry: MedicalInquiry,
  comments: string,
  actor: DemoUserProfile,
  timestamp: string,
  nextSequence: number,
  unsavedDraftText?: string
): ReviewActionResult {
  const eligibility = evaluateApprovalEligibility(
    inquiry,
    actor,
    unsavedDraftText
  );
  if (!eligibility.eligible) {
    return {
      ok: false,
      error: eligibility.blockingReasons[0] ?? "Approval conditions are not satisfied.",
      newAuditEntries: [],
    };
  }

  const auditEntries: AuditLogEntry[] = [];
  let workingInquiry = inquiry;
  let seq = nextSequence;

  // If the reviewer modified the draft text directly before clicking Approve,
  // record the Draft edited audit event first so nothing is lost silently.
  if (
    typeof unsavedDraftText === "string" &&
    workingInquiry.suggestedDraft &&
    unsavedDraftText !== workingInquiry.suggestedDraft.currentText
  ) {
    const editResult = applyDraftEdit(
      workingInquiry,
      unsavedDraftText,
      actor,
      timestamp,
      seq
    );
    if (!editResult.ok || !editResult.updatedInquiry) {
      return editResult;
    }
    workingInquiry = editResult.updatedInquiry;
    auditEntries.push(...editResult.newAuditEntries);
    seq += editResult.newAuditEntries.length;
  }

  const trimmedComments =
    comments.trim() ||
    "Verified medical accuracy, country applicability, and cited approved references. Approved for controlled release.";

  const draft = workingInquiry.suggestedDraft;
  if (!draft) {
    return {
      ok: false,
      error: "A grounded suggested draft is required before approval.",
      newAuditEntries: [],
    };
  }
  const citedIds = draft.citations.map((c) => `${c.documentId} (${c.version})`);

  const updatedDraft: SuggestedResponseDraft = {
    ...draft,
    draftStatus: "Approved – Ready for Release",
  };

  const decisionRecord: ReviewDecisionRecord = {
    decision: "Approved",
    reviewerRole: `${actor.roleTitle} (Simulated)`,
    decidedAt: timestamp,
    reasonOrComments: trimmedComments,
    approvedResponseSnapshot: updatedDraft.currentText,
    citedDocumentIds: citedIds,
  };

  const baseStages = preserveOrBuildBaseStages(workingInquiry);
  const updatedWorkflow: InquiryWorkflowDetails = {
    stages: [
      ...baseStages,
      {
        id: "medical_affairs_review",
        label: "Medical Affairs review",
        status: "Completed",
        actor: "Human Review",
        timestamp,
        explanation: `Approved by ${actor.roleTitle} (Simulated). Comments: ${trimmedComments}`,
      },
      {
        id: "response_approval_closure",
        label: "Response approval and closure",
        status: "Pending",
        actor: "Human Review",
        explanation:
          "Human Medical Affairs approval recorded. Response is ready for separate controlled release and closure — never sent automatically.",
      },
    ],
    nextAction: {
      summary:
        "Human approval is recorded. Complete the separate controlled release authorization and closure step when ready (no automated external sending).",
      responsible: `Medical Affairs Release Authorization (${workingInquiry.country})`,
      proceedingCondition:
        "Separate authorized controlled-release confirmation to record delivery and close the inquiry as Resolved.",
    },
  };

  const previousStatus = workingInquiry.status;
  const newStatus: InquiryStatus = "Approved – Ready for Release";

  const updatedInquiry: MedicalInquiry = {
    ...workingInquiry,
    status: newStatus,
    requiresHumanReview: true,
    assignedReviewer: `Medical Affairs Release Authorization (${workingInquiry.country})`,
    suggestedDraft: updatedDraft,
    reviewDecision: decisionRecord,
    decisionHistory: [...(workingInquiry.decisionHistory ?? []), decisionRecord],
    workflow: updatedWorkflow,
  };

  auditEntries.push(
    makeAuditEntry(seq, {
      inquiryId: workingInquiry.id,
      hcpId: workingInquiry.hcpId,
      event: "Response approved",
      actor: `${actor.roleTitle} (Simulated)`,
      actorType: "Human Reviewer",
      timestamp,
      previousStatus,
      newStatus,
      details: `Approved response referencing ${citedIds.join(", ")}. Reviewer comments: ${trimmedComments} (Awaiting separate controlled release — not sent automatically.)`,
    })
  );

  return {
    ok: true,
    updatedInquiry,
    newAuditEntries: auditEntries,
  };
}

/**
 * Rejects an inquiry draft/pathway with a mandatory reason.
 * Keeps the inquiry open in "Draft Rejected" for human follow-up.
 */
export function applyRejectDecision(
  inquiry: MedicalInquiry,
  reason: string,
  actor: DemoUserProfile,
  timestamp: string,
  nextSequence: number
): ReviewActionResult {
  if (!actor.canRejectDraft) {
    return {
      ok: false,
      error: `${actor.roleTitle} is not authorized to reject medical review drafts.`,
      newAuditEntries: [],
    };
  }

  if (
    inquiry.status === "Resolved" ||
    inquiry.status === "Approved – Ready for Release" ||
    inquiry.status === "New"
  ) {
    return {
      ok: false,
      error: `Inquiries in status "${inquiry.status}" cannot be rejected from the review panel.`,
      newAuditEntries: [],
    };
  }

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return {
      ok: false,
      error: "A rejection reason is required before rejecting this inquiry.",
      newAuditEntries: [],
    };
  }

  const decisionRecord: ReviewDecisionRecord = {
    decision: "Rejected",
    reviewerRole: `${actor.roleTitle} (Simulated)`,
    decidedAt: timestamp,
    reasonOrComments: trimmedReason,
    nextRequiredAction:
      "Determine compliant human-authored follow-up or escalate to a specialist Medical Affairs team.",
  };

  const baseStages = preserveOrBuildBaseStages(inquiry);
  const responsibleTeam = `Medical Affairs Follow-Up Lead — ${inquiry.specialty} (${inquiry.country})`;
  const updatedWorkflow: InquiryWorkflowDetails = {
    stages: [
      ...baseStages,
      {
        id: "medical_affairs_review",
        label: "Medical Affairs review",
        status: "In Progress",
        actor: "Human Review",
        timestamp,
        explanation: `Draft rejected by ${actor.roleTitle} (Simulated). Reason: ${trimmedReason}`,
      },
      {
        id: "response_approval_closure",
        label: "Response approval and closure",
        status: "Blocked",
        actor: "Human Review",
        explanation:
          "Blocked because the draft was rejected. A rejected inquiry cannot be treated as approved and requires documented human follow-up.",
      },
    ],
    escalationContext: {
      kind: "Medical Review",
      reason: `Reviewer rejected the suggested response pathway: ${trimmedReason}`,
      missingOrInvestigation:
        "Draft marked as rejected. Medical Affairs must determine an alternate compliant human-authored scientific response or escalate.",
      responsibleTeam,
      nextRequiredAction:
        "Review rejection rationale, gather any needed medical evidence, or escalate to a specialist team for follow-up.",
    },
    nextAction: {
      summary: `Draft rejected (${trimmedReason}). Follow-up required by ${responsibleTeam} to determine an appropriate compliant pathway or escalate.`,
      responsible: responsibleTeam,
      proceedingCondition:
        "Documented human follow-up resolution or specialist escalation; rejected drafts cannot be approved or sent.",
    },
  };

  const previousStatus = inquiry.status;
  const newStatus: InquiryStatus = "Draft Rejected";

  const updatedInquiry: MedicalInquiry = {
    ...inquiry,
    status: newStatus,
    requiresHumanReview: true,
    assignedReviewer: responsibleTeam,
    suggestedDraft: inquiry.suggestedDraft
      ? {
          ...inquiry.suggestedDraft,
          draftStatus: "Rejected",
        }
      : undefined,
    reviewDecision: decisionRecord,
    decisionHistory: [...(inquiry.decisionHistory ?? []), decisionRecord],
    workflow: updatedWorkflow,
  };

  const entry = makeAuditEntry(nextSequence, {
    inquiryId: inquiry.id,
    hcpId: inquiry.hcpId,
    event: "Draft rejected",
    actor: `${actor.roleTitle} (Simulated)`,
    actorType: "Human Reviewer",
    timestamp,
    previousStatus,
    newStatus,
    details: `Rejection reason: ${trimmedReason}. Inquiry remains open for Medical Affairs follow-up.`,
  });

  return {
    ok: true,
    updatedInquiry,
    newAuditEntries: [entry],
  };
}

/**
 * Escalates an inquiry to a specified responsible team/role with a mandatory reason.
 * Blocks response approval and updates workflow timeline, escalation context, and Next Action.
 */
export function applyEscalateDecision(
  inquiry: MedicalInquiry,
  reason: string,
  responsibleTeam: string,
  actor: DemoUserProfile,
  timestamp: string,
  nextSequence: number
): ReviewActionResult {
  if (!actor.canEscalateInquiry) {
    return {
      ok: false,
      error: `${actor.roleTitle} is not authorized to escalate medical review inquiries.`,
      newAuditEntries: [],
    };
  }

  if (
    inquiry.status === "Resolved" ||
    inquiry.status === "Approved – Ready for Release" ||
    inquiry.status === "New"
  ) {
    return {
      ok: false,
      error: `Inquiries in status "${inquiry.status}" cannot be escalated from the review panel.`,
      newAuditEntries: [],
    };
  }

  const trimmedReason = reason.trim();
  const trimmedTeam = responsibleTeam.trim();
  if (!trimmedReason) {
    return {
      ok: false,
      error: "An escalation reason is required before escalating this inquiry.",
      newAuditEntries: [],
    };
  }
  if (!trimmedTeam) {
    return {
      ok: false,
      error: "Please specify the responsible team or role for this escalation.",
      newAuditEntries: [],
    };
  }

  const formattedTeam = trimmedTeam.includes(inquiry.country)
    ? trimmedTeam
    : `${trimmedTeam} (${inquiry.country})`;

  const nextRequiredAction = `Investigate escalation rationale ("${trimmedReason}"), evaluate any safety or content-governance gaps, and determine an authorized human-authored response pathway.`;

  const decisionRecord: ReviewDecisionRecord = {
    decision: "Escalated",
    reviewerRole: `${actor.roleTitle} (Simulated)`,
    decidedAt: timestamp,
    reasonOrComments: trimmedReason,
    escalatedToTeam: formattedTeam,
    nextRequiredAction,
  };

  const baseStages = preserveOrBuildBaseStages(inquiry);
  const updatedWorkflow: InquiryWorkflowDetails = {
    stages: [
      ...baseStages,
      {
        id: "medical_affairs_review",
        label: "Medical Affairs review",
        status: "In Progress",
        actor: "Human Review",
        timestamp,
        explanation: `Escalated by ${actor.roleTitle} (Simulated) to ${formattedTeam}. Reason: ${trimmedReason}`,
      },
      {
        id: "response_approval_closure",
        label: "Response approval and closure",
        status: "Blocked",
        actor: "Human Review",
        explanation:
          "Response remains blocked pending specialist escalation investigation and formal Medical Affairs resolution.",
      },
    ],
    escalationContext: {
      kind: "Escalation",
      reason: trimmedReason,
      missingOrInvestigation:
        inquiry.workflow?.escalationContext?.missingOrInvestigation ??
        `Escalated by human Medical Affairs reviewer for specialist investigation by ${formattedTeam}.`,
      responsibleTeam: formattedTeam,
      nextRequiredAction,
    },
    nextAction: {
      summary: `${formattedTeam} must investigate this escalated inquiry (${trimmedReason}) before any response pathway can be considered.`,
      responsible: formattedTeam,
      proceedingCondition:
        "Documented specialist escalation clearance and authorized human Medical Affairs approval; response remains blocked.",
    },
  };

  const previousStatus = inquiry.status;
  const newStatus: InquiryStatus = "Escalated";

  const updatedInquiry: MedicalInquiry = {
    ...inquiry,
    status: newStatus,
    requiresHumanReview: true,
    assignedReviewer: formattedTeam,
    suggestedDraft: inquiry.suggestedDraft
      ? {
          ...inquiry.suggestedDraft,
          draftStatus: "Rejected",
        }
      : undefined,
    reviewDecision: decisionRecord,
    decisionHistory: [...(inquiry.decisionHistory ?? []), decisionRecord],
    workflow: updatedWorkflow,
  };

  const entry = makeAuditEntry(nextSequence, {
    inquiryId: inquiry.id,
    hcpId: inquiry.hcpId,
    event: "Inquiry escalated",
    actor: `${actor.roleTitle} (Simulated)`,
    actorType: "Human Reviewer",
    timestamp,
    previousStatus,
    newStatus,
    details: `Escalated to ${formattedTeam}. Reason: ${trimmedReason} Next action: ${nextRequiredAction}`,
  });

  return {
    ok: true,
    updatedInquiry,
    newAuditEntries: [entry],
  };
}

/**
 * Separate controlled release & closure step (simulated — never sends external messages).
 * Only permitted on "Approved – Ready for Release" inquiries by an authorized Medical Affairs Reviewer.
 */
export function applyControlledRelease(
  inquiry: MedicalInquiry,
  releaseComments: string,
  actor: DemoUserProfile,
  timestamp: string,
  nextSequence: number
): ReviewActionResult {
  if (!actor.canAuthorizeRelease) {
    return {
      ok: false,
      error: `${actor.roleTitle} is not authorized to record final release authorization.`,
      newAuditEntries: [],
    };
  }

  if (inquiry.status !== "Approved – Ready for Release" || !inquiry.reviewDecision) {
    return {
      ok: false,
      error:
        "Controlled release can only be recorded after human Medical Affairs approval is complete.",
      newAuditEntries: [],
    };
  }

  const trimmedComments =
    releaseComments.trim() ||
    "Controlled release authorized and logged in prototype audit trail (simulated — no external message sent).";

  const updatedDecision: ReviewDecisionRecord = {
    ...inquiry.reviewDecision,
    releaseAuthorizedAt: timestamp,
    releaseAuthorizedBy: `${actor.roleTitle} (Simulated)`,
    releaseComments: trimmedComments,
  };

  const baseStages = preserveOrBuildBaseStages(inquiry);
  const existingReviewStage = inquiry.workflow?.stages.find(
    (s) => s.id === "medical_affairs_review"
  );

  const updatedWorkflow: InquiryWorkflowDetails = {
    stages: [
      ...baseStages,
      existingReviewStage ?? {
        id: "medical_affairs_review",
        label: "Medical Affairs review",
        status: "Completed",
        actor: "Human Review",
        timestamp: inquiry.reviewDecision.decidedAt,
        explanation: `Approved by ${inquiry.reviewDecision.reviewerRole}.`,
      },
      {
        id: "response_approval_closure",
        label: "Response approval and closure",
        status: "Completed",
        actor: "Human Review",
        timestamp,
        explanation: `Controlled release authorized by ${actor.roleTitle} (Simulated) and inquiry closed as Resolved. ${trimmedComments}`,
      },
    ],
    nextAction: {
      summary:
        "No further action required. Human approval and separate controlled release authorization have been logged (simulated demo closure).",
      responsible: `Closed — Medical Affairs (${inquiry.country})`,
      proceedingCondition:
        "Workflow complete. Any follow-up question from this HCP opens a new tracked inquiry.",
    },
  };

  const previousStatus = inquiry.status;
  const newStatus: InquiryStatus = "Resolved";

  const updatedInquiry: MedicalInquiry = {
    ...inquiry,
    status: newStatus,
    requiresHumanReview: false,
    assignedReviewer: `Closed — Medical Affairs (${inquiry.country})`,
    suggestedDraft: inquiry.suggestedDraft
      ? {
          ...inquiry.suggestedDraft,
          draftStatus: "Released (Simulated)",
        }
      : undefined,
    reviewDecision: updatedDecision,
    decisionHistory: [...(inquiry.decisionHistory ?? [])],
    workflow: updatedWorkflow,
  };

  const entry = makeAuditEntry(nextSequence, {
    inquiryId: inquiry.id,
    hcpId: inquiry.hcpId,
    event: "Final release authorization",
    actor: `${actor.roleTitle} (Simulated)`,
    actorType: "Human Reviewer",
    timestamp,
    previousStatus,
    newStatus,
    details: `Separate controlled release authorized and inquiry closed as Resolved. Notes: ${trimmedComments}`,
  });

  return {
    ok: true,
    updatedInquiry,
    newAuditEntries: [entry],
  };
}

/**
 * Generates append-only audit entries when a new inquiry is submitted.
 */
export function createSubmissionAuditEntry(
  inquiry: MedicalInquiry,
  submittedByRole: string,
  timestamp: string,
  nextSequence: number
): AuditLogEntry {
  return makeAuditEntry(nextSequence, {
    inquiryId: inquiry.id,
    hcpId: inquiry.hcpId,
    event: "Inquiry submitted",
    actor: `${submittedByRole} (Simulated) via ${inquiry.channel}`,
    actorType: "System",
    timestamp,
    newStatus: "New",
    details: `Submitted inquiry for ${inquiry.hcpName} (${inquiry.country}, ${inquiry.productName} — ${inquiry.topic}, ${inquiry.priority} priority).`,
  });
}

/**
 * Generates append-only audit entries when simulated AI processing completes.
 */
export function createProcessingAuditEntries(
  processed: MedicalInquiry,
  mode: "initial" | "reprocess",
  previousStatus: InquiryStatus,
  timestamp: string,
  startSequence: number,
  triggeredByRole?: string
): AuditLogEntry[] {
  const ai = processed.aiProcessing;
  if (!ai) return [];

  const entries: AuditLogEntry[] = [];
  let seq = startSequence;

  if (mode === "reprocess") {
    entries.push(
      makeAuditEntry(seq++, {
        inquiryId: processed.id,
        hcpId: processed.hcpId,
        event: "Inquiry re-processed",
        actor: `${triggeredByRole ?? "Medical Affairs Reviewer"} (Simulated)`,
        actorType: "Human Reviewer",
        timestamp,
        previousStatus,
        newStatus: processed.status,
        details: `Authorized internal re-processing run #${ai.runCount} executed.`,
      })
    );
  }

  entries.push(
    makeAuditEntry(seq++, {
      inquiryId: processed.id,
      hcpId: processed.hcpId,
      event: "AI classification completed",
      actor: "Simulated AI Classifier",
      actorType: "Simulated AI",
      timestamp,
      details: `Classified as ${ai.classification.category} (${ai.classification.priority} priority, ${ai.classification.confidence}% confidence).${
        ai.classification.safetySignalDetected
          ? " Safety signal detected — mandatory escalation triggered."
          : ""
      }`,
    })
  );

  entries.push(
    makeAuditEntry(seq++, {
      inquiryId: processed.id,
      hcpId: processed.hcpId,
      event: "Content retrieved and validated",
      actor: "Simulated AI Content Validator",
      actorType: "Simulated AI",
      timestamp,
      details: `${ai.contentValidation.status}: ${ai.contentValidation.validDocuments.length} valid approved, ${ai.contentValidation.rejectedDocuments.length} rejected (checked against ${ai.contentValidation.referenceDate}). ${ai.contentValidation.summary}`,
    })
  );

  entries.push(
    makeAuditEntry(seq++, {
      inquiryId: processed.id,
      hcpId: processed.hcpId,
      event: "Workflow routing decision",
      actor: "Simulated AI Compliance Router",
      actorType: "Simulated AI",
      timestamp,
      previousStatus,
      newStatus: processed.status,
      details: `${ai.routing.outcome}: ${ai.routing.reason}`,
    })
  );

  entries.push(
    makeAuditEntry(seq++, {
      inquiryId: processed.id,
      hcpId: processed.hcpId,
      event: "Reviewer assigned",
      actor: "System Workflow Routing",
      actorType: "System",
      timestamp,
      details: `Assigned to ${getAssignedReviewer(processed)} for mandatory human Medical Affairs review.`,
    })
  );

  return entries;
}

/**
 * Deterministically builds the initial append-only audit trail for seeded mock inquiries
 * using only their existing seeded timestamps (SSR-safe, zero hydration drift).
 */
export function buildSeededAuditLog(
  inquiries: readonly MedicalInquiry[]
): AuditLogEntry[] {
  // Process oldest to newest so sequence numbers reflect chronological order
  const chronological = [...inquiries].reverse();
  const entries: AuditLogEntry[] = [];
  let seq = 1;

  for (const inquiry of chronological) {
    const stages = inquiry.workflow?.stages ?? [];
    const receivedTs = stages[0]?.timestamp ?? inquiry.receivedAt;
    const classTs = stages[1]?.timestamp ?? inquiry.receivedAt;
    const contentTs = stages[2]?.timestamp ?? classTs;
    const reviewTs = stages[3]?.timestamp ?? contentTs;
    const closureTs = stages[4]?.timestamp ?? reviewTs;

    entries.push(
      makeAuditEntry(seq++, {
        inquiryId: inquiry.id,
        hcpId: inquiry.hcpId,
        event: "Inquiry submitted",
        actor: `System Intake (${inquiry.channel})`,
        actorType: "System",
        timestamp: receivedTs,
        newStatus: "New",
        details: `Logged inquiry from ${inquiry.hcpName} (${inquiry.specialty}, ${inquiry.country}) regarding ${inquiry.productName} — ${inquiry.topic}.`,
      })
    );

    if (!inquiry.aiProcessing) {
      continue;
    }

    const { classification, contentValidation, routing } = inquiry.aiProcessing;

    entries.push(
      makeAuditEntry(seq++, {
        inquiryId: inquiry.id,
        hcpId: inquiry.hcpId,
        event: "AI classification completed",
        actor: "Simulated AI Classifier",
        actorType: "Simulated AI",
        timestamp: classTs,
        details: `Classified as ${classification.category} (${classification.priority} priority, ${classification.confidence}% confidence). ${classification.explanation}`,
      })
    );

    entries.push(
      makeAuditEntry(seq++, {
        inquiryId: inquiry.id,
        hcpId: inquiry.hcpId,
        event: "Content retrieved and validated",
        actor: "Simulated AI Content Validator",
        actorType: "Simulated AI",
        timestamp: contentTs,
        details: `${contentValidation.status}: ${contentValidation.validDocuments.length} valid approved, ${contentValidation.rejectedDocuments.length} rejected. ${contentValidation.summary}`,
      })
    );

    entries.push(
      makeAuditEntry(seq++, {
        inquiryId: inquiry.id,
        hcpId: inquiry.hcpId,
        event: "Workflow routing decision",
        actor: "Simulated AI Compliance Router",
        actorType: "Simulated AI",
        timestamp: contentTs,
        previousStatus: "New",
        newStatus: routing.outcome,
        details: `${routing.outcome}: ${routing.reason}`,
      })
    );

    entries.push(
      makeAuditEntry(seq++, {
        inquiryId: inquiry.id,
        hcpId: inquiry.hcpId,
        event: "Reviewer assigned",
        actor: "System Workflow Routing",
        actorType: "System",
        timestamp: reviewTs,
        details: `Assigned to ${getAssignedReviewer(inquiry)} for mandatory human Medical Affairs oversight.`,
      })
    );

    if (inquiry.status === "Resolved" && inquiry.reviewDecision) {
      entries.push(
        makeAuditEntry(seq++, {
          inquiryId: inquiry.id,
          hcpId: inquiry.hcpId,
          event: "Response approved",
          actor: inquiry.reviewDecision.reviewerRole,
          actorType: "Human Reviewer",
          timestamp: inquiry.reviewDecision.decidedAt,
          previousStatus: "AI Draft Ready",
          newStatus: "Approved – Ready for Release",
          details: `Approved response grounded in ${
            inquiry.reviewDecision.citedDocumentIds?.join(", ") ??
            "validated country-approved references"
          }. Comments: ${inquiry.reviewDecision.reasonOrComments}`,
        })
      );

      entries.push(
        makeAuditEntry(seq++, {
          inquiryId: inquiry.id,
          hcpId: inquiry.hcpId,
          event: "Final release authorization",
          actor:
            inquiry.reviewDecision.releaseAuthorizedBy ??
            inquiry.reviewDecision.reviewerRole,
          actorType: "Human Reviewer",
          timestamp: inquiry.reviewDecision.releaseAuthorizedAt ?? closureTs,
          previousStatus: "Approved – Ready for Release",
          newStatus: "Resolved",
          details:
            inquiry.reviewDecision.releaseComments ??
            "Controlled release authorized and simulated demo inquiry closed as Resolved.",
        })
      );
    }
  }

  return entries;
}
