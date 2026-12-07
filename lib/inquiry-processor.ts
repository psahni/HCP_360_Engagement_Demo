import {
  APPROVED_CONTENT_LIBRARY,
  CONTENT_VALIDATION_REFERENCE_DATE,
} from "@/data/approved-content";
import { buildSuggestedDraft } from "@/lib/review-workflow";
import type {
  ApprovedContentDocument,
  ClassificationCategory,
  ClassificationResult,
  ContentValidationResult,
  ContentValidationStatus,
  EscalationReviewContext,
  InquiryAIProcessingResult,
  InquiryPriority,
  InquiryTopic,
  InquiryWorkflowDetails,
  MedicalInquiry,
  ProcessingTriggerType,
  RetrievedContentEvaluation,
  RoutingDecision,
  WorkflowStage,
} from "@/types/inquiry";

const TOPIC_TO_CATEGORY: Record<InquiryTopic, ClassificationCategory> = {
  "Dosage clarification": "Dosage clarification",
  "Product safety question": "Product safety",
  "Drug interaction question": "Drug interaction",
  "Storage information": "Storage information",
  "Clinical evidence request": "Clinical evidence",
  Other: "Other",
};

const SAFETY_KEYWORDS: readonly string[] = [
  "bradycardia",
  "adverse",
  "side effect",
  "safety",
  "toxicity",
  "overdose",
  "conduction delay",
  "arrhythmia",
  "hypersensitivity",
  "anaphylaxis",
  "bleeding",
  "hospitaliz",
  "serious event",
  "contraindic",
  "pregnancy",
  "lactation",
  "reaction",
  "pharmacovigilance",
  "syncope",
  "hypotension",
  "hepatotox",
  "nephrotox",
];

const CATEGORY_KEYWORDS: Record<
  Exclude<ClassificationCategory, "Product safety">,
  readonly string[]
> = {
  "Drug interaction": [
    "interaction",
    "cyp3a4",
    "cyp2d6",
    "cyp2c9",
    "co-prescrib",
    "co-administ",
    "concomitant",
    "inhibitor",
    "inducer",
    "concurrent",
    "drug-drug",
    "co-therapy",
  ],
  "Storage information": [
    "storage",
    "temperature",
    "excursion",
    "refrigerat",
    "freeze",
    "frozen",
    "shelf-life",
    "shelf life",
    "stability",
    "moisture",
    "blister",
    "cabinet",
    "room-temperature",
    "room temperature",
    "cold-chain",
    "cold chain",
    "humidity",
    "unopened",
    "syringe",
  ],
  "Clinical evidence": [
    "phase iii",
    "phase 3",
    "phase ii",
    "phase 2",
    "clinical study",
    "clinical trial",
    "subgroup",
    "cohort",
    "open-label",
    "endpoint",
    "efficacy",
    "horizon-resp",
    "published",
    "slide deck",
    "clinical evidence",
    "exacerbation rate",
    "long-term tolerability",
    "extension",
    "study data",
    "manuscript",
    "publication",
  ],
  "Dosage clarification": [
    "dosage",
    "dosing",
    "dose",
    "titrat",
    "once daily",
    "twice daily",
    "initiation",
    "egfr",
    "mg",
    "regimen",
    "schedule",
    "missed dose",
    "administration",
    "maintenance dose",
    "starting dose",
  ],
  Other: [
    "formulary",
    "reimbursement",
    "pricing",
    "cost",
    "billing",
    "supply",
    "order",
    "sample",
    "commercial",
    "contract",
    "availability",
    "congress",
    "grant",
    "general inquiry",
  ],
};

const CLINICAL_TIE_ORDER: readonly Exclude<
  ClassificationCategory,
  "Product safety" | "Other"
>[] = [
  "Drug interaction",
  "Clinical evidence",
  "Storage information",
  "Dosage clarification",
];

const COMPLEX_PRIORITY_TERMS: readonly string[] = [
  "stage 3 ckd",
  "ckd",
  "elderly",
  "pediatric",
  "hepatic",
  "fluctuat",
  "conduction",
  "urgent",
];

/**
 * Prefix stems that intentionally match inflected clinical forms
 * (e.g., "titrat" -> "titration", "titrating"; "fluctuat" -> "fluctuates", "fluctuating").
 */
