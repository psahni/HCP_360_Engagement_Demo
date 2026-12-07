import { CONTENT_VALIDATION_REFERENCE_DATE } from "@/data/approved-content";
import { INTERACTION_CHANNELS } from "@/data/mock-hcps";
import type {
  HCPEngagementInsights,
  HCPEngagementSummary,
  HCPFollowUpInsight,
  HCPInteraction,
  HCPOpenInquiryInsight,
  HCPProfile,
  HCPTopicInsight,
} from "@/types/hcp";
import type { MedicalInquiry } from "@/types/inquiry";

const COUNTRY_CODE_MAP: Record<string, { code: string; market: string }> = {
  Germany: { code: "DE", market: "EU – Germany (DE)" },
  "United Kingdom": { code: "UK", market: "UK – Great Britain (GB)" },
  France: { code: "FR", market: "EU – France (FR)" },
  Spain: { code: "ES", market: "EU – Spain (ES)" },
  "United States": { code: "US", market: "North America – United States (US)" },
  Netherlands: { code: "NL", market: "EU – Netherlands (NL)" },
  Canada: { code: "CA", market: "North America – Canada (CA)" },
  Switzerland: { code: "CH", market: "Europe – Switzerland (CH)" },
};

/**
 * Finds an existing HCP profile by exact hcpId or normalized full name match.
 */
export function findMatchingHCP(
  hcps: readonly HCPProfile[],
  query: { hcpId?: string; hcpName?: string }
): HCPProfile | undefined {
  if (query.hcpId) {
    const byId = hcps.find((h) => h.hcpId === query.hcpId);
    if (byId) return byId;
  }
  if (query.hcpName) {
    const normalized = query.hcpName.trim().toLowerCase();
    return hcps.find((h) => h.fullName.trim().toLowerCase() === normalized);
  }
  return undefined;
}

/**
 * Creates a conservative, synthetic session-only HCP profile when an in-session
 * inquiry is submitted for an HCP not already in the seeded directory.
 * Never assumes communication consent from an inquiry submission.
 */
export function createSessionHCPProfile(params: {
  hcpName: string;
  specialty: string;
  country: string;
  sequenceNumber: number;
}): HCPProfile {
  const countryInfo = COUNTRY_CODE_MAP[params.country] ?? {
    code: "XX",
    market: `Regional – ${params.country}`,
  };
  const hcpId = `HCP-${countryInfo.code}-${String(9000 + params.sequenceNumber)}`;
  const emailHandle =
    params.hcpName
      .toLowerCase()
      .replace(/^dr\.?\s*/i, "")
      .replace(/[^a-z0-9]+/g, ".")
      .replace(/^\.+|\.+$/g, "") || "hcp.demo";

  return {
    hcpId,
    fullName: params.hcpName,
    specialty: params.specialty,
    country: params.country,
    organization: `Unverified Clinical Institution (${params.country} · Session Demo)`,
    contact: {
      email: `${emailHandle}@session-demo.example`,
      phone: "Not recorded (Synthetic)",
      isSynthetic: true,
    },
    status: "Active – Restricted Outreach",
    compliance: {
      country: params.country,
      market: countryInfo.market,
      consentStatus: "Consent Pending Verification",
      consentLastVerified: "Not yet verified",
      preferredChannel: "None Recorded",
      restrictions: [
        "Session-created HCP record: proactive outbound communication is blocked until explicit consent is verified.",
        "Submitting a medical inquiry does not grant marketing or outreach consent.",
      ],
    },
    isSynthetic: true,
    isSessionAdded: true,
  };
}

/**
 * Derives a deterministic sortable ISO date key and clean display date for a MedicalInquiry.
 * Aligns seeded relative timestamps against CONTENT_VALIDATION_REFERENCE_DATE ("2026-12-05") at 10:00
 * so Inquiry History, Interaction History, and Last Engagement Date stay exact and consistent.
 */
