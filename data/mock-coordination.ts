import type {
  CoordinationDecisionRecord,
  CoordinationStatus,
  NextBestActionType,
  ProposedOutreach,
} from "@/types/coordination";

export const COORDINATION_STATUSES: readonly CoordinationStatus[] = [
  "Pending Decision",
  "Conflict Flagged",
  "Compliance Blocked",
  "Medical Affairs Review Requested",
  "Approved",
  "Rejected",
  "Deferred",
];

export const NEXT_BEST_ACTIONS: readonly NextBestActionType[] = [
  "Contact HCP",
  "Wait before contacting",
  "Follow up on an existing interaction",
  "Route to Medical Affairs",
  "Review communication consent",
  "No action required",
];

export function isCoordinationStatus(
  value: string
): value is CoordinationStatus {
  return (COORDINATION_STATUSES as readonly string[]).includes(value);
}

/**
 * Synthetic planned / proposed outreach scenarios linked to the exact 10 existing
 * HCP profiles in INITIAL_MOCK_HCPS.
 *
 * Covers all four engagement channels (Field force CRM, Contact centre, Web portal,
 * Marketing automation), promotional vs. non-promotional outreach, overlapping
 * multi-team plans, unresolved safety/medical inquiries, consent blocks, and
 * country-specific market restrictions.
 */
export const INITIAL_PROPOSED_OUTREACHES: readonly ProposedOutreach[] = [
  {
    id: "COORD-2026-501",
    hcpId: "HCP-DE-8821",
    productName: "Cardiovex",
    topic: "Hypertension management",
    proposedChannel: "Marketing automation",
    proposingTeam: "Germany Cardiovascular Marketing",
    activityType: "Promotional",
    plannedDate: "2026-12-07",
    summary:
      "Scheduled promotional email campaign highlighting Cardiovex adult hypertension prescribing benefits and clinic titration toolkit.",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-502",
    hcpId: "HCP-UK-4410",
    productName: "Cardiovex",
    topic: "Drug interactions & comorbidity",
    proposedChannel: "Marketing automation",
    proposingTeam: "UK Commercial Campaigns",
    activityType: "Promotional",
    plannedDate: "2026-12-08",
    summary:
      "Planned promotional newsletter covering Cardiovex co-morbidity positioning for UK internal medicine clinics.",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-503",
    hcpId: "HCP-FR-2194",
    productName: "Cardiovex",
    topic: "Dosage clarification",
    proposedChannel: "Field force CRM",
    proposingTeam: "France Cardiology Field Force",
    activityType: "Promotional",
    plannedDate: "2026-12-08",
    summary:
      "Territory representative proposes an in-clinic follow-up visit on Cardiovex 5 mg to 10 mg titration guidance.",
    concurrentProposal: {
      channel: "Marketing automation",
      team: "France Digital Engagement Team",
      plannedDate: "2026-12-09",
      summary:
        "Queued France-approved Cardiovex titration educational email scheduled 24 hours after the proposed field visit.",
    },
    isSynthetic: true,
  },
  {
    id: "COORD-2026-504",
    hcpId: "HCP-ES-3056",
    productName: "Pulmovar",
    topic: "Clinical evidence",
    proposedChannel: "Field force CRM",
    proposingTeam: "Spain Respiratory Commercial Field Team",
    activityType: "Promotional",
    plannedDate: "2026-12-08",
    summary:
      "Commercial field representative proposes a clinic revisit to discuss Pulmovar HORIZON-RESP 52-week exacerbation subgroup outcomes.",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-505",
    hcpId: "HCP-US-7742",
    productName: "Neuroclir",
    topic: "Storage stability",
    proposedChannel: "Contact centre",
    proposingTeam: "US Medical Information & Contact Centre",
    activityType: "Non-promotional (Medical / Operational)",
    plannedDate: "2026-12-07",
    summary:
      "Non-promotional Contact Centre follow-up call confirming whether the pharmacy refrigeration alert requires additional approved stability documentation once MI-2026-0414 is reviewed.",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-506",
    hcpId: "HCP-NL-1920",
    productName: "Renalix",
    topic: "Dosage clarification",
    proposedChannel: "Marketing automation",
    proposingTeam: "Benelux Renal Marketing",
    activityType: "Promotional",
    plannedDate: "2026-12-09",
    summary:
      "Proposed Renalix dosing overview email triggered after observing recent HCP portal browsing activity (INT-2026-1025).",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-507",
    hcpId: "HCP-CA-6105",
    productName: "Neuroclir",
    topic: "Long-term tolerability",
    proposedChannel: "Web portal",
    proposingTeam: "Canada Neurology Medical & Field Coordination",
    activityType: "Non-promotional (Medical / Operational)",
    plannedDate: "2026-12-12",
    summary:
      "Planned Canada-approved written portal notification sharing peer-exchange follow-up resources aligned with express CASL consent after resolved inquiry MI-2026-0412.",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-508",
    hcpId: "HCP-CH-5089",
    productName: "Cardiovex",
    topic: "Packaging & stability",
    proposedChannel: "Contact centre",
    proposingTeam: "Switzerland Commercial Contact Centre",
    activityType: "Promotional",
    plannedDate: "2026-12-10",
    summary:
      "Proposed outbound promotional telephone call to discuss Cardiovex hospital ward packaging and clinic replenishment.",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-509",
    hcpId: "HCP-DE-6412",
    productName: "Pulmovar",
    topic: "Outpatient dosing",
    proposedChannel: "Marketing automation",
    proposingTeam: "Germany Respiratory Marketing",
    activityType: "Promotional",
    plannedDate: "2026-12-06",
    summary:
      "Planned promotional email covering Pulmovar outpatient maintenance dosing, scheduled 3 days after Territory Rep meeting INT-2026-1036 on the exact same topic.",
    isSynthetic: true,
  },
  {
    id: "COORD-2026-510",
    hcpId: "HCP-UK-5198",
    productName: "Renalix",
    topic: "Onboarding & consent",
    proposedChannel: "Web portal",
    proposingTeam: "UK Commercial Operations",
    activityType: "Non-promotional (Medical / Operational)",
    plannedDate: "2026-12-06",
    summary:
      "No outbound promotional outreach scheduled; routine onboarding review confirmed no proactive contact until UK opt-in is verified.",
    noOutboundPlanned: true,
    isSynthetic: true,
  },
];

/**
 * Pre-seeded historical coordination decision demonstrating an already-approved
 * "No action required" governance decision so KPI metrics reflect realistic initial state.
 */
export const INITIAL_COORDINATION_DECISIONS: Record<
  string,
  readonly CoordinationDecisionRecord[]
> = {
  "COORD-2026-510": [
    {
      id: "CDEC-2026-001",
      decision: "Approved",
      actor: "Medical Affairs Reviewer (Simulated)",
      actorRole: "Medical Affairs Reviewer",
      decidedAt: "2026-12-05 09:30",
      previousStatus: "Pending Decision",
      newStatus: "Approved",
      reason:
        "Confirmed no outbound outreach required. Dr. Oliver Vance's UK opt-in remains pending verification; portal views and onboarding call do not imply consent.",
    },
  ],
};
