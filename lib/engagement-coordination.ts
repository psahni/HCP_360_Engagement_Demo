import { CONTENT_VALIDATION_REFERENCE_DATE } from "@/data/approved-content";
import {
  computeHCPEngagementSummary,
  getHCPInquiries,
  getHCPInteractions,
} from "@/lib/hcp-insights";
import type {
  ComplianceGuardrailCheck,
  ComplianceGuardrailEvaluation,
  ConflictRiskLevel,
  CoordinationDecisionRecord,
  CoordinationDecisionType,
  CoordinationItem,
  CoordinationRecommendation,
  CoordinationStatus,
  DetectedOutreachConflict,
  NextBestActionType,
  ProposedOutreach,
  ProposeOutreachInput,
  SupportingEvidenceRef,
} from "@/types/coordination";
import type {
  HCPInteraction,
  HCPProfile,
  InteractionChannel,
  PreferredCommunicationChannel,
} from "@/types/hcp";
import type {
  AuditEventType,
  AuditLogEntry,
  DemoUserProfile,
  MedicalInquiry,
} from "@/types/inquiry";

const RECENT_CONFLICT_WINDOW_DAYS = 7;

/**
 * Parses an ISO date or timestamp string (YYYY-MM-DD or YYYY-MM-DDTHH:mm:ss)
 * into a UTC midnight day index for deterministic day-difference calculations
 * without timezone drift across server/client environments.
 */
function parseIsoDayIndex(dateStr: string): number {
  const match = dateStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return 0;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
}

function daysBetween(olderIso: string, newerIso: string): number {
  return parseIsoDayIndex(newerIso) - parseIsoDayIndex(olderIso);
}

function normalizeToken(value: string): string {
  return value.trim().toLowerCase();
}

function extractProductFromInteraction(interaction: HCPInteraction): string {
  if (!interaction.productOrTopic) return "";
  return interaction.productOrTopic.split("·")[0]?.trim() ?? "";
}

function extractTopicFromInteraction(interaction: HCPInteraction): string {
  if (!interaction.productOrTopic) return interaction.interactionType;
  const parts = interaction.productOrTopic.split("·");
  return parts.length > 1 ? parts.slice(1).join("·").trim() : parts[0].trim();
}

function sharesProductOrTopic(
  interaction: HCPInteraction,
  productName: string,
  topic: string
): boolean {
  const combined = normalizeToken(
    `${interaction.productOrTopic ?? ""} ${interaction.description}`
  );
  const prod = normalizeToken(productName);
  const top = normalizeToken(topic);

  if (prod && combined.includes(prod)) return true;

  const topicWords = top
    .split(/[^a-z0-9]+/)
    .filter((word) => word.length >= 4);
  return topicWords.some((word) => combined.includes(word));
}

function isUnresolvedInquiry(inquiry: MedicalInquiry): boolean {
  return inquiry.status !== "Resolved";
}

function isSafetyInquiry(inquiry: MedicalInquiry): boolean {
  return (
    inquiry.topic === "Product safety question" ||
    Boolean(inquiry.aiProcessing?.classification.safetySignalDetected) ||
    inquiry.aiProcessing?.classification.category === "Product safety" ||
    (inquiry.status === "Escalated" &&
      /safety|bradycardia|adverse|pharmacovigilance/i.test(
        `${inquiry.topic} ${inquiry.questionSummary}`
      ))
  );
}

function isPreferredChannelAligned(
  preferred: PreferredCommunicationChannel,
  proposed: InteractionChannel
): boolean {
  if (preferred === "None Recorded") return false;
  if (preferred === "Medical Portal") return proposed === "Web portal";
  if (preferred === "Scheduled Field Visit")
    return proposed === "Field force CRM";
  if (preferred === "Phone (Contact Centre)")
    return proposed === "Contact centre";
  if (preferred === "Written Email (Medical Info Only)") {
    return proposed === "Web portal";
  }
  return false;
}

function riskRank(level: ConflictRiskLevel): number {
  if (level === "High") return 3;
  if (level === "Medium") return 2;
  if (level === "Low") return 1;
  return 0;
}

function getHighestRisk(
  conflicts: readonly DetectedOutreachConflict[]
): ConflictRiskLevel {
  let highest: ConflictRiskLevel = "None";
  for (const conflict of conflicts) {
    if (riskRank(conflict.riskLevel) > riskRank(highest)) {
      highest = conflict.riskLevel;
    }
  }
  return highest;
}

function makeEvidenceFromInquiry(
  inquiry: MedicalInquiry
): SupportingEvidenceRef {
  return {
    kind: "Medical Inquiry",
    id: inquiry.id,
    label: `${inquiry.productName} · ${inquiry.topic}`,
    dateOrStatus: `${inquiry.status} (${inquiry.priority})`,
    channel: inquiry.channel,
  };
}

function makeEvidenceFromInteraction(
  interaction: HCPInteraction
): SupportingEvidenceRef {
  return {
    kind: "Interaction",
    id: interaction.id,
    label: `${interaction.channel} — ${interaction.interactionType}`,
    dateOrStatus: interaction.occurredAt,
    channel: interaction.channel,
  };
}