const PREFIX_MATCH_TERMS = new Set<string>([
  "titrat",
  "refrigerat",
  "fluctuat",
  "co-prescrib",
  "co-administ",
  "contraindic",
  "hospitaliz",
  "hepatotox",
  "nephrotox",
]);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function matchesTerm(normalizedText: string, term: string): boolean {
  const escaped = escapeRegex(term);
  const pattern = PREFIX_MATCH_TERMS.has(term)
    ? new RegExp(`(?<![a-z0-9])${escaped}`, "i")
    : new RegExp(`(?<![a-z0-9])${escaped}(?![a-z0-9])`, "i");
  return pattern.test(normalizedText);
}

function findMatchedTerms(text: string, terms: readonly string[]): string[] {
  const matched: string[] = [];
  for (const term of terms) {
    if (matchesTerm(text, term) && !matched.includes(term)) {
      matched.push(term);
    }
  }
  return matched;
}

function derivePriority(
  category: ClassificationCategory,
  inquiry: MedicalInquiry,
  normalizedText: string
): InquiryPriority {
  if (category === "Product safety") {
    return "High";
  }

  if (category === "Drug interaction") {
    const hasComplexity = COMPLEX_PRIORITY_TERMS.some((term) =>
      normalizedText.includes(term)
    );
    if (hasComplexity || inquiry.priority === "High") {
      return "High";
    }
    return "Medium";
  }

  if (category === "Dosage clarification") {
    return inquiry.priority === "High" ? "High" : "Medium";
  }

  if (category === "Clinical evidence") {
    if (
      normalizedText.includes("subgroup") ||
      normalizedText.includes("phase iii") ||
      normalizedText.includes("exacerbation")
    ) {
      return inquiry.priority === "High" ? "High" : "Medium";
    }
    return inquiry.priority === "High" ? "High" : "Low";
  }

  if (category === "Storage information") {
    return inquiry.priority === "High" ? "High" : "Low";
  }

  // Category: "Other"
  return inquiry.priority === "High" ? "High" : "Medium";
}

/**
 * Deterministic simulated AI classification into one of the six supported categories.
 * Safety signals always take precedence to protect patient safety and pharmacovigilance workflows.
 */
