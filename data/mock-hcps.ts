import type {
  ConsentStatus,
  HCPInteraction,
  HCPProfile,
  HCPProfileStatus,
  InteractionChannel,
} from "@/types/hcp";

export const INTERACTION_CHANNELS: readonly InteractionChannel[] = [
  "Field force CRM",
  "Contact centre",
  "Web portal",
  "Marketing automation",
];

export const HCP_PROFILE_STATUSES: readonly HCPProfileStatus[] = [
  "Active",
  "Active – Restricted Outreach",
  "Inactive",
];

export const CONSENT_STATUSES: readonly ConsentStatus[] = [
  "Opt-In Confirmed",
  "Limited Consent (Medical Portal Only)",
  "Consent Pending Verification",
  "Opted Out – Promotional",
];

export function isInteractionChannel(
  value: string
): value is InteractionChannel {
  return (INTERACTION_CHANNELS as readonly string[]).includes(value);
}

export function isHCPProfileStatus(value: string): value is HCPProfileStatus {
  return (HCP_PROFILE_STATUSES as readonly string[]).includes(value);
}

/**
 * Synthetic Healthcare Professional (HCP) directory profiles for prototype demonstration.
 * Reuses all 8 HCP reference IDs from INITIAL_MOCK_INQUIRIES plus 2 engagement-only HCPs
 * to demonstrate that interactions do not automatically create medical inquiries.
 * All names, organizations, contact details, and compliance settings are 100% synthetic.
 */
