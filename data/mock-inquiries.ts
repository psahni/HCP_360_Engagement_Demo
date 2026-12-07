import { evaluateInquiryProcessing } from "@/lib/inquiry-processor";
import {
  buildSeededAuditLog,
  buildSuggestedDraft,
} from "@/lib/review-workflow";
import type {
  AuditLogEntry,
  DemoNotification,
  DemoSummaryMetric,
  DemoUserProfile,
  InquiryChannel,
  InquiryPriority,
  InquiryStatus,
  InquiryTopic,
  InquiryWorkflowDetails,
  MedicalInquiry,
  ReviewDecisionRecord,
} from "@/types/inquiry";

export const INQUIRY_STATUSES: readonly InquiryStatus[] = [
  "New",
  "AI Draft Ready",
  "Pending Medical Review",
  "Approved – Ready for Release",
  "Draft Rejected",
  "Escalated",
  "Resolved",
];

export const INQUIRY_PRIORITIES: readonly InquiryPriority[] = [
  "High",
  "Medium",
  "Low",
];

export const INQUIRY_TOPICS: readonly InquiryTopic[] = [
  "Dosage clarification",
  "Product safety question",
  "Drug interaction question",
  "Storage information",
  "Clinical evidence request",
  "Other",
];

export const INQUIRY_CHANNELS: readonly InquiryChannel[] = [
  "Medical Portal",
  "Email",
  "Field Medical",
  "Phone",
];

export function isInquiryStatus(value: string): value is InquiryStatus {
  return (INQUIRY_STATUSES as readonly string[]).includes(value);
}

export function isInquiryPriority(value: string): value is InquiryPriority {
  return (INQUIRY_PRIORITIES as readonly string[]).includes(value);
}

export function isInquiryTopic(value: string): value is InquiryTopic {
  return (INQUIRY_TOPICS as readonly string[]).includes(value);
}

export function isInquiryChannel(value: string): value is InquiryChannel {
  return (INQUIRY_CHANNELS as readonly string[]).includes(value);
}

export const DEMO_PRODUCTS: readonly string[] = [
  "Cardiovex",
  "Pulmovar",
  "Neuroclir",
  "Renalix",
];

export const DEMO_SPECIALTIES: readonly string[] = [
  "Cardiology",
  "Internal Medicine",
  "Pulmonology",
  "Neurology",
  "Nephrology",
  "Clinical Pharmacy",
];

export const DEMO_COUNTRIES: readonly string[] = [
  "United Kingdom",
  "Germany",
  "United States",
  "France",
  "Spain",
  "Canada",
  "Switzerland",
  "Netherlands",
];

/**
 * Simulated internal user roles for demonstrating role-based permissions.
 * Prototype demonstration only — not production authentication.
 */
export const DEMO_USER_PROFILES: readonly DemoUserProfile[] = [
  {
    id: "medical-affairs-reviewer",
    initials: "MA",
    roleTitle: "Medical Affairs Reviewer",
    department: "Global Medical Information",
    accessLabel: "Authorized Medical Reviewer",
    permissionSummary:
      "Can edit valid drafts, approve/reject/escalate inquiries, authorize simulated release, and review/decide coordination recommendations (subject to compliance guardrails).",
    canSubmitInquiry: true,
    canReprocessInquiry: true,
    canEditDraft: true,
    canApproveResponse: true,
    canRejectDraft: true,
    canEscalateInquiry: true,
    canAuthorizeRelease: true,
    canProposeCoordination: true,
    canDecideCoordination: true,
    canRequestMedicalAffairsReview: true,
  },
  {
    id: "field-commercial-user",
    initials: "FC",
    roleTitle: "Field / Commercial User",
    department: "Commercial Field Operations",
    accessLabel: "Inspect & Propose Only",
    permissionSummary:
      "Can inspect HCP engagement coordination, propose outreach actions, and request Medical Affairs review. Cannot approve medical-related decisions or bypass compliance checks.",
    canSubmitInquiry: true,
    canReprocessInquiry: false,
    canEditDraft: false,
    canApproveResponse: false,
    canRejectDraft: false,
    canEscalateInquiry: false,
    canAuthorizeRelease: false,
    canProposeCoordination: true,
    canDecideCoordination: false,
    canRequestMedicalAffairsReview: true,
  },
  {
    id: "intake-coordinator",
    initials: "IC",
    roleTitle: "Intake Coordinator",
    department: "Medical Inquiry Intake",
    accessLabel: "Intake Only · No Approval",
    permissionSummary:
      "Can log new inquiries and inspect queues and coordination views, but cannot edit medical drafts, approve, reject, escalate, propose outreach, or release responses.",
    canSubmitInquiry: true,
    canReprocessInquiry: false,
    canEditDraft: false,
    canApproveResponse: false,
    canRejectDraft: false,
    canEscalateInquiry: false,
    canAuthorizeRelease: false,
    canProposeCoordination: false,
    canDecideCoordination: false,
    canRequestMedicalAffairsReview: false,
  },
  {
    id: "compliance-auditor",
    initials: "CA",
    roleTitle: "Compliance Auditor",
    department: "Medical Governance · Read-Only",
    accessLabel: "Read-Only Audit",
    permissionSummary:
      "Read-only access to inspect inquiries, engagement coordination, evidence, decisions, and full Audit Trail. Cannot submit, propose, or modify records.",
    canSubmitInquiry: false,
    canReprocessInquiry: false,
    canEditDraft: false,
    canApproveResponse: false,
    canRejectDraft: false,
    canEscalateInquiry: false,
    canAuthorizeRelease: false,
    canProposeCoordination: false,
    canDecideCoordination: false,
    canRequestMedicalAffairsReview: false,
  },
];

