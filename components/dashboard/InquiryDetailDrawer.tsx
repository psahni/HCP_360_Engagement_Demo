"use client";

import { useEffect, useRef } from "react";
import {
  AlertTriangleIcon,
  ArrowRightCircleIcon,
  CheckCircleIcon,
  ClipboardCheckIcon,
  ClockIcon,
  CloseIcon,
  HistoryIcon,
  ShieldCheckIcon,
  SlashCircleIcon,
  UserCheckIcon,
  UsersIcon,
} from "@/components/icons";
import type { ActiveProcessingState } from "@/components/dashboard/DashboardClient";
import { InquiryAIProcessingSection } from "@/components/dashboard/InquiryAIProcessingSection";
import {
  DraftGovernanceBadge,
  PriorityBadge,
  ProcessingStatusBadge,
  StatusBadge,
  WorkflowActorBadge,
  WorkflowStageStatusBadge,
} from "@/components/dashboard/StatusBadges";
import { getInquiryWorkflowDetails } from "@/data/mock-inquiries";
import { buildProcessingWorkflowPreview } from "@/lib/inquiry-processor";
import {
  getAssignedReviewer,
  isInquiryInReviewQueue,
} from "@/lib/review-workflow";
import type {
  MedicalInquiry,
  WorkflowStage,
  WorkflowStageStatus,
} from "@/types/inquiry";

interface InquiryDetailDrawerProps {
  inquiry: MedicalInquiry | null;
  processingState?: ActiveProcessingState;
  canReprocessInquiry: boolean;
  currentUserRole: string;
  auditCount: number;
  onClose: () => void;
  onReprocessInquiry: (inquiryId: string) => void;
  onOpenInReviewQueue: (inquiry: MedicalInquiry) => void;
  onOpenAuditTrail: (inquiryId: string) => void;
  onOpenHCPProfile?: (hcpId: string) => void;
}