export function classifyInquiry(inquiry: MedicalInquiry): ClassificationResult {
  const normalizedText = inquiry.questionSummary.toLowerCase();
  const topicCategory = TOPIC_TO_CATEGORY[inquiry.topic];

  const safetyMatches = findMatchedTerms(normalizedText, SAFETY_KEYWORDS);

  // 1. Mandatory safety signal precedence
  if (safetyMatches.length > 0 || topicCategory === "Product safety") {
    const confidence =
      safetyMatches.length > 0
        ? Math.min(97, 87 + safetyMatches.length * 3)
        : 85;
    const signals =
      safetyMatches.length > 0
        ? safetyMatches.slice(0, 4)
        : ["intake topic: Product safety question"];
    const priorityElevatedNote =
      inquiry.priority !== "High"
        ? ` Priority elevated from ${inquiry.priority} to High due to potential safety signal.`
        : "";
    const overrideNote =
      topicCategory !== "Product safety"
        ? ` Text safety indicators overrode the submitted intake topic (${inquiry.topic}).`
        : "";

    return {
      category: "Product safety",
      priority: "High",
      confidence,
      matchedSignals: signals,
      safetySignalDetected: true,
      explanation: `Detected potential product safety indicators (${signals.join(", ")}) for ${inquiry.productName}.${overrideNote}${priorityElevatedNote} Mandatory pharmacovigilance escalation applies.`,
    };
  }

  // 2. Score non-safety categories deterministically
  const clinicalMatches: Record<
    Exclude<ClassificationCategory, "Product safety" | "Other">,
    string[]
  > = {
    "Drug interaction": findMatchedTerms(
      normalizedText,
      CATEGORY_KEYWORDS["Drug interaction"]
    ),
    "Storage information": findMatchedTerms(
      normalizedText,
      CATEGORY_KEYWORDS["Storage information"]
    ),
    "Clinical evidence": findMatchedTerms(
      normalizedText,
      CATEGORY_KEYWORDS["Clinical evidence"]
    ),
    "Dosage clarification": findMatchedTerms(
      normalizedText,
      CATEGORY_KEYWORDS["Dosage clarification"]
    ),
  };

  const otherMatches = findMatchedTerms(
    normalizedText,
    CATEGORY_KEYWORDS.Other
  );

  // Determine strongest clinical category
  let bestCategory: Exclude<
    ClassificationCategory,
    "Product safety" | "Other"
  > | null = null;
  let bestCount = 0;

  for (const candidate of CLINICAL_TIE_ORDER) {
    const count = clinicalMatches[candidate].length;
    if (count > bestCount) {
      bestCategory = candidate;
      bestCount = count;
    } else if (
      count > 0 &&
      count === bestCount &&
      candidate === topicCategory
    ) {
      bestCategory = candidate;
    }
  }

  // 3. Explicit "Other" classification when non-clinical signals dominate or no clinical signals exist for an "Other" topic
  if (
    (otherMatches.length > 0 && bestCount === 0) ||
    (bestCount === 0 && topicCategory === "Other")
  ) {
    const confidence =
      otherMatches.length > 0
        ? Math.min(82, 70 + otherMatches.length * 4)
        : 64;
    const signals =
      otherMatches.length > 0
        ? otherMatches.slice(0, 4)
        : ["no clinical category indicators matched"];
    const priority = derivePriority("Other", inquiry, normalizedText);

    return {
      category: "Other",
      priority,
      confidence,
      matchedSignals: signals,
      safetySignalDetected: false,
      explanation:
        otherMatches.length > 0
          ? `Classified as Other based on non-clinical inquiry terms (${signals.join(", ")}). Requires human Medical Information triage to confirm scope.`
          : `No specific clinical topic indicators were detected in the inquiry text. Classified as Other with lower confidence (${confidence}%) for human triage.`,
    };
  }

  // 4. Clinical category matched by keywords
  if (bestCategory && bestCount > 0) {
    const matched = clinicalMatches[bestCategory];
    const agreesWithTopic = bestCategory === topicCategory;
    const confidence = agreesWithTopic
      ? Math.min(96, 86 + matched.length * 3)
      : Math.min(90, 80 + matched.length * 3);
    const priority = derivePriority(bestCategory, inquiry, normalizedText);
    const signalList = matched.slice(0, 4);
    const topicAlignmentNote = agreesWithTopic
      ? `aligned with intake topic "${inquiry.topic}"`
      : `taking precedence over intake topic "${inquiry.topic}"`;

    return {
      category: bestCategory,
      priority,
      confidence,
      matchedSignals: signalList,
      safetySignalDetected: false,
      explanation: `Classified as ${bestCategory} based on inquiry terms (${signalList.join(", ")}), ${topicAlignmentNote}. No immediate adverse-event signal detected.`,
    };
  }

  // 5. Fallback to submitted clinical intake topic when summary text is brief/generic
  const fallbackCategory = topicCategory;
  const priority = derivePriority(fallbackCategory, inquiry, normalizedText);
  const confidence = 76;

  return {
    category: fallbackCategory,
    priority,
    confidence,
    matchedSignals: [`intake topic: ${inquiry.topic}`],
    safetySignalDetected: false,
    explanation: `Classified as ${fallbackCategory} using submitted intake topic metadata because the question summary contained limited clinical keywords. Lower confidence (${confidence}%) triggers human confirmation.`,
  };
}

