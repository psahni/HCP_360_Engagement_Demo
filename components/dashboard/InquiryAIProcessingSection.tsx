"use client";

import {
  AlertTriangleIcon,
  BookOpenIcon,
  CheckCircleIcon,
  LoaderSpinnerIcon,
  RefreshIcon,
  ShieldCheckIcon,
  SlashCircleIcon,
  SparklesIcon,
} from "@/components/icons";
import {
  ClassificationCategoryBadge,
  ContentValidationBadge,
  DocumentApprovalBadge,
  PriorityBadge,
  StatusBadge,
} from "@/components/dashboard/StatusBadges";
import type {
  MedicalInquiry,
  RetrievedContentEvaluation,
} from "@/types/inquiry";

interface InquiryAIProcessingSectionProps {
  inquiry: MedicalInquiry;
  isProcessing: boolean;
  processingMode?: "initial" | "reprocess";
  processingStepIndex?: number;
  canReprocessInquiry: boolean;
  currentUserRole: string;
  onReprocessInquiry: (inquiryId: string) => void;
}

const PIPELINE_STEPS: readonly string[] = [
  "Inquiry classification & safety-signal screening",
  "Approved Content Library retrieval",
  "Approval status, effective/expiry date & country validation",
  "Compliance routing & escalation determination",
];

function getConfidenceDescriptor(confidence: number): {
  label: string;
  barClass: string;
  textClass: string;
} {
  if (confidence >= 85) {
    return {
      label: "High confidence",
      barClass: "bg-emerald-600",
      textClass: "text-emerald-700",
    };
  }
  if (confidence >= 75) {
    return {
      label: "Moderate confidence",
      barClass: "bg-amber-500",
      textClass: "text-amber-800",
    };
  }
  return {
    label: "Low confidence · Review required",
    barClass: "bg-rose-500",
    textClass: "text-rose-700",
  };
}