export function getInquiryDateInfo(inquiry: MedicalInquiry): {
  displayDate: string;
  sortKey: string;
} {
  const received = inquiry.receivedAt.trim();
  if (received.startsWith("Yesterday")) {
    const timePart = received.split(",")[1]?.trim() ?? "12:00";
    return {
      displayDate: `2026-12-04 ${timePart}`,
      sortKey: `2026-12-04T${timePart}:00`,
    };
  }
  if (received === "Just now") {
    return {
      displayDate: `${CONTENT_VALIDATION_REFERENCE_DATE} 10:00 (Just now)`,
      sortKey: `${CONTENT_VALIDATION_REFERENCE_DATE}T10:00:00`,
    };
  }

  // Deterministic offset relative to 10:00 on CONTENT_VALIDATION_REFERENCE_DATE
  const baseMinutes = 10 * 60;
  const minsMatch = received.match(/^(\d+)\s+mins?\s+ago$/i);
  if (minsMatch) {
    const totalMins = Math.max(0, baseMinutes - Number(minsMatch[1]));
    const hh = String(Math.floor(totalMins / 60)).padStart(2, "0");
    const mm = String(totalMins % 60).padStart(2, "0");
    return {
      displayDate: `${CONTENT_VALIDATION_REFERENCE_DATE} ${hh}:${mm}`,
      sortKey: `${CONTENT_VALIDATION_REFERENCE_DATE}T${hh}:${mm}:00`,
    };
  }

  const hoursMatch = received.match(/^(\d+)\s+hours?\s+ago$/i);
  if (hoursMatch) {
    const totalMins = Math.max(0, baseMinutes - Number(hoursMatch[1]) * 60);
    const hh = String(Math.floor(totalMins / 60)).padStart(2, "0");
    const mm = String(totalMins % 60).padStart(2, "0");
    return {
      displayDate: `${CONTENT_VALIDATION_REFERENCE_DATE} ${hh}:${mm}`,
      sortKey: `${CONTENT_VALIDATION_REFERENCE_DATE}T${hh}:${mm}:00`,
    };
  }

  return {
    displayDate: `${CONTENT_VALIDATION_REFERENCE_DATE} (${received})`,
    sortKey: `${CONTENT_VALIDATION_REFERENCE_DATE}T09:00:00`,
  };
}

/**
 * Returns inquiries belonging to an HCP using the shared hcpId reference.
 */
export function getHCPInquiries(
  hcpId: string,
  inquiries: readonly MedicalInquiry[]
): MedicalInquiry[] {
  return inquiries.filter((inquiry) => inquiry.hcpId === hcpId);
}

/**
 * Returns interactions belonging to an HCP sorted chronologically (most recent first).
 * Also verifies linkedInquiryId against actual existing inquiries so broken links are never displayed.
 */
export function getHCPInteractions(
  hcpId: string,
  interactions: readonly HCPInteraction[],
  inquiries: readonly MedicalInquiry[]
): HCPInteraction[] {
  const validInquiryIdsForHcp = new Set(
    inquiries
      .filter((inquiry) => inquiry.hcpId === hcpId)
      .map((inquiry) => inquiry.id)
  );

  return interactions
    .filter((interaction) => interaction.hcpId === hcpId)
    .map((interaction) => {
      if (
        interaction.linkedInquiryId &&
        !validInquiryIdsForHcp.has(interaction.linkedInquiryId)
      ) {
        return { ...interaction, linkedInquiryId: undefined };
      }
      return interaction;
    })
    .sort((a, b) => b.occurredDateISO.localeCompare(a.occurredDateISO));
}

/**
 * Computes separate Medical Inquiry metrics and Interaction / Engagement metrics for an HCP.
 */
export function computeHCPEngagementSummary(
  hcpInquiries: readonly MedicalInquiry[],
  hcpInteractions: readonly HCPInteraction[]
): HCPEngagementSummary {
  const totalMedicalInquiries = hcpInquiries.length;
  const resolvedMedicalInquiries = hcpInquiries.filter(
    (inquiry) => inquiry.status === "Resolved"
  ).length;
  const openMedicalInquiries = totalMedicalInquiries - resolvedMedicalInquiries;

  const totalRecordedInteractions = hcpInteractions.length;

  let latestSortKey = "";
  let latestDisplayDate = "No engagements recorded";

  for (const interaction of hcpInteractions) {
    if (interaction.occurredDateISO > latestSortKey) {
      latestSortKey = interaction.occurredDateISO;
      latestDisplayDate = interaction.occurredAt;
    }
  }

  for (const inquiry of hcpInquiries) {
    const info = getInquiryDateInfo(inquiry);
    if (info.sortKey > latestSortKey) {
      latestSortKey = info.sortKey;
      latestDisplayDate = info.displayDate;
    }
  }

  return {
    totalMedicalInquiries,
    openMedicalInquiries,
    resolvedMedicalInquiries,
    totalRecordedInteractions,
    lastEngagementDate: latestDisplayDate,
    lastEngagementSortKey: latestSortKey,
  };
}

/**
 * Computes simple, factual, explainable Engagement Insights directly from recorded
 * interactions and medical inquiries — without unsupported medical or behavioural conclusions.
 */