function deduplicateEvidence(
  refs: readonly SupportingEvidenceRef[]
): SupportingEvidenceRef[] {
  const seen = new Set<string>();
  const result: SupportingEvidenceRef[] = [];
  for (const ref of refs) {
    const key = `${ref.kind}:${ref.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(ref);
    }
  }
  return result;
}

/**
 * Evaluates explicit country and market restrictions deterministically based on
 * the HCP's country, recorded profile restrictions, proposed outreach channel,
 * activity type, and interaction/inquiry context.
 */
function evaluateCountryRestrictions(
  profile: HCPProfile,
  proposal: ProposedOutreach,
  hcpInquiries: readonly MedicalInquiry[],
  hcpInteractions: readonly HCPInteraction[]
): { blocked: boolean; reasons: string[]; matchedRules: string[] } {
  if (proposal.noOutboundPlanned) {
    return { blocked: false, reasons: [], matchedRules: [] };
  }

  const reasons: string[] = [];
  const matchedRules: string[] = [];
  const openInquiries = hcpInquiries.filter(isUnresolvedInquiry);
  const openSafetyInquiries = openInquiries.filter(isSafetyInquiry);

  // Germany rules
  if (profile.country === "Germany") {
    if (
      proposal.activityType === "Promotional" &&
      openSafetyInquiries.length > 0
    ) {
      reasons.push(
        `Germany market rule: Promotional outreach is blocked while an active pharmacovigilance/safety review (${openSafetyInquiries.map((i) => i.id).join(", ")}) is unresolved.`
      );
      matchedRules.push("DE-SAFETY-HOLD");
    }

    const hasQ4Email = hcpInteractions.some(
      (i) =>
        i.channel === "Marketing automation" &&
        i.occurredDateISO >= "2026-10-01"
    );
    const hasCadenceCap = profile.compliance.restrictions.some((r) =>
      /quarterly educational email cadence cap/i.test(r)
    );
    if (
      hasCadenceCap &&
      hasQ4Email &&
      proposal.proposedChannel === "Marketing automation"
    ) {
      reasons.push(
        "Germany market rule: Quarterly educational/marketing email cadence cap reached (prior Q4 Marketing automation email already delivered)."
      );
      matchedRules.push("DE-EMAIL-CADENCE");
    }
  }

  // United Kingdom rules
  if (profile.country === "United Kingdom") {
    if (
      proposal.activityType === "Promotional" &&
      profile.compliance.consentStatus === "Opted Out – Promotional"
    ) {
      reasons.push(
        "United Kingdom market rule: HCP opted out of promotional marketing automation and promotional email campaigns."
      );
      matchedRules.push("UK-PROMO-OPTOUT");
    }
    if (
      profile.compliance.consentStatus === "Consent Pending Verification" &&
      (proposal.activityType === "Promotional" ||
        proposal.proposedChannel === "Marketing automation")
    ) {
      reasons.push(
        "United Kingdom market rule: Proactive outbound promotional/educational emails are blocked pending documented UK opt-in."
      );
      matchedRules.push("UK-OPTIN-REQUIRED");
    }
  }

  // Spain rules
  if (profile.country === "Spain") {
    const hasOpenClinicalEvidence = openInquiries.some(
      (i) => i.topic === "Clinical evidence request"
    );
    if (
      hasOpenClinicalEvidence &&
      proposal.proposedChannel === "Field force CRM" &&
      proposal.activityType === "Promotional"
    ) {
      reasons.push(
        "Spain market rule: Unsolicited clinical trial subgroup requests must be handled strictly by Medical Affairs, not commercial field representatives."
      );
      matchedRules.push("ES-MEDAFFAIRS-ONLY");
    }
  }

  // Switzerland rules
  if (profile.country === "Switzerland") {
    const blocksPhone = profile.compliance.restrictions.some((r) =>
      /no unsolicited telephone outreach/i.test(r)
    );
    if (blocksPhone && proposal.proposedChannel === "Contact centre") {
      reasons.push(
        "Switzerland market rule: Unsolicited outbound telephone outreach is prohibited; only portal notifications for medical inquiries are permitted."
      );
      matchedRules.push("CH-NO-UNSOLICITED-PHONE");
    }
  }

  // Netherlands rules
  if (profile.country === "Netherlands") {
    if (profile.compliance.consentStatus === "Consent Pending Verification") {
      reasons.push(
        "Netherlands market rule: Proactive outbound communications are blocked until explicit opt-in consent is verified."
      );
      matchedRules.push("NL-EXPLICIT-OPTIN");
    }
  }

  // France rules
  if (profile.country === "France") {
    const emailsLast30Days = hcpInteractions.filter(
      (i) =>
        i.channel === "Marketing automation" &&
        daysBetween(i.occurredDateISO, proposal.plannedDate) <= 30
    ).length;
    if (
      emailsLast30Days >= 2 &&
      proposal.proposedChannel === "Marketing automation"
    ) {
      reasons.push(
        "France market rule: Maximum two educational email communications per calendar month has been reached."
      );
      matchedRules.push("FR-MONTHLY-EMAIL-CAP");
    }
  }

  // United States rules
  if (profile.country === "United States") {
    if (
      proposal.activityType === "Promotional" &&
      proposal.proposedChannel === "Marketing automation" &&
      profile.compliance.consentStatus === "Limited Consent (Medical Portal Only)"
    ) {
      reasons.push(
        "United States market rule: Promotional marketing emails are not permitted under current Limited Consent (Medical Portal Only)."
      );
      matchedRules.push("US-LIMITED-CONSENT");
    }
  }

  // Canada rules
  if (profile.country === "Canada") {
    if (
      proposal.proposedChannel === "Marketing automation" &&
      profile.compliance.consentStatus !== "Opt-In Confirmed"
    ) {
      reasons.push(
        "Canada market rule (CASL): Express confirmed consent is required prior to electronic educational or promotional programme updates."
      );
      matchedRules.push("CA-CASL-CONSENT");
    }
  }

  return {
    blocked: reasons.length > 0,
    reasons,
    matchedRules,
  };
}

/**
 * Deterministic mock business rules detecting overlapping outreach, unresolved
 * medical/safety inquiry conflicts, multi-team collisions, and compliance blocks.
 * Never uses opaque or arbitrary AI risk scores.
 */
export function detectOutreachConflicts(
  profile: HCPProfile,
  proposal: ProposedOutreach,
  hcpInquiries: readonly MedicalInquiry[],
  hcpInteractions: readonly HCPInteraction[]
): DetectedOutreachConflict[] {
  if (proposal.noOutboundPlanned) {
    return [];
  }

  const conflicts: DetectedOutreachConflict[] = [];
  const openInquiries = hcpInquiries.filter(isUnresolvedInquiry);
  const openSafetyInquiries = openInquiries.filter(isSafetyInquiry);
  const openNonSafetyInquiries = openInquiries.filter(
    (inq) => !isSafetyInquiry(inq)
  );
  const proposalSummary = `${proposal.proposingTeam} (${proposal.proposedChannel}, ${proposal.activityType}, planned ${proposal.plannedDate}): ${proposal.summary}`;

  // RULE-01: Unresolved safety inquiry or recent safety contact vs promotional outreach
  if (
    proposal.activityType === "Promotional" &&
    openSafetyInquiries.length > 0
  ) {
    const safetyInq = openSafetyInquiries[0];
    const linkedInteraction = hcpInteractions.find(
      (i) => i.linkedInquiryId === safetyInq.id
    );
    const refs: SupportingEvidenceRef[] = [makeEvidenceFromInquiry(safetyInq)];
    if (linkedInteraction) {
      refs.push(makeEvidenceFromInteraction(linkedInteraction));
    }
    conflicts.push({
      id: `${proposal.id}-CONF-SAFETY`,
      ruleCode: "RULE-SAFETY-01",
      ruleTitle: "Unresolved Safety Inquiry vs. Promotional Outreach",
      hcpId: profile.hcpId,
      hcpName: profile.fullName,
      productName: proposal.productName,
      topic: proposal.topic,
      classification: "Safety / Medical Hold Required",
      previousInteractionSummary: linkedInteraction
        ? `${linkedInteraction.id} (${linkedInteraction.channel} on ${linkedInteraction.occurredAt}): ${linkedInteraction.description}`
        : `${safetyInq.id} (${safetyInq.channel}, ${safetyInq.status}): ${safetyInq.questionSummary}`,
      proposedOutreachSummary: proposalSummary,
      reason: `An unresolved product safety inquiry (${safetyInq.id} — ${safetyInq.status}) exists for ${safetyInq.productName} while promotional ${proposal.proposedChannel} outreach is scheduled. Promotional activity must pause for Medical Affairs and Pharmacovigilance review.`,
      riskLevel: "High",
      supportingReferences: deduplicateEvidence(refs),
    });
  }

  // RULE-02: Unresolved non-safety medical inquiry on same product while promotional outreach is proposed
  if (
    proposal.activityType === "Promotional" &&
    openNonSafetyInquiries.length > 0
  ) {
    const matchingOpen = openNonSafetyInquiries.filter(
      (inq) =>
        normalizeToken(inq.productName) === normalizeToken(proposal.productName)
    );
    if (matchingOpen.length > 0) {
      const primaryInq = matchingOpen[0];
      const linkedInteraction = hcpInteractions.find(
        (i) => i.linkedInquiryId === primaryInq.id
      );
      const refs: SupportingEvidenceRef[] = matchingOpen.map(
        makeEvidenceFromInquiry
      );
      if (linkedInteraction) {
        refs.push(makeEvidenceFromInteraction(linkedInteraction));
      }
      conflicts.push({
        id: `${proposal.id}-CONF-OPEN-INQ`,
        ruleCode: "RULE-INQUIRY-02",
        ruleTitle: "Unresolved Medical Inquiry vs. Promotional Outreach",
        hcpId: profile.hcpId,
        hcpName: profile.fullName,
        productName: proposal.productName,
        topic: proposal.topic,
        classification:
          primaryInq.priority === "High"
            ? "Safety / Medical Hold Required"
            : "Detected Outreach Conflict (Coordination Required)",
        previousInteractionSummary: linkedInteraction
          ? `${linkedInteraction.id} (${linkedInteraction.channel} on ${linkedInteraction.occurredAt}): ${linkedInteraction.description}`
          : `${primaryInq.id} (${primaryInq.channel}, ${primaryInq.status}): ${primaryInq.questionSummary}`,
        proposedOutreachSummary: proposalSummary,
        reason: `Unresolved Medical Inquiry ${primaryInq.id} (${primaryInq.topic} for ${primaryInq.productName}, status: ${primaryInq.status}) is still active while ${proposal.proposingTeam} plans promotional outreach. Detected coordination conflict (not automatically a compliance violation unless market/consent rules are breached).`,
        riskLevel: primaryInq.priority === "High" ? "High" : "Medium",
        supportingReferences: deduplicateEvidence(refs),
      });
    }
  }

  // RULE-03: Field representative recently discussed same product/topic & Marketing plans follow-up
  const recentFieldOverlap = hcpInteractions.find(
    (interaction) =>
      interaction.channel === "Field force CRM" &&
      sharesProductOrTopic(interaction, proposal.productName, proposal.topic) &&
      daysBetween(interaction.occurredDateISO, proposal.plannedDate) >= 0 &&
      daysBetween(interaction.occurredDateISO, proposal.plannedDate) <=
        RECENT_CONFLICT_WINDOW_DAYS
  );
  if (
    recentFieldOverlap &&
    proposal.proposedChannel === "Marketing automation"
  ) {
    const daysDiff = daysBetween(
      recentFieldOverlap.occurredDateISO,
      proposal.plannedDate
    );
    const refs: SupportingEvidenceRef[] = [
      makeEvidenceFromInteraction(recentFieldOverlap),
    ];
    const recentEmail = hcpInteractions.find(
      (i) =>
        i.channel === "Marketing automation" &&
        sharesProductOrTopic(i, proposal.productName, proposal.topic)
    );
    if (recentEmail) {
      refs.push(makeEvidenceFromInteraction(recentEmail));
    }
    conflicts.push({
      id: `${proposal.id}-CONF-FIELD-MKT`,
      ruleCode: "RULE-OVERLAP-03",
      ruleTitle: "Recent Field Representative Visit vs. Planned Marketing Email",
      hcpId: profile.hcpId,
      hcpName: profile.fullName,
      productName: proposal.productName,
      topic: proposal.topic,
      classification: "Detected Outreach Conflict (Coordination Required)",
      previousInteractionSummary: `${recentFieldOverlap.id} (Field force CRM on ${recentFieldOverlap.occurredAt}): ${recentFieldOverlap.description}`,
      proposedOutreachSummary: proposalSummary,
      reason: `A field representative discussed ${proposal.productName} (${extractTopicFromInteraction(recentFieldOverlap)}) ${daysDiff} day${daysDiff === 1 ? "" : "s"} prior to this planned Marketing automation email on the same product/topic. Flagged as overlapping outreach for coordination rather than a confirmed violation.`,
      riskLevel: "Medium",
      supportingReferences: deduplicateEvidence(refs),
    });
  }

  // RULE-04: Multiple teams planning outreach to the same HCP about the same product within a short window
  if (proposal.concurrentProposal) {
    const gap = Math.abs(
      daysBetween(proposal.plannedDate, proposal.concurrentProposal.plannedDate)
    );
    if (gap <= RECENT_CONFLICT_WINDOW_DAYS) {
      const relatedRecent = hcpInteractions
        .filter((i) =>
          sharesProductOrTopic(i, proposal.productName, proposal.topic)
        )
        .slice(0, 2);
      const refs: SupportingEvidenceRef[] = relatedRecent.map(
        makeEvidenceFromInteraction
      );
      for (const inq of openInquiries) {
        if (
          normalizeToken(inq.productName) ===
          normalizeToken(proposal.productName)
        ) {
          refs.push(makeEvidenceFromInquiry(inq));
        }
      }
      conflicts.push({
        id: `${proposal.id}-CONF-MULTI-TEAM`,
        ruleCode: "RULE-OVERLAP-04",
        ruleTitle: "Concurrent Multi-Team Outreach Within Short Window",
        hcpId: profile.hcpId,
        hcpName: profile.fullName,
        productName: proposal.productName,
        topic: proposal.topic,
        classification: "Detected Outreach Conflict (Coordination Required)",
        previousInteractionSummary:
          relatedRecent.length > 0
            ? `${relatedRecent[0].id} (${relatedRecent[0].channel} on ${relatedRecent[0].occurredAt}): ${relatedRecent[0].description}`
            : `No prior interaction within ${RECENT_CONFLICT_WINDOW_DAYS} days; two teams simultaneously queued outreach.`,
        proposedOutreachSummary: `Team 1: ${proposal.proposingTeam} (${proposal.proposedChannel}, ${proposal.plannedDate}) + Team 2: ${proposal.concurrentProposal.team} (${proposal.concurrentProposal.channel}, ${proposal.concurrentProposal.plannedDate}) — ${proposal.concurrentProposal.summary}`,
        reason: `Two teams (${proposal.proposingTeam} and ${proposal.concurrentProposal.team}) plan to contact ${profile.fullName} about ${proposal.productName} within ${gap} day${gap === 1 ? "" : "s"} of each other. Sequencing is needed to prevent duplicate engagement.`,
        riskLevel: "Medium",
        supportingReferences: deduplicateEvidence(refs),
      });
    }
  }

  // RULE-05: Recent contact centre interaction on same product/safety while promotional outreach is queued
  const recentContactCentre = hcpInteractions.find(
    (interaction) =>
      interaction.channel === "Contact centre" &&
      sharesProductOrTopic(interaction, proposal.productName, proposal.topic) &&
      daysBetween(interaction.occurredDateISO, proposal.plannedDate) >= 0 &&
      daysBetween(interaction.occurredDateISO, proposal.plannedDate) <= 14
  );
  if (
    recentContactCentre &&
    proposal.activityType === "Promotional" &&
    proposal.proposedChannel === "Marketing automation"
  ) {
    const refs: SupportingEvidenceRef[] = [
      makeEvidenceFromInteraction(recentContactCentre),
    ];
    if (recentContactCentre.linkedInquiryId) {
      const linked = hcpInquiries.find(
        (i) => i.id === recentContactCentre.linkedInquiryId
      );
      if (linked) refs.push(makeEvidenceFromInquiry(linked));
    }
    const isSafetyCall = /safety|adverse|bradycardia|reaction|side effect/i.test(
      `${recentContactCentre.description} ${recentContactCentre.productOrTopic ?? ""}`
    );
    conflicts.push({
      id: `${proposal.id}-CONF-CONTACT-CENTRE`,
      ruleCode: "RULE-CONTACT-05",
      ruleTitle: isSafetyCall
        ? "Recent Contact Centre Safety Concern vs. Planned Promotional Email"
        : "Recent Contact Centre Call vs. Planned Promotional Email",
      hcpId: profile.hcpId,
      hcpName: profile.fullName,
      productName: proposal.productName,
      topic: proposal.topic,
      classification: isSafetyCall
        ? "Safety / Medical Hold Required"
        : "Detected Outreach Conflict (Coordination Required)",
      previousInteractionSummary: `${recentContactCentre.id} (Contact centre on ${recentContactCentre.occurredAt}): ${recentContactCentre.description}`,
      proposedOutreachSummary: proposalSummary,
      reason: isSafetyCall
        ? `The HCP recently contacted the Contact centre (${recentContactCentre.id}) regarding a safety concern while a promotional email is scheduled. Medical Affairs and safety review is required before promotional outreach.`
        : `The HCP recently contacted the Contact centre (${recentContactCentre.id}) regarding ${proposal.productName} prior to this scheduled promotional email. Teams should verify whether operational or medical follow-up is complete before promotional contact.`,
      riskLevel: isSafetyCall ? "High" : "Medium",
      supportingReferences: deduplicateEvidence(refs),
    });
  }

  // RULE-06: Country / market or consent restriction conflict (flagged clearly as Compliance Restriction Triggered)
  const countryEval = evaluateCountryRestrictions(
    profile,
    proposal,
    hcpInquiries,
    hcpInteractions
  );
  const consentBlocked = isConsentBlockingProposal(profile, proposal);

  if (consentBlocked || countryEval.blocked) {
    const refs: SupportingEvidenceRef[] = [];
    if (hcpInteractions[0]) {
      refs.push(makeEvidenceFromInteraction(hcpInteractions[0]));
    }
    for (const inq of openInquiries.slice(0, 1)) {
      refs.push(makeEvidenceFromInquiry(inq));
    }
    const reasonParts: string[] = [];
    if (consentBlocked) {
      reasonParts.push(
        `Communication consent status is "${profile.compliance.consentStatus}" (preferred channel: ${profile.compliance.preferredChannel}); prior interactions never grant consent.`
      );
    }
    if (countryEval.blocked) {
      reasonParts.push(...countryEval.reasons);
    }

    conflicts.push({
      id: `${proposal.id}-CONF-COMPLIANCE`,
      ruleCode: consentBlocked ? "RULE-CONSENT-06" : "RULE-COUNTRY-07",
      ruleTitle: consentBlocked
        ? "Communication Consent Restriction Triggered"
        : `${profile.country} Market Restriction Triggered`,
      hcpId: profile.hcpId,
      hcpName: profile.fullName,
      productName: proposal.productName,
      topic: proposal.topic,
      classification: "Compliance Restriction Triggered",
      previousInteractionSummary: hcpInteractions[0]
        ? `${hcpInteractions[0].id} (${hcpInteractions[0].channel} on ${hcpInteractions[0].occurredAt}): ${hcpInteractions[0].description}`
        : "No prior multi-channel interaction recorded.",
      proposedOutreachSummary: proposalSummary,
      reason: reasonParts.join(" "),
      riskLevel: "High",
      supportingReferences: deduplicateEvidence(refs),
    });
  }

  return conflicts;
}

function isConsentBlockingProposal(
  profile: HCPProfile,
  proposal: ProposedOutreach
): boolean {
  if (proposal.noOutboundPlanned) return false;

  const consent = profile.compliance.consentStatus;
  if (consent === "Consent Pending Verification") {
    return true;
  }
  if (
    consent === "Opted Out – Promotional" &&
    proposal.activityType === "Promotional"
  ) {
    return true;
  }
  if (
    consent === "Limited Consent (Medical Portal Only)" &&
    proposal.activityType === "Promotional"
  ) {
    return true;
  }
  return false;
}

/**
 * Evaluates all 6 required Consent & Compliance Guardrails before any
 * recommendation approval is permitted.
 */
export function evaluateCoordinationGuardrails(
  profile: HCPProfile,
  proposal: ProposedOutreach,
  hcpInquiries: readonly MedicalInquiry[],
  hcpInteractions: readonly HCPInteraction[],
  conflicts: readonly DetectedOutreachConflict[],
  recommendedAction: NextBestActionType
): ComplianceGuardrailEvaluation {
  const openInquiries = hcpInquiries.filter(isUnresolvedInquiry);
  const openSafetyInquiries = openInquiries.filter(isSafetyInquiry);
  const isHoldOrNoAction =
    proposal.noOutboundPlanned ||
    recommendedAction === "No action required" ||
    recommendedAction === "Wait before contacting";

  // 1. HCP communication consent
  const consentBlockedForOutreach = isConsentBlockingProposal(profile, proposal);
  // If the HCP has pending/invalid consent or opted out of promotional outreach on a proposed outreach,
  // block approval unless the record itself is a non-outbound "No action required" confirmation.
  const consentBlocksApproval =
    !proposal.noOutboundPlanned &&
    consentBlockedForOutreach &&
    recommendedAction !== "No action required";

  const consentCheck: ComplianceGuardrailCheck = {
    id: "consent",
    label: "HCP communication consent",
    status: consentBlocksApproval
      ? "Blocked"
      : profile.compliance.consentStatus === "Opt-In Confirmed"
        ? "Pass"
        : "Warning",
    detail: consentBlocksApproval
      ? `Blocked: Consent status is "${profile.compliance.consentStatus}" (last verified: ${profile.compliance.consentLastVerified}). Outreach cannot be approved without valid consent, and consent is never inferred from prior interactions.`
      : profile.compliance.consentStatus === "Opt-In Confirmed"
        ? `Opt-In Confirmed (last verified ${profile.compliance.consentLastVerified}).`
        : `${profile.compliance.consentStatus} — Permitted only for non-promotional / no-outbound governance actions; promotional outreach remains blocked.`,
    blocking: consentBlocksApproval,
  };

  // 2. Preferred communication channel
  const channelAligned =
    proposal.noOutboundPlanned ||
    isPreferredChannelAligned(
      profile.compliance.preferredChannel,
      proposal.proposedChannel
    );
  const preferredChannelCheck: ComplianceGuardrailCheck = {
    id: "preferred_channel",
    label: "Preferred communication channel",
    status: channelAligned ? "Pass" : "Warning",
    detail: proposal.noOutboundPlanned
      ? `No outbound channel proposed (preferred channel: ${profile.compliance.preferredChannel}).`
      : channelAligned
        ? `Proposed channel (${proposal.proposedChannel}) aligns with preferred channel (${profile.compliance.preferredChannel}).`
        : `Channel mismatch: Proposed "${proposal.proposedChannel}" differs from HCP preferred channel "${profile.compliance.preferredChannel}".`,
    blocking: false,
  };

  // 3. Country or market restrictions
  const countryEval = evaluateCountryRestrictions(
    profile,
    proposal,
    hcpInquiries,
    hcpInteractions
  );
  const countryBlocksApproval = countryEval.blocked;
  const countryCheck: ComplianceGuardrailCheck = {
    id: "country_restriction",
    label: "Country / market restrictions",
    status: countryBlocksApproval ? "Blocked" : "Pass",
    detail: countryBlocksApproval
      ? countryEval.reasons.join(" ")
      : `Aligned with ${profile.compliance.market} rules (${profile.compliance.restrictions[0] ?? "standard market compliance"}).`,
    blocking: countryBlocksApproval,
  };

  // 4. Existing unresolved medical inquiries (safety holds block promotional approval)
  const safetyHoldBlocked =
    !proposal.noOutboundPlanned &&
    proposal.activityType === "Promotional" &&
    openSafetyInquiries.length > 0;
  const unresolvedCheck: ComplianceGuardrailCheck = {
    id: "unresolved_inquiries",
    label: "Existing unresolved medical inquiries",
    status: safetyHoldBlocked
      ? "Blocked"
      : openInquiries.length > 0
        ? "Warning"
        : "Pass",
    detail: safetyHoldBlocked
      ? `Blocked: Unresolved safety inquiry (${openSafetyInquiries.map((i) => `${i.id} – ${i.status}`).join(", ")}) requires Medical Affairs / Pharmacovigilance review before any promotional outreach.`
      : openInquiries.length > 0
        ? `${openInquiries.length} open non-safety medical ${openInquiries.length === 1 ? "inquiry" : "inquiries"} (${openInquiries.map((i) => i.id).join(", ")}) — review coordination sequencing.`
        : "No unresolved medical inquiries for this HCP.",
    blocking: safetyHoldBlocked,
  };

  // 5. Potentially overlapping communication
  const overlapConflicts = conflicts.filter(
    (c) =>
      c.ruleCode === "RULE-OVERLAP-03" ||
      c.ruleCode === "RULE-OVERLAP-04" ||
      c.ruleCode === "RULE-CONTACT-05"
  );
  const overlapCheck: ComplianceGuardrailCheck = {
    id: "overlapping_outreach",
    label: "Potentially overlapping communication",
    status: overlapConflicts.length > 0 ? "Warning" : "Pass",
    detail:
      overlapConflicts.length > 0
        ? isHoldOrNoAction
          ? `${overlapConflicts.length} overlapping outreach signal(s) detected — recommendation pauses/sequences contact to avoid duplication.`
          : `${overlapConflicts.length} overlapping outreach signal(s) detected (${overlapConflicts.map((c) => c.ruleCode).join(", ")}) — coordination required (not automatically a compliance violation).`
        : "No recent multi-team or same-topic outreach overlap detected.",
    blocking: false,
  };

  // 6. Promotional vs. non-promotional classification
  const activityCheck: ComplianceGuardrailCheck = {
    id: "activity_classification",
    label: "Promotional vs. non-promotional classification",
    status:
      proposal.activityType === "Promotional" &&
      (consentBlocksApproval || countryBlocksApproval || safetyHoldBlocked)
        ? "Blocked"
        : "Pass",
    detail:
      proposal.activityType === "Promotional"
        ? "Classified as Promotional outreach — subject to strict consent, market, and active safety-hold gates."
        : "Classified as Non-promotional (Medical / Operational) — evaluated independently so valid medical or safety follow-ups are not automatically blocked.",
    blocking: false,
  };

  const checks: ComplianceGuardrailCheck[] = [
    consentCheck,
    preferredChannelCheck,
    countryCheck,
    unresolvedCheck,
    overlapCheck,
    activityCheck,
  ];

  const blockingReasons = checks
    .filter((c) => c.blocking)
    .map((c) => c.detail);
  const warningReasons = checks
    .filter((c) => c.status === "Warning")
    .map((c) => c.detail);

  return {
    approvalPermitted: blockingReasons.length === 0,
    consentBlocked: consentBlocksApproval,
    countryRestrictionBlocked: countryBlocksApproval,
    safetyHoldBlocked,
    blockingReasons,
    warningReasons,
    checks,
  };
}

/**
 * Deterministically generates a Simulated AI-Assisted Next Best Action
 * recommendation grounded in HCP profile, inquiries, interactions, and conflicts.
 */
export function generateNextBestAction(
  profile: HCPProfile,
  proposal: ProposedOutreach,
  hcpInquiries: readonly MedicalInquiry[],
  hcpInteractions: readonly HCPInteraction[],
  conflicts: readonly DetectedOutreachConflict[]
): CoordinationRecommendation {
  const openInquiries = hcpInquiries.filter(isUnresolvedInquiry);
  const openSafetyInquiries = openInquiries.filter(isSafetyInquiry);
  const countryEval = evaluateCountryRestrictions(
    profile,
    proposal,
    hcpInquiries,
    hcpInteractions
  );
  const consentBlocked = isConsentBlockingProposal(profile, proposal);

  const supportingRefs: SupportingEvidenceRef[] = [];
  for (const conflict of conflicts) {
    supportingRefs.push(...conflict.supportingReferences);
  }
  if (supportingRefs.length === 0) {
    if (hcpInteractions[0]) {
      supportingRefs.push(makeEvidenceFromInteraction(hcpInteractions[0]));
    }
    if (hcpInquiries[0]) {
      supportingRefs.push(makeEvidenceFromInquiry(hcpInquiries[0]));
    }
  }
  const uniqueRefs = deduplicateEvidence(supportingRefs);

  // Case 1: No outbound outreach planned
  if (proposal.noOutboundPlanned) {
    return {
      recommendedAction: "No action required",
      reason: `No outbound promotional outreach is planned for ${profile.fullName}. Consent remains "${profile.compliance.consentStatus}" and routine onboarding interactions do not require proactive follow-up.`,
      supportingReferences: uniqueRefs,
      countryContext: profile.compliance.country,
      marketContext: profile.compliance.market,
      consentStatus: profile.compliance.consentStatus,
      preferredChannel: profile.compliance.preferredChannel,
      responsibleTeam: `Engagement Governance (${profile.country})`,
      ruleBasedRationale:
        "Rule NBA-06 (No Outbound Queued): Zero active outreach proposals and zero open medical inquiries; maintain compliant hold until explicit opt-in is verified.",
      requiresMedicalAffairsReview: false,
      isSimulatedAI: true,
    };
  }

  // Case 2: Unresolved safety inquiry OR Spain Medical-Affairs-only clinical evidence rule
  if (
    (openSafetyInquiries.length > 0 && proposal.activityType === "Promotional") ||
    countryEval.matchedRules.includes("ES-MEDAFFAIRS-ONLY")
  ) {
    const isSafety = openSafetyInquiries.length > 0;
    const primaryInq = isSafety ? openSafetyInquiries[0] : openInquiries[0];
    return {
      recommendedAction: "Route to Medical Affairs",
      reason: isSafety
        ? `Pause planned ${proposal.proposedChannel} promotional outreach and route coordination to Medical Affairs & Pharmacovigilance while safety inquiry ${primaryInq?.id ?? ""} remains ${primaryInq?.status ?? "open"}.`
        : `Commercial field outreach on unsolicited clinical trial subgroup data (${primaryInq?.id ?? ""}) is restricted in ${profile.country}. Route exclusively to Regional Medical Affairs.`,
      supportingReferences: uniqueRefs,
      countryContext: profile.compliance.country,
      marketContext: profile.compliance.market,
      consentStatus: profile.compliance.consentStatus,
      preferredChannel: profile.compliance.preferredChannel,
      responsibleTeam: isSafety
        ? `Pharmacovigilance & Medical Affairs Coordination (${profile.country})`
        : `Regional Medical Affairs — ${profile.specialty} (${profile.country})`,
      ruleBasedRationale: isSafety
        ? `Rule NBA-01 (Safety Priority Gate): Unresolved safety inquiry (${primaryInq?.id}) + ${profile.country} safety hold automatically prioritize Medical Affairs review over promotional outreach.`
        : `Rule NBA-02 (Market Medical-Only Boundary): ${profile.country} market rule (ES-MEDAFFAIRS-ONLY) restricts unsolicited subgroup discussions to Medical Affairs.`,
      requiresMedicalAffairsReview: true,
      isSimulatedAI: true,
    };
  }

  // Case 3: Missing / pending / opted-out consent OR channel-consent restriction
  if (
    consentBlocked ||
    countryEval.matchedRules.includes("CH-NO-UNSOLICITED-PHONE")
  ) {
    return {
      recommendedAction: "Review communication consent",
      reason: `Do not proceed with ${proposal.proposedChannel} outreach. ${profile.fullName}'s consent status is "${profile.compliance.consentStatus}" with preferred channel "${profile.compliance.preferredChannel}" under ${profile.compliance.market} rules.`,
      supportingReferences: uniqueRefs,
      countryContext: profile.compliance.country,
      marketContext: profile.compliance.market,
      consentStatus: profile.compliance.consentStatus,
      preferredChannel: profile.compliance.preferredChannel,
      responsibleTeam: `Privacy & Compliance Governance (${profile.country})`,
      ruleBasedRationale: `Rule NBA-03 (Consent & Channel Gate): Consent status ("${profile.compliance.consentStatus}") or country channel restriction blocks proposed ${proposal.activityType.toLowerCase()} outreach via ${proposal.proposedChannel}. Prior portal or CRM activity never constitutes consent.`,
      requiresMedicalAffairsReview: openInquiries.length > 0,
      isSimulatedAI: true,
    };
  }

  // Case 4: Overlapping multi-team outreach or recent same-topic field visit / cadence cap
  const hasOverlap = conflicts.some(
    (c) =>
      c.ruleCode === "RULE-OVERLAP-03" ||
      c.ruleCode === "RULE-OVERLAP-04" ||
      c.ruleCode === "RULE-CONTACT-05"
  );
  if (hasOverlap || countryEval.blocked) {
    return {
      recommendedAction: "Wait before contacting",
      reason: `Hold overlapping ${proposal.proposedChannel} outreach on ${proposal.productName} to prevent duplicate HCP messaging and align with ${profile.country} communication cadence and active touchpoints.`,
      supportingReferences: uniqueRefs,
      countryContext: profile.compliance.country,
      marketContext: profile.compliance.market,
      consentStatus: profile.compliance.consentStatus,
      preferredChannel: profile.compliance.preferredChannel,
      responsibleTeam: `Commercial & Medical Coordination (${profile.country})`,
      ruleBasedRationale: `Rule NBA-04 (Overlap & Cadence Sequencing): Detected ${conflicts.map((c) => c.ruleCode).join(", ")} within the ${RECENT_CONFLICT_WINDOW_DAYS}-day coordination window; deferring duplicate outreach protects HCP experience.`,
      requiresMedicalAffairsReview: openInquiries.length > 0,
      isSimulatedAI: true,
    };
  }

  // Case 5: Non-promotional follow-up tied to an existing open inquiry or flagged interaction
  const hasFlaggedFollowUp =
    hcpInteractions.some((i) => i.followUpRequired) || openInquiries.length > 0;
  if (
    proposal.activityType === "Non-promotional (Medical / Operational)" &&
    hasFlaggedFollowUp
  ) {
    return {
      recommendedAction: "Follow up on an existing interaction",
      reason: `Proceed with non-promotional ${proposal.proposedChannel} follow-up aligned with ${profile.fullName}'s preferred channel (${profile.compliance.preferredChannel}) to close out existing operational/medical questions without triggering promotional restrictions.`,
      supportingReferences: uniqueRefs,
      countryContext: profile.compliance.country,
      marketContext: profile.compliance.market,
      consentStatus: profile.compliance.consentStatus,
      preferredChannel: profile.compliance.preferredChannel,
      responsibleTeam: proposal.proposingTeam.includes(profile.country)
        ? proposal.proposingTeam
        : `${proposal.proposingTeam} (${profile.country})`,
      ruleBasedRationale: `Rule NBA-05 (Non-Promotional Continuity): Non-promotional follow-up matches preferred channel (${profile.compliance.preferredChannel}), passes ${profile.country} guardrails, and references existing inquiry/interaction records.`,
      requiresMedicalAffairsReview: openInquiries.length > 0,
      isSimulatedAI: true,
    };
  }

  // Case 6: Clean, compliant contact opportunity
  return {
    recommendedAction: "Contact HCP",
    reason: `Consent is confirmed (${profile.compliance.consentStatus}), no active outreach conflicts or unresolved safety holds exist, and the planned ${proposal.proposedChannel} touchpoint aligns with ${profile.compliance.market} guidelines.`,
    supportingReferences: uniqueRefs,
    countryContext: profile.compliance.country,
    marketContext: profile.compliance.market,
    consentStatus: profile.compliance.consentStatus,
    preferredChannel: profile.compliance.preferredChannel,
    responsibleTeam: proposal.proposingTeam.includes(profile.country)
      ? proposal.proposingTeam
      : `${proposal.proposingTeam} (${profile.country})`,
    ruleBasedRationale:
      "Rule NBA-07 (Compliant Engagement Clear): All 6 consent, country, inquiry, and overlap guardrails passed. Human approval authorizes the planned next step only — no automatic communication is triggered.",
    requiresMedicalAffairsReview: false,
    isSimulatedAI: true,
  };
}