function RetrievedDocumentCard({
  evaluation,
}: {
  evaluation: RetrievedContentEvaluation;
}) {
  const {
    document: doc,
    outcome,
    supportExplanation,
    rejectionReasons,
    scopeLimitationTriggered,
  } = evaluation;
  const isValid = outcome === "Valid Approved";

  return (
    <article
      className={`rounded-xl border ${
        isValid
          ? "border-emerald-200/90 bg-white p-3.5 shadow-2xs"
          : "border-rose-200/80 bg-rose-50/35 p-3"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
              {doc.id}
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
              {doc.version}
            </span>
            <DocumentApprovalBadge status={doc.approvalStatus} />
          </div>
          <h5 className="mt-1.5 text-xs font-semibold leading-snug text-slate-900">
            {doc.title}
          </h5>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
            isValid
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
              : "bg-rose-100/80 text-rose-700 ring-rose-200"
          }`}
        >
          {isValid ? (
            <CheckCircleIcon className="h-3 w-3" />
          ) : (
            <SlashCircleIcon className="h-3 w-3" />
          )}
          {outcome}
        </span>
      </div>

      {/* Key governance metadata */}
      <dl className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1.5 rounded-lg bg-slate-50/90 px-3 py-2 text-[11px] sm:grid-cols-3">
        <div>
          <dt className="font-medium text-slate-500">Product</dt>
          <dd className="font-semibold text-slate-800">{doc.productName}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Market Applicability</dt>
          <dd className="font-semibold text-slate-800">
            {doc.applicableCountries.join(", ")}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Effective / Expiry</dt>
          <dd className="font-mono font-medium text-slate-700 tabular-nums">
            {doc.effectiveDate} &rarr; {doc.expiryDate}
          </dd>
        </div>
      </dl>

      {/* Synthetic source passage */}
      <div
        className={`mt-2.5 rounded-lg border-l-2 px-2.5 py-2 text-[11px] leading-relaxed ${
          isValid
            ? "border-emerald-500 bg-emerald-50/40 text-slate-700"
            : "border-rose-300 bg-white/80 text-slate-600"
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {isValid
            ? "Synthetic Source Passage"
            : "Excluded Candidate Passage"}
        </p>
        <p className="mt-0.5">{doc.sourcePassage}</p>
      </div>

      {/* Match rationale or rejection reasons */}
      {isValid ? (
        <div className="mt-2.5 space-y-2 border-t border-slate-100 pt-2.5">
          <p className="text-[11px] leading-relaxed text-emerald-800">
            <span className="font-semibold">Why this supports the response: </span>
            {supportExplanation}
          </p>
          {doc.scopeLimitation && (
            <p
              className={`rounded-md border px-2.5 py-1.5 text-[11px] leading-relaxed ${
                scopeLimitationTriggered
                  ? "border-amber-200/80 bg-amber-50/70 text-amber-900"
                  : "border-slate-200/80 bg-slate-50/80 text-slate-600"
              }`}
            >
              <span className="font-semibold">
                {scopeLimitationTriggered
                  ? "Scope limitation triggered (requires review): "
                  : "Document scope note: "}
              </span>
              {doc.scopeLimitation}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-2.5 border-t border-rose-200/60 pt-2.5">
          <p className="text-[11px] font-semibold text-rose-800">
            Excluded from valid approved evidence:
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] leading-relaxed text-rose-700">
            {rejectionReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

export function InquiryAIProcessingSection({
  inquiry,
  isProcessing,
  processingMode,
  processingStepIndex = 0,
  canReprocessInquiry,
  currentUserRole,
  onReprocessInquiry,
}: InquiryAIProcessingSectionProps) {
  const processing = inquiry.aiProcessing;
  const isResolved = inquiry.status === "Resolved";
  const hasHumanDecision = Boolean(inquiry.reviewDecision);
  const showReprocessAction =
    !isResolved &&
    !hasHumanDecision &&
    !isProcessing &&
    canReprocessInquiry;
  const confidenceDescriptor = processing
    ? getConfidenceDescriptor(processing.classification.confidence)
    : null;

  return (
    <div className="space-y-5">
      {/* Automatic AI Processing Status & Authorized Internal Re-process Bar */}
      <section
        aria-labelledby="process-inquiry-heading"
        className={`rounded-xl border p-4 ${
          isProcessing
            ? "border-indigo-300 bg-indigo-50/75"
            : isResolved
              ? "border-slate-200 bg-slate-50/80"
              : processing
                ? "border-indigo-200/80 bg-indigo-50/40"
                : "border-slate-200 bg-slate-50/70"
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {isProcessing ? (
                <LoaderSpinnerIcon className="h-4 w-4 shrink-0 animate-spin text-indigo-700 motion-reduce:animate-none" />
              ) : (
                <SparklesIcon
                  className={`h-4 w-4 shrink-0 ${
                    isResolved
                      ? "text-slate-500"
                      : processing
                        ? "text-indigo-700"
                        : "text-slate-500"
                  }`}
                />
              )}
              <h3
                id="process-inquiry-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-800"
              >
                {isProcessing
                  ? processingMode === "reprocess"
                    ? "Re-processing Inquiry..."
                    : "Automatic AI Processing in Progress"
                  : "Simulated AI Processing"}
              </h3>
              {!isProcessing && processing && !isResolved && (
                <span className="inline-flex items-center rounded-md bg-white/90 px-2 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200/80 tabular-nums">
                  {processing.triggerType === "automatic"
                    ? "Auto-processed"
                    : processing.triggerType === "reprocess"
                      ? `Re-processed · Run #${processing.runCount}`
                      : "Seeded snapshot"}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {isProcessing
                ? "Automatically executing deterministic classification, approved content retrieval, compliance validation, and routing..."
                : isResolved
                  ? "Closed demo record. Historical classification and content verification are read-only."
                  : processing
                    ? `${processing.processedLabel} · Checked against synthetic Approved Content Library (${processing.contentValidation.referenceDate}).`
                    : "Seeded intake record awaiting automated pipeline execution. Newly submitted inquiries are processed automatically on submission."}
            </p>
          </div>

          {showReprocessAction && (
            <div className="flex shrink-0 flex-col items-start gap-1 sm:items-end">
              <button
                type="button"
                onClick={() => onReprocessInquiry(inquiry.id)}
                className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-indigo-200 bg-white px-3 py-1.5 text-xs font-semibold text-indigo-700 shadow-2xs transition-colors hover:bg-indigo-50 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
              >
                <RefreshIcon className="h-3.5 w-3.5" />
                {processing ? "Re-process Inquiry" : "Run Simulated AI Triage"}
              </button>
              <span className="text-[10px] font-medium text-slate-500">
                {processing
                  ? `Optional internal action · ${currentUserRole}`
                  : `Authorized triage · ${currentUserRole}`}
              </span>
            </div>
          )}

          {!isResolved &&
            !hasHumanDecision &&
            !isProcessing &&
            !canReprocessInquiry && (
              <span className="inline-flex shrink-0 items-center rounded-md bg-white/80 px-2.5 py-1 text-[11px] font-medium text-slate-500 ring-1 ring-inset ring-slate-200">
                {processing
                  ? "Re-processing restricted to authorized reviewers"
                  : "Triage restricted to authorized reviewers"}
              </span>
            )}

          {!isResolved && hasHumanDecision && !isProcessing && (
            <span className="inline-flex shrink-0 items-center rounded-md bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-800 ring-1 ring-inset ring-teal-200/80">
              Human decision recorded · AI re-processing locked
            </span>
          )}
        </div>

        {/* Live pipeline step indicator while running */}
        {isProcessing && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3.5 rounded-lg border border-indigo-200/80 bg-white/95 p-3.5"
          >
            <ol
              aria-label="Simulated AI processing pipeline steps"
              className="space-y-2"
            >
              {PIPELINE_STEPS.map((stepLabel, idx) => {
                const isDone = idx < processingStepIndex;
                const isCurrent = idx === processingStepIndex;
                return (
                  <li
                    key={stepLabel}
                    className="flex items-center gap-2.5 text-xs"
                  >
                    {isDone ? (
                      <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-600" />
                    ) : isCurrent ? (
                      <LoaderSpinnerIcon className="h-4 w-4 shrink-0 animate-spin text-indigo-600 motion-reduce:animate-none" />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="mx-1 h-2 w-2 shrink-0 rounded-full bg-slate-300"
                      />
                    )}
                    <span
                      className={
                        isDone
                          ? "font-medium text-emerald-800"
                          : isCurrent
                            ? "font-semibold text-indigo-900"
                            : "text-slate-500"
                      }
                    >
                      {stepLabel}
                    </span>
                  </li>
                );
              })}
            </ol>
            <p className="mt-3 border-t border-slate-100 pt-2 text-[11px] text-slate-500">
              Deterministic simulated pipeline &middot; Responses are never
              automatically approved or sent.
            </p>
          </div>
        )}

        {!isProcessing &&
          !isResolved &&
          processing &&
          (processing.triggerType === "automatic" ||
            processing.triggerType === "reprocess") && (
            <p
              role="status"
              aria-live="polite"
              className="mt-2.5 flex items-center gap-1.5 border-t border-indigo-200/60 pt-2 text-[11px] font-medium text-indigo-800"
            >
              <CheckCircleIcon className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <span>
                {processing.triggerType === "reprocess"
                  ? `Re-processed by ${processing.triggeredByRole ?? currentUserRole} (Run #${processing.runCount}): `
                  : `Automatically processed on submission (Run #${processing.runCount}): `}
                classified as{" "}
                <span className="font-semibold">
                  {processing.classification.category}
                </span>{" "}
                ({processing.classification.confidence}%) and routed to{" "}
                <span className="font-semibold">
                  {processing.routing.outcome}
                </span>
                .
              </span>
            </p>
          )}
      </section>

      {/* Processing results or seeded unprocessed notice */}
      {isProcessing ? null : !processing ? (
        <section
          aria-labelledby="ai-pending-heading"
          className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4"
        >
          <h3
            id="ai-pending-heading"
            className="text-xs font-semibold uppercase tracking-wider text-slate-600"
          >
            Automated Intake Processing Pending (Seeded Record)
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            This pre-seeded demo inquiry represents an un-triaged intake record
            prior to automated pipeline execution.{" "}
            {canReprocessInquiry ? (
              <>
                Select{" "}
                <span className="font-semibold text-slate-800">
                  Run Simulated AI Triage
                </span>{" "}
                above to run deterministic classification, approved content
                validation, and compliance routing on this case.
              </>
            ) : (
              <>
                Switch to an authorized Medical Affairs Reviewer or submit a new
                inquiry via{" "}
                <span className="font-semibold text-slate-800">New Inquiry</span>{" "}
                to observe automated classification, content validation, and
                compliance routing.
              </>
            )}
          </p>
        </section>
      ) : (
        <>
          {/* AI Classification Result */}
          <section
            aria-labelledby="ai-classification-heading"
            className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="ai-classification-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                AI Classification Result
              </h3>
              <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 ring-1 ring-inset ring-indigo-200/80">
                Simulated AI · Deterministic
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <ClassificationCategoryBadge
                category={processing.classification.category}
              />
              <PriorityBadge priority={processing.classification.priority} />
              {processing.classification.safetySignalDetected && (
                <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                  <AlertTriangleIcon className="h-3 w-3" />
                  Safety signal detected
                </span>
              )}
            </div>

            {/* Confidence score meter */}
            {confidenceDescriptor && (
              <div className="mt-3.5 rounded-lg bg-slate-50/90 p-3">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-slate-600">
                    Confidence Score
                  </span>
                  <span className="flex items-center gap-2">
                    <span
                      className={`text-[11px] font-medium ${confidenceDescriptor.textClass}`}
                    >
                      {confidenceDescriptor.label}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
                      {processing.classification.confidence}%
                    </span>
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Classification confidence score"
                  aria-valuenow={processing.classification.confidence}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200"
                >
                  <div
                    className={`h-full rounded-full transition-all ${confidenceDescriptor.barClass}`}
                    style={{
                      width: `${processing.classification.confidence}%`,
                    }}
                  />
                </div>
              </div>
            )}

            {/* Short classification explanation */}
            <p className="mt-3 text-xs leading-relaxed text-slate-700">
              {processing.classification.explanation}
            </p>

            {/* Matched signal pills */}
            {processing.classification.matchedSignals.length > 0 && (
              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-medium text-slate-500">
                  Detected signals:
                </span>
                {processing.classification.matchedSignals.map((signal) => (
                  <span
                    key={signal}
                    className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-700"
                  >
                    {signal}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Routing Decision & Reason */}
          <section
            aria-labelledby="routing-decision-heading"
            className={`rounded-xl border p-4 shadow-2xs ${
              processing.routing.outcome === "Escalated"
                ? "border-rose-200 bg-rose-50/45"
                : processing.routing.outcome === "Pending Medical Review"
                  ? "border-amber-200 bg-amber-50/45"
                  : "border-indigo-200/90 bg-indigo-50/35"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="routing-decision-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-700"
              >
                {isResolved
                  ? "Historical Pre-Closure Routing Decision"
                  : "Routing Decision"}
              </h3>
              <StatusBadge status={processing.routing.outcome} />
            </div>

            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                  processing.routing.automatedDraftingAllowed
                    ? "bg-indigo-100/80 text-indigo-800 ring-indigo-200"
                    : processing.routing.outcome === "Escalated"
                      ? "bg-rose-100/80 text-rose-800 ring-rose-200"
                      : "bg-amber-100/80 text-amber-900 ring-amber-200"
                }`}
              >
                {processing.routing.automatedDraftingAllowed
                  ? "Suggested Draft Allowed (Human Review Required)"
                  : processing.routing.outcome === "Escalated"
                    ? "Automated Drafting Halted"
                    : "Mandatory Human Specialist Assessment"}
              </span>
            </div>

            <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
              <span className="font-semibold text-slate-900">
                {processing.routing.automatedDraftingAllowed
                  ? "Why a suggested response can be drafted: "
                  : "Why a suggested response cannot be drafted: "}
              </span>
              {processing.routing.reason}
            </p>

            {processing.routing.suggestedDraftNote && (
              <div className="mt-3 rounded-lg border border-indigo-200/80 bg-white/90 p-3">
                <p className="text-[11px] font-semibold text-indigo-900">
                  Simulated Draft Readiness (Not Approved or Sent)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {processing.routing.suggestedDraftNote}
                </p>
              </div>
            )}

            <div className="mt-3 flex items-start gap-2 border-t border-black/5 pt-2.5 text-[11px] text-slate-600">
              <ShieldCheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
              <span>
                AI cannot approve or send responses to HCPs. Human Medical
                Affairs sign-off is mandatory before any communication is
                released.
              </span>
            </div>
          </section>

          {/* Approved Content Retrieval & Validation */}
          <section
            aria-labelledby="content-retrieval-heading"
            className="space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <BookOpenIcon className="h-4 w-4 text-slate-500" />
                <h3
                  id="content-retrieval-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                >
                  Approved Content Retrieval &amp; Validation
                </h3>
              </div>
              <ContentValidationBadge
                status={processing.contentValidation.status}
              />
            </div>

            {/* Content validation summary box */}
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span className="font-semibold text-slate-700">
                  Validation Summary
                </span>
                <span className="font-mono tabular-nums">
                  {processing.contentValidation.validDocuments.length} valid
                  &middot;{" "}
                  {processing.contentValidation.rejectedDocuments.length}{" "}
                  rejected &middot; Date{" "}
                  {processing.contentValidation.referenceDate}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                {processing.contentValidation.summary}
              </p>
            </div>

            {/* Valid matched approved documents */}
            {processing.contentValidation.validDocuments.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                  Valid Approved Evidence (
                  {processing.contentValidation.validDocuments.length})
                </h4>
                {processing.contentValidation.validDocuments.map((item) => (
                  <RetrievedDocumentCard
                    key={item.document.id}
                    evaluation={item}
                  />
                ))}
              </div>
            )}

            {/* Rejected / excluded candidate documents */}
            {processing.contentValidation.rejectedDocuments.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-rose-800">
                  Rejected Non-Compliant Candidates (
                  {processing.contentValidation.rejectedDocuments.length})
                </h4>
                {processing.contentValidation.rejectedDocuments.map((item) => (
                  <RetrievedDocumentCard
                    key={item.document.id}
                    evaluation={item}
                  />
                ))}
              </div>
            )}

            {/* Empty library match notice */}
            {processing.contentValidation.validDocuments.length === 0 &&
              processing.contentValidation.rejectedDocuments.length === 0 && (
                <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 p-3.5 text-xs leading-relaxed text-rose-800">
                  No documents in the synthetic Approved Content Library matched{" "}
                  <span className="font-semibold">{inquiry.productName}</span>{" "}
                  for{" "}
                  <span className="font-semibold">
                    {processing.classification.category}
                  </span>
                  . Expired, unapproved, and country-inapplicable materials are
                  never used as valid approved evidence.
                </div>
              )}
          </section>
        </>
      )}
    </div>
  );
}