export function computeHCPEngagementInsights(
  hcpInquiries: readonly MedicalInquiry[],
  hcpInteractions: readonly HCPInteraction[]
): HCPEngagementInsights {
  // 1. Frequently discussed topics / products (exact counts from recorded data)
  const topicCounts = new Map<
    string,
    { interactionCount: number; inquiryCount: number }
  >();

  for (const interaction of hcpInteractions) {
    if (!interaction.productOrTopic) continue;
    const primaryLabel = interaction.productOrTopic.split("·")[0]?.trim();
    if (!primaryLabel) continue;
    const existing = topicCounts.get(primaryLabel) ?? {
      interactionCount: 0,
      inquiryCount: 0,
    };
    existing.interactionCount += 1;
    topicCounts.set(primaryLabel, existing);
  }

  for (const inquiry of hcpInquiries) {
    const productEntry = topicCounts.get(inquiry.productName) ?? {
      interactionCount: 0,
      inquiryCount: 0,
    };
    productEntry.inquiryCount += 1;
    topicCounts.set(inquiry.productName, productEntry);

    const topicEntry = topicCounts.get(inquiry.topic) ?? {
      interactionCount: 0,
      inquiryCount: 0,
    };
    topicEntry.inquiryCount += 1;
    topicCounts.set(inquiry.topic, topicEntry);
  }

  const frequentlyDiscussedTopics: HCPTopicInsight[] = Array.from(
    topicCounts.entries()
  )
    .map(([label, counts]) => ({
      label,
      interactionCount: counts.interactionCount,
      inquiryCount: counts.inquiryCount,
    }))
    .sort(
      (a, b) =>
        b.interactionCount +
        b.inquiryCount -
        (a.interactionCount + a.inquiryCount) || a.label.localeCompare(b.label)
    )
    .slice(0, 4);

  // 2. Channel breakdown & factual recent activity summary
  const channelBreakdown = INTERACTION_CHANNELS.map((channel) => ({
    channel,
    count: hcpInteractions.filter((item) => item.channel === channel).length,
  }));

  const activeChannelsCount = channelBreakdown.filter(
    (entry) => entry.count > 0
  ).length;
  const mostRecentInteraction = hcpInteractions[0];

  const recentActivitySummary = mostRecentInteraction
    ? `${hcpInteractions.length} recorded synthetic ${
        hcpInteractions.length === 1 ? "interaction" : "interactions"
      } across ${activeChannelsCount} ${
        activeChannelsCount === 1 ? "channel" : "channels"
      }. Most recent recorded interaction: ${mostRecentInteraction.channel} (${mostRecentInteraction.interactionType}) on ${mostRecentInteraction.occurredAt}.`
    : "No multi-channel engagement interactions have been recorded for this HCP profile yet.";

  // 3. Outstanding operational follow-ups (explicitly flagged on interaction records only)
  const outstandingFollowUps: HCPFollowUpInsight[] = hcpInteractions.flatMap(
    (item) => {
      if (!item.followUpRequired || !item.followUpNote) return [];
      return [
        {
          interactionId: item.id,
          occurredAt: item.occurredAt,
          channel: item.channel,
          note: item.followUpNote,
          productOrTopic: item.productOrTopic,
        },
      ];
    }
  );

  // 4. Open medical inquiries (strictly separate from interaction follow-ups)
  const openMedicalInquiries: HCPOpenInquiryInsight[] = hcpInquiries
    .filter((inquiry) => inquiry.status !== "Resolved")
    .map((inquiry) => ({
      id: inquiry.id,
      topic: inquiry.topic,
      productName: inquiry.productName,
      status: inquiry.status,
      priority: inquiry.priority,
      receivedAt: inquiry.receivedAt,
    }));

  return {
    frequentlyDiscussedTopics,
    recentActivitySummary,
    channelBreakdown,
    outstandingFollowUps,
    openMedicalInquiries,
  };
}

/**
 * Validates referential integrity across HCP profiles, Medical Inquiries, and Interactions.
 * Returns an array of error messages (empty array means 100% consistent).
 */
export function validateHCPDataConsistency(
  hcps: readonly HCPProfile[],
  inquiries: readonly MedicalInquiry[],
  interactions: readonly HCPInteraction[]
): string[] {
  const errors: string[] = [];
  const hcpIds = new Set(hcps.map((h) => h.hcpId));
  const inquiryById = new Map(inquiries.map((i) => [i.id, i]));

  for (const inquiry of inquiries) {
    if (!inquiry.hcpId) {
      errors.push(`Inquiry ${inquiry.id} is missing an hcpId.`);
    } else if (!hcpIds.has(inquiry.hcpId)) {
      errors.push(
        `Inquiry ${inquiry.id} references unknown hcpId ${inquiry.hcpId}.`
      );
    }
  }

  for (const interaction of interactions) {
    if (!hcpIds.has(interaction.hcpId)) {
      errors.push(
        `Interaction ${interaction.id} references unknown hcpId ${interaction.hcpId}.`
      );
    }
    if (interaction.linkedInquiryId) {
      const linked = inquiryById.get(interaction.linkedInquiryId);
      if (!linked) {
        errors.push(
          `Interaction ${interaction.id} links to non-existent inquiry ${interaction.linkedInquiryId}.`
        );
      } else if (linked.hcpId !== interaction.hcpId) {
        errors.push(
          `Interaction ${interaction.id} (${interaction.hcpId}) links to inquiry ${linked.id} belonging to ${linked.hcpId}.`
        );
      }
    }
  }

  return errors;
}