/**
 * Demo baseline metrics for the dashboard overview cards.
 * Intentionally synthetic figures for prototype demonstration.
 */
export const DEMO_SUMMARY_METRICS: readonly DemoSummaryMetric[] = [
  {
    id: "total",
    label: "Total Inquiries",
    value: 128,
    description: "Synthetic monthly baseline + live session cases",
  },
  {
    id: "pending",
    label: "Pending Medical Review",
    value: 18,
    description: "Awaiting Medical Affairs sign-off",
  },
  {
    id: "resolved",
    label: "Resolved Today",
    value: 24,
    description: "Approved and documented today (simulated)",
  },
  {
    id: "escalated",
    label: "Escalated",
    value: 7,
    description: "Flagged for safety or senior review",
  },
];

export const COMPLIANCE_PRINCIPLES: readonly string[] = [
  "Simulated AI suggestions are not final medical decisions and are never automatically sent to HCPs.",
  "Medical responses must reference current, country-applicable approved content; insufficient evidence triggers human review or escalation.",
  "Human Medical Affairs approval is required where the workflow demands it; approval does not trigger external delivery.",
  "Missing or invalid consent and country market restrictions block outreach approval and cannot be bypassed by any role.",
  "Compliance Auditor access remains strictly read-only across all inquiries, coordination cases, and audit views.",
  "All HCPs, products, and audit logs are synthetic in-memory prototype/session data with no live AI or external messaging.",
];

export const INITIAL_DEMO_NOTIFICATIONS: readonly DemoNotification[] = [
  {
    id: "notif-1",
    title: "Escalated safety inquiry assigned",
    detail: "MI-2026-0418 (Dr. Henrik Lindholm) flagged for pharmacovigilance check.",
    timestamp: "14 mins ago",
    unread: true,
    targetInquiryId: "MI-2026-0418",
  },
  {
    id: "notif-2",
    title: "AI draft ready for medical validation",
    detail: "MI-2026-0416 (Dr. Claire Beaumont) matched approved Cardiovex FR reference.",
    timestamp: "48 mins ago",
    unread: true,
    targetInquiryId: "MI-2026-0416",
  },
  {
    id: "notif-3",
    title: "Audit trail synchronized (demo session)",
    detail: "Inspect append-only workflow, coordination, and compliance events.",
    timestamp: "2 hours ago",
    unread: false,
    targetView: "audit-trail",
  },
];

