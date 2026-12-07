import type { InquiryPriority, InquiryStatus } from "@/types/inquiry";

export type HCPProfileStatus =
  | "Active"
  | "Active – Restricted Outreach"
  | "Inactive";

export type InteractionChannel =
  | "Field force CRM"
  | "Contact centre"
  | "Web portal"
  | "Marketing automation";

export type ConsentStatus =
  | "Opt-In Confirmed"
  | "Limited Consent (Medical Portal Only)"
  | "Consent Pending Verification"
  | "Opted Out – Promotional";

export type PreferredCommunicationChannel =
  | "Medical Portal"
  | "Scheduled Field Visit"
  | "Phone (Contact Centre)"
  | "Written Email (Medical Info Only)"
  | "None Recorded";

export interface HCPContactInfo {
  /** Synthetic RFC 2606 demonstration email address — never a real contact. */
  email: string;
  /** Synthetic demonstration phone number — never a real contact. */
  phone: string;
  isSynthetic: true;
}

export interface HCPCompliancePreferences {
  country: string;
  market: string;
  consentStatus: ConsentStatus;
  consentLastVerified: string;
  preferredChannel: PreferredCommunicationChannel;
  restrictions: readonly string[];
}

export interface HCPProfile {
  /** Shared HCP reference ID matching MedicalInquiry.hcpId and HCPInteraction.hcpId. */
  hcpId: string;
  fullName: string;
  specialty: string;
  country: string;
  organization: string;
  contact: HCPContactInfo;
  status: HCPProfileStatus;
  compliance: HCPCompliancePreferences;
  isSynthetic: true;
  /** True when created dynamically during the current browser session via New Inquiry. */
  isSessionAdded?: boolean;
}

export interface HCPInteraction {
  id: string;
  /** Shared HCP reference ID matching HCPProfile.hcpId. */
  hcpId: string;
  channel: InteractionChannel;
  interactionType: string;
  /** Formatted display timestamp (e.g., "2026-12-05 09:46"). */
  occurredAt: string;
  /** Sortable ISO-like timestamp (YYYY-MM-DDTHH:mm:ss) for deterministic ordering. */
  occurredDateISO: string;
  description: string;
  productOrTopic?: string;
  /**
   * Linked Medical Inquiry ID — ONLY set when this interaction genuinely originated
   * a real matching MedicalInquiry record in the prototype.
   */
  linkedInquiryId?: string;
  /** Explicit operational follow-up flag for non-inquiry engagement follow-ups. */
  followUpRequired?: boolean;
  followUpNote?: string;
  isSynthetic: true;
}

export interface HCPEngagementSummary {
  // Medical Inquiry metrics (kept strictly separate from interaction metrics)
  totalMedicalInquiries: number;
  openMedicalInquiries: number;
  resolvedMedicalInquiries: number;
  // Interaction & engagement metrics (kept strictly separate from inquiry metrics)
  totalRecordedInteractions: number;
  lastEngagementDate: string;
  lastEngagementSortKey: string;
}

export interface HCPTopicInsight {
  label: string;
  interactionCount: number;
  inquiryCount: number;
}

export interface HCPFollowUpInsight {
  interactionId: string;
  occurredAt: string;
  channel: InteractionChannel;
  note: string;
  productOrTopic?: string;
}

export interface HCPOpenInquiryInsight {
  id: string;
  topic: string;
  productName: string;
  status: InquiryStatus;
  priority: InquiryPriority;
  receivedAt: string;
}

export interface HCPEngagementInsights {
  frequentlyDiscussedTopics: readonly HCPTopicInsight[];
  recentActivitySummary: string;
  channelBreakdown: readonly { channel: InteractionChannel; count: number }[];
  outstandingFollowUps: readonly HCPFollowUpInsight[];
  openMedicalInquiries: readonly HCPOpenInquiryInsight[];
}