function evaluateCandidateDocument(
  doc: ApprovedContentDocument,
  inquiry: MedicalInquiry,
  classification: ClassificationResult,
  referenceDate: string
): RetrievedContentEvaluation {
  const normalizedText = inquiry.questionSummary.toLowerCase();
  const productMatch =
    doc.productName.toLowerCase() === inquiry.productName.toLowerCase();
  const topicMatch = doc.coveredCategories.includes(classification.category);
  const countryApplicable = doc.applicableCountries.includes(inquiry.country);
  const approvalStatusValid = doc.approvalStatus === "Approved";
  const isNotYetEffective = referenceDate < doc.effectiveDate;
  const isExpiredByDate = referenceDate > doc.expiryDate;
  const dateWindowValid = !isNotYetEffective && !isExpiredByDate;

  const matchedKeywords = findMatchedTerms(normalizedText, doc.keywords).slice(
    0,
    5
  );

  const rejectionReasons: string[] = [];

  if (!countryApplicable) {
    rejectionReasons.push(
      `Country inapplicable: approved for ${doc.applicableCountries.join(", ")} only (inquiry country is ${inquiry.country}).`
    );
  }

  if (!approvalStatusValid) {
    if (doc.approvalStatus === "Expired") {
      rejectionReasons.push(
        `Expired status: document expired on ${doc.expiryDate} and cannot be used as approved evidence.`
      );
    } else {
      rejectionReasons.push(
        `Unapproved status (${doc.approvalStatus}): only documents with status "Approved" are valid.`
      );
    }
  }

  if (isNotYetEffective) {
    rejectionReasons.push(
      `Not yet effective: effective date is ${doc.effectiveDate} (validation date ${referenceDate}).`
    );
  } else if (isExpiredByDate && doc.approvalStatus !== "Expired") {
    rejectionReasons.push(
      `Past expiry date: expired on ${doc.expiryDate} (validation date ${referenceDate}).`
    );
  }

  const isValid =
    productMatch &&
    topicMatch &&
    countryApplicable &&
    approvalStatusValid &&
    dateWindowValid;

  const keywordPhrase =
    matchedKeywords.length > 0
      ? ` Matched terms: ${matchedKeywords.join(", ")}.`
      : "";

  const rationale = isValid
    ? `Matched ${doc.productName} and ${classification.category}, verified for ${inquiry.country}, status Approved (${doc.version}), and active within ${doc.effectiveDate} to ${doc.expiryDate}.${keywordPhrase}`
    : `Candidate matched ${doc.productName} and ${classification.category}, but failed compliance validation.${keywordPhrase}`;

  const triggers = doc.scopeLimitationTriggers;
  const scopeLimitationTriggered =
    isValid &&
    Boolean(doc.scopeLimitation) &&
    Boolean(triggers && triggers.some((trigger) => matchesTerm(normalizedText, trigger)));

  const supportExplanation = !isValid
    ? `Cannot support a suggested response because compliance checks failed (${rejectionReasons.join(" ")}).`
    : scopeLimitationTriggered
      ? `Provides approved ${inquiry.country} background for ${doc.productName} (${doc.id} ${doc.version}), but does not cover the full clinical scope of this inquiry (${doc.scopeLimitation}). Human specialist assessment is required before any response is drafted.`
      : `Directly supports the suggested ${inquiry.country} response for ${doc.productName} (${classification.category}) using current Approved document ${doc.id} (${doc.version}), valid through ${doc.expiryDate}.${keywordPhrase}`;

  return {
    document: doc,
    outcome: isValid ? "Valid Approved" : "Rejected",
    checks: {
      productMatch,
      topicMatch,
      countryApplicable,
      approvalStatusValid,
      dateWindowValid,
    },
    matchedKeywords,
    rationale,
    supportExplanation,
    rejectionReasons,
    scopeLimitationTriggered,
  };
}

/**
 * Deterministic retrieval and compliance validation against the synthetic Approved Content Library.
 * Strictly excludes expired, unapproved, not-yet-effective, and country-inapplicable documents from valid evidence.
 */
export function retrieveAndValidateContent(
  inquiry: MedicalInquiry,
  classification: ClassificationResult,
  referenceDate: string = CONTENT_VALIDATION_REFERENCE_DATE
): ContentValidationResult {
  // Select candidates matching product and classified category
  const candidates = APPROVED_CONTENT_LIBRARY.filter((doc) => {
    const sameProduct =
      doc.productName.toLowerCase() === inquiry.productName.toLowerCase();
    const coversCategory = doc.coveredCategories.includes(
      classification.category
    );
    return sameProduct && coversCategory;
  });

  const evaluations = candidates.map((doc) =>
    evaluateCandidateDocument(doc, inquiry, classification, referenceDate)
  );

  // Sort deterministically: most matched keywords first, then document ID
  const sortEvaluations = (
    a: RetrievedContentEvaluation,
    b: RetrievedContentEvaluation
  ) =>
    b.matchedKeywords.length - a.matchedKeywords.length ||
    a.document.id.localeCompare(b.document.id);

  const allValidDocuments = evaluations
    .filter((item) => item.outcome === "Valid Approved")
    .sort(sortEvaluations);

  // If at least one valid document matched specific clinical keywords in the inquiry,
  // exclude unrelated 0-keyword documents (e.g., specialty renal guides on routine adult titration).
  const hasKeywordMatchedValid = allValidDocuments.some(
    (item) => item.matchedKeywords.length > 0
  );
  const validDocuments = hasKeywordMatchedValid
    ? allValidDocuments.filter((item) => item.matchedKeywords.length > 0)
    : allValidDocuments;

  const rejectedDocuments = evaluations
    .filter((item) => item.outcome === "Rejected")
    .sort(sortEvaluations);

  if (validDocuments.length === 0) {
    const rejectedNote =
      rejectedDocuments.length > 0
        ? ` ${rejectedDocuments.length} candidate document${rejectedDocuments.length === 1 ? " was" : "s were"} rejected due to expiry, unapproved status, future effective date, or country inapplicability.`
        : " No matching documents exist in the synthetic Content Library for this product and topic.";

    return {
      status: "No Valid Approved Content",
      referenceDate,
      validDocuments,
      rejectedDocuments,
      summary: `No valid, current, ${inquiry.country}-approved ${inquiry.productName} content was found for ${classification.category}.${rejectedNote}`,
    };
  }

  const scopeLimitedDocs = validDocuments.filter(
    (item) => item.scopeLimitationTriggered
  );

  let status: ContentValidationStatus = "Validated";
  let summary = `Validated ${validDocuments.length} current ${inquiry.country}-approved ${inquiry.productName} document${validDocuments.length === 1 ? "" : "s"} (${validDocuments.map((d) => `${d.document.id} ${d.document.version}`).join(", ")}) within active effective/expiry dates.`;

  if (scopeLimitedDocs.length > 0) {
    status = "Partial / Scope Review Required";
    summary = `Validated ${validDocuments.length} current ${inquiry.country}-approved ${inquiry.productName} reference${validDocuments.length === 1 ? "" : "s"}, but clinical scope limitations require Medical Affairs specialist review before drafting a response.`;
  }

  if (rejectedDocuments.length > 0) {
    summary += ` Excluded ${rejectedDocuments.length} non-compliant candidate document${rejectedDocuments.length === 1 ? "" : "s"} (expired, unapproved, or non-${inquiry.country}).`;
  }

  return {
    status,
    referenceDate,
    validDocuments,
    rejectedDocuments,
    summary,
  };
}