/**
 * Derives the current coordination status from human decisions (if any) or
 * deterministic conflict / guardrail evaluation.
 */
function deriveCoordinationStatus(
  guardrails: ComplianceGuardrailEvaluation,
  conflicts: readonly DetectedOutreachConflict[],
  latestDecision?: CoordinationDecisionRecord
): CoordinationStatus {
  if (latestDecision) {
    return latestDecision.newStatus;
  }
  if (!guardrails.approvalPermitted) {
    return "Compliance Blocked";
  }
  if (conflicts.length > 0) {
    return "Conflict Flagged";
  }
  return "Pending Decision";
}

/**
 * Evaluates a single ProposedOutreach into a complete CoordinationItem using
 * live HCP profiles, live Medical Inquiries, synthetic Interactions, and
 * recorded human decisions.
 */
export function buildCoordinationItem(params: {
  proposal: ProposedOutreach;
  profile: HCPProfile;
  inquiries: readonly MedicalInquiry[];
  interactions: readonly HCPInteraction[];
  decisionHistory: readonly CoordinationDecisionRecord[];
}): CoordinationItem {
  const { proposal, profile, inquiries, interactions, decisionHistory } = params;
  const hcpInquiries = getHCPInquiries(profile.hcpId, inquiries);
  const hcpInteractions = getHCPInteractions(
    profile.hcpId,
    interactions,
    inquiries
  );
  const summary = computeHCPEngagementSummary(hcpInquiries, hcpInteractions);

  const conflicts = detectOutreachConflicts(
    profile,
    proposal,
    hcpInquiries,
    hcpInteractions
  );
  const recommendation = generateNextBestAction(
    profile,
    proposal,
    hcpInquiries,
    hcpInteractions,
    conflicts
  );
  const guardrails = evaluateCoordinationGuardrails(
    profile,
    proposal,
    hcpInquiries,
    hcpInteractions,
    conflicts,
    recommendation.recommendedAction
  );

  const latestDecision =
    decisionHistory.length > 0
      ? decisionHistory[decisionHistory.length - 1]
      : undefined;

  const status = deriveCoordinationStatus(
    guardrails,
    conflicts,
    latestDecision
  );

  const mostRecentInteraction = hcpInteractions[0];
  const lastInteractionChannel: InteractionChannel =
    mostRecentInteraction?.channel ?? proposal.proposedChannel;

  const recentTopic = mostRecentInteraction
    ? extractTopicFromInteraction(mostRecentInteraction)
    : proposal.topic;

  return {
    id: proposal.id,
    hcpId: profile.hcpId,
    hcpName: profile.fullName,
    specialty: profile.specialty,
    country: profile.country,
    organization: profile.organization,
    productName:
      proposal.productName ||
      (mostRecentInteraction
        ? extractProductFromInteraction(mostRecentInteraction)
        : "General"),
    recentTopic: recentTopic || proposal.topic,
    lastInteractionChannel,
    lastEngagementDate: summary.lastEngagementDate,
    lastEngagementSortKey: summary.lastEngagementSortKey,
    status,
    proposedOutreach: proposal,
    conflicts,
    highestRiskLevel: getHighestRisk(conflicts),
    guardrails,
    recommendation,
    latestDecision,
    decisionHistory,
    isSynthetic: true,
  };
}