const RAW_SEEDED_INQUIRIES: MedicalInquiry[] = [
  {
    id: "MI-2026-0418",
    hcpName: "Dr. Henrik Lindholm",
    specialty: "Cardiology",
    country: "Germany",
    topic: "Product safety question",
    priority: "High",
    status: "Escalated",
    receivedAt: "14 mins ago",
    productName: "Cardiovex",
    channel: "Medical Portal",
    hcpId: "HCP-DE-8821",
    requiresHumanReview: true,
    questionSummary:
      "Requesting guidance on transient bradycardia monitoring after initiating Cardiovex 10 mg in an elderly patient with mild conduction delay.",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "14 mins ago",
          explanation:
            "Logged via Medical Portal for Cardiovex (Germany) and assigned case ID MI-2026-0418.",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "12 mins ago",
          explanation:
            "Simulated AI triage categorized this inquiry as a High-priority product safety question containing a potential cardiac safety signal.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Blocked",
          actor: "Simulated AI",
          timestamp: "11 mins ago",
          explanation:
            "Simulated AI check found no approved Germany Cardiovex response covering bradycardia monitoring in elderly patients with mild conduction delay. Automated drafting was halted.",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "In Progress",
          actor: "Human Review",
          timestamp: "10 mins ago",
          explanation:
            "Escalated to the Pharmacovigilance & Medical Safety Review Lead for clinical safety assessment and potential adverse-event screening.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Blocked",
          actor: "Human Review",
          explanation:
            "Blocked until safety evaluation is complete and an authorized Medical Affairs reviewer approves a compliant response pathway. No response can be sent without human approval.",
        },
      ],
      escalationContext: {
        kind: "Escalation",
        reason:
          "Potential cardiac safety signal (transient bradycardia in an elderly patient with mild conduction delay) requires mandatory pharmacovigilance screening and prevents automated drafting.",
        missingOrInvestigation:
          "Current Germany-approved Cardiovex medical information materials do not address bradycardia monitoring intervals for elderly patients with pre-existing mild conduction delay, and potential safety reporting obligations must be assessed.",
        responsibleTeam: "Pharmacovigilance & Medical Safety Review Lead (Germany)",
        nextRequiredAction:
          "Complete safety intake evaluation, investigate the approved-content gap, and determine an authorized human-authored response pathway.",
      },
      nextAction: {
        summary:
          "Pharmacovigilance & Medical Safety Review Lead must evaluate potential safety reporting obligations, investigate the approved-content gap, and determine an appropriate response pathway.",
        responsible: "Pharmacovigilance & Medical Safety Review Lead (Germany)",
        proceedingCondition:
          "Safety screening clearance and documented Medical Affairs response pathway approval are required before any response can be drafted or approved for release.",
      },
    },
  },
  {
    id: "MI-2026-0417",
    hcpName: "Dr. Amara Okafor",
    specialty: "Internal Medicine",
    country: "United Kingdom",
    topic: "Drug interaction question",
    priority: "High",
    status: "Pending Medical Review",
    receivedAt: "36 mins ago",
    productName: "Cardiovex",
    channel: "Email",
    hcpId: "HCP-UK-4410",
    requiresHumanReview: true,
    questionSummary:
      "Asking whether dose adjustment is required when co-prescribing Cardiovex with moderate CYP3A4 inhibitors in patients with Stage 3 CKD.",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "36 mins ago",
          explanation:
            "Received via Email from a UK Internal Medicine HCP regarding Cardiovex co-administration.",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "34 mins ago",
          explanation:
            "Simulated AI triage classified this inquiry as a High-priority drug interaction question involving moderate renal impairment.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "31 mins ago",
          explanation:
            "Simulated AI located separate UK-approved Cardiovex CYP3A4 interaction and Stage 3 CKD dosing references, flagging the combined scenario for human specialist review.",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Pending",
          actor: "Human Review",
          explanation:
            "Awaiting pickup by a Cardiovascular & Renal Medical Affairs specialist to evaluate the combined interaction and renal-impairment evidence gap.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Cannot start until Medical Affairs review finishes and an authorized human reviewer approves the final response.",
        },
      ],
      escalationContext: {
        kind: "Medical Review",
        reason:
          "Combined clinical variables (moderate CYP3A4 inhibitor co-prescribing alongside Stage 3 CKD) exceed automated drafting thresholds and require specialist clinical judgment.",
        missingOrInvestigation:
          "Approved UK reference documents address CYP3A4 interactions and Stage 3 CKD separately, leaving a combined dose-adjustment evidence gap that requires specialist verification.",
        responsibleTeam: "Medical Affairs Specialist — Cardiovascular & Renal (UK)",
        nextRequiredAction:
          "Investigate the combined content gap across UK-approved references and prepare a tailored scientific response for formal sign-off.",
      },
      nextAction: {
        summary:
          "Medical Affairs reviewer must investigate the combined CYP3A4 and Stage 3 CKD content gap and determine an appropriate UK-compliant response pathway.",
        responsible: "Medical Affairs Specialist — Cardiovascular & Renal (UK)",
        proceedingCondition:
          "Specialist clinical evaluation of the retrieved references and explicit human Medical Affairs sign-off on the finalized response.",
      },
    },
  },
  {
    id: "MI-2026-0416",
    hcpName: "Dr. Claire Beaumont",
    specialty: "Cardiology",
    country: "France",
    topic: "Dosage clarification",
    priority: "Medium",
    status: "AI Draft Ready",
    receivedAt: "52 mins ago",
    productName: "Cardiovex",
    channel: "Medical Portal",
    hcpId: "HCP-FR-2194",
    requiresHumanReview: true,
    questionSummary:
      "Confirming recommended titration interval from 5 mg to 10 mg once daily for Cardiovex in adult patients with persistent hypertension.",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "52 mins ago",
          explanation:
            "Submitted via Medical Portal regarding Cardiovex adult titration guidance (France).",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "50 mins ago",
          explanation:
            "Simulated AI triage classified this inquiry as a standard Medium-priority dosage clarification with no safety signal.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "48 mins ago",
          explanation:
            "Simulated AI matched current France-approved Cardiovex dosing documentation and prepared a suggested draft for human review (never auto-sent).",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Pending",
          actor: "Human Review",
          explanation:
            "Queued for a human Medical Affairs reviewer to verify the simulated AI draft and confirm source alignment.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Awaiting authorized human approval; no response can be sent to the HCP without human sign-off.",
        },
      ],
      nextAction: {
        summary:
          "Medical Affairs reviewer must inspect the simulated AI draft against France-approved Cardiovex titration guidance and decide whether to approve, edit, or escalate.",
        responsible: "Medical Affairs Reviewer — Cardiology (France)",
        proceedingCondition:
          "Human verification of the draft citations and explicit Medical Affairs approval to release the response.",
      },
    },
  },
  {
    id: "MI-2026-0415",
    hcpName: "Dr. Mateo Alvarez",
    specialty: "Pulmonology",
    country: "Spain",
    topic: "Clinical evidence request",
    priority: "Medium",
    status: "Pending Medical Review",
    receivedAt: "2 hours ago",
    productName: "Pulmovar",
    channel: "Field Medical",
    hcpId: "HCP-ES-3056",
    requiresHumanReview: true,
    questionSummary:
      "Requesting published 52-week exacerbation rate subgroup data for Pulmovar from the Phase III HORIZON-RESP clinical study.",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "2 hours ago",
          explanation:
            "Logged via Field Medical following an unsolicited Pulmonology clinical evidence request (Spain).",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "1 hour 55 mins ago",
          explanation:
            "Simulated AI triage categorized this inquiry as a Clinical evidence request referencing fictional Phase III HORIZON-RESP subgroup data.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "1 hour 50 mins ago",
          explanation:
            "Simulated AI retrieved the global HORIZON-RESP study summary but flagged that Spain country-specific approval status for the 52-week subgroup extract requires human confirmation.",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "In Progress",
          actor: "Human Review",
          timestamp: "45 mins ago",
          explanation:
            "Regional Pulmonology Medical Affairs reviewer is verifying Spain-approved scientific response materials and study-limitation context.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Pending completion of regional medical validation and authorized human approval before release.",
        },
      ],
      escalationContext: {
        kind: "Medical Review",
        reason:
          "Unsolicited request for Phase III clinical trial subgroup data requires regional human verification of Spain approval status and balanced scientific context.",
        missingOrInvestigation:
          "Needs confirmation of whether the 52-week exacerbation subgroup cut from the fictional HORIZON-RESP study is cleared in the current Spain Pulmovar response package or requires a custom scientific letter.",
        responsibleTeam: "Regional Medical Affairs Reviewer — Pulmonology (Spain)",
        nextRequiredAction:
          "Confirm local Spain approval status for the subgroup dataset and assemble a balanced response package for final human approval.",
      },
      nextAction: {
        summary:
          "Regional Medical Affairs reviewer must confirm Spain-approved status for the HORIZON-RESP 52-week subgroup data and select the appropriate scientific response format.",
        responsible: "Regional Medical Affairs Reviewer — Pulmonology (Spain)",
        proceedingCondition:
          "Country-level content clearance for Spain and authorized Medical Affairs sign-off on the scientific response letter.",
      },
    },
  },
  {
    id: "MI-2026-0414",
    hcpName: "Dr. Hannah Sato",
    specialty: "Clinical Pharmacy",
    country: "United States",
    topic: "Storage information",
    priority: "Low",
    status: "AI Draft Ready",
    receivedAt: "3 hours ago",
    productName: "Neuroclir",
    channel: "Phone",
    hcpId: "HCP-US-7742",
    requiresHumanReview: true,
    questionSummary:
      "Verifying maximum allowable room-temperature excursion window for unopened Neuroclir pre-filled syringes following a clinic refrigeration alert.",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "3 hours ago",
          explanation:
            "Logged via Phone contact centre for a Neuroclir room-temperature excursion inquiry (United States).",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "2 hours 57 mins ago",
          explanation:
            "Simulated AI triage classified this inquiry as a Low-priority storage information request.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "2 hours 54 mins ago",
          explanation:
            "Simulated AI matched current US-approved Neuroclir stability guidance and prepared a draft reply for human verification.",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Pending",
          actor: "Human Review",
          explanation:
            "Waiting in the Medical Information queue for human verification of excursion parameters and any product-quality follow-up requirements.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Response release remains locked until an authorized human reviewer approves the verified draft.",
        },
      ],
      nextAction: {
        summary:
          "Medical Information reviewer must verify the simulated AI draft against US-approved Neuroclir stability guidance and confirm whether temperature-excursion follow-up is needed.",
        responsible: "Medical Information Reviewer — Neurology (United States)",
        proceedingCondition:
          "Human reviewer accuracy check and explicit approval of the finalized response prior to sending.",
      },
    },
  },
  {
    id: "MI-2026-0413",
    hcpName: "Dr. Lukas Vermeulen",
    specialty: "Nephrology",
    country: "Netherlands",
    topic: "Dosage clarification",
    priority: "Medium",
    status: "New",
    receivedAt: "4 hours ago",
    productName: "Renalix",
    channel: "Medical Portal",
    hcpId: "HCP-NL-1920",
    requiresHumanReview: true,
    questionSummary:
      "Seeking dosing guidance for Renalix initiation in patients whose eGFR fluctuates between 30 and 45 mL/min/1.73m².",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "4 hours ago",
          explanation:
            "Received via Medical Portal for a Renalix dosing initiation inquiry (Netherlands).",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Pending",
          actor: "Simulated AI",
          explanation:
            "Queued for initial intake triage and simulated AI classification. No automated processing has occurred yet.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Not Started",
          actor: "Simulated AI",
          explanation:
            "Will verify Netherlands-approved Renalix reference materials once initial classification is complete.",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Human Medical Affairs review will be scheduled after classification and approved-content verification.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "No response can be approved or sent until prior verification and authorized human review are complete.",
        },
      ],
      nextAction: {
        summary:
          "Complete initial intake triage and classification to confirm clinical scope (fluctuating eGFR dosing) and route the inquiry for approved-content verification.",
        responsible: "Medical Information Triage Coordinator (Netherlands)",
        proceedingCondition:
          "Completion of initial classification and routing into approved-content verification against Netherlands-approved Renalix documentation.",
      },
    },
  },
  {
    id: "MI-2026-0412",
    hcpName: "Dr. Nadia Kowalski",
    specialty: "Neurology",
    country: "Canada",
    topic: "Clinical evidence request",
    priority: "Low",
    status: "Resolved",
    receivedAt: "Yesterday, 16:40",
    productName: "Neuroclir",
    channel: "Email",
    hcpId: "HCP-CA-6105",
    requiresHumanReview: false,
    questionSummary:
      "Requested approved summary slide deck covering long-term tolerability outcomes from the Neuroclir open-label extension cohort.",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "Yesterday, 16:40",
          explanation:
            "Submitted via Email requesting the approved Neuroclir open-label extension tolerability summary (Canada).",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "Yesterday, 16:43",
          explanation:
            "Simulated AI triage classified this inquiry as a Low-priority clinical evidence request with no safety signal.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "Yesterday, 16:47",
          explanation:
            "Simulated AI verified a current Canada-approved Neuroclir scientific summary slide deck matching the request.",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Completed",
          actor: "Human Review",
          timestamp: "Yesterday, 17:12",
          explanation:
            "Human Medical Affairs reviewer inspected the matched slide deck and confirmed appropriateness for the requesting neurologist.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Completed",
          actor: "Human Review",
          timestamp: "Yesterday, 17:20",
          explanation:
            "Authorized human Medical Affairs reviewer approved response release and closed this simulated demo inquiry.",
        },
      ],
      nextAction: {
        summary:
          "No further action required. The approved scientific summary was released following authorized human sign-off (simulated demo record).",
        responsible: "Closed — Medical Affairs Canada (Read-Only Archive)",
        proceedingCondition:
          "Workflow complete. Any follow-up clinical question from Dr. Nadia Kowalski would open a new tracked inquiry.",
      },
    },
  },
  {
    id: "MI-2026-0411",
    hcpName: "Dr. Stefan Keller",
    specialty: "Cardiology",
    country: "Switzerland",
    topic: "Storage information",
    priority: "Low",
    status: "Resolved",
    receivedAt: "Yesterday, 14:15",
    productName: "Cardiovex",
    channel: "Medical Portal",
    hcpId: "HCP-CH-5089",
    requiresHumanReview: false,
    questionSummary:
      "Confirmed shelf-life stability and moisture-protection requirements for Cardiovex blister packs stored in hospital ward cabinets.",
    workflow: {
      stages: [
        {
          id: "inquiry_received",
          label: "Inquiry received",
          status: "Completed",
          actor: "System Intake",
          timestamp: "Yesterday, 14:15",
          explanation:
            "Submitted via Medical Portal regarding hospital ward cabinet storage stability for Cardiovex blister packs (Switzerland).",
        },
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "Yesterday, 14:17",
          explanation:
            "Simulated AI triage classified this inquiry as a standard Low-priority storage information request.",
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: "Yesterday, 14:21",
          explanation:
            "Simulated AI matched current Switzerland-approved Cardiovex packaging stability guidance.",
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Completed",
          actor: "Human Review",
          timestamp: "Yesterday, 14:40",
          explanation:
            "Human Medical Information reviewer verified storage guidance accuracy and Switzerland country alignment.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Completed",
          actor: "Human Review",
          timestamp: "Yesterday, 14:48",
          explanation:
            "Authorized human reviewer approved the response and marked this simulated demo inquiry closed.",
        },
      ],
      nextAction: {
        summary:
          "No further action required. Storage stability guidance was approved by a human reviewer and logged as closed (simulated demo record).",
        responsible: "Closed — Medical Information Switzerland (Read-Only Archive)",
        proceedingCondition:
          "Workflow complete. Reopening would only occur if a follow-up storage or product-quality question is submitted.",
      },
    },
  },
];