/**
 * Deterministic workflow routing outcome based strictly on classification and content validation.
 * AI is never allowed to approve or send a response.
 */
export function determineRoutingDecision(
  inquiry: MedicalInquiry,
  classification: ClassificationResult,
  contentValidation: ContentValidationResult
): RoutingDecision {
  // 1. Escalated: Safety signal detected
  if (
    classification.safetySignalDetected ||
    classification.category === "Product safety"
  ) {
    const contentNote =
      contentValidation.validDocuments.length === 0
        ? ` In addition, no current ${inquiry.country}-approved content covers this safety question.`
        : "";
    return {
      outcome: "Escalated",
      automatedDraftingAllowed: false,
      reason: `Potential safety concern detected (${classification.matchedSignals.join(", ")}). Automated drafting is halted and the inquiry is escalated for mandatory Pharmacovigilance and Medical Safety assessment.${contentNote}`,
    };
  }

  // 2. Escalated: Missing valid current country-approved content
  if (contentValidation.validDocuments.length === 0) {
    return {
      outcome: "Escalated",
      automatedDraftingAllowed: false,
      reason: `No valid, current, ${inquiry.country}-approved ${inquiry.productName} content is available for ${classification.category}. Automated drafting is halted and the case is escalated to investigate the approved-content gap.`,
    };
  }

  // 3. Pending Medical Review: Scope limitations, complex drug interactions, Other category, or low confidence
  if (contentValidation.status === "Partial / Scope Review Required") {
    return {
      outcome: "Pending Medical Review",
      automatedDraftingAllowed: false,
      reason: `Current ${inquiry.country}-approved ${inquiry.productName} references were retrieved, but document scope limitations apply to this specific clinical scenario. Routed for mandatory Medical Affairs specialist assessment.`,
    };
  }

  if (classification.category === "Drug interaction") {
    return {
      outcome: "Pending Medical Review",
      automatedDraftingAllowed: false,
      reason: `Drug interaction inquiries require mandatory human Medical Affairs specialist verification of retrieved ${inquiry.country}-approved references prior to response drafting.`,
    };
  }

  if (classification.category === "Other") {
    return {
      outcome: "Pending Medical Review",
      automatedDraftingAllowed: false,
      reason: `Non-standard ("Other") inquiry classification requires human Medical Affairs review to verify medical scope and response eligibility.`,
    };
  }

  if (classification.confidence < 80) {
    return {
      outcome: "Pending Medical Review",
      automatedDraftingAllowed: false,
      reason: `Classification confidence (${classification.confidence}%) is below the 80% automated-drafting threshold. Routed for mandatory human Medical Affairs assessment.`,
    };
  }

  // 4. AI Draft Ready: Validated approved content, sufficient confidence, no escalation/review trigger
  const primaryDoc = contentValidation.validDocuments[0].document;
  const citedList = contentValidation.validDocuments
    .map((item) => `${item.document.id} (${item.document.version})`)
    .join(", ");

  return {
    outcome: "AI Draft Ready",
    automatedDraftingAllowed: true,
    reason: `Relevant, current, ${inquiry.country}-approved ${inquiry.productName} content (${citedList}) passed all compliance checks with ${classification.confidence}% classification confidence and no escalation triggers. A suggested response can be prepared for human Medical Affairs review.`,
    suggestedDraftNote: `Simulated draft grounded strictly in ${primaryDoc.title} (${primaryDoc.id} ${primaryDoc.version}, ${inquiry.country}-approved, valid through ${primaryDoc.expiryDate}). Ready for human Medical Affairs verification — never approved or sent by AI.`,
  };
}

