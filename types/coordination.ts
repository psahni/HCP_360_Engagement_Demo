import type { ConsentStatus, InteractionChannel } from "@/types/hcp";

export type OutreachActivityType =
  | "Promotional"
  | "Non-promotional (Medical / Operational)";

export type ConflictRiskLevel = "High" | "Medium" | "Low" | "None";

export type CoordinationStatus =
  | "Pending Decision"
  | "Conflict Flagged"
  | "Compliance Blocked"
  | "Medical Affairs Review Requested"
  | "Approved"
  | "Rejected"
  | "Deferred";

export type NextBestActionType =
  | "Contact HCP"
  | "Wait before contacting"
  | "Follow up on an existing interaction"
  | "Route to Medical Affairs"
  | "Review communication consent"
  | "No action required";

export type CoordinationDecisionType =
  | "Approved"
  | "Rejected"
  | "Deferred"
  | "Medical Affairs Review Requested";

export interface ProposedOutreach {
  /** Unique coordination record ID (e.g., COORD-2026-501). */
  id: string;
  /** Shared HCP reference ID matching HCPProfile.hcpId. */
  hcpId: string;
  productName: string;
  topic: string;
  proposedChannel: InteractionChannel;
  proposingTeam: string;
  activityType: OutreachActivityType;
  /** Planned date (YYYY-MM-DD). */
  plannedDate: string;
  summary: string;
  /** Optional second simultaneous team proposal to represent multi-team overlap. */
  concurrentProposal?: {
    channel: InteractionChannel;
    team: string;
    plannedDate: string;
    summary: string;
  };
  /** True when the record represents a coordination hold / no outbound proposal queued. */
  noOutboundPlanned?: boolean;
  /** True when created dynamically during the current browser session. */
  isSessionProposed?: boolean;
  createdByRole?: string;
  createdAt?: string;
  isSynthetic: true;
}

export interface SupportingEvidenceRef {
  kind: "Interaction" | "Medical Inquiry";
  id: string;
  label: string;
  dateOrStatus: string;
  channel?: string;
}

export interface DetectedOutreachConflict {
  id: string;
  ruleCode: string;
  ruleTitle: string;
  hcpId: string;
  hcpName: string;
  productName: string;
  topic: string;
  /** Clearly distinguishes coordination conflicts from confirmed compliance violations. */
  classification:
    | "Detected Outreach Conflict (Coordination Required)"
    | "Safety / Medical Hold Required"
    | "Compliance Restriction Triggered";
  previousInteractionSummary: string;
  proposedOutreachSummary: string;
  reason: string;
  riskLevel: ConflictRiskLevel;
  supportingReferences: readonly SupportingEvidenceRef[];
}

export interface ComplianceGuardrailCheck {
  id:
    | "consent"
    | "preferred_channel"
    | "country_restriction"
    | "unresolved_inquiries"
    | "overlapping_outreach"
    | "activity_classification";
  label: string;
  status: "Pass" | "Warning" | "Blocked";
  detail: string;
  blocking: boolean;
}

export interface ComplianceGuardrailEvaluation {
  approvalPermitted: boolean;
  consentBlocked: boolean;
  countryRestrictionBlocked: boolean;
  safetyHoldBlocked: boolean;
  blockingReasons: readonly string[];
  warningReasons: readonly string[];
  checks: readonly ComplianceGuardrailCheck[];
}

export interface CoordinationRecommendation {
  recommendedAction: NextBestActionType;
  reason: string;
  supportingReferences: readonly SupportingEvidenceRef[];
  countryContext: string;
  marketContext: string;
  consentStatus: ConsentStatus;
  preferredChannel: string;
  responsibleTeam: string;
  ruleBasedRationale: string;
  requiresMedicalAffairsReview: boolean;
  isSimulatedAI: true;
}

export interface CoordinationDecisionRecord {
  id: string;
  decision: CoordinationDecisionType;
  actor: string;
  actorRole: string;
  decidedAt: string;
  previousStatus: CoordinationStatus;
  newStatus: CoordinationStatus;
  reason: string;
}

export interface CoordinationItem {
  id: string;
  hcpId: string;
  hcpName: string;
  specialty: string;
  country: string;
  organization: string;
  productName: string;
  recentTopic: string;
  lastInteractionChannel: InteractionChannel;
  lastEngagementDate: string;
  lastEngagementSortKey: string;
  status: CoordinationStatus;
  proposedOutreach: ProposedOutreach;
  conflicts: readonly DetectedOutreachConflict[];
  highestRiskLevel: ConflictRiskLevel;
  guardrails: ComplianceGuardrailEvaluation;
  recommendation: CoordinationRecommendation;
  latestDecision?: CoordinationDecisionRecord;
  decisionHistory: readonly CoordinationDecisionRecord[];
  isSynthetic: true;
}

export interface ProposeOutreachInput {
  hcpId: string;
  productName: string;
  topic: string;
  proposedChannel: InteractionChannel;
  proposingTeam: string;
  activityType: OutreachActivityType;
  plannedDate: string;
  summary: string;
}