/**
 * Seeded dashboard inquiries. Already-triaged records include deterministic
 * simulated AI classification, content retrieval, routing, assigned reviewer,
 * and (where validated) suggested draft metadata matching their lifecycle state;
 * "New" inquiries remain unprocessed until triggered.
 */
export const INITIAL_MOCK_INQUIRIES: MedicalInquiry[] = RAW_SEEDED_INQUIRIES.map(
  (inquiry) => {
    const assignedReviewer =
      inquiry.workflow?.escalationContext?.responsibleTeam ??
      inquiry.workflow?.nextAction.responsible;

    if (inquiry.status === "New") {
      return {
        ...inquiry,
        assignedReviewer,
      };
    }

    const label =
      inquiry.status === "Resolved"
        ? "Historical simulation record (closed)"
        : "Seeded simulation snapshot";

    const aiProcessing = evaluateInquiryProcessing(inquiry, label);
    const baseDraft = buildSuggestedDraft(
      inquiry,
      aiProcessing.contentValidation,
      aiProcessing.routing.automatedDraftingAllowed
    );

    if (inquiry.status === "Resolved") {
      const stages = inquiry.workflow?.stages ?? [];
      const reviewTs = stages[3]?.timestamp ?? inquiry.receivedAt;
      const closureTs = stages[4]?.timestamp ?? reviewTs;
      const citedIds =
        baseDraft?.citations.map((c) => `${c.documentId} (${c.version})`) ?? [];

      const historicalDecision: ReviewDecisionRecord = {
        decision: "Approved",
        reviewerRole: "Medical Affairs Reviewer (Simulated)",
        decidedAt: reviewTs,
        reasonOrComments:
          "Verified country-approved reference accuracy, effective date window, and balanced clinical wording.",
        approvedResponseSnapshot: baseDraft?.currentText,
        citedDocumentIds: citedIds,
        releaseAuthorizedAt: closureTs,
        releaseAuthorizedBy: "Medical Affairs Reviewer (Simulated)",
        releaseComments:
          "Separate controlled release recorded and historical simulated demo inquiry closed as Resolved.",
      };

      return {
        ...inquiry,
        assignedReviewer,
        aiProcessing,
        suggestedDraft: baseDraft
          ? { ...baseDraft, draftStatus: "Released (Simulated)" }
          : undefined,
        reviewDecision: historicalDecision,
        decisionHistory: [historicalDecision],
      };
    }

    return {
      ...inquiry,
      assignedReviewer,
      aiProcessing,
      suggestedDraft: baseDraft,
    };
  }
);