/**
 * Builds all CoordinationItems deterministically across all proposed outreaches.
 */
export function buildAllCoordinationItems(params: {
  proposals: readonly ProposedOutreach[];
  hcps: readonly HCPProfile[];
  inquiries: readonly MedicalInquiry[];
  interactions: readonly HCPInteraction[];
  decisionsByCoordId: Readonly<
    Record<string, readonly CoordinationDecisionRecord[]>
  >;
}): CoordinationItem[] {
  const hcpById = new Map(params.hcps.map((h) => [h.hcpId, h]));
  const items: CoordinationItem[] = [];

  for (const proposal of params.proposals) {
    const profile = hcpById.get(proposal.hcpId);
    if (!profile) continue;
    items.push(
      buildCoordinationItem({
        proposal,
        profile,
        inquiries: params.inquiries,
        interactions: params.interactions,
        decisionHistory: params.decisionsByCoordId[proposal.id] ?? [],
      })
    );
  }

  return items;
}

export interface CoordinationActionPermissions {
  canApprove: boolean;
  approveBlockedReason?: string;
  canReject: boolean;
  rejectBlockedReason?: string;
  canDefer: boolean;
  deferBlockedReason?: string;
  canRequestMedicalReview: boolean;
  requestMedicalReviewBlockedReason?: string;
}