function buildProcessedWorkflow(
  inquiry: MedicalInquiry,
  classification: ClassificationResult,
  contentValidation: ContentValidationResult,
  routing: RoutingDecision,
  processedTimestamp?: string
): InquiryWorkflowDetails {
  const receivedStage: WorkflowStage = {
    id: "inquiry_received",
    label: "Inquiry received",
    status: "Completed",
    actor: "System Intake",
    timestamp: inquiry.receivedAt,
    explanation: `Logged via ${inquiry.channel} for ${inquiry.productName} (${inquiry.country}) and assigned case ID ${inquiry.id}.`,
  };

  const classificationStage: WorkflowStage = {
    id: "initial_classification",
    label: "Initial classification",
    status: "Completed",
    actor: "Simulated AI",
    timestamp: processedTimestamp,
    explanation: `Simulated AI classified this inquiry as ${classification.category} (${classification.priority} priority, ${classification.confidence}% confidence).`,
  };

  if (routing.outcome === "Escalated") {
    const isSafety =
      classification.safetySignalDetected ||
      classification.category === "Product safety";
    const hasContentGap = contentValidation.validDocuments.length === 0;
    const responsibleTeam = isSafety
      ? `Pharmacovigilance & Medical Safety Review Lead (${inquiry.country})`
      : `Senior Medical Affairs & Content Governance Lead (${inquiry.country})`;
    const missingOrInvestigation = isSafety
      ? hasContentGap
        ? `No current ${inquiry.country}-approved ${inquiry.productName} document covers this safety scenario (${contentValidation.rejectedDocuments.length} non-compliant candidate${contentValidation.rejectedDocuments.length === 1 ? "" : "s"} excluded), and potential safety reporting obligations must be assessed.`
        : `Potential safety signal requires mandatory pharmacovigilance intake assessment before any response pathway is considered.`
      : contentValidation.rejectedDocuments.length > 0
        ? `Candidate ${inquiry.productName} documents were excluded because they are expired, unapproved, not yet effective, or not applicable to ${inquiry.country}. Human investigation is required to source or author approved content.`
        : `No ${inquiry.country}-approved ${inquiry.productName} document matching ${classification.category} exists in the Approved Content Library.`;

    const escalationContext: EscalationReviewContext = {
      kind: "Escalation",
      reason: routing.reason,
      missingOrInvestigation,
      responsibleTeam,
      nextRequiredAction: isSafety
        ? hasContentGap
          ? "Complete safety intake evaluation, investigate the approved-content gap, and determine an authorized human-authored response pathway."
          : "Complete safety intake evaluation, inspect the retrieved safety reference, and determine an authorized human-authored response pathway."
        : `Investigate the missing ${inquiry.country}-approved ${inquiry.productName} reference and determine a compliant human-authored scientific response pathway.`,
    };

    return {
      stages: [
        receivedStage,
        classificationStage,
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Blocked",
          actor: "Simulated AI",
          timestamp: processedTimestamp,
          explanation: `${contentValidation.summary} Automated drafting was halted.`,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "In Progress",
          actor: "Human Review",
          timestamp: processedTimestamp,
          explanation: `Escalated to ${responsibleTeam} for mandatory specialist assessment.`,
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Blocked",
          actor: "Human Review",
          explanation:
            "Blocked pending escalation resolution and authorized human Medical Affairs approval. No response can be approved or sent by AI.",
        },
      ],
      escalationContext,
      nextAction: {
        summary: isSafety
          ? hasContentGap
            ? `${responsibleTeam} must evaluate potential safety reporting obligations, investigate the approved-content gap, and determine an authorized response pathway.`
            : `${responsibleTeam} must evaluate potential safety reporting obligations, inspect the retrieved safety reference, and determine an authorized response pathway.`
          : `${responsibleTeam} must resolve the missing ${inquiry.country}-approved content gap and determine a compliant human-authored response pathway.`,
        responsible: responsibleTeam,
        proceedingCondition:
          "Documented escalation clearance and authorized human Medical Affairs approval before any response can be prepared or released.",
      },
    };
  }

  if (routing.outcome === "Pending Medical Review") {
    const responsibleTeam = `Medical Affairs Specialist — ${inquiry.specialty} (${inquiry.country})`;
    const validIds = contentValidation.validDocuments
      .map((item) => `${item.document.id} (${item.document.version})`)
      .join(", ");
    const scopeNotes = contentValidation.validDocuments
      .map((item) => item.document.scopeLimitation)
      .filter((note): note is string => Boolean(note));

    const escalationContext: EscalationReviewContext = {
      kind: "Medical Review",
      reason: routing.reason,
      missingOrInvestigation:
        scopeNotes.length > 0
          ? scopeNotes.join(" ")
          : `Human Medical Affairs verification is required to confirm clinical applicability of ${validIds} to this specific ${inquiry.country} inquiry.`,
      responsibleTeam,
      nextRequiredAction:
        "Review the validated approved references, assess any clinical scope limitations, and prepare or validate a compliant scientific response for sign-off.",
    };

    return {
      stages: [
        receivedStage,
        classificationStage,
        {
          id: "approved_content_verification",
          label: "Approved content verification",
          status: "Completed",
          actor: "Simulated AI",
          timestamp: processedTimestamp,
          explanation: contentValidation.summary,
        },
        {
          id: "medical_affairs_review",
          label: "Medical Affairs review",
          status: "Pending",
          actor: "Human Review",
          explanation: `Routed to ${responsibleTeam} for mandatory human clinical assessment.`,
        },
        {
          id: "response_approval_closure",
          label: "Response approval and closure",
          status: "Not Started",
          actor: "Human Review",
          explanation:
            "Cannot start until Medical Affairs review completes and an authorized human reviewer approves the final response.",
        },
      ],
      escalationContext,
      nextAction: {
        summary: `Medical Affairs reviewer must inspect the retrieved ${inquiry.country}-approved references (${validIds}) and assess clinical scope requirements before approving a response.`,
        responsible: responsibleTeam,
        proceedingCondition:
          "Specialist clinical evaluation of retrieved approved content and explicit human Medical Affairs sign-off.",
      },
    };
  }

  // Routing outcome: "AI Draft Ready"
  const responsibleTeam = `Medical Affairs Reviewer — ${inquiry.specialty} (${inquiry.country})`;
  const validIds = contentValidation.validDocuments
    .map((item) => `${item.document.id} (${item.document.version})`)
    .join(", ");

  return {
    stages: [
      receivedStage,
      classificationStage,
      {
        id: "approved_content_verification",
        label: "Approved content verification",
        status: "Completed",
        actor: "Simulated AI",
        timestamp: processedTimestamp,
        explanation: `${contentValidation.summary} Suggested draft prepared for human review (never auto-sent).`,
      },
      {
        id: "medical_affairs_review",
        label: "Medical Affairs review",
        status: "Pending",
        actor: "Human Review",
        explanation: `Queued for ${responsibleTeam} to verify the simulated AI draft and confirm alignment with ${validIds}.`,
      },
      {
        id: "response_approval_closure",
        label: "Response approval and closure",
        status: "Not Started",
        actor: "Human Review",
        explanation:
          "Awaiting authorized human approval; AI cannot approve or send responses to the HCP.",
      },
    ],
    nextAction: {
      summary: `Medical Affairs reviewer must verify the simulated AI draft against ${inquiry.country}-approved content (${validIds}) and decide whether to approve, edit, or escalate.`,
      responsible: responsibleTeam,
      proceedingCondition:
        "Human verification of cited approved references and explicit Medical Affairs approval prior to release.",
    },
  };
}