/**
 * Deterministic initial append-only audit trail derived from the seeded mock inquiries.
 */
export const INITIAL_AUDIT_LOG: readonly AuditLogEntry[] = buildSeededAuditLog(
  INITIAL_MOCK_INQUIRIES
);

/**
 * Returns explicit mock workflow details when present, or derives an honest,
 * status-aligned workflow view (e.g., for newly submitted in-session inquiries)
 * without inventing timestamps or claiming AI processing that has not occurred.
 */
export function getInquiryWorkflowDetails(
  inquiry: MedicalInquiry
): InquiryWorkflowDetails {
  if (inquiry.workflow) {
    return inquiry.workflow;
  }

  const receivedStage = {
    id: "inquiry_received" as const,
    label: "Inquiry received",
    status: "Completed" as const,
    actor: "System Intake" as const,
    timestamp: inquiry.receivedAt,
    explanation: `Logged via ${inquiry.channel} for ${inquiry.productName} (${inquiry.country}) and added to the inquiry queue.`,
  };

  if (inquiry.status === "Escalated") {
    return {
      stages: [
        receivedStage,
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Flagged during intake triage as an escalated ${inquiry.topic.toLowerCase()} requiring specialist review.`,
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Blocked",
          actor: "Simulated AI",
          explanation: `Automated drafting is blocked pending human verification of ${inquiry.country}-approved ${inquiry.productName} content.`,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Pending",
          actor: "Human Review",
          explanation:
            "Awaiting specialist Medical Affairs and safety review to determine the appropriate response pathway.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Blocked",
          actor: "Human Review",
          explanation:
            "Blocked pending escalation resolution and authorized human approval; no response can be sent automatically.",
        },
      ],
      escalationContext: {
        kind: "Escalation",
        reason: `Inquiry flagged for escalation under ${inquiry.topic.toLowerCase()} handling rules.`,
        missingOrInvestigation: `Human investigation is required to determine whether ${inquiry.country}-approved ${inquiry.productName} reference content covers this question.`,
        responsibleTeam: `Medical Safety & Senior Medical Affairs (${inquiry.country})`,
        nextRequiredAction:
          "Review escalation details, assess any safety reporting obligations, and determine the authorized response pathway.",
      },
      nextAction: {
        summary:
          "Senior Medical Affairs reviewer must investigate the escalation cause and determine a compliant human-authored response pathway.",
        responsible: `Medical Safety & Senior Medical Affairs (${inquiry.country})`,
        proceedingCondition:
          "Documented escalation clearance and authorized human approval prior to any response release.",
      },
    };
  }

  if (inquiry.status === "Pending Medical Review") {
    return {
      stages: [
        receivedStage,
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Categorized as ${inquiry.topic} (${inquiry.priority} priority) and routed for Medical Affairs assessment.`,
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Preliminary reference check completed; human Medical Affairs verification is required for ${inquiry.country} alignment.`,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Pending",
          actor: "Human Review",
          explanation:
            "Awaiting human Medical Affairs specialist review of the question and supporting references.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Cannot proceed until Medical Affairs review completes and an authorized human reviewer approves the response.",
        },
      ],
      escalationContext: {
        kind: "Medical Review",
        reason: `Inquiry requires human Medical Affairs review for ${inquiry.topic.toLowerCase()} before response approval.`,
        missingOrInvestigation: `Specialist verification is required to confirm applicable ${inquiry.country}-approved ${inquiry.productName} medical references.`,
        responsibleTeam: `Medical Affairs Reviewer — ${inquiry.specialty} (${inquiry.country})`,
        nextRequiredAction:
          "Inspect the submitted question against approved medical content and prepare or validate a compliant response.",
      },
      nextAction: {
        summary:
          "Medical Affairs reviewer must investigate the clinical question against approved references and determine an appropriate response pathway.",
        responsible: `Medical Affairs Reviewer — ${inquiry.specialty} (${inquiry.country})`,
        proceedingCondition:
          "Completion of human Medical Affairs review and authorized sign-off on the final response.",
      },
    };
  }

  if (inquiry.status === "AI Draft Ready") {
    return {
      stages: [
        receivedStage,
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Simulated AI categorized this inquiry as ${inquiry.topic} (${inquiry.priority} priority).`,
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Simulated AI matched ${inquiry.country}-approved ${inquiry.productName} reference content and prepared a draft for human review (never auto-sent).`,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Pending",
          actor: "Human Review",
          explanation:
            "Awaiting human Medical Affairs verification of the simulated AI draft and its source citations.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Response cannot be released without authorized human approval.",
        },
      ],
      nextAction: {
        summary:
          "Medical Affairs reviewer must inspect the simulated AI draft and verify alignment with approved product references.",
        responsible: `Medical Affairs Reviewer — ${inquiry.specialty} (${inquiry.country})`,
        proceedingCondition:
          "Human verification and explicit approval before any response is released to the HCP.",
      },
    };
  }

  if (inquiry.status === "Approved – Ready for Release") {
    return {
      stages: [
        receivedStage,
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Classified as ${inquiry.topic} (${inquiry.priority} priority).`,
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Validated against ${inquiry.country}-approved ${inquiry.productName} reference documentation.`,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Completed",
          actor: "Human Review",
          explanation:
            "Authorized human Medical Affairs reviewer approved the verified draft response.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Pending",
          actor: "Human Review",
          explanation:
            "Human approval recorded; response is ready for separate controlled release and closure (never auto-sent).",
        },
      ],
      nextAction: {
        summary:
          "Human Medical Affairs approval is recorded. Complete the separate controlled release authorization step to close this inquiry.",
        responsible: `Medical Affairs Release Authorization (${inquiry.country})`,
        proceedingCondition:
          "Separate authorized controlled release confirmation before marking the inquiry Resolved.",
      },
    };
  }

  if (inquiry.status === "Draft Rejected") {
    return {
      stages: [
        receivedStage,
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Classified as ${inquiry.topic} (${inquiry.priority} priority).`,
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Checked ${inquiry.country}-approved ${inquiry.productName} reference materials.`,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "In Progress",
          actor: "Human Review",
          explanation:
            "Reviewer rejected the draft; inquiry remains open for documented human follow-up.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Blocked",
          actor: "Human Review",
          explanation:
            "Blocked because the draft was rejected. Cannot be approved or released without follow-up resolution.",
        },
      ],
      nextAction: {
        summary:
          "Draft was rejected by Medical Affairs. Follow-up or specialist escalation is required before any response can be prepared.",
        responsible: `Medical Affairs Follow-Up Lead — ${inquiry.specialty} (${inquiry.country})`,
        proceedingCondition:
          "Documented follow-up resolution or escalation to an authorized specialist team.",
      },
    };
  }

  if (inquiry.status === "Resolved") {
    return {
      stages: [
        receivedStage,
        {
          id: "initial_classification",
          label: "Initial classification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Classified as ${inquiry.topic} (${inquiry.priority} priority).`,
        },
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          explanation: `Verified against ${inquiry.country}-approved ${inquiry.productName} reference documentation.`,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Completed",
          actor: "Human Review",
          explanation:
            "Human Medical Affairs review completed prior to response approval.",
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Completed",
          actor: "Human Review",
          explanation:
            "Authorized human reviewer approved the response and closed this simulated demo inquiry.",
        },
      ],
      nextAction: {
        summary:
          "No further action required. This simulated demo inquiry is closed following authorized human approval.",
        responsible: `Closed — Medical Affairs (${inquiry.country})`,
        proceedingCondition:
          "Workflow complete. Follow-up questions require a new tracked inquiry.",
      },
    };
  }

  // Default: "New" (including newly submitted inquiries from NewInquiryModal)
  return {
    stages: [
      receivedStage,
      {
        id: "initial_classification",
        label: "Initial classification",
        status: "Pending",
        actor: "Simulated AI",
        explanation:
          "Queued for initial intake triage and simulated AI classification. No automated processing has occurred yet.",
      },
      {
        id: "approved_content_verification",
        label: "Approved content verification",
        status: "Not Started",
        actor: "Simulated AI",
        explanation: `Will check ${inquiry.country}-approved ${inquiry.productName} reference materials after initial classification completes.`,
      },
      {
        id: "medical_affairs_review",
        label: "Medical Affairs review",
        status: "Not Started",
        actor: "Human Review",
        explanation:
          "Human Medical Affairs review will be assigned once classification and approved-content verification complete.",
      },
      {
        id: "response_approval_closure",
        label: "Response approval and closure",
        status: "Not Started",
        actor: "Human Review",
        explanation:
          "No response can be approved or sent to the HCP without authorized human sign-off.",
      },
    ],
    nextAction: {
      summary: `Complete initial intake triage and classification for this ${inquiry.topic.toLowerCase()} inquiry before routing to approved-content verification.`,
      responsible: `Medical Information Triage Coordinator (${inquiry.country})`,
      proceedingCondition: `Completion of initial classification and routing to ${inquiry.country}-approved ${inquiry.productName} content verification.`,
    },
  };
}