/**
 * Evaluates role-based and compliance-guardrail permissions for all 4 human
 * decision actions on a given CoordinationItem.
 * No role can bypass consent, country restrictions, or active safety holds.
 */
export function evaluateCoordinationActionPermissions(
  item: CoordinationItem,
  activeUser: DemoUserProfile
): CoordinationActionPermissions {
  // Compliance Auditor & Intake Coordinator: strictly read-only in Coordination
  if (
    !activeUser.canDecideCoordination &&
    !activeUser.canRequestMedicalAffairsReview
  ) {
    const readOnlyMsg = `${activeUser.roleTitle} (${activeUser.accessLabel}) has read-only access to Engagement Coordination decisions.`;
    return {
      canApprove: false,
      approveBlockedReason: readOnlyMsg,
      canReject: false,
      rejectBlockedReason: readOnlyMsg,
      canDefer: false,
      deferBlockedReason: readOnlyMsg,
      canRequestMedicalReview: false,
      requestMedicalReviewBlockedReason: readOnlyMsg,
    };
  }

  // Field / Commercial User: can inspect, propose outreach, and request Medical Affairs review,
  // but cannot finalize Approve/Reject/Defer governance decisions.
  if (!activeUser.canDecideCoordination) {
    const proposeOnlyMsg = `${activeUser.roleTitle} can inspect evidence, propose outreach actions, and request Medical Affairs review, but cannot finalize approval/rejection decisions.`;
    return {
      canApprove: false,
      approveBlockedReason: proposeOnlyMsg,
      canReject: false,
      rejectBlockedReason: proposeOnlyMsg,
      canDefer: false,
      deferBlockedReason: proposeOnlyMsg,
      canRequestMedicalReview:
        item.status !== "Approved" &&
        item.status !== "Medical Affairs Review Requested",
      requestMedicalReviewBlockedReason:
        item.status === "Approved"
          ? "Recommendation is already approved."
          : item.status === "Medical Affairs Review Requested"
            ? "Medical Affairs review has already been requested."
            : undefined,
    };
  }

  // Authorized Reviewer (Medical Affairs Reviewer): still strictly bound by compliance guardrails
  let canApprove = true;
  let approveBlockedReason: string | undefined;

  if (item.status === "Approved") {
    canApprove = false;
    approveBlockedReason = "Recommendation is already approved.";
  } else if (!item.guardrails.approvalPermitted) {
    canApprove = false;
    approveBlockedReason =
      item.guardrails.blockingReasons[0] ??
      "Approval blocked by consent, country, or safety compliance guardrails.";
  }

  const canReject = item.status !== "Rejected";
  const canDefer = item.status !== "Deferred" && item.status !== "Approved";
  const canRequestMedicalReview =
    item.status !== "Medical Affairs Review Requested" &&
    item.status !== "Approved";

  return {
    canApprove,
    approveBlockedReason,
    canReject,
    rejectBlockedReason: canReject
      ? undefined
      : "Recommendation is already rejected.",
    canDefer,
    deferBlockedReason: canDefer
      ? undefined
      : item.status === "Approved"
        ? "Approved recommendations cannot be deferred."
        : "Recommendation is already deferred.",
    canRequestMedicalReview,
    requestMedicalReviewBlockedReason: canRequestMedicalReview
      ? undefined
      : item.status === "Approved"
        ? "Approved recommendations do not require review escalation."
        : "Medical Affairs review has already been requested.",
  };
}