/**
 * Computes deterministic classification, content retrieval/validation, and routing
 * without modifying the inquiry's existing status or workflow record.
 */
export function evaluateInquiryProcessing(
  inquiry: MedicalInquiry,
  processedLabel: string = "Seeded simulation snapshot",
  referenceDate: string = CONTENT_VALIDATION_REFERENCE_DATE,
  metadata?: {
    triggerType?: ProcessingTriggerType;
    runCount?: number;
    triggeredByRole?: string;
  }
): InquiryAIProcessingResult {
  const classification = classifyInquiry(inquiry);
  const contentValidation = retrieveAndValidateContent(
    inquiry,
    classification,
    referenceDate
  );
  const routing = determineRoutingDecision(
    inquiry,
    classification,
    contentValidation
  );

  return {
    classification,
    contentValidation,
    routing,
    processedLabel,
    triggerType: metadata?.triggerType ?? "seeded",
    runCount: metadata?.runCount ?? 1,
    triggeredByRole: metadata?.triggeredByRole,
  };
}

/**
 * Builds an active in-progress workflow preview while the simulated automatic
 * processing pipeline is running for a newly submitted inquiry.
 */
export function buildProcessingWorkflowPreview(
  inquiry: MedicalInquiry,
  mode: "initial" | "reprocess" = "initial"
): InquiryWorkflowDetails {
  const isReprocess = mode === "reprocess";

  return {
    stages: [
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
        status: "In Progress",
        actor: "Simulated AI",
        explanation: isReprocess
          ? "Re-running deterministic classification and safety-signal screening..."
          : "Running automatic deterministic classification and safety-signal screening...",
      },
      {
        id: "approved_content_verification",
        label: "Approved content verification",
        status: "In Progress",
        actor: "Simulated AI",
        explanation: isReprocess
          ? `Re-validating ${inquiry.country}-approved ${inquiry.productName} reference documents...`
          : `Retrieving and validating ${inquiry.country}-approved ${inquiry.productName} reference documents...`,
      },
      {
        id: "medical_affairs_review",
        label: "Medical Affairs review",
        status: "Not Started",
        actor: "Human Review",
        explanation:
          "Human Medical Affairs review will be assigned once automated processing and routing complete.",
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
      summary: isReprocess
        ? "Authorized internal re-processing is currently running. Updated classification, approved content verification, and routing results will appear momentarily."
        : "Automatic simulated AI processing is currently running. Classification, approved content verification, and routing results will appear momentarily.",
      responsible: isReprocess
        ? "Simulated AI Pipeline (Authorized Re-process)"
        : "Simulated AI Intake Pipeline (Automatic)",
      proceedingCondition:
        "Completion of automatic classification, content validation, and compliance routing prior to human Medical Affairs review.",
    },
  };
}

