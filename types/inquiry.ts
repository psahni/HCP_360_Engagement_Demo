import type { CoordinationStatus } from "@/types/coordination";

export type InquiryStatus =
  | "New"
  | "AI Draft Ready"
  | "Pending Medical Review"
  | "Approved – Ready for Release"
  | "Draft Rejected"
  | "Escalated"
  | "Resolved";

export type WorkspaceViewId =
  | "dashboard"
  | "medical-inquiries"
  | "review-queue"
  | "content-library"
  | "hcp-directory"
  | "engagement-coordination"
  | "audit-trail";

export type InquiryPriority = "High" | "Medium" | "Low";

export type InquiryChannel =
  | "Medical Portal"
  | "Email"
  | "Field Medical"
  | "Phone";

export type InquiryTopic =
  | "Dosage clarification"
  | "Product safety question"
  | "Drug interaction question"
  | "Storage information"
  | "Clinical evidence request"
  | "Other";

export type ClassificationCategory =
  | "Dosage clarification"
  | "Product safety"
  | "Drug interaction"
  | "Storage information"
  | "Clinical evidence"
  | "Other";

export type ContentApprovalStatus =
  | "Approved"
  | "Pending Approval"
  | "Draft"
  | "Expired"
  | "Superseded";

export interface ApprovedContentDocument {
  id: string;
  title: string;
  productName: string;
  /** Markets where this synthetic document is authorized for use. */
  applicableCountries: readonly string[];
  /** Inquiry categories addressed by this synthetic document. */
  coveredCategories: readonly ClassificationCategory[];
  /** Synthetic topic terms used for deterministic retrieval matching. */
  keywords: readonly string[];
  approvalStatus: ContentApprovalStatus;
  version: string;
  /** ISO date string (YYYY-MM-DD). */
  effectiveDate: string;
  /** ISO date string (YYYY-MM-DD). */
  expiryDate: string;
  contentSummary: string;
  /** Synthetic approved excerpt demonstrating grounded evidence traceability. */
  sourcePassage: string;
  /** Optional explanation of scope boundaries requiring human review. */
  scopeLimitation?: string;
  /** Optional lowercase triggers that indicate the inquiry touches a scope boundary. */
  scopeLimitationTriggers?: readonly string[];
}

export interface ClassificationResult {
  category: ClassificationCategory;
  priority: InquiryPriority;
  /** Deterministic confidence percentage (0–100). */
  confidence: number;
  explanation: string;
  matchedSignals: readonly string[];
  safetySignalDetected: boolean;
}

export type DocumentValidationOutcome = "Valid Approved" | "Rejected";

export interface DocumentValidationChecks {
  productMatch: boolean;
  topicMatch: boolean;
  countryApplicable: boolean;
  approvalStatusValid: boolean;
  dateWindowValid: boolean;
}

export interface RetrievedContentEvaluation {
  document: ApprovedContentDocument;
  outcome: DocumentValidationOutcome;
  checks: DocumentValidationChecks;
  matchedKeywords: readonly string[];
  rationale: string;
  /** Plain-English explanation of why this document supports (or cannot support) a suggested response. */
  supportExplanation: string;
  rejectionReasons: readonly string[];
  /** True when the inquiry touches a documented clinical scope boundary requiring human review. */
  scopeLimitationTriggered: boolean;
}

export type ContentValidationStatus =
  | "Validated"
  | "Partial / Scope Review Required"
  | "No Valid Approved Content";

export interface ContentValidationResult {
  status: ContentValidationStatus;
  /** ISO date string (YYYY-MM-DD) used for effective/expiry validation. */
  referenceDate: string;
  validDocuments: readonly RetrievedContentEvaluation[];
  rejectedDocuments: readonly RetrievedContentEvaluation[];
  summary: string;
}

export type RoutingOutcome =
  | "AI Draft Ready"
  | "Pending Medical Review"
  | "Escalated";

export interface RoutingDecision {
  outcome: RoutingOutcome;
  reason: string;
  automatedDraftingAllowed: boolean;
  /** Short synthetic draft readiness summary when AI Draft Ready (never auto-sent). */
  suggestedDraftNote?: string;
}