function StageMarker({
  status,
  stepNumber,
}: {
  status: WorkflowStageStatus;
  stepNumber: number;
}) {
  if (status === "Completed") {
    return (
      <span
        aria-hidden="true"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-inset ring-emerald-200"
      >
        <CheckCircleIcon className="h-3.5 w-3.5" />
      </span>
    );
  }

  if (status === "In Progress") {
    return (
      <span
        aria-hidden="true"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-300"
      >
        <ClockIcon className="h-3.5 w-3.5" />
      </span>
    );
  }

  if (status === "Pending") {
    return (
      <span
        aria-hidden="true"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200"
      >
        <ClockIcon className="h-3.5 w-3.5" />
      </span>
    );
  }

  if (status === "Blocked") {
    return (
      <span
        aria-hidden="true"
        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200"
      >
        <SlashCircleIcon className="h-3.5 w-3.5" />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-500 ring-1 ring-inset ring-slate-200 tabular-nums"
    >
      {stepNumber}
    </span>
  );
}

function getConnectorColor(status: WorkflowStageStatus): string {
  if (status === "Completed") return "bg-emerald-200";
  if (status === "Blocked") return "bg-rose-200";
  if (status === "In Progress") return "bg-blue-200";
  return "bg-slate-200";
}

function WorkflowTimelineItem({
  stage,
  index,
  isLast,
}: {
  stage: WorkflowStage;
  index: number;
  isLast: boolean;
}) {
  const isMuted = stage.status === "Not Started";

  return (
    <li className="relative flex gap-3.5">
      {/* Timeline rail & status node */}
      <div className="flex flex-col items-center">
        <StageMarker status={stage.status} stepNumber={index + 1} />
        {!isLast && (
          <div
            aria-hidden="true"
            className={`my-1 w-0.5 flex-1 ${getConnectorColor(stage.status)}`}
          />
        )}
      </div>

      {/* Stage content */}
      <div className={`min-w-0 flex-1 ${isLast ? "pb-1" : "pb-5"}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4
            className={`text-sm font-semibold ${
              isMuted ? "text-slate-500" : "text-slate-900"
            }`}
          >
            {index + 1}. {stage.label}
          </h4>
          <WorkflowStageStatusBadge status={stage.status} />
        </div>

        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <WorkflowActorBadge actor={stage.actor} />
          {stage.timestamp && (
            <span className="text-[11px] font-medium text-slate-500 tabular-nums">
              {stage.timestamp}
            </span>
          )}
        </div>

        <p
          className={`mt-1.5 text-xs leading-relaxed ${
            isMuted ? "text-slate-500" : "text-slate-600"
          }`}
        >
          {stage.explanation}
        </p>
      </div>
    </li>
  );
}

export function InquiryDetailDrawer({
  inquiry,
  processingState,
  canReprocessInquiry,
  currentUserRole,
  auditCount,
  onClose,
  onReprocessInquiry,
  onOpenInReviewQueue,
  onOpenAuditTrail,
  onOpenHCPProfile,
}: InquiryDetailDrawerProps) {
  const scrollBodyRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const currentInquiryId = inquiry?.id ?? null;

  useEffect(() => {
    if (!currentInquiryId) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [currentInquiryId, onClose]);

  useEffect(() => {
    if (currentInquiryId) {
      if (scrollBodyRef.current) {
        scrollBodyRef.current.scrollTop = 0;
      }
      closeButtonRef.current?.focus();
    }
  }, [currentInquiryId]);

  if (!inquiry) return null;

  const isProcessing = Boolean(processingState);
  const workflow =
    isProcessing && processingState
      ? buildProcessingWorkflowPreview(inquiry, processingState.mode)
      : getInquiryWorkflowDetails(inquiry);
  const completedStagesCount = workflow.stages.filter(
    (stage) => stage.status === "Completed"
  ).length;
  const hasBlockedStage = workflow.stages.some(
    (stage) => stage.status === "Blocked"
  );
  const showEscalationOrReviewContext =
    !isProcessing &&
    (inquiry.status === "Escalated" ||
      inquiry.status === "Pending Medical Review" ||
      inquiry.status === "Draft Rejected") &&
    Boolean(workflow.escalationContext);
  const isEscalated = !isProcessing && inquiry.status === "Escalated";
  const isResolved = inquiry.status === "Resolved";
  const isApprovedReady = inquiry.status === "Approved – Ready for Release";
  const isRejected = inquiry.status === "Draft Rejected";
  const inReviewQueue = isInquiryInReviewQueue(inquiry);
  const assignedReviewer = getAssignedReviewer(inquiry);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="inquiry-detail-title"
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-slate-900/35 backdrop-blur-[1px]"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                {inquiry.id}
              </span>
              {isProcessing ? (
                <ProcessingStatusBadge
                  label={
                    processingState?.mode === "reprocess"
                      ? "Re-processing..."
                      : "Processing..."
                  }
                />
              ) : (
                <StatusBadge status={inquiry.status} />
              )}
              <PriorityBadge priority={inquiry.priority} />
            </div>
            <h2
              id="inquiry-detail-title"
              className="mt-2 text-base font-semibold text-slate-900"
            >
              {inquiry.topic}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Received {inquiry.receivedAt} via {inquiry.channel}
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close inquiry details"
            className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div
          ref={scrollBodyRef}
          className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-6"
        >
          {/* HCP & Inquiry Metadata */}
          <section aria-labelledby="hcp-metadata-heading">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3
                id="hcp-metadata-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                HCP &amp; Inquiry Metadata
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {inReviewQueue && !isProcessing && (
                  <button
                    type="button"
                    onClick={() => onOpenInReviewQueue(inquiry)}
                    className="inline-flex items-center gap-1.5 rounded-md bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-blue-800"
                  >
                    <ClipboardCheckIcon className="h-3.5 w-3.5" />
                    Open in Review Workspace
                  </button>
                )}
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
            <dl className="mt-3 grid grid-cols-1 gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-4 sm:grid-cols-2">
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  HCP Name
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {inquiry.hcpId && onOpenHCPProfile ? (
                    <button
                      type="button"
                      onClick={() => {
                        if (inquiry.hcpId) {
                          onOpenHCPProfile(inquiry.hcpId);
                        }
                      }}
                      className="text-left font-medium text-blue-700 underline-offset-2 hover:underline"
                    >
                      {inquiry.hcpName}
                    </button>
                  ) : (
                    inquiry.hcpName
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Specialty
                </dt>
                <dd className="mt-0.5 text-sm text-slate-800">
                  {inquiry.specialty}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Country
                </dt>
                <dd className="mt-0.5 text-sm text-slate-800">
                  {inquiry.country}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Product
                </dt>
                <dd className="mt-0.5 text-sm font-medium text-slate-900">
                  {inquiry.productName}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Submission Channel
                </dt>
                <dd className="mt-0.5 text-sm text-slate-800">
                  {inquiry.channel}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  HCP Reference ID
                </dt>
                <dd className="mt-0.5 font-mono text-xs text-slate-700">
                  {inquiry.hcpId ?? "Pending HCP 360 link"}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[11px] font-medium text-slate-500">
                  Assigned Reviewer / Responsible Role
                </dt>
                <dd className="mt-0.5 text-xs font-semibold text-slate-800">
                  {assignedReviewer}
                </dd>
              </div>
            </dl>
          </section>

          {/* Submitted Question */}
          <section aria-labelledby="submitted-inquiry-heading">
            <h3
              id="submitted-inquiry-heading"
              className="text-xs font-semibold uppercase tracking-wider text-slate-500"
            >
              Submitted Medical Inquiry
            </h3>
            <div className="mt-2.5 rounded-xl border border-slate-200/90 bg-white p-4 text-sm leading-relaxed text-slate-700 shadow-2xs">
              {inquiry.questionSummary}
            </div>
          </section>

          {/* Simulated AI Classification, Content Retrieval & Routing */}
          <InquiryAIProcessingSection
            inquiry={inquiry}
            isProcessing={isProcessing}
            processingMode={processingState?.mode}
            processingStepIndex={processingState?.stepIndex ?? 0}
            canReprocessInquiry={canReprocessInquiry}
            currentUserRole={currentUserRole}
            onReprocessInquiry={onReprocessInquiry}
          />

          {/* Human Review Decision & Suggested Draft Summary (Milestone 3 sync) */}
          {!isProcessing && (inquiry.reviewDecision || inquiry.suggestedDraft) && (
            <section
              aria-labelledby="drawer-human-review-heading"
              className={`rounded-xl border p-4 shadow-2xs ${
                isApprovedReady
                  ? "border-teal-200 bg-teal-50/45"
                  : isRejected
                    ? "border-orange-200 bg-orange-50/45"
                    : isEscalated && inquiry.reviewDecision
                      ? "border-rose-200 bg-rose-50/45"
                      : "border-slate-200/90 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3
                  id="drawer-human-review-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Human Review &amp; Draft Status
                </h3>
                {inquiry.suggestedDraft && (
                  <DraftGovernanceBadge
                    status={inquiry.suggestedDraft.draftStatus}
                  />
                )}
              </div>

              {inquiry.reviewDecision ? (
                <div className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                  <p className="font-semibold text-slate-900">
                    Decision: {inquiry.reviewDecision.decision} by{" "}
                    {inquiry.reviewDecision.reviewerRole} (
                    {inquiry.reviewDecision.decidedAt})
                  </p>
                  <p className="leading-relaxed">
                    <span className="font-semibold">Comments / Reason: </span>
                    {inquiry.reviewDecision.reasonOrComments}
                  </p>
                  {inquiry.reviewDecision.escalatedToTeam && (
                    <p>
                      <span className="font-semibold">Escalated To: </span>
                      {inquiry.reviewDecision.escalatedToTeam}
                    </p>
                  )}
                  {inquiry.reviewDecision.releaseAuthorizedAt && (
                    <p className="text-emerald-900">
                      <span className="font-semibold">
                        Controlled Release Authorized:{" "}
                      </span>
                      {inquiry.reviewDecision.releaseAuthorizedAt} (Simulated)
                    </p>
                  )}
                </div>
              ) : (
                <p className="mt-2 text-xs leading-relaxed text-slate-600">
                  AI-generated draft is ready for Medical Affairs verification
                  and editing in the Review Queue. No human approval has been
                  recorded yet.
                </p>
              )}
            </section>
          )}

          {/* Escalation / Review Context (Escalated, Pending Medical Review, or Draft Rejected) */}
          {showEscalationOrReviewContext && workflow.escalationContext && (
            <section
              aria-labelledby="escalation-context-heading"
              className={`rounded-xl border p-4 ${
                isEscalated
                  ? "border-rose-200 bg-rose-50/55"
                  : "border-amber-200 bg-amber-50/55"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  {isEscalated ? (
                    <AlertTriangleIcon className="h-4 w-4 shrink-0 text-rose-700" />
                  ) : (
                    <ClipboardCheckIcon className="h-4 w-4 shrink-0 text-amber-700" />
                  )}
                  <h3
                    id="escalation-context-heading"
                    className={`text-xs font-semibold uppercase tracking-wider ${
                      isEscalated ? "text-rose-900" : "text-amber-900"
                    }`}
                  >
                    {isEscalated
                      ? "Escalation Context"
                      : "Medical Review Context"}
                  </h3>
                </div>
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                    isEscalated
                      ? "bg-rose-100/80 text-rose-800 ring-rose-200"
                      : "bg-amber-100/80 text-amber-900 ring-amber-200"
                  }`}
                >
                  {isEscalated
                    ? "Escalated · Unresolved"
                    : "Human Review Required"}
                </span>
              </div>

              <dl className="mt-3 space-y-3">
                <div>
                  <dt className="text-[11px] font-semibold text-slate-700">
                    {isEscalated
                      ? "Reason for Escalation"
                      : "Reason for Medical Review"}
                  </dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-700">
                    {workflow.escalationContext.reason}
                  </dd>
                </div>

                <div>
                  <dt className="text-[11px] font-semibold text-slate-700">
                    Missing Information / Requires Investigation
                  </dt>
                  <dd className="mt-0.5 text-xs leading-relaxed text-slate-700">
                    {workflow.escalationContext.missingOrInvestigation}
                  </dd>
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-black/5 pt-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-[11px] font-semibold text-slate-700">
                      Responsible Team / Role
                    </dt>
                    <dd className="mt-0.5 text-xs font-medium text-slate-900">
                      {workflow.escalationContext.responsibleTeam}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[11px] font-semibold text-slate-700">
                      Next Required Action
                    </dt>
                    <dd className="mt-0.5 text-xs leading-relaxed text-slate-700">
                      {workflow.escalationContext.nextRequiredAction}
                    </dd>
                  </div>
                </div>
              </dl>
            </section>
          )}

          {/* Next Action */}
          <section
            aria-labelledby="next-action-heading"
            className={`rounded-xl border p-4 shadow-2xs ${
              isResolved
                ? "border-emerald-200/80 bg-emerald-50/40"
                : isEscalated
                  ? "border-rose-200/90 bg-white"
                  : "border-slate-200/90 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                {isResolved ? (
                  <CheckCircleIcon className="h-4 w-4 shrink-0 text-emerald-700" />
                ) : (
                  <ArrowRightCircleIcon
                    className={`h-4 w-4 shrink-0 ${
                      isEscalated ? "text-rose-700" : "text-blue-700"
                    }`}
                  />
                )}
                <h3
                  id="next-action-heading"
                  className="text-xs font-semibold uppercase tracking-wider text-slate-700"
                >
                  Next Action
                </h3>
              </div>
              <span
                className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ring-1 ring-inset ${
                  isProcessing
                    ? "bg-indigo-50 text-indigo-700 ring-indigo-200/80"
                    : isResolved
                      ? "bg-emerald-100/70 text-emerald-800 ring-emerald-200"
                      : isApprovedReady
                        ? "bg-teal-50 text-teal-800 ring-teal-200/80"
                        : isRejected
                          ? "bg-orange-50 text-orange-800 ring-orange-200/80"
                          : isEscalated
                            ? "bg-rose-50 text-rose-700 ring-rose-200/80"
                            : inquiry.status === "Pending Medical Review"
                              ? "bg-amber-50 text-amber-800 ring-amber-200/80"
                              : "bg-blue-50 text-blue-700 ring-blue-200/80"
                }`}
              >
                {isProcessing
                  ? "Pipeline Running"
                  : isResolved
                    ? "Closed · Demo Record"
                    : isApprovedReady
                      ? "Approved · Awaiting Release"
                      : isRejected
                        ? "Rejected · Follow-Up Needed"
                        : isEscalated
                          ? "Escalation Action Required"
                          : inquiry.status === "Pending Medical Review"
                            ? "Medical Review Required"
                            : inquiry.status === "AI Draft Ready"
                              ? "Human Approval Required"
                              : "Triage Pending"}
              </span>
            </div>

            <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-900">
              {workflow.nextAction.summary}
            </p>

            <dl
              className={`mt-3 grid grid-cols-1 gap-3 rounded-lg p-3 sm:grid-cols-2 ${
                isResolved
                  ? "bg-white/80 ring-1 ring-inset ring-emerald-200/60"
                  : "bg-slate-50/90"
              }`}
            >
              <div>
                <dt className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                  <UserCheckIcon className="h-3.5 w-3.5 text-slate-400" />
                  Responsible
                </dt>
                <dd className="mt-1 text-xs font-semibold text-slate-800">
                  {workflow.nextAction.responsible}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-slate-500">
                  Required to Proceed
                </dt>
                <dd className="mt-1 text-xs leading-relaxed text-slate-700">
                  {workflow.nextAction.proceedingCondition}
                </dd>
              </div>
            </dl>
          </section>

          {/* Workflow Progress Timeline */}
          <section aria-labelledby="workflow-progress-heading">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3
                id="workflow-progress-heading"
                className="text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Workflow Progress
              </h3>
              <span className="text-xs font-medium text-slate-500 tabular-nums">
                {completedStagesCount} of {workflow.stages.length} completed
                {hasBlockedStage && (
                  <span className="ml-1.5 font-semibold text-rose-700">
                    &middot; Blocked
                  </span>
                )}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Chronological lifecycle separating simulated AI assistance from
              mandatory human Medical Affairs review.
            </p>

            <div className="mt-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs">
              <ol aria-label="Inquiry workflow stages">
                {workflow.stages.map((stage, index) => (
                  <WorkflowTimelineItem
                    key={stage.id}
                    stage={stage}
                    index={index}
                    isLast={index === workflow.stages.length - 1}
                  />
                ))}
              </ol>
            </div>
          </section>

          {/* Compliance & Workflow Gate */}
          <section
            aria-labelledby="compliance-oversight-heading"
            className="rounded-xl border border-blue-200/80 bg-blue-50/40 p-4"
          >
            <div className="flex items-start gap-2.5">
              <ShieldCheckIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-700" />
              <div>
                <h3
                  id="compliance-oversight-heading"
                  className="text-xs font-semibold text-slate-900"
                >
                  Compliance &amp; Oversight Status
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  {inquiry.requiresHumanReview
                    ? "Human Medical Affairs verification is required before any response can be released to the HCP. AI-assisted drafts are never auto-sent."
                    : "Simulated resolved demo inquiry. Complete approval and controlled release records are preserved in the append-only Audit Trail."}
                </p>
              </div>
            </div>
          </section>

          {/* Quick Workspace Links */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">
                Audit &amp; Review Links
              </span>
              <p className="mt-0.5 text-[11px] text-slate-500">
                {auditCount} append-only audit{" "}
                {auditCount === 1 ? "entry" : "entries"} recorded for{" "}
                {inquiry.id}.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenAuditTrail(inquiry.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
              >
                <HistoryIcon className="h-3.5 w-3.5" />
                Audit Trail
              </button>
              {inReviewQueue && !isProcessing && (
                <button
                  type="button"
                  onClick={() => onOpenInReviewQueue(inquiry)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-blue-800"
                >
                  <ClipboardCheckIcon className="h-3.5 w-3.5" />
                  Open in Review Workspace
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/70 px-5 py-4 sm:px-6">
          <span className="text-xs text-slate-500">
            Synthetic demo record &middot; Simulated AI &middot; No auto-send
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