function makeCoordinationAuditEntry(
  sequence: number,
  params: {
    hcpId: string;
    coordinationId: string;
    relatedInquiryId?: string;
    relatedReferenceIds?: readonly string[];
    event: AuditEventType;
    actor: string;
    actorType: AuditLogEntry["actorType"];
    timestamp: string;
    previousStatus?: CoordinationStatus;
    newStatus?: CoordinationStatus;
    decisionReason?: string;
    details: string;
  }
): AuditLogEntry {
  return {
    id: `AUD-${String(sequence).padStart(4, "0")}`,
    sequence,
    domain: "Engagement Coordination",
    inquiryId: params.relatedInquiryId ?? params.coordinationId,
    hcpId: params.hcpId,
    coordinationId: params.coordinationId,
    relatedReferenceIds: params.relatedReferenceIds,
    event: params.event,
    actor: params.actor,
    actorType: params.actorType,
    timestamp: params.timestamp,
    previousStatus: params.previousStatus,
    newStatus: params.newStatus,
    decisionReason: params.decisionReason,
    details: params.details,
  };
}

function extractRelatedIds(item: CoordinationItem): {
  primaryInquiryId?: string;
  allRefIds: string[];
} {
  const refIds: string[] = [];
  let primaryInquiryId: string | undefined;

  for (const ref of item.recommendation.supportingReferences) {
    refIds.push(ref.id);
    if (ref.kind === "Medical Inquiry" && !primaryInquiryId) {
      primaryInquiryId = ref.id;
    }
  }
  for (const conflict of item.conflicts) {
    for (const ref of conflict.supportingReferences) {
      if (!refIds.includes(ref.id)) {
        refIds.push(ref.id);
      }
      if (ref.kind === "Medical Inquiry" && !primaryInquiryId) {
        primaryInquiryId = ref.id;
      }
    }
  }
  return { primaryInquiryId, allRefIds: refIds };
}