export type ProcessingTriggerType = "seeded" | "automatic" | "reprocess";

export interface InquiryAIProcessingResult {
  classification: ClassificationResult;
  contentValidation: ContentValidationResult;
  routing: RoutingDecision;
  /** Human-readable label indicating whether processing was seeded, automatic, or re-processed. */
  processedLabel: string;
  /** Distinguishes seeded snapshots from automatic submission runs and authorized internal re-runs. */
  triggerType: ProcessingTriggerType;
  /** Total deterministic processing executions recorded for this inquiry. */
  runCount: number;
  /** Optional internal role label when explicitly re-processed by an authorized user. */
  triggeredByRole?: string;
}

export type DemoUserRoleId =
  | "medical-affairs-reviewer"
  | "field-commercial-user"
  | "intake-coordinator"
  | "compliance-auditor";

export interface DemoUserProfile {
  id: DemoUserRoleId;
  initials: string;
  roleTitle: string;
  department: string;
  accessLabel: string;
  permissionSummary: string;
  canSubmitInquiry: boolean;
  canReprocessInquiry: boolean;
  canEditDraft: boolean;
  canApproveResponse: boolean;
  canRejectDraft: boolean;
  canEscalateInquiry: boolean;
  canAuthorizeRelease: boolean;
  /** Milestone 5: Engagement Coordination permissions */
  canProposeCoordination: boolean;
  canDecideCoordination: boolean;
  canRequestMedicalAffairsReview: boolean;
}

export type DraftGovernanceStatus =
  | "AI Draft – Unapproved"
  | "Approved – Ready for Release"
  | "Rejected"
  | "Released (Simulated)";

export interface DraftSourceCitation {
  documentId: string;
  title: string;
  version: string;
  approvalStatus: ContentApprovalStatus;
  applicableCountries: readonly string[];
  effectiveDate: string;
  expiryDate: string;
  sourcePassage: string;
  supportExplanation: string;
}

export interface SuggestedResponseDraft {
  /** Initial deterministic AI-generated draft text (preserved for comparison/reset). */
  aiGeneratedText: string;
  /** Current draft text (editable only by authorized Medical Affairs reviewers when valid evidence exists). */
  currentText: string;
  /** Approved source citations grounding this draft. */
  citations: readonly DraftSourceCitation[];
  /** Number of saved human edits applied to this draft. */
  editCount: number;
  lastEditedBy?: string;
  lastEditedAt?: string;
  draftStatus: DraftGovernanceStatus;
}

export type ReviewDecisionType = "Approved" | "Rejected" | "Escalated";

export interface ReviewDecisionRecord {
  decision: ReviewDecisionType;
  reviewerRole: string;
  decidedAt: string;
  reasonOrComments: string;
  escalatedToTeam?: string;
  nextRequiredAction?: string;
  approvedResponseSnapshot?: string;
  citedDocumentIds?: readonly string[];
  releaseAuthorizedAt?: string;
  releaseAuthorizedBy?: string;
  releaseComments?: string;
}

export interface ApprovalEligibilityResult {
  eligible: boolean;
  blockingReasons: readonly string[];
  checklist: readonly {
    label: string;
    passed: boolean;
    detail: string;
  }[];
}

export type AuditEventType =
  | "Inquiry submitted"
  | "AI classification completed"
  | "Content retrieved and validated"
  | "Workflow routing decision"
  | "Reviewer assigned"
  | "Draft edited"
  | "Response approved"
  | "Draft rejected"
  | "Inquiry escalated"
  | "Final release authorization"
  | "Inquiry re-processed"
  | "Coordination recommendation generated"
  | "Conflict detected"
  | "Supporting evidence inspected"
  | "Recommendation approved"
  | "Recommendation rejected"
  | "Recommendation deferred"
  | "Medical Affairs review requested"
  | "Compliance restriction triggered";

export type AuditActorType = "System" | "Simulated AI" | "Human Reviewer";