/**
 * Runs deterministic simulated AI processing for an inquiry and returns the updated inquiry record.
 * Resolved inquiries remain immutable read-only records.
 * AI can never set status to "Resolved" or remove the mandatory human review requirement.
 */
export function processInquiry(
  inquiry: MedicalInquiry,
  options?: {
    processedLabel?: string;
    processedTimestamp?: string;
    referenceDate?: string;
    triggerType?: ProcessingTriggerType;
    triggeredByRole?: string;
  }
): MedicalInquiry {
  if (
    inquiry.status === "Resolved" ||
    inquiry.status === "Approved – Ready for Release" ||
    inquiry.status === "Draft Rejected" ||
    Boolean(inquiry.reviewDecision)
  ) {
    return inquiry;
  }

  const triggerType: ProcessingTriggerType =
    options?.triggerType ?? "automatic";
  const referenceDate =
    options?.referenceDate ?? CONTENT_VALIDATION_REFERENCE_DATE;
  const processedLabel =
    options?.processedLabel ??
    (triggerType === "reprocess"
      ? "Re-processed by authorized internal reviewer"
      : "Automatically processed on submission");
  const processedTimestamp = options?.processedTimestamp ?? "Just now";
  const previousRunCount = inquiry.aiProcessing?.runCount ?? 0;

  const aiProcessing = evaluateInquiryProcessing(
    inquiry,
    processedLabel,
    referenceDate,
    {
      triggerType,
      runCount: previousRunCount + 1,
      triggeredByRole: options?.triggeredByRole,
    }
  );
  const updatedWorkflow = buildProcessedWorkflow(
    inquiry,
    aiProcessing.classification,
    aiProcessing.contentValidation,
    aiProcessing.routing,
    processedTimestamp
  );

  const suggestedDraft = buildSuggestedDraft(
    inquiry,
    aiProcessing.contentValidation,
    aiProcessing.routing.automatedDraftingAllowed
  );

  return {
    ...inquiry,
    priority: aiProcessing.classification.priority,
    status: aiProcessing.routing.outcome,
    requiresHumanReview: true,
    assignedReviewer:
      updatedWorkflow.escalationContext?.responsibleTeam ??
      updatedWorkflow.nextAction.responsible,
    aiProcessing,
    suggestedDraft,
    workflow: updatedWorkflow,
  };
}