export interface CoordinationDecisionResult {
  ok: boolean;
  error?: string;
  decisionRecord?: CoordinationDecisionRecord;
  newAuditEntries: AuditLogEntry[];
}

/**
 * Applies a human decision (Approve, Reject, Defer, or Request Medical Affairs review)
 * with strict role enforcement, compliance guardrail enforcement, mandatory reason
 * validation, and append-only Audit Trail recording.
 */
export function applyCoordinationDecision(params: {
  item: CoordinationItem;
  decision: CoordinationDecisionType;
  reason: string;
  actor: DemoUserProfile;
  timestamp: string;
  nextAuditSequence: number;
  decisionIndex: number;
}): CoordinationDecisionResult {
  const {
    item,
    decision,
    reason,
    actor,
    timestamp,
    nextAuditSequence,
    decisionIndex,
  } = params;

  const trimmedReason = reason.trim();
  if (!trimmedReason) {
    return {
      ok: false,
      error: "A decision reason or comment is required before submitting.",
      newAuditEntries: [],
    };
  }

  const perms = evaluateCoordinationActionPermissions(item, actor);
  const { primaryInquiryId, allRefIds } = extractRelatedIds(item);

  if (decision === "Approved" && !perms.canApprove) {
    const newAuditEntries: AuditLogEntry[] = [];
    // If blocked by compliance guardrails (not merely role), record Compliance restriction triggered
    if (!item.guardrails.approvalPermitted && actor.canDecideCoordination) {
      newAuditEntries.push(
        makeCoordinationAuditEntry(nextAuditSequence, {
          hcpId: item.hcpId,
          coordinationId: item.id,
          relatedInquiryId: primaryInquiryId,
          relatedReferenceIds: allRefIds,
          event: "Compliance restriction triggered",
          actor: `${actor.roleTitle} (Simulated)`,
          actorType: "System",
          timestamp,
          previousStatus: item.status,
          newStatus: item.status,
          decisionReason: perms.approveBlockedReason,
          details: `Approval blocked for ${item.id} (${item.hcpName}, ${item.hcpId}): ${item.guardrails.blockingReasons.join(" ")}`,
        })
      );
    }
    return {
      ok: false,
      error:
        perms.approveBlockedReason ??
        "Approval is not permitted for this recommendation.",
      newAuditEntries,
    };
  }

  if (decision === "Rejected" && !perms.canReject) {
    return {
      ok: false,
      error: perms.rejectBlockedReason ?? "Rejection is not permitted.",
      newAuditEntries: [],
    };
  }

  if (decision === "Deferred" && !perms.canDefer) {
    return {
      ok: false,
      error: perms.deferBlockedReason ?? "Deferral is not permitted.",
      newAuditEntries: [],
    };
  }

  if (
    decision === "Medical Affairs Review Requested" &&
    !perms.canRequestMedicalReview
  ) {
    return {
      ok: false,
      error:
        perms.requestMedicalReviewBlockedReason ??
        "Requesting Medical Affairs review is not permitted.",
      newAuditEntries: [],
    };
  }

  const previousStatus = item.status;
  const newStatus: CoordinationStatus = decision;

  const decisionRecord: CoordinationDecisionRecord = {
    id: `CDEC-2026-${String(decisionIndex).padStart(3, "0")}`,
    decision,
    actor: `${actor.roleTitle} (Simulated)`,
    actorRole: actor.roleTitle,
    decidedAt: timestamp,
    previousStatus,
    newStatus,
    reason: trimmedReason,
  };

  const eventByDecision: Record<CoordinationDecisionType, AuditEventType> = {
    Approved: "Recommendation approved",
    Rejected: "Recommendation rejected",
    Deferred: "Recommendation deferred",
    "Medical Affairs Review Requested": "Medical Affairs review requested",
  };

  const auditDetailSuffix =
    decision === "Approved"
      ? " (Approved proposed next step only — no external communication sent or initiated.)"
      : "";

  const auditEntry = makeCoordinationAuditEntry(nextAuditSequence, {
    hcpId: item.hcpId,
    coordinationId: item.id,
    relatedInquiryId: primaryInquiryId,
    relatedReferenceIds: allRefIds,
    event: eventByDecision[decision],
    actor: `${actor.roleTitle} (Simulated)`,
    actorType: "Human Reviewer",
    timestamp,
    previousStatus,
    newStatus,
    decisionReason: trimmedReason,
    details: `${item.id} (${item.hcpName}, ${item.hcpId}) — Action "${item.recommendation.recommendedAction}" marked ${newStatus}. Reason: ${trimmedReason}${auditDetailSuffix}`,
  });

  return {
    ok: true,
    decisionRecord,
    newAuditEntries: [auditEntry],
  };
}

/**
 * Creates a new session ProposedOutreach record for Field/Commercial or Medical Affairs users.
 */
export function createSessionProposedOutreach(params: {
  input: ProposeOutreachInput;
  actor: DemoUserProfile;
  timestamp: string;
  sequenceNumber: number;
}): { ok: boolean; error?: string; proposal?: ProposedOutreach } {
  if (!params.actor.canProposeCoordination) {
    return {
      ok: false,
      error: `${params.actor.roleTitle} (${params.actor.accessLabel}) is not authorized to propose outreach actions.`,
    };
  }

  const summary = params.input.summary.trim();
  const topic = params.input.topic.trim();
  const team = params.input.proposingTeam.trim();

  if (!params.input.hcpId || !params.input.productName || !topic || !summary || !team) {
    return {
      ok: false,
      error: "Please complete all required outreach proposal fields.",
    };
  }

  const proposal: ProposedOutreach = {
    id: `COORD-2026-${String(params.sequenceNumber).padStart(3, "0")}`,
    hcpId: params.input.hcpId,
    productName: params.input.productName,
    topic,
    proposedChannel: params.input.proposedChannel,
    proposingTeam: team,
    activityType: params.input.activityType,
    plannedDate: params.input.plannedDate || CONTENT_VALIDATION_REFERENCE_DATE,
    summary,
    isSessionProposed: true,
    createdByRole: `${params.actor.roleTitle} (Simulated)`,
    createdAt: params.timestamp,
    isSynthetic: true,
  };

  return { ok: true, proposal };
}

/**
 * Creates append-only Audit Trail entries when a new outreach proposal is evaluated
 * by the deterministic conflict, compliance guardrail, and recommendation engine.
 */