export type AuditDomain = "Medical Inquiry" | "Engagement Coordination";

export type AuditStatusValue = InquiryStatus | CoordinationStatus;

export interface AuditLogEntry {
  id: string;
  sequence: number;
  /** Inquiry ID for Medical Inquiry events, or related Inquiry ID when applicable to Coordination events. */
  inquiryId: string;
  /** Shared HCP reference ID (e.g., HCP-DE-8821) for cross-module traceability. */
  hcpId?: string;
  /** Coordination case ID (e.g., COORD-2026-501) for Engagement Coordination events. */
  coordinationId?: string;
  /** Supporting interaction or inquiry IDs referenced by this event. */
  relatedReferenceIds?: readonly string[];
  domain?: AuditDomain;
  event: AuditEventType;
  actor: string;
  actorType: AuditActorType;
  timestamp: string;
  previousStatus?: AuditStatusValue;
  newStatus?: AuditStatusValue;
  decisionReason?: string;
  details: string;
}

export type WorkflowStageId =
  | "inquiry_received"
  | "initial_classification"
  | "approved_content_verification"
  | "medical_affairs_review"
  | "response_approval_closure";

export type WorkflowStageStatus =
  | "Completed"
  | "In Progress"
  | "Pending"
  | "Blocked"
  | "Not Started";

export type WorkflowStageActor =
  | "System Intake"
  | "Simulated AI"
  | "Human Review";

export interface WorkflowStage {
  id: WorkflowStageId;
  label: string;
  status: WorkflowStageStatus;
  actor: WorkflowStageActor;
  /** Only populated when mock data supports an actual recorded event timestamp. */
  timestamp?: string;
  explanation: string;
}

export interface EscalationReviewContext {
  kind: "Escalation" | "Medical Review";
  reason: string;
  missingOrInvestigation: string;
  responsibleTeam: string;
  nextRequiredAction: string;
}

export interface InquiryNextAction {
  summary: string;
  responsible: string;
  proceedingCondition: string;
}

export interface InquiryWorkflowDetails {
  stages: readonly WorkflowStage[];
  escalationContext?: EscalationReviewContext;
  nextAction: InquiryNextAction;
}

export interface MedicalInquiry {
  id: string;
  hcpName: string;
  specialty: string;
  country: string;
  topic: InquiryTopic;
  priority: InquiryPriority;
  status: InquiryStatus;
  receivedAt: string;
  productName: string;
  channel: InquiryChannel;
  /** Short clinical question submitted by the HCP for reviewer context. */
  questionSummary: string;
  /** Extensible identifier for future HCP 360 profile integration. */
  hcpId?: string;
  /** Extensible compliance routing indicator for future reviewer workflow. */
  requiresHumanReview: boolean;
  /** Assigned Medical Affairs reviewer or responsible specialist role. */
  assignedReviewer?: string;
  /** Optional synthetic lifecycle, escalation/review context, and next action metadata. */
  workflow?: InquiryWorkflowDetails;
  /** Optional deterministic simulated AI classification, content retrieval, and routing output. */
  aiProcessing?: InquiryAIProcessingResult;
  /** Optional AI-generated draft grounded in validated approved evidence (never auto-sent). */
  suggestedDraft?: SuggestedResponseDraft;
  /** Most recent human review decision recorded for this inquiry. */
  reviewDecision?: ReviewDecisionRecord;
  /** Append-only list of all human review decisions taken on this inquiry. */
  decisionHistory?: readonly ReviewDecisionRecord[];
}

export interface NewInquiryInput {
  hcpName: string;
  hcpId?: string;
  specialty: string;
  country: string;
  topic: InquiryTopic;
  priority: InquiryPriority;
  productName: string;
  channel: InquiryChannel;
  questionSummary: string;
}

export interface DemoSummaryMetric {
  id: "total" | "pending" | "resolved" | "escalated";
  label: string;
  value: number;
  description: string;
}

export interface DemoNotification {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  unread: boolean;
  targetInquiryId?: string;
  targetView?: WorkspaceViewId;
}
