"use client";

import { useState } from "react";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  ArrowRightCircleIcon,
  BookOpenIcon,
  CheckCircleIcon,
  ClipboardCheckIcon,
  ClockIcon,
  EditPencilIcon,
  HistoryIcon,
  LockIcon,
  ShieldCheckIcon,
  SlashCircleIcon,
  SparklesIcon,
  UserCheckIcon,
  UsersIcon,
} from "@/components/icons";
import {
  AuditActorTypeBadge,
  AuditEventBadge,
  ClassificationCategoryBadge,
  ContentValidationBadge,
  DocumentApprovalBadge,
  DraftGovernanceBadge,
  PriorityBadge,
  StatusBadge,
  WorkflowActorBadge,
  WorkflowStageStatusBadge,
} from "@/components/dashboard/StatusBadges";
import { getInquiryWorkflowDetails } from "@/data/mock-inquiries";
import {
  ESCALATION_TARGET_ROLES,
  evaluateApprovalEligibility,
  getAssignedReviewer,
} from "@/lib/review-workflow";
import type {
  AuditLogEntry,
  DemoUserProfile,
  MedicalInquiry,
  RetrievedContentEvaluation,
} from "@/types/inquiry";

interface ReviewDetailViewProps {
  inquiry: MedicalInquiry;
  activeUser: DemoUserProfile;
  caseAuditEntries: readonly AuditLogEntry[];
  onBackToQueue: () => void;
  onOpenFullAuditTrail: (inquiryId: string) => void;
  onOpenHCPProfile?: (hcpId: string) => void;
  onSaveDraftEdit: (
    inquiryId: string,
    updatedText: string
  ) => { ok: boolean; error?: string };
  onApprove: (
    inquiryId: string,
    comments: string,
    unsavedDraftText?: string
  ) => { ok: boolean; error?: string };
  onReject: (
    inquiryId: string,
    reason: string
  ) => { ok: boolean; error?: string };
  onEscalate: (
    inquiryId: string,
    reason: string,
    responsibleTeam: string
  ) => { ok: boolean; error?: string };
  onAuthorizeRelease: (
    inquiryId: string,
    releaseComments: string
  ) => { ok: boolean; error?: string };
}

type DecisionTab = "approve" | "reject" | "escalate";