export function createProposalAuditEntries(params: {
  item: CoordinationItem;
  actor: DemoUserProfile;
  timestamp: string;
  startSequence: number;
}): AuditLogEntry[] {
  const { item, actor, timestamp, startSequence } = params;
  const entries: AuditLogEntry[] = [];
  let seq = startSequence;
  const { primaryInquiryId, allRefIds } = extractRelatedIds(item);

  entries.push(
    makeCoordinationAuditEntry(seq++, {
      hcpId: item.hcpId,
      coordinationId: item.id,
      relatedInquiryId: primaryInquiryId,
      relatedReferenceIds: allRefIds,
      event: "Coordination recommendation generated",
      actor: `Simulated AI Coordination Engine (proposed by ${actor.roleTitle})`,
      actorType: "Simulated AI",
      timestamp,
      newStatus: item.status,
      decisionReason: item.recommendation.ruleBasedRationale,
      details: `Proposed ${item.proposedOutreach.activityType} outreach via ${item.proposedOutreach.proposedChannel} for ${item.hcpName} (${item.hcpId}, ${item.productName} · ${item.proposedOutreach.topic}). Recommended action: "${item.recommendation.recommendedAction}" (${item.recommendation.responsibleTeam}).`,
    })
  );

  for (const conflict of item.conflicts) {
    entries.push(
      makeCoordinationAuditEntry(seq++, {
        hcpId: item.hcpId,
        coordinationId: item.id,
        relatedInquiryId: primaryInquiryId,
        relatedReferenceIds: conflict.supportingReferences.map((r) => r.id),
        event: "Conflict detected",
        actor: "Deterministic Conflict Detection Engine",
        actorType: "System",
        timestamp,
        previousStatus: "Pending Decision",
        newStatus: item.status,
        decisionReason: `${conflict.ruleCode}: ${conflict.ruleTitle}`,
        details: `[${conflict.riskLevel} Risk · ${conflict.classification}] ${conflict.reason}`,
      })
    );
  }

  if (!item.guardrails.approvalPermitted) {
    entries.push(
      makeCoordinationAuditEntry(seq++, {
        hcpId: item.hcpId,
        coordinationId: item.id,
        relatedInquiryId: primaryInquiryId,
        relatedReferenceIds: allRefIds,
        event: "Compliance restriction triggered",
        actor: "Consent & Country Compliance Guardrail",
        actorType: "System",
        timestamp,
        previousStatus: "Pending Decision",
        newStatus: "Compliance Blocked",
        decisionReason: item.guardrails.blockingReasons[0],
        details: `Outreach approval blocked for ${item.hcpName} (${item.hcpId}, ${item.country}): ${item.guardrails.blockingReasons.join(" ")}`,
      })
    );
  }

  return entries;
}

/**
 * Records a user-initiated "Supporting evidence inspected" audit event.
 */
export function createEvidenceInspectionAuditEntry(params: {
  item: CoordinationItem;
  actor: DemoUserProfile;
  timestamp: string;
  sequence: number;
  inspectionContext: string;
}): AuditLogEntry {
  const { item, actor, timestamp, sequence, inspectionContext } = params;
  const { primaryInquiryId, allRefIds } = extractRelatedIds(item);

  return makeCoordinationAuditEntry(sequence, {
    hcpId: item.hcpId,
    coordinationId: item.id,
    relatedInquiryId: primaryInquiryId,
    relatedReferenceIds: allRefIds,
    event: "Supporting evidence inspected",
    actor: `${actor.roleTitle} (Simulated)`,
    actorType: "Human Reviewer",
    timestamp,
    previousStatus: item.status,
    newStatus: item.status,
    decisionReason: inspectionContext,
    details: `${actor.roleTitle} inspected coordination conflicts, consent/country guardrails, and supporting references (${allRefIds.length > 0 ? allRefIds.join(", ") : "profile compliance record"}) for ${item.hcpName} (${item.hcpId}).`,
  });
}

/**
 * Deterministically builds initial seeded Audit Trail entries for the seeded
 * Engagement Coordination items (SSR-safe, deterministic timestamps).
 */
export function buildSeededCoordinationAuditEntries(
  items: readonly CoordinationItem[],
  startSequence: number
): AuditLogEntry[] {
  const entries: AuditLogEntry[] = [];
  let seq = startSequence;

  items.forEach((item, index) => {
    const minute = String(10 + index * 3).padStart(2, "0");
    const seededTs = `${CONTENT_VALIDATION_REFERENCE_DATE} 09:${minute}`;
    const { primaryInquiryId, allRefIds } = extractRelatedIds(item);

    entries.push(
      makeCoordinationAuditEntry(seq++, {
        hcpId: item.hcpId,
        coordinationId: item.id,
        relatedInquiryId: primaryInquiryId,
        relatedReferenceIds: allRefIds,
        event: "Coordination recommendation generated",
        actor: "Simulated AI Coordination Engine",
        actorType: "Simulated AI",
        timestamp: seededTs,
        newStatus: item.latestDecision
          ? item.latestDecision.previousStatus
          : item.status,
        decisionReason: item.recommendation.ruleBasedRationale,
        details: `Generated simulated AI-assisted recommendation "${item.recommendation.recommendedAction}" for ${item.hcpName} (${item.hcpId}, ${item.productName}). Responsible team: ${item.recommendation.responsibleTeam}.`,
      })
    );

    if (item.conflicts.length > 0) {
      const primaryConflict = item.conflicts[0];
      entries.push(
        makeCoordinationAuditEntry(seq++, {
          hcpId: item.hcpId,
          coordinationId: item.id,
          relatedInquiryId: primaryInquiryId,
          relatedReferenceIds: primaryConflict.supportingReferences.map(
            (r) => r.id
          ),
          event: "Conflict detected",
          actor: "Deterministic Conflict Detection Engine",
          actorType: "System",
          timestamp: seededTs,
          previousStatus: "Pending Decision",
          newStatus: item.guardrails.approvalPermitted
            ? "Conflict Flagged"
            : "Compliance Blocked",
          decisionReason: `${primaryConflict.ruleCode}: ${primaryConflict.ruleTitle}`,
          details: `[${primaryConflict.riskLevel} Risk · ${primaryConflict.classification}] ${primaryConflict.reason}`,
        })
      );
    }

    if (!item.guardrails.approvalPermitted) {
      entries.push(
        makeCoordinationAuditEntry(seq++, {
          hcpId: item.hcpId,
          coordinationId: item.id,
          relatedInquiryId: primaryInquiryId,
          relatedReferenceIds: allRefIds,
          event: "Compliance restriction triggered",
          actor: "Consent & Country Compliance Guardrail",
          actorType: "System",
          timestamp: seededTs,
          previousStatus: "Pending Decision",
          newStatus: "Compliance Blocked",
          decisionReason: item.guardrails.blockingReasons[0],
          details: `Blocked approval of conflicting outreach for ${item.hcpName} (${item.hcpId}, ${item.country}): ${item.guardrails.blockingReasons.join(" ")}`,
        })
      );
    }

    if (item.latestDecision) {
      entries.push(
        makeCoordinationAuditEntry(seq++, {
          hcpId: item.hcpId,
          coordinationId: item.id,
          relatedInquiryId: primaryInquiryId,
          relatedReferenceIds: allRefIds,
          event: "Recommendation approved",
          actor: item.latestDecision.actor,
          actorType: "Human Reviewer",
          timestamp: item.latestDecision.decidedAt,
          previousStatus: item.latestDecision.previousStatus,
          newStatus: item.latestDecision.newStatus,
          decisionReason: item.latestDecision.reason,
          details: `${item.id} (${item.hcpName}, ${item.hcpId}) — "${item.recommendation.recommendedAction}" approved. Reason: ${item.latestDecision.reason}`,
        })
      );
    }
  });

  return entries;
}

/**
 * Validates referential integrity of CoordinationItems against HCP profiles,
 * Medical Inquiries, and Interactions. Returns empty array when 100% consistent.
 */
export function validateCoordinationDataConsistency(
  items: readonly CoordinationItem[],
  hcps: readonly HCPProfile[],
  inquiries: readonly MedicalInquiry[],
  interactions: readonly HCPInteraction[]
): string[] {
  const errors: string[] = [];
  const hcpIds = new Set(hcps.map((h) => h.hcpId));
  const inquiryIds = new Set(inquiries.map((i) => i.id));
  const interactionIds = new Set(interactions.map((i) => i.id));

  for (const item of items) {
    if (!hcpIds.has(item.hcpId)) {
      errors.push(
        `Coordination ${item.id} references unknown hcpId ${item.hcpId}.`
      );
    }
    for (const conflict of item.conflicts) {
      if (conflict.supportingReferences.length === 0) {
        errors.push(
          `Conflict ${conflict.id} (${item.id}) has zero supporting references.`
        );
      }
      for (const ref of conflict.supportingReferences) {
        if (ref.kind === "Medical Inquiry" && !inquiryIds.has(ref.id)) {
          errors.push(
            `Conflict ${conflict.id} references missing Medical Inquiry ${ref.id}.`
          );
        }
        if (ref.kind === "Interaction" && !interactionIds.has(ref.id)) {
          errors.push(
            `Conflict ${conflict.id} references missing Interaction ${ref.id}.`
          );
        }
      }
    }
  }

  return errors;
}