export const INITIAL_MOCK_HCPS: readonly HCPProfile[] = [
  {
    hcpId: "HCP-DE-8821",
    fullName: "Dr. Henrik Lindholm",
    specialty: "Cardiology",
    country: "Germany",
    organization: "Nordstadt Heart & Vascular Clinic",
    contact: {
      email: "h.lindholm@nordstadt-heart.example",
      phone: "+49 30 5550-8821 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active",
    compliance: {
      country: "Germany",
      market: "EU – Germany (DE)",
      consentStatus: "Opt-In Confirmed",
      consentLastVerified: "2026-10-18",
      preferredChannel: "Medical Portal",
      restrictions: [
        "Written medical information responses via Medical Portal only.",
        "No promotional outreach during active pharmacovigilance or safety review.",
        "Consent is tracked independently and never inferred from engagement history.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-UK-4410",
    fullName: "Dr. Amara Okafor",
    specialty: "Internal Medicine",
    country: "United Kingdom",
    organization: "Thames Valley Medical Centre",
    contact: {
      email: "a.okafor@thames-valley-med.example",
      phone: "+44 20 7946-0410 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active – Restricted Outreach",
    compliance: {
      country: "United Kingdom",
      market: "UK – Great Britain (GB)",
      consentStatus: "Opted Out – Promotional",
      consentLastVerified: "2026-09-22",
      preferredChannel: "Written Email (Medical Info Only)",
      restrictions: [
        "Opted out of all marketing automation and promotional email campaigns.",
        "Unsolicited medical inquiry responses permitted only via approved written medical communication.",
        "Field representative visits require prior appointment confirmation.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-FR-2194",
    fullName: "Dr. Claire Beaumont",
    specialty: "Cardiology",
    country: "France",
    organization: "Hôpital Val-de-Seine Cardiologie",
    contact: {
      email: "c.beaumont@valdeseine-cardio.example",
      phone: "+33 1 55 50 21 94 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active",
    compliance: {
      country: "France",
      market: "EU – France (FR)",
      consentStatus: "Opt-In Confirmed",
      consentLastVerified: "2026-11-04",
      preferredChannel: "Medical Portal",
      restrictions: [
        "All educational materials must be France-approved (FR SmPC alignment).",
        "Maximum two educational email communications per calendar month.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-ES-3056",
    fullName: "Dr. Mateo Alvarez",
    specialty: "Pulmonology",
    country: "Spain",
    organization: "Hospital Clínico Miramar",
    contact: {
      email: "m.alvarez@clinico-miramar.example",
      phone: "+34 91 555 30 56 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active",
    compliance: {
      country: "Spain",
      market: "EU – Spain (ES)",
      consentStatus: "Opt-In Confirmed",
      consentLastVerified: "2026-11-12",
      preferredChannel: "Scheduled Field Visit",
      restrictions: [
        "Unsolicited clinical trial subgroup requests must be handled strictly by Medical Affairs, not commercial field reps.",
        "Spain regional transparency logging required for scientific meetings.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-US-7742",
    fullName: "Dr. Hannah Sato",
    specialty: "Clinical Pharmacy",
    country: "United States",
    organization: "Cascade Regional Clinical Pharmacy",
    contact: {
      email: "h.sato@cascade-pharmacy.example",
      phone: "+1 206-555-0142 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active",
    compliance: {
      country: "United States",
      market: "North America – United States (US)",
      consentStatus: "Limited Consent (Medical Portal Only)",
      consentLastVerified: "2026-08-30",
      preferredChannel: "Phone (Contact Centre)",
      restrictions: [
        "No promotional marketing emails permitted under current limited consent.",
        "US-approved product stability and prescribing documentation only.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-NL-1920",
    fullName: "Dr. Lukas Vermeulen",
    specialty: "Nephrology",
    country: "Netherlands",
    organization: "Rijnmond Renal Care Institute",
    contact: {
      email: "l.vermeulen@rijnmond-renal.example",
      phone: "+31 10 555 1920 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active – Restricted Outreach",
    compliance: {
      country: "Netherlands",
      market: "EU – Netherlands (NL)",
      consentStatus: "Consent Pending Verification",
      consentLastVerified: "Not yet verified",
      preferredChannel: "None Recorded",
      restrictions: [
        "Proactive outbound communications are blocked until explicit opt-in consent is verified.",
        "Portal activity and prior meetings do not constitute communication consent.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-CA-6105",
    fullName: "Dr. Nadia Kowalski",
    specialty: "Neurology",
    country: "Canada",
    organization: "Mapleview Neurological Sciences Centre",
    contact: {
      email: "n.kowalski@mapleview-neuro.example",
      phone: "+1 416-555-0105 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active",
    compliance: {
      country: "Canada",
      market: "North America – Canada (CA)",
      consentStatus: "Opt-In Confirmed",
      consentLastVerified: "2026-10-29",
      preferredChannel: "Written Email (Medical Info Only)",
      restrictions: [
        "CASL-aligned express consent required for any electronic educational programme updates.",
        "Use Canada-approved monograph and scientific slide decks only.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-CH-5089",
    fullName: "Dr. Stefan Keller",
    specialty: "Cardiology",
    country: "Switzerland",
    organization: "Helvetia Heart University Clinic",
    contact: {
      email: "s.keller@helvetia-heart.example",
      phone: "+41 44 555 50 89 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active",
    compliance: {
      country: "Switzerland",
      market: "Europe – Switzerland (CH)",
      consentStatus: "Limited Consent (Medical Portal Only)",
      consentLastVerified: "2026-11-19",
      preferredChannel: "Medical Portal",
      restrictions: [
        "Swissmedic-aligned Switzerland product information only.",
        "No unsolicited telephone outreach; portal notifications permitted for medical inquiries.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-DE-6412",
    fullName: "Dr. Clara Lindner",
    specialty: "Pulmonology",
    country: "Germany",
    organization: "Rheinblick Respiratory Clinic",
    contact: {
      email: "c.lindner@rheinblick-resp.example",
      phone: "+49 221 5550-6412 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active",
    compliance: {
      country: "Germany",
      market: "EU – Germany (DE)",
      consentStatus: "Opt-In Confirmed",
      consentLastVerified: "2026-11-08",
      preferredChannel: "Scheduled Field Visit",
      restrictions: [
        "Quarterly educational email cadence cap (Germany market rule).",
        "Requires German-language approved patient education leaflets when requested.",
      ],
    },
    isSynthetic: true,
  },
  {
    hcpId: "HCP-UK-5198",
    fullName: "Dr. Oliver Vance",
    specialty: "Nephrology",
    country: "United Kingdom",
    organization: "Severn Valley Nephrology Unit",
    contact: {
      email: "o.vance@severn-renal.example",
      phone: "+44 117 496-0198 (Synthetic)",
      isSynthetic: true,
    },
    status: "Active – Restricted Outreach",
    compliance: {
      country: "United Kingdom",
      market: "UK – Great Britain (GB)",
      consentStatus: "Consent Pending Verification",
      consentLastVerified: "Not yet verified",
      preferredChannel: "None Recorded",
      restrictions: [
        "Outbound promotional and educational emails blocked pending documented UK opt-in.",
        "Contact-centre call and portal browsing do not grant marketing consent.",
      ],
    },
    isSynthetic: true,
  },
];

/**
 * Synthetic multi-channel HCP engagement interaction records across four channels:
 * - Field force CRM: representative meeting and follow-up
 * - Contact centre: incoming call
 * - Web portal: content viewed or portal activity
 * - Marketing automation: educational email or programme interaction
 *
 * Data consistency rules enforced here:
 * - Every hcpId matches an HCPProfile in INITIAL_MOCK_HCPS.
 * - linkedInquiryId is ONLY set when the interaction genuinely originated a real
 *   matching inquiry in INITIAL_MOCK_INQUIRIES for that exact HCP.
 * - Routine meetings, emails, content views, and general calls NEVER create inquiries.
 */
export const INITIAL_MOCK_INTERACTIONS: readonly HCPInteraction[] = [
  // ─── Dr. Henrik Lindholm (HCP-DE-8821) ─────────────────────────────────────
  {
    id: "INT-2026-1048",
    hcpId: "HCP-DE-8821",
    channel: "Web portal",
    interactionType: "Portal inquiry submission",
    occurredAt: "2026-12-05 09:46",
    occurredDateISO: "2026-12-05T09:46:00",
    description:
      "Submitted an online medical inquiry via the HCP Medical Portal regarding transient bradycardia monitoring after Cardiovex 10 mg initiation.",
    productOrTopic: "Cardiovex · Product safety",
    linkedInquiryId: "MI-2026-0418",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1031",
    hcpId: "HCP-DE-8821",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-12-02 15:20",
    occurredDateISO: "2026-12-02T15:20:00",
    description:
      "Viewed the Germany-approved Cardiovex Summary of Product Characteristics (dosing and administration section) on the HCP portal.",
    productOrTopic: "Cardiovex · Dosage & administration",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1018",
    hcpId: "HCP-DE-8821",
    channel: "Field force CRM",
    interactionType: "Representative meeting & follow-up",
    occurredAt: "2026-11-24 11:15",
    occurredDateISO: "2026-11-24T11:15:00",
    description:
      "Scheduled 20-minute clinic meeting with Territory Representative discussing approved Cardiovex adult hypertension prescribing overview.",
    productOrTopic: "Cardiovex · Hypertension management",
    followUpRequired: true,
    followUpNote:
      "Share updated Germany-approved Cardiovex patient titration calendar at next scheduled clinic visit (once active safety inquiry clears).",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1004",
    hcpId: "HCP-DE-8821",
    channel: "Marketing automation",
    interactionType: "Educational email interaction",
    occurredAt: "2026-11-11 08:30",
    occurredDateISO: "2026-11-11T08:30:00",
    description:
      "Opened approved Cardiology Medical Education Digest covering European hypertension guideline updates and Cardiovex symposium replay.",
    productOrTopic: "Cardiovex · Medical education",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1001",
    hcpId: "HCP-DE-8821",
    channel: "Contact centre",
    interactionType: "Incoming call",
    occurredAt: "2026-11-15 10:10",
    occurredDateISO: "2026-11-15T10:10:00",
    description:
      "Clinic coordinator called Contact Centre on behalf of Dr. Lindholm to confirm Germany hospital pharmacy blister-pack replenishment codes for Cardiovex.",
    productOrTopic: "Cardiovex · Supply & pharmacy admin",
    isSynthetic: true,
  },

  // ─── Dr. Amara Okafor (HCP-UK-4410) ────────────────────────────────────────
  // Note: MI-2026-0417 arrived via direct Medical Information Email; not duplicated as a separate interaction.
  {
    id: "INT-2026-1037",
    hcpId: "HCP-UK-4410",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-12-04 10:15",
    occurredDateISO: "2026-12-04T10:15:00",
    description:
      "Downloaded UK-approved Cardiovex CYP3A4 metabolic pathway summary sheet from the Medical Information resource hub.",
    productOrTopic: "Cardiovex · Drug interactions",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1022",
    hcpId: "HCP-UK-4410",
    channel: "Contact centre",
    interactionType: "Incoming call",
    occurredAt: "2026-11-26 14:40",
    occurredDateISO: "2026-11-26T14:40:00",
    description:
      "Called Contact Centre to request confirmation of NHS formulary pack sizes and hospital pharmacy ordering codes for Cardiovex.",
    productOrTopic: "Cardiovex · Supply & formulary",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1009",
    hcpId: "HCP-UK-4410",
    channel: "Field force CRM",
    interactionType: "Representative meeting",
    occurredAt: "2026-11-14 13:00",
    occurredDateISO: "2026-11-14T13:00:00",
    description:
      "Pre-booked departmental briefing covering approved Renalix and Cardiovex co-morbidity clinic reference materials.",
    productOrTopic: "Cardiovex · Renal comorbidity",
    followUpRequired: true,
    followUpNote:
      "Confirm UK hospital pharmacy contact for formulary stock availability update (no promotional email permitted per opt-out).",
    isSynthetic: true,
  },

  // ─── Dr. Claire Beaumont (HCP-FR-2194) ─────────────────────────────────────
  {
    id: "INT-2026-1046",
    hcpId: "HCP-FR-2194",
    channel: "Web portal",
    interactionType: "Portal inquiry submission",
    occurredAt: "2026-12-05 09:08",
    occurredDateISO: "2026-12-05T09:08:00",
    description:
      "Submitted a Medical Portal inquiry confirming the recommended 5 mg to 10 mg once-daily titration interval for Cardiovex in adult hypertension.",
    productOrTopic: "Cardiovex · Dosage clarification",
    linkedInquiryId: "MI-2026-0416",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1028",
    hcpId: "HCP-FR-2194",
    channel: "Marketing automation",
    interactionType: "Educational programme interaction",
    occurredAt: "2026-11-29 18:05",
    occurredDateISO: "2026-11-29T18:05:00",
    description:
      "Registered for and attended the France-approved accredited cardiology webinar on optimizing ambulatory blood pressure follow-up.",
    productOrTopic: "Cardiovex · Hypertension education",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1014",
    hcpId: "HCP-FR-2194",
    channel: "Field force CRM",
    interactionType: "Representative meeting",
    occurredAt: "2026-11-19 10:30",
    occurredDateISO: "2026-11-19T10:30:00",
    description:
      "Reviewed France-approved Cardiovex titration quick-reference guide during a routine cardiology department visit.",
    productOrTopic: "Cardiovex · Titration guide",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1003",
    hcpId: "HCP-FR-2194",
    channel: "Contact centre",
    interactionType: "Incoming call",
    occurredAt: "2026-11-12 14:20",
    occurredDateISO: "2026-11-12T14:20:00",
    description:
      "Called Contact Centre to confirm accreditation certificate access and portal login details for the France cardiology education series.",
    productOrTopic: "Cardiovex · Portal & symposium support",
    isSynthetic: true,
  },

  // ─── Dr. Mateo Alvarez (HCP-ES-3056) ───────────────────────────────────────
  {
    id: "INT-2026-1045",
    hcpId: "HCP-ES-3056",
    channel: "Field force CRM",
    interactionType: "Representative meeting & medical request handoff",
    occurredAt: "2026-12-05 08:00",
    occurredDateISO: "2026-12-05T08:00:00",
    description:
      "During a scheduled respiratory clinic visit, Dr. Alvarez raised an unsolicited question requesting 52-week HORIZON-RESP exacerbation subgroup data for Pulmovar; logged formally for Medical Affairs.",
    productOrTopic: "Pulmovar · Clinical evidence",
    linkedInquiryId: "MI-2026-0415",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1026",
    hcpId: "HCP-ES-3056",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-11-28 16:45",
    occurredDateISO: "2026-11-28T16:45:00",
    description:
      "Accessed the Spain-approved Pulmovar inhalation technique demonstration video and maintenance dosing checklist.",
    productOrTopic: "Pulmovar · Device & dosing",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1012",
    hcpId: "HCP-ES-3056",
    channel: "Marketing automation",
    interactionType: "Educational email interaction",
    occurredAt: "2026-11-17 09:10",
    occurredDateISO: "2026-11-17T09:10:00",
    description:
      "Clicked through the Spain Pulmonology Scientific Bulletin announcing upcoming respiratory symposium abstract highlights.",
    productOrTopic: "Pulmovar · Respiratory education",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1002",
    hcpId: "HCP-ES-3056",
    channel: "Field force CRM",
    interactionType: "Follow-up coordination",
    occurredAt: "2026-11-06 12:15",
    occurredDateISO: "2026-11-06T12:15:00",
    description:
      "Delivered approved Pulmovar inhaler demonstration trainer kits for hospital respiratory nursing staff.",
    productOrTopic: "Pulmovar · Inhaler training",
    followUpRequired: true,
    followUpNote:
      "Verify whether respiratory nursing clinic needs additional demonstration inhaler kits in Q1 2027.",
    isSynthetic: true,
  },

  // ─── Dr. Hannah Sato (HCP-US-7742) ─────────────────────────────────────────
  {
    id: "INT-2026-1044",
    hcpId: "HCP-US-7742",
    channel: "Contact centre",
    interactionType: "Incoming call",
    occurredAt: "2026-12-05 07:00",
    occurredDateISO: "2026-12-05T07:00:00",
    description:
      "Incoming Contact Centre call from clinic pharmacy reporting a refrigeration temperature alert and requesting Neuroclir room-temperature excursion stability limits.",
    productOrTopic: "Neuroclir · Storage stability",
    linkedInquiryId: "MI-2026-0414",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1029",
    hcpId: "HCP-US-7742",
    channel: "Web portal",
    interactionType: "Portal activity",
    occurredAt: "2026-12-01 11:30",
    occurredDateISO: "2026-12-01T11:30:00",
    description:
      "Reviewed US-approved Neuroclir cold-chain handling and pharmacy dispensing guide on the HCP portal.",
    productOrTopic: "Neuroclir · Cold-chain handling",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1015",
    hcpId: "HCP-US-7742",
    channel: "Field force CRM",
    interactionType: "Representative meeting",
    occurredAt: "2026-11-20 15:00",
    occurredDateISO: "2026-11-20T15:00:00",
    description:
      "Brief pharmacy operations check-in regarding US Neuroclir pre-filled syringe packaging updates and lot-traceability labels.",
    productOrTopic: "Neuroclir · Pharmacy operations",
    isSynthetic: true,
  },

  // ─── Dr. Lukas Vermeulen (HCP-NL-1920) ─────────────────────────────────────
  {
    id: "INT-2026-1043",
    hcpId: "HCP-NL-1920",
    channel: "Web portal",
    interactionType: "Portal inquiry submission",
    occurredAt: "2026-12-05 06:00",
    occurredDateISO: "2026-12-05T06:00:00",
    description:
      "Submitted a Medical Portal inquiry seeking Renalix initiation dosing guidance for patients with fluctuating eGFR between 30 and 45 mL/min/1.73m².",
    productOrTopic: "Renalix · Dosage clarification",
    linkedInquiryId: "MI-2026-0413",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1025",
    hcpId: "HCP-NL-1920",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-11-27 09:50",
    occurredDateISO: "2026-11-27T09:50:00",
    description:
      "Browsed Netherlands-approved Renalix renal dosing reference chart and monitoring schedule.",
    productOrTopic: "Renalix · Renal dosing",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1010",
    hcpId: "HCP-NL-1920",
    channel: "Field force CRM",
    interactionType: "Representative meeting",
    occurredAt: "2026-11-15 11:00",
    occurredDateISO: "2026-11-15T11:00:00",
    description:
      "Introductory clinic meeting at Rijnmond Renal Care Institute; noted communication consent preferences still require formal verification.",
    productOrTopic: "Renalix · Clinic introduction",
    followUpRequired: true,
    followUpNote:
      "Complete formal communication consent verification form before any proactive educational outreach.",
    isSynthetic: true,
  },

  // ─── Dr. Nadia Kowalski (HCP-CA-6105) ──────────────────────────────────────
  // Note: MI-2026-0412 arrived via direct Medical Information Email; not duplicated as a separate interaction.
  {
    id: "INT-2026-1035",
    hcpId: "HCP-CA-6105",
    channel: "Marketing automation",
    interactionType: "Educational programme interaction",
    occurredAt: "2026-12-03 19:00",
    occurredDateISO: "2026-12-03T19:00:00",
    description:
      "Attended Canada-approved Neurology Peer Exchange virtual session on long-term tolerability monitoring frameworks.",
    productOrTopic: "Neuroclir · Long-term tolerability",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1021",
    hcpId: "HCP-CA-6105",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-11-25 13:20",
    occurredDateISO: "2026-11-25T13:20:00",
    description:
      "Viewed Canada-approved Neuroclir product monograph summary and baseline laboratory monitoring checklist.",
    productOrTopic: "Neuroclir · Product monograph",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1007",
    hcpId: "HCP-CA-6105",
    channel: "Contact centre",
    interactionType: "Incoming call",
    occurredAt: "2026-11-12 10:05",
    occurredDateISO: "2026-11-12T10:05:00",
    description:
      "Called Contact Centre to verify Canadian patient-support programme enrollment form version number.",
    productOrTopic: "Neuroclir · Patient support admin",
    isSynthetic: true,
  },

  // ─── Dr. Stefan Keller (HCP-CH-5089) ───────────────────────────────────────
  {
    id: "INT-2026-1039",
    hcpId: "HCP-CH-5089",
    channel: "Web portal",
    interactionType: "Portal inquiry submission",
    occurredAt: "2026-12-04 14:15",
    occurredDateISO: "2026-12-04T14:15:00",
    description:
      "Submitted a Medical Portal inquiry confirming shelf-life stability and moisture-protection requirements for Cardiovex blister packs in ward cabinets.",
    productOrTopic: "Cardiovex · Storage information",
    linkedInquiryId: "MI-2026-0411",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1024",
    hcpId: "HCP-CH-5089",
    channel: "Field force CRM",
    interactionType: "Representative meeting",
    occurredAt: "2026-11-26 09:30",
    occurredDateISO: "2026-11-26T09:30:00",
    description:
      "Discussed Swissmedic-approved Cardiovex hospital ward packaging specifications during scheduled cardiology meeting.",
    productOrTopic: "Cardiovex · Packaging & stability",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1008",
    hcpId: "HCP-CH-5089",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-11-13 17:10",
    occurredDateISO: "2026-11-13T17:10:00",
    description:
      "Downloaded Switzerland-approved Cardiovex Summary of Product Characteristics PDF from the HCP portal.",
    productOrTopic: "Cardiovex · Product information",
    isSynthetic: true,
  },

  // ─── Dr. Clara Lindner (HCP-DE-6412) — Engagement only, 0 Medical Inquiries
  {
    id: "INT-2026-1036",
    hcpId: "HCP-DE-6412",
    channel: "Field force CRM",
    interactionType: "Representative meeting & follow-up",
    occurredAt: "2026-12-03 14:30",
    occurredDateISO: "2026-12-03T14:30:00",
    description:
      "Met with Respiratory Territory Representative to review Germany-approved Pulmovar maintenance dosing brochure for outpatient clinic use.",
    productOrTopic: "Pulmovar · Outpatient dosing",
    followUpRequired: true,
    followUpNote:
      "Deliver German-language approved patient inhaler technique leaflets during January clinic visit.",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1020",
    hcpId: "HCP-DE-6412",
    channel: "Marketing automation",
    interactionType: "Educational email interaction",
    occurredAt: "2026-11-24 08:15",
    occurredDateISO: "2026-11-24T08:15:00",
    description:
      "Opened approved Respiratory Care Clinical Update newsletter highlighting spirometry adherence resources.",
    productOrTopic: "Pulmovar · Respiratory education",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1005",
    hcpId: "HCP-DE-6412",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-11-10 16:05",
    occurredDateISO: "2026-11-10T16:05:00",
    description:
      "Viewed Pulmovar device handling guide on the HCP portal; no medical inquiry was submitted.",
    productOrTopic: "Pulmovar · Device guide",
    isSynthetic: true,
  },

  // ─── Dr. Oliver Vance (HCP-UK-5198) — Engagement only, 0 Medical Inquiries
  {
    id: "INT-2026-1033",
    hcpId: "HCP-UK-5198",
    channel: "Contact centre",
    interactionType: "Incoming call",
    occurredAt: "2026-12-02 11:20",
    occurredDateISO: "2026-12-02T11:20:00",
    description:
      "Called Contact Centre to check HCP portal registration credentials and institutional access setup.",
    productOrTopic: "Portal access & onboarding",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1019",
    hcpId: "HCP-UK-5198",
    channel: "Web portal",
    interactionType: "Approved content viewed",
    occurredAt: "2026-11-23 15:40",
    occurredDateISO: "2026-11-23T15:40:00",
    description:
      "Viewed UK-approved Renalix eGFR monitoring overview page on the HCP portal.",
    productOrTopic: "Renalix · Monitoring overview",
    isSynthetic: true,
  },
  {
    id: "INT-2026-1006",
    hcpId: "HCP-UK-5198",
    channel: "Field force CRM",
    interactionType: "Representative meeting",
    occurredAt: "2026-11-11 10:00",
    occurredDateISO: "2026-11-11T10:00:00",
    description:
      "Brief introductory nephrology department visit; awaiting formal opt-in verification before any follow-up email communications.",
    productOrTopic: "Renalix · Department introduction",
    isSynthetic: true,
  },
];