function EvidenceDocumentCard({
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
      className={`rounded-xl border p-4 ${
        isValid
          ? "border-emerald-200/90 bg-white shadow-2xs"
          : "border-rose-200/80 bg-rose-50/35"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
              {doc.id}
            </span>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
              {doc.version}
            </span>
            <DocumentApprovalBadge status={doc.approvalStatus} />
          </div>
          <h4 className="mt-1.5 text-sm font-semibold leading-snug text-slate-900">
            {doc.title}
          </h4>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
            isValid
              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
              : "bg-rose-100/80 text-rose-700 ring-rose-200"
          }`}
        >
          {isValid ? (
            <CheckCircleIcon className="h-3.5 w-3.5" />
          ) : (
            <SlashCircleIcon className="h-3.5 w-3.5" />
          )}
          {outcome}
        </span>
      </div>

      {/* Metadata Grid */}
      <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 rounded-lg bg-slate-50/90 px-3 py-2.5 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-[11px] font-medium text-slate-500">Product</dt>
          <dd className="font-semibold text-slate-800">{doc.productName}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-slate-500">
            Country Applicability
          </dt>
          <dd className="font-semibold text-slate-800">
            {doc.applicableCountries.join(", ")}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-slate-500">
            Effective / Expiry Dates
          </dt>
          <dd className="font-mono font-medium text-slate-700 tabular-nums">
            {doc.effectiveDate} &rarr; {doc.expiryDate}
          </dd>
        </div>
      </dl>

      {/* Synthetic Source Passage */}
      <div
        className={`mt-3 rounded-lg border-l-2 px-3 py-2.5 text-xs leading-relaxed ${
          isValid
            ? "border-emerald-500 bg-emerald-50/40 text-slate-800"
            : "border-rose-400 bg-white/75 text-slate-600"
        }`}
      >
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
          {isValid
            ? "Relevant Synthetic Source Passage"
            : "Excluded Candidate Passage (Not Usable)"}
        </p>
        <p className="mt-1">{doc.sourcePassage}</p>
      </div>

      {/* Support Explanation or Rejection Reasons */}
      {isValid ? (
        <div className="mt-3 space-y-2 border-t border-slate-100 pt-2.5">
          <p className="text-xs leading-relaxed text-emerald-900">
            <span className="font-semibold">
              Why this document supports the response:{" "}
            </span>
            {supportExplanation}
          </p>
          {doc.scopeLimitation && (
            <p
              className={`rounded-md border px-2.5 py-2 text-xs leading-relaxed ${
                scopeLimitationTriggered
                  ? "border-amber-200 bg-amber-50/80 text-amber-950"
                  : "border-slate-200 bg-slate-50 text-slate-600"
              }`}
            >
              <span className="font-semibold">
                {scopeLimitationTriggered
                  ? "Scope Limitation Triggered (Specialist Review Required): "
                  : "Document Scope Note: "}
              </span>
              {doc.scopeLimitation}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-3 border-t border-rose-200/60 pt-2.5">
          <p className="text-xs font-semibold text-rose-800">
            Excluded from valid approved evidence:
          </p>
          <ul className="mt-1 list-disc space-y-0.5 pl-4 text-xs leading-relaxed text-rose-700">
            {rejectionReasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>
      )}
    </article>
  );
}

export function ReviewDetailView({
  inquiry,
  activeUser,
  caseAuditEntries,
  onBackToQueue,
  onOpenFullAuditTrail,
  onOpenHCPProfile,
  onSaveDraftEdit,
  onApprove,
  onReject,
  onEscalate,
  onAuthorizeRelease,
}: ReviewDetailViewProps) {
  const ai = inquiry.aiProcessing;
  const workflow = getInquiryWorkflowDetails(inquiry);
  const assignedReviewer = getAssignedReviewer(inquiry);

  const [draftText, setDraftText] = useState<string>(
    inquiry.suggestedDraft?.currentText ?? ""
  );
  const [activeTab, setActiveTab] = useState<DecisionTab>(() =>
    inquiry.status === "AI Draft Ready" ? "approve" : "escalate"
  );
  const [approveComments, setApproveComments] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [escalateReason, setEscalateReason] = useState("");
  const [escalateTeam, setEscalateTeam] = useState<string>(
    ESCALATION_TARGET_ROLES[0]
  );
  const [customEscalateTeam, setCustomEscalateTeam] = useState("");
  const [releaseComments, setReleaseComments] = useState("");
  const [actionFeedback, setActionFeedback] = useState<{
    kind: "error" | "success";
    text: string;
  } | null>(null);

  const canEditThisDraft =
    activeUser.canEditDraft &&
    inquiry.status === "AI Draft Ready" &&
    Boolean(inquiry.suggestedDraft);

  const hasUnsavedDraftChanges =
    Boolean(inquiry.suggestedDraft) &&
    draftText !== inquiry.suggestedDraft?.currentText;

  const approvalEligibility = evaluateApprovalEligibility(
    inquiry,
    activeUser,
    canEditThisDraft ? draftText : undefined
  );

  const isApprovedAwaitingRelease =
    inquiry.status === "Approved – Ready for Release";
  const isResolved = inquiry.status === "Resolved";
  const canTakeDecision =
    !isApprovedAwaitingRelease && !isResolved && inquiry.status !== "New";

  function handleSaveEditClick() {
    const result = onSaveDraftEdit(inquiry.id, draftText);
    if (!result.ok) {
      setActionFeedback({
        kind: "error",
        text: result.error ?? "Unable to save draft edit.",
      });
      return;
    }
    setActionFeedback({
      kind: "success",
      text: "Draft edit saved and recorded in the append-only Audit Trail. Draft remains unapproved until explicit sign-off.",
    });
  }

  function handleResetToAiDraft() {
    if (!inquiry.suggestedDraft) return;
    setDraftText(inquiry.suggestedDraft.aiGeneratedText);
    setActionFeedback(null);
  }

  function handleApproveSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = onApprove(
      inquiry.id,
      approveComments,
      canEditThisDraft ? draftText : undefined
    );
    if (!result.ok) {
      setActionFeedback({
        kind: "error",
        text: result.error ?? "Approval conditions are not satisfied.",
      });
      return;
    }
    setApproveComments("");
    setActionFeedback({
      kind: "success",
      text: "Human approval recorded. Inquiry moved to 'Approved – Ready for Release' (not sent automatically and not yet marked Resolved).",
    });
  }

  function handleRejectSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = onReject(inquiry.id, rejectReason);
    if (!result.ok) {
      setActionFeedback({
        kind: "error",
        text: result.error ?? "A rejection reason is required.",
      });
      return;
    }
    setRejectReason("");
    setActionFeedback({
      kind: "success",
      text: "Draft rejected and recorded in the Audit Trail. Inquiry remains open for Medical Affairs follow-up.",
    });
  }

  function handleEscalateSubmit(event: React.FormEvent) {
    event.preventDefault();
    const chosenTeam =
      escalateTeam === "custom" ? customEscalateTeam.trim() : escalateTeam;
    const result = onEscalate(inquiry.id, escalateReason, chosenTeam);
    if (!result.ok) {
      setActionFeedback({
        kind: "error",
        text: result.error ?? "Escalation reason and responsible team are required.",
      });
      return;
    }
    setEscalateReason("");
    setCustomEscalateTeam("");
    setActionFeedback({
      kind: "success",
      text: "Inquiry escalated and recorded in the Audit Trail. Response approval remains blocked pending investigation.",
    });
  }

  function handleReleaseSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = onAuthorizeRelease(inquiry.id, releaseComments);
    if (!result.ok) {
      setActionFeedback({
        kind: "error",
        text: result.error ?? "Unable to record controlled release.",
      });
      return;
    }
    setReleaseComments("");
    setActionFeedback({
      kind: "success",
      text: "Simulated controlled release authorization recorded and inquiry closed as Resolved.",
    });
  }

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white px-5 py-4 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onBackToQueue}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to Review Queue
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-blue-700 tabular-nums">
              {inquiry.id}
            </span>
            <StatusBadge status={inquiry.status} />
            <PriorityBadge priority={inquiry.priority} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-[11px] font-semibold ring-1 ring-inset ${
              activeUser.canApproveResponse
                ? "bg-teal-50 text-teal-800 ring-teal-200"
                : "bg-amber-50 text-amber-800 ring-amber-200"
            }`}
          >
            {activeUser.canApproveResponse ? (
              <ShieldCheckIcon className="h-3.5 w-3.5" />
            ) : (
              <LockIcon className="h-3.5 w-3.5" />
            )}
            {activeUser.roleTitle} (Simulated)
          </span>
        </div>
      </div>

      {/* Inline Action Feedback */}
      {actionFeedback && (
        <div
          role={actionFeedback.kind === "error" ? "alert" : "status"}
          aria-live="polite"
          className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-xs font-medium ${
            actionFeedback.kind === "error"
              ? "border-rose-200 bg-rose-50 text-rose-900"
              : "border-emerald-200 bg-emerald-50 text-emerald-900"
          }`}
        >
          {actionFeedback.kind === "error" ? (
            <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          ) : (
            <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" />
          )}
          <span>{actionFeedback.text}</span>
        </div>
      )}

      {/* SECTION A: ORIGINAL INQUIRY */}
      <section
        aria-labelledby="review-original-inquiry-heading"
        className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h2
            id="review-original-inquiry-heading"
            className="text-xs font-semibold uppercase tracking-wider text-slate-500"
          >
            A. Original HCP Inquiry
          </h2>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs text-slate-500">
              Received {inquiry.receivedAt} via {inquiry.channel}
            </span>
            {inquiry.hcpId && onOpenHCPProfile && (
              <button
                type="button"
                onClick={() => {
                  if (inquiry.hcpId) {
                    onOpenHCPProfile(inquiry.hcpId);
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/80 px-2.5 py-1 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
              >
                <UsersIcon className="h-3.5 w-3.5" />
                View HCP 360° Profile
              </button>
            )}
          </div>
        </div>

        <dl className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-[11px] font-medium text-slate-500">
              Healthcare Professional
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {inquiry.hcpId && onOpenHCPProfile ? (
                <button
                  type="button"
                  onClick={() => {
                    if (inquiry.hcpId) {
                      onOpenHCPProfile(inquiry.hcpId);
                    }
                  }}
                  className="text-left font-semibold text-blue-700 underline-offset-2 hover:underline"
                >
                  {inquiry.hcpName}
                </button>
              ) : (
                inquiry.hcpName
              )}
            </dd>
            <dd className="text-xs text-slate-600">{inquiry.specialty}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-slate-500">
              Product &amp; Country
            </dt>
            <dd className="mt-0.5 text-sm font-semibold text-slate-900">
              {inquiry.productName}
            </dd>
            <dd className="text-xs text-slate-600">{inquiry.country}</dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-slate-500">
              Topic &amp; HCP Reference
            </dt>
            <dd className="mt-0.5 text-sm font-medium text-slate-800">
              {inquiry.topic}
            </dd>
            <dd className="font-mono text-xs text-slate-500">
              {inquiry.hcpId ?? "Pending HCP 360 link"}
            </dd>
          </div>
          <div>
            <dt className="text-[11px] font-medium text-slate-500">
              Assigned Reviewer / Role
            </dt>
            <dd className="mt-0.5 text-xs font-semibold leading-snug text-slate-900">
              {assignedReviewer}
            </dd>
          </div>
        </dl>

        <div className="mt-4">
          <h3 className="text-xs font-semibold text-slate-700">
            Original Submitted Question
          </h3>
          <div className="mt-1.5 rounded-xl border border-slate-200 bg-white p-4 text-sm leading-relaxed text-slate-800 shadow-2xs">
            {inquiry.questionSummary}
          </div>
        </div>
      </section>

      {/* SECTION B: AI ASSESSMENT */}
      <section
        aria-labelledby="review-ai-assessment-heading"
        className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <SparklesIcon className="h-4 w-4 text-indigo-700" />
            <h2
              id="review-ai-assessment-heading"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              B. Simulated AI Assessment &amp; Routing
            </h2>
          </div>
          <span className="inline-flex items-center rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 ring-1 ring-inset ring-indigo-200/80">
            Deterministic Simulation · Human Owns Final Decision
          </span>
        </div>

        {!ai ? (
          <p className="mt-4 text-xs text-slate-600">
            Automated AI assessment has not been executed for this inquiry yet.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Classification & Confidence */}
            <div className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800">
                  Classification &amp; Confidence
                </h3>
                <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                  {ai.classification.confidence}% confidence
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-2">
                <ClassificationCategoryBadge
                  category={ai.classification.category}
                />
                <PriorityBadge priority={ai.classification.priority} />
                {ai.classification.safetySignalDetected && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
                    <AlertTriangleIcon className="h-3 w-3" />
                    Safety Flag Detected
                  </span>
                )}
              </div>

              <div
                role="progressbar"
                aria-label="AI classification confidence"
                aria-valuenow={ai.classification.confidence}
                aria-valuemin={0}
                aria-valuemax={100}
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-200"
              >
                <div
                  className={`h-full rounded-full ${
                    ai.classification.confidence >= 85
                      ? "bg-emerald-600"
                      : ai.classification.confidence >= 75
                        ? "bg-amber-500"
                        : "bg-rose-500"
                  }`}
                  style={{ width: `${ai.classification.confidence}%` }}
                />
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-700">
                {ai.classification.explanation}
              </p>

              {ai.classification.matchedSignals.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-medium text-slate-500">
                    Signals:
                  </span>
                  {ai.classification.matchedSignals.map((sig) => (
                    <span
                      key={sig}
                      className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-700 ring-1 ring-inset ring-slate-200"
                    >
                      {sig}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Routing Decision & Safety / Content Gaps */}
            <div
              className={`rounded-xl border p-4 ${
                ai.routing.outcome === "Escalated"
                  ? "border-rose-200 bg-rose-50/45"
                  : ai.routing.outcome === "Pending Medical Review"
                    ? "border-amber-200 bg-amber-50/45"
                    : "border-indigo-200 bg-indigo-50/35"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-semibold text-slate-800">
                  AI Routing Decision &amp; Risk Flags
                </h3>
                <StatusBadge status={ai.routing.outcome} />
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-700">
                {ai.routing.reason}
              </p>

              {/* Safety Flag or Content Gap Alerts */}
              {(ai.classification.safetySignalDetected ||
                ai.contentValidation.status !== "Validated") && (
                <div className="mt-3 space-y-2 rounded-lg border border-rose-200/80 bg-white/90 p-3">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                    <AlertTriangleIcon className="h-3.5 w-3.5 shrink-0" />
                    Safety Flags / Identified Content Gaps
                  </div>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-slate-700">
                    {ai.classification.safetySignalDetected && (
                      <li>
                        Potential safety / pharmacovigilance signal detected —
                        automated drafting halted and mandatory safety review
                        required.
                      </li>
                    )}
                    {ai.contentValidation.status ===
                      "No Valid Approved Content" && (
                      <li>
                        Content gap: No current, valid {inquiry.country}-approved{" "}
                        {inquiry.productName} reference covers this question.
                      </li>
                    )}
                    {ai.contentValidation.status ===
                      "Partial / Scope Review Required" && (
                      <li>
                        Scope limitation gap: Retrieved documents do not cover
                        the full combined clinical scenario and require Medical
                        Affairs specialist judgment.
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      {/* SECTION C: APPROVED EVIDENCE */}
      <section
        aria-labelledby="review-evidence-heading"
        className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <BookOpenIcon className="h-4 w-4 text-slate-600" />
            <h2
              id="review-evidence-heading"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              C. Approved Evidence &amp; Excluded Candidates
            </h2>
          </div>
          {ai && (
            <ContentValidationBadge status={ai.contentValidation.status} />
          )}
        </div>

        {!ai ? (
          <p className="mt-4 text-xs text-slate-600">
            No content retrieval records available yet.
          </p>
        ) : (
          <div className="mt-4 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50/80 px-3.5 py-2.5 text-xs">
              <p className="text-slate-700">{ai.contentValidation.summary}</p>
              <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                {ai.contentValidation.validDocuments.length} valid &middot;{" "}
                {ai.contentValidation.rejectedDocuments.length} excluded &middot;
                Ref date {ai.contentValidation.referenceDate}
              </span>
            </div>

            {/* Valid Approved Evidence */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                Valid Approved Evidence (
                {ai.contentValidation.validDocuments.length})
              </h3>
              {ai.contentValidation.validDocuments.length > 0 ? (
                <div className="space-y-3">
                  {ai.contentValidation.validDocuments.map((ev) => (
                    <EvidenceDocumentCard key={ev.document.id} evaluation={ev} />
                  ))}
                </div>
              ) : (
                <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 text-xs leading-relaxed text-rose-900">
                  No valid, current, {inquiry.country}-approved{" "}
                  {inquiry.productName} documents passed all compliance
                  validation checks for this inquiry.
                </div>
              )}
            </div>

            {/* Rejected / Expired / Unapproved / Country-Inapplicable */}
            {ai.contentValidation.rejectedDocuments.length > 0 && (
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-rose-800">
                  Rejected, Expired, Unapproved or Country-Inapplicable
                  Documents ({ai.contentValidation.rejectedDocuments.length})
                </h3>
                <div className="space-y-3">
                  {ai.contentValidation.rejectedDocuments.map((ev) => (
                    <EvidenceDocumentCard key={ev.document.id} evaluation={ev} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION D: SUGGESTED RESPONSE & SIDE-BY-SIDE SOURCES */}
      <section
        aria-labelledby="review-suggested-response-heading"
        className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <EditPencilIcon className="h-4 w-4 text-blue-700" />
            <h2
              id="review-suggested-response-heading"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              D. Suggested Response &amp; Source Traceability
            </h2>
          </div>
          {inquiry.suggestedDraft ? (
            <DraftGovernanceBadge status={inquiry.suggestedDraft.draftStatus} />
          ) : (
            <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
              <SlashCircleIcon className="h-3.5 w-3.5" />
              No AI Draft Generated
            </span>
          )}
        </div>

        {inquiry.suggestedDraft ? (
          <div className="mt-4 space-y-4">
            {/* Prominent AI Draft / Approval Status Banner */}
            <div
              className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
                inquiry.suggestedDraft.draftStatus === "AI Draft – Unapproved"
                  ? "border-indigo-200 bg-indigo-50/60 text-indigo-950"
                  : inquiry.suggestedDraft.draftStatus ===
                      "Approved – Ready for Release"
                    ? "border-teal-200 bg-teal-50/70 text-teal-950"
                    : inquiry.suggestedDraft.draftStatus === "Rejected"
                      ? "border-orange-200 bg-orange-50/70 text-orange-950"
                      : "border-emerald-200 bg-emerald-50/70 text-emerald-950"
              }`}
            >
              <span className="font-medium">
                {inquiry.suggestedDraft.draftStatus === "AI Draft – Unapproved"
                  ? "AI-Generated Draft (Unapproved): Must be verified and approved by an authorized Medical Affairs Reviewer. Never sent automatically."
                  : inquiry.suggestedDraft.draftStatus ===
                      "Approved – Ready for Release"
                    ? "Human-Approved Response (Ready for Separate Controlled Release): Locked against silent changes. Not sent automatically."
                    : inquiry.suggestedDraft.draftStatus === "Rejected"
                      ? "Draft Rejected / Blocked: This draft cannot be treated as approved or released."
                      : "Simulated Released Response (Closed Historical Record)."}
              </span>
              {inquiry.suggestedDraft.editCount > 0 && (
                <span className="font-mono text-[11px] font-semibold">
                  Revision #{inquiry.suggestedDraft.editCount}
                  {inquiry.suggestedDraft.lastEditedAt
                    ? ` · Edited ${inquiry.suggestedDraft.lastEditedAt}`
                    : ""}
                </span>
              )}
            </div>

            {/* Side-by-side Draft Editor & Visible Source References */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
              <div className="space-y-3 xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label
                    htmlFor="suggested-response-editor"
                    className="text-xs font-semibold text-slate-800"
                  >
                    {canEditThisDraft
                      ? "Editable Response Draft (Medical Affairs Reviewer)"
                      : "Response Draft (Read-Only)"}
                  </label>
                  {hasUnsavedDraftChanges && canEditThisDraft && (
                    <span className="rounded bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                      Unsaved edits
                    </span>
                  )}
                </div>

                {canEditThisDraft ? (
                  <>
                    <textarea
                      id="suggested-response-editor"
                      rows={13}
                      value={draftText}
                      onChange={(e) => {
                        setDraftText(e.target.value);
                        if (actionFeedback) setActionFeedback(null);
                      }}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3.5 font-sans text-sm leading-relaxed text-slate-800 shadow-2xs focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          disabled={!hasUnsavedDraftChanges}
                          onClick={handleSaveEditClick}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold shadow-2xs transition-colors ${
                            hasUnsavedDraftChanges
                              ? "bg-blue-700 text-white hover:bg-blue-800"
                              : "cursor-not-allowed bg-slate-100 text-slate-400"
                          }`}
                        >
                          <EditPencilIcon className="h-3.5 w-3.5" />
                          Save Draft Edit
                        </button>
                        {draftText !==
                          inquiry.suggestedDraft.aiGeneratedText && (
                          <button
                            type="button"
                            onClick={handleResetToAiDraft}
                            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Reset to Original AI Draft
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500">
                        Every saved edit is recorded in the Audit Trail.
                      </span>
                    </div>
                  </>
                ) : (
                  <div className="whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-sm leading-relaxed text-slate-800">
                    {inquiry.suggestedDraft.currentText}
                  </div>
                )}

                {!activeUser.canEditDraft &&
                  inquiry.status === "AI Draft Ready" && (
                    <p className="flex items-center gap-1.5 text-xs text-amber-800">
                      <LockIcon className="h-3.5 w-3.5 shrink-0" />
                      Draft editing is restricted to authorized Medical Affairs
                      Reviewers. Current role: {activeUser.roleTitle}.
                    </p>
                  )}
              </div>

              {/* Pinned Source References alongside the Draft */}
              <div className="space-y-3 xl:col-span-5">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                  Cited Approved Source References (
                  {inquiry.suggestedDraft.citations.length})
                </h3>
                <div className="space-y-3">
                  {inquiry.suggestedDraft.citations.map((citation) => (
                    <div
                      key={citation.documentId}
                      className="rounded-xl border border-emerald-200/80 bg-emerald-50/30 p-3.5"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-bold text-emerald-900">
                          {citation.documentId}
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 ring-1 ring-inset ring-emerald-200">
                          {citation.version}
                        </span>
                        <DocumentApprovalBadge
                          status={citation.approvalStatus}
                        />
                      </div>
                      <p className="mt-1 text-xs font-semibold text-slate-900">
                        {citation.title}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-600">
                        Countries: {citation.applicableCountries.join(", ")}{" "}
                        &middot; Valid {citation.effectiveDate} &rarr;{" "}
                        {citation.expiryDate}
                      </p>
                      <blockquote className="mt-2 rounded-lg border border-emerald-200/70 bg-white px-2.5 py-2 text-[11px] leading-relaxed text-slate-700">
                        {citation.sourcePassage}
                      </blockquote>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Refusal / No Misleading Draft Notice */
          <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50/50 p-4">
            <div className="flex items-start gap-3">
              <AlertTriangleIcon className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" />
              <div className="space-y-1.5 text-xs leading-relaxed text-slate-800">
                <h3 className="text-sm font-semibold text-rose-950">
                  Automated Draft Withheld — Sufficient Approved Evidence
                  Unavailable
                </h3>
                <p>
                  To prevent misleading or non-compliant medical responses,
                  MedConnect AI did not generate a suggested reply for this
                  inquiry.
                </p>
                <p className="font-medium text-rose-900">
                  Reason:{" "}
                  {ai?.routing.reason ??
                    "Automated validation has not confirmed sufficient approved content."}
                </p>
                <p className="text-slate-700">
                  Required Human Decision: Inspect the assessment and any
                  partial/rejected documents above, then{" "}
                  <span className="font-semibold">Reject</span> or{" "}
                  <span className="font-semibold">Escalate</span> to the
                  appropriate specialist team.
                </p>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* SECTION E: HUMAN REVIEWER DECISION CONTROLS */}
      <section
        aria-labelledby="review-decisions-heading"
        className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <ClipboardCheckIcon className="h-4 w-4 text-blue-700" />
            <h2
              id="review-decisions-heading"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              E. Medical Affairs Human Decision
            </h2>
          </div>
          <span className="text-[11px] font-medium text-slate-500">
            Human owns final approval · Never auto-sent
          </span>
        </div>

        {/* Recorded Decision Summary (if a decision has already been logged) */}
        {inquiry.reviewDecision && (
          <div
            className={`mt-4 rounded-xl border p-4 ${
              inquiry.reviewDecision.decision === "Approved"
                ? "border-teal-200 bg-teal-50/50"
                : inquiry.reviewDecision.decision === "Rejected"
                  ? "border-orange-200 bg-orange-50/50"
                  : "border-rose-200 bg-rose-50/50"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-900">
                Latest Recorded Human Decision: {inquiry.reviewDecision.decision}
              </p>
              <span className="font-mono text-[11px] text-slate-600">
                {inquiry.reviewDecision.reviewerRole} &middot;{" "}
                {inquiry.reviewDecision.decidedAt}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
              <span className="font-semibold">Reason / Comments: </span>
              {inquiry.reviewDecision.reasonOrComments}
            </p>
            {inquiry.reviewDecision.escalatedToTeam && (
              <p className="mt-1 text-xs text-slate-700">
                <span className="font-semibold">Escalated To: </span>
                {inquiry.reviewDecision.escalatedToTeam}
              </p>
            )}
            {inquiry.reviewDecision.releaseAuthorizedAt && (
              <p className="mt-1.5 border-t border-black/5 pt-1.5 text-xs text-emerald-900">
                <span className="font-semibold">
                  Controlled Release Authorized:{" "}
                </span>
                {inquiry.reviewDecision.releaseAuthorizedBy} at{" "}
                {inquiry.reviewDecision.releaseAuthorizedAt} —{" "}
                {inquiry.reviewDecision.releaseComments}
              </p>
            )}
          </div>
        )}

        {/* Role Restriction Notice for Unauthorized Roles */}
        {!activeUser.canApproveResponse && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/60 p-3.5 text-xs text-amber-950">
            <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold">
                Decision Controls Restricted for {activeUser.roleTitle}
              </p>
              <p className="mt-0.5 leading-relaxed text-amber-900">
                {activeUser.id === "intake-coordinator"
                  ? "Intake Coordinators can log inquiries and inspect review records, but cannot approve, reject, escalate, or release medical responses. Switch to Medical Affairs Reviewer in the header role switcher to demonstrate approval actions."
                  : activeUser.id === "field-commercial-user"
                    ? "Field / Commercial Users can submit inquiries, inspect records, and propose outreach in Engagement Coordination, but cannot edit, approve, reject, escalate, or release medical inquiry responses."
                    : "Compliance Auditors have read-only audit access to inspect inquiries, evidence, and audit logs, and cannot alter decisions."}
              </p>
            </div>
          </div>
        )}

        {/* Separate Controlled Release & Closure Panel (when Approved – Ready for Release) */}
        {isApprovedAwaitingRelease && (
          <form
            onSubmit={handleReleaseSubmit}
            className="mt-4 space-y-3 rounded-xl border border-teal-200 bg-teal-50/40 p-4"
          >
            <div className="flex items-start gap-2.5">
              <ShieldCheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
              <div className="text-xs leading-relaxed text-slate-800">
                <h3 className="text-sm font-semibold text-teal-950">
                  Separate Controlled Release &amp; Closure Step (Simulated)
                </h3>
                <p className="mt-0.5">
                  Human Medical Affairs approval is recorded, so this inquiry is
                  in <strong>Approved – Ready for Release</strong> — not{" "}
                  <strong>Resolved</strong>. No email or external communication
                  is sent automatically. Authorize simulated controlled release
                  below to record final release authorization and close the
                  case.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="release-comments"
                className="block text-xs font-medium text-slate-700"
              >
                Release Authorization Notes{" "}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <textarea
                id="release-comments"
                rows={2}
                disabled={!activeUser.canAuthorizeRelease}
                value={releaseComments}
                onChange={(e) => setReleaseComments(e.target.value)}
                placeholder="e.g., Confirmed approved scientific letter queued for controlled Medical Information dispatch..."
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <button
              type="submit"
              disabled={!activeUser.canAuthorizeRelease}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition-colors ${
                activeUser.canAuthorizeRelease
                  ? "bg-teal-700 text-white hover:bg-teal-800"
                  : "cursor-not-allowed bg-slate-200 text-slate-500"
              }`}
            >
              <CheckCircleIcon className="h-4 w-4" />
              Record Controlled Release &amp; Close (Simulated)
            </button>
          </form>
        )}

        {/* Open Review Decision Controls: Approve / Reject / Escalate */}
        {canTakeDecision && (
          <div className="mt-4 space-y-4">
            {/* Approval Eligibility Checklist */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">
                Approval Validation Gate (Required Before Approve)
              </p>
              <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {approvalEligibility.checklist.map((item) => (
                  <li
                    key={item.label}
                    className="flex items-start gap-2 text-xs"
                  >
                    {item.passed ? (
                      <CheckCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    ) : (
                      <SlashCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    )}
                    <div>
                      <p
                        className={`font-semibold ${
                          item.passed ? "text-slate-800" : "text-rose-900"
                        }`}
                      >
                        {item.label}
                      </p>
                      <p className="text-[11px] leading-snug text-slate-600">
                        {item.detail}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            {/* Decision Action Tabs */}
            <div
              role="tablist"
              aria-label="Reviewer decision actions"
              className="grid grid-cols-3 gap-2 rounded-xl bg-slate-100 p-1"
            >
              <button
                id="tab-approve"
                type="button"
                role="tab"
                aria-selected={activeTab === "approve"}
                aria-controls="panel-approve"
                onClick={() => {
                  setActiveTab("approve");
                  setActionFeedback(null);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "approve"
                    ? "bg-white text-teal-800 shadow-2xs ring-1 ring-inset ring-teal-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Approve
              </button>
              <button
                id="tab-reject"
                type="button"
                role="tab"
                aria-selected={activeTab === "reject"}
                aria-controls="panel-reject"
                onClick={() => {
                  setActiveTab("reject");
                  setActionFeedback(null);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "reject"
                    ? "bg-white text-orange-800 shadow-2xs ring-1 ring-inset ring-orange-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Reject
              </button>
              <button
                id="tab-escalate"
                type="button"
                role="tab"
                aria-selected={activeTab === "escalate"}
                aria-controls="panel-escalate"
                onClick={() => {
                  setActiveTab("escalate");
                  setActionFeedback(null);
                }}
                className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                  activeTab === "escalate"
                    ? "bg-white text-rose-800 shadow-2xs ring-1 ring-inset ring-rose-200"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                Escalate
              </button>
            </div>

            {/* APPROVE FORM */}
            {activeTab === "approve" && (
              <form
                id="panel-approve"
                role="tabpanel"
                aria-labelledby="tab-approve"
                onSubmit={handleApproveSubmit}
                className="space-y-3 rounded-xl border border-teal-200/80 bg-teal-50/25 p-4"
              >
                {!approvalEligibility.eligible && (
                  <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-xs text-rose-900">
                    <p className="font-semibold">
                      Approve is unavailable for this inquiry:
                    </p>
                    <ul className="mt-1 list-disc space-y-0.5 pl-4">
                      {approvalEligibility.blockingReasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="approve-comments"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Reviewer Comments{" "}
                    <span className="font-normal text-slate-400">
                      (optional)
                    </span>
                  </label>
                  <textarea
                    id="approve-comments"
                    rows={3}
                    disabled={!approvalEligibility.eligible}
                    value={approveComments}
                    onChange={(e) => setApproveComments(e.target.value)}
                    placeholder="Record verification notes (e.g., confirmed country-approved SmPC alignment and balanced clinical phrasing)..."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/15 disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                {hasUnsavedDraftChanges && approvalEligibility.eligible && (
                  <p className="text-[11px] font-medium text-amber-800">
                    Note: Your unsaved draft edits will be recorded as a
                    separate &ldquo;Draft edited&rdquo; audit entry immediately
                    prior to approval.
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={!approvalEligibility.eligible}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition-colors ${
                      approvalEligibility.eligible
                        ? "bg-teal-700 text-white hover:bg-teal-800"
                        : "cursor-not-allowed bg-slate-200 text-slate-500"
                    }`}
                  >
                    <CheckCircleIcon className="h-4 w-4" />
                    Approve Draft (Ready for Release)
                  </button>
                  <span className="text-[11px] text-slate-500">
                    Moves to &ldquo;Approved – Ready for Release&rdquo; · Never
                    auto-sent
                  </span>
                </div>
              </form>
            )}

            {/* REJECT FORM */}
            {activeTab === "reject" && (
              <form
                id="panel-reject"
                role="tabpanel"
                aria-labelledby="tab-reject"
                onSubmit={handleRejectSubmit}
                className="space-y-3 rounded-xl border border-orange-200/80 bg-orange-50/25 p-4"
              >
                <div>
                  <label
                    htmlFor="reject-reason"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Rejection Reason <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="reject-reason"
                    rows={3}
                    disabled={!activeUser.canRejectDraft}
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Specify why the draft or response pathway is rejected and what follow-up is needed..."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-orange-600 focus:outline-none focus:ring-2 focus:ring-orange-600/15 disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={!activeUser.canRejectDraft}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition-colors ${
                      activeUser.canRejectDraft
                        ? "bg-orange-700 text-white hover:bg-orange-800"
                        : "cursor-not-allowed bg-slate-200 text-slate-500"
                    }`}
                  >
                    <SlashCircleIcon className="h-4 w-4" />
                    Reject Draft
                  </button>
                  <span className="text-[11px] text-slate-500">
                    Marks draft rejected · Keeps inquiry open for follow-up
                  </span>
                </div>
              </form>
            )}

            {/* ESCALATE FORM */}
            {activeTab === "escalate" && (
              <form
                id="panel-escalate"
                role="tabpanel"
                aria-labelledby="tab-escalate"
                onSubmit={handleEscalateSubmit}
                className="space-y-3 rounded-xl border border-rose-200/80 bg-rose-50/25 p-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="escalate-team"
                      className="block text-xs font-medium text-slate-700"
                    >
                      Responsible Team or Role{" "}
                      <span className="text-rose-600">*</span>
                    </label>
                    <select
                      id="escalate-team"
                      disabled={!activeUser.canEscalateInquiry}
                      value={escalateTeam}
                      onChange={(e) => setEscalateTeam(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15 disabled:bg-slate-100 disabled:text-slate-500"
                    >
                      {ESCALATION_TARGET_ROLES.map((role) => (
                        <option key={role} value={role}>
                          {role}
                        </option>
                      ))}
                      <option value="custom">Specify custom team / role...</option>
                    </select>
                  </div>

                  {escalateTeam === "custom" && (
                    <div>
                      <label
                        htmlFor="custom-escalate-team"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Custom Team / Role{" "}
                        <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="custom-escalate-team"
                        type="text"
                        disabled={!activeUser.canEscalateInquiry}
                        value={customEscalateTeam}
                        onChange={(e) => setCustomEscalateTeam(e.target.value)}
                        placeholder="e.g., EU Cardiology Safety Committee"
                        className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15 disabled:bg-slate-100 disabled:text-slate-500"
                      />
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="escalate-reason"
                    className="block text-xs font-medium text-slate-700"
                  >
                    Escalation Reason <span className="text-rose-600">*</span>
                  </label>
                  <textarea
                    id="escalate-reason"
                    rows={3}
                    disabled={!activeUser.canEscalateInquiry}
                    value={escalateReason}
                    onChange={(e) => setEscalateReason(e.target.value)}
                    placeholder="Explain the safety concern, approved-content gap, or specialist investigation required..."
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-600/15 disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="submit"
                    disabled={!activeUser.canEscalateInquiry}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold shadow-xs transition-colors ${
                      activeUser.canEscalateInquiry
                        ? "bg-rose-700 text-white hover:bg-rose-800"
                        : "cursor-not-allowed bg-slate-200 text-slate-500"
                    }`}
                  >
                    <AlertTriangleIcon className="h-4 w-4" />
                    Escalate Inquiry
                  </button>
                  <span className="text-[11px] text-slate-500">
                    Sets status to Escalated · Blocks response approval
                  </span>
                </div>
              </form>
            )}
          </div>
        )}
      </section>

      {/* SECTION F: SYNCHRONIZED WORKFLOW TIMELINE, NEXT ACTION & CASE AUDIT LOG */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Next Action + Workflow Progress */}
        <section
          aria-labelledby="review-workflow-heading"
          className="space-y-4 rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2
              id="review-workflow-heading"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Synchronized Workflow &amp; Next Action
            </h2>
            <StatusBadge status={inquiry.status} />
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800">
              <ArrowRightCircleIcon className="h-4 w-4 text-blue-700" />
              Next Action
            </div>
            <p className="mt-1.5 text-xs font-medium leading-relaxed text-slate-900">
              {workflow.nextAction.summary}
            </p>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600">
              <span className="inline-flex items-center gap-1">
                <UserCheckIcon className="h-3.5 w-3.5 text-slate-400" />
                <strong>Responsible:</strong> {workflow.nextAction.responsible}
              </span>
            </div>
            <p className="mt-1 text-[11px] text-slate-600">
              <strong>Proceeding condition:</strong>{" "}
              {workflow.nextAction.proceedingCondition}
            </p>
          </div>

          <ol className="space-y-3" aria-label="Case workflow timeline">
            {workflow.stages.map((stage, idx) => (
              <li
                key={stage.id}
                className="rounded-lg border border-slate-200/70 bg-white p-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900">
                    {idx + 1}. {stage.label}
                  </span>
                  <WorkflowStageStatusBadge status={stage.status} />
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <WorkflowActorBadge actor={stage.actor} />
                  {stage.timestamp && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
                      <ClockIcon className="h-3 w-3" />
                      {stage.timestamp}
                    </span>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  {stage.explanation}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Append-Only Case Audit History */}
        <section
          aria-labelledby="review-case-audit-heading"
          className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <HistoryIcon className="h-4 w-4 text-slate-600" />
              <h2
                id="review-case-audit-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Case Audit History ({caseAuditEntries.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenFullAuditTrail(inquiry.id)}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800 hover:underline"
            >
              View in Audit Trail &rarr;
            </button>
          </div>

          <p className="mt-2.5 text-[11px] text-slate-500">
            Append-only prototype/session log for {inquiry.id}. Prior events and
            reviewer decisions are never overwritten during the session.
          </p>

          <ol className="mt-3 space-y-2.5">
            {[...caseAuditEntries].reverse().map((entry) => (
              <li
                key={entry.id}
                className="rounded-lg border border-slate-200/80 bg-slate-50/50 p-3 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] font-semibold text-slate-500">
                      #{entry.sequence}
                    </span>
                    <AuditEventBadge event={entry.event} />
                    <AuditActorTypeBadge actorType={entry.actorType} />
                  </div>
                  <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                    {entry.timestamp}
                  </span>
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-slate-700">
                  Actor: {entry.actor}
                </p>
                {(entry.previousStatus || entry.newStatus) && (
                  <p className="mt-1 text-[11px] text-slate-600">
                    Status:{" "}
                    <span className="font-medium">
                      {entry.previousStatus ?? "—"}
                    </span>{" "}
                    &rarr;{" "}
                    <span className="font-semibold text-slate-900">
                      {entry.newStatus ?? "—"}
                    </span>
                  </p>
                )}
                <p className="mt-1 leading-relaxed text-slate-600">
                  {entry.details}
                </p>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  );
}
