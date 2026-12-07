"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  HistoryIcon,
  LinkIcon,
  LockIcon,
  PauseCircleIcon,
  ShieldCheckIcon,
  SlashCircleIcon,
  SparklesIcon,
  UserCheckIcon,
} from "@/components/icons";
import {
  AuditEventBadge,
  AuditStatusBadge,
  ConflictRiskBadge,
  ConsentStatusBadge,
  CoordinationStatusBadge,
  InteractionChannelBadge,
  NextBestActionBadge,
  OutreachActivityTypeBadge,
} from "@/components/dashboard/StatusBadges";
import { evaluateCoordinationActionPermissions } from "@/lib/engagement-coordination";
import type {
  CoordinationDecisionType,
  CoordinationItem,
} from "@/types/coordination";
import type { HCPProfile } from "@/types/hcp";
import type { AuditLogEntry, DemoUserProfile } from "@/types/inquiry";

interface CoordinationDetailViewProps {
  item: CoordinationItem;
  profile: HCPProfile;
  activeUser: DemoUserProfile;
  caseAuditEntries: readonly AuditLogEntry[];
  onBack: () => void;
  onOpenHCPProfile: (hcpId: string) => void;
  onSelectInquiryById: (inquiryId: string) => void;
  onOpenAuditTrailForHCP: (hcpId: string) => void;
  onSubmitDecision: (
    coordinationId: string,
    decision: CoordinationDecisionType,
    reason: string
  ) => { ok: boolean; error?: string };
  onRecordEvidenceInspection: (
    item: CoordinationItem,
    context: string
  ) => void;
}

export function CoordinationDetailView({
  item,
  profile,
  activeUser,
  caseAuditEntries,
  onBack,
  onOpenHCPProfile,
  onSelectInquiryById,
  onOpenAuditTrailForHCP,
  onSubmitDecision,
  onRecordEvidenceInspection,
}: CoordinationDetailViewProps) {
  const [decisionReason, setDecisionReason] = useState("");
  const [formFeedback, setFormFeedback] = useState<{
    kind: "error" | "success";
    message: string;
  } | null>(null);

  const permissions = useMemo(
    () => evaluateCoordinationActionPermissions(item, activeUser),
    [item, activeUser]
  );

  function handleDecision(decision: CoordinationDecisionType) {
    const trimmed = decisionReason.trim();
    if (!trimmed) {
      setFormFeedback({
        kind: "error",
        message:
          "Please enter a clear decision reason or comment before submitting.",
      });
      return;
    }

    const result = onSubmitDecision(item.id, decision, trimmed);
    if (!result.ok) {
      setFormFeedback({
        kind: "error",
        message: result.error ?? "Unable to record decision.",
      });
      return;
    }

    setDecisionReason("");
    setFormFeedback({
      kind: "success",
      message:
        decision === "Approved"
          ? "Recommendation approved (next step only — no communication sent or initiated) and recorded in the Audit Trail."
          : `Decision "${decision}" recorded with rationale in the append-only Audit Trail.`,
    });
  }

  return (
    <div className="space-y-6">
      {/* Top Navigation & Prototype Guardrail Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            Back to Engagement Coordination
          </button>
          <button
            type="button"
            onClick={() => onOpenHCPProfile(item.hcpId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100"
          >
            Open HCP 360° Profile
            <ChevronRightIcon className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onOpenAuditTrailForHCP(item.hcpId)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <HistoryIcon className="h-3.5 w-3.5 text-slate-500" />
            View Audit Trail ({caseAuditEntries.length})
          </button>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Prototype Safeguard &middot; No Automatic Communication Sent
        </span>
      </div>

      {/* Coordination Header Overview Card */}
      <section
        aria-labelledby="coord-detail-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                  {item.id}
                </span>
                <h2
                  id="coord-detail-heading"
                  className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
                >
                  {item.hcpName}
                </h2>
                <button
                  type="button"
                  onClick={() => onOpenHCPProfile(item.hcpId)}
                  className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 hover:underline tabular-nums"
                >
                  {item.hcpId}
                </button>
                <CoordinationStatusBadge status={item.status} />
                <ConflictRiskBadge risk={item.highestRiskLevel} />
              </div>
              <p className="mt-1 text-sm text-slate-600">
                {item.specialty} &middot; {item.organization} &middot;{" "}
                {item.country}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <OutreachActivityTypeBadge
                activityType={item.proposedOutreach.activityType}
              />
              <InteractionChannelBadge
                channel={item.proposedOutreach.proposedChannel}
              />
            </div>
          </div>

          {/* Proposed Outreach Details Summary */}
          <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                {item.proposedOutreach.noOutboundPlanned
                  ? "Current Outreach Plan (No Outbound Queued)"
                  : "Proposed Outreach Details"}
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                Planned Date: {item.proposedOutreach.plannedDate}
              </span>
            </div>
            <p className="mt-1.5 text-sm font-medium text-slate-900">
              {item.proposedOutreach.productName} &middot;{" "}
              {item.proposedOutreach.topic} &mdash;{" "}
              <span className="font-normal text-slate-700">
                {item.proposedOutreach.summary}
              </span>
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span>
                Proposing Team:{" "}
                <strong className="font-semibold text-slate-800">
                  {item.proposedOutreach.proposingTeam}
                </strong>
              </span>
              <span>
                Last Recorded Channel:{" "}
                <strong className="font-semibold text-slate-800">
                  {item.lastInteractionChannel}
                </strong>{" "}
                ({item.lastEngagementDate})
              </span>
            </div>
            {item.proposedOutreach.concurrentProposal && (
              <div className="mt-3 rounded-lg border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-xs text-amber-950">
                <strong className="font-semibold">
                  Concurrent Second Team Proposal (
                  {item.proposedOutreach.concurrentProposal.plannedDate}):
                </strong>{" "}
                {item.proposedOutreach.concurrentProposal.team} via{" "}
                {item.proposedOutreach.concurrentProposal.channel} &mdash;{" "}
                {item.proposedOutreach.concurrentProposal.summary}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Main Two-Column Governance Grid */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* LEFT COLUMN (7 cols): Detected Conflicts + Simulated AI Next Best Action */}
        <div className="space-y-6 xl:col-span-7">
          {/* SECTION 4: DETECTED OVERLAPPING OUTREACH & CONFLICTS */}
          <section
            aria-labelledby="detected-conflicts-heading"
            className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <AlertTriangleIcon className="h-4.5 w-4.5 text-amber-600" />
                  <h3
                    id="detected-conflicts-heading"
                    className="text-sm font-semibold text-slate-900"
                  >
                    Detected Conflicts &amp; Overlapping Outreach
                  </h3>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                    {item.conflicts.length}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Explainable deterministic business rules &mdash; clearly
                  distinguishing coordination conflicts from confirmed
                  compliance restrictions.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onRecordEvidenceInspection(
                    item,
                    `Explicitly verified ${item.conflicts.length} conflict rule(s) and supporting references for ${item.id}.`
                  )
                }
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-100"
              >
                Log Evidence Verification
              </button>
            </div>

            {item.conflicts.length === 0 ? (
              <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/50 p-4 text-xs text-emerald-950">
                <CheckCircleIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-emerald-600" />
                <div>
                  <p className="font-semibold">
                    No overlapping outreach or compliance conflicts detected
                  </p>
                  <p className="mt-1 leading-relaxed text-emerald-900/90">
                    Deterministic rules checked recent Field force CRM, Contact
                    centre, Web portal, and Marketing automation records along
                    with open Medical Inquiries and{" "}
                    {profile.compliance.country} market preferences.
                  </p>
                </div>
              </div>
            ) : (
              <div className="mt-4 space-y-4">
                {item.conflicts.map((conflict) => {
                  const isComplianceRestriction =
                    conflict.classification ===
                    "Compliance Restriction Triggered";
                  const isSafetyHold =
                    conflict.classification ===
                    "Safety / Medical Hold Required";

                  return (
                    <article
                      key={conflict.id}
                      className={`rounded-xl border p-4 ${
                        isComplianceRestriction
                          ? "border-rose-200/90 bg-rose-50/35"
                          : isSafetyHold
                            ? "border-violet-200/90 bg-violet-50/35"
                            : "border-amber-200/90 bg-amber-50/35"
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700 ring-1 ring-inset ring-slate-200">
                              {conflict.ruleCode}
                            </span>
                            <h4 className="text-xs font-semibold text-slate-900 sm:text-sm">
                              {conflict.ruleTitle}
                            </h4>
                          </div>
                          <p className="mt-1 text-[11px] font-medium text-slate-600">
                            {conflict.hcpName} ({conflict.hcpId}) &middot;{" "}
                            {conflict.productName} &middot; {conflict.topic}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <ConflictRiskBadge risk={conflict.riskLevel} />
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ${
                              isComplianceRestriction
                                ? "bg-rose-100/80 text-rose-900 ring-rose-200"
                                : isSafetyHold
                                  ? "bg-violet-100/80 text-violet-900 ring-violet-200"
                                  : "bg-amber-100/80 text-amber-900 ring-amber-200"
                            }`}
                          >
                            {conflict.classification}
                          </span>
                        </div>
                      </div>

                      <p className="mt-2.5 text-xs leading-relaxed text-slate-800">
                        <strong className="font-semibold">
                          Conflict Reason:
                        </strong>{" "}
                        {conflict.reason}
                      </p>

                      <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                        <div className="rounded-lg border border-slate-200/80 bg-white/90 p-2.5 text-xs">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Previous Interaction / Inquiry Context
                          </p>
                          <p className="mt-1 leading-relaxed text-slate-700">
                            {conflict.previousInteractionSummary}
                          </p>
                        </div>
                        <div className="rounded-lg border border-slate-200/80 bg-white/90 p-2.5 text-xs">
                          <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Proposed Outreach
                          </p>
                          <p className="mt-1 leading-relaxed text-slate-700">
                            {conflict.proposedOutreachSummary}
                          </p>
                        </div>
                      </div>

                      {/* Supporting References */}
                      <div className="mt-3 border-t border-slate-200/70 pt-2.5">
                        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Supporting Interaction &amp; Medical Inquiry
                          References
                        </p>
                        <div className="mt-1.5 flex flex-wrap gap-2">
                          {conflict.supportingReferences.map((ref) =>
                            ref.kind === "Medical Inquiry" ? (
                              <button
                                key={`${ref.kind}-${ref.id}`}
                                type="button"
                                onClick={() => {
                                  onRecordEvidenceInspection(
                                    item,
                                    `Opened supporting Medical Inquiry ${ref.id} from conflict ${conflict.ruleCode}.`
                                  );
                                  onSelectInquiryById(ref.id);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/90 px-2 py-1 text-[11px] font-semibold text-blue-800 transition-colors hover:bg-blue-100"
                              >
                                <LinkIcon className="h-3 w-3 text-blue-700" />
                                <span className="font-mono">{ref.id}</span>
                                <span className="font-normal text-blue-700">
                                  ({ref.dateOrStatus})
                                </span>
                              </button>
                            ) : (
                              <span
                                key={`${ref.kind}-${ref.id}`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2 py-1 text-[11px] text-slate-700"
                              >
                                <span className="font-mono font-semibold text-slate-900">
                                  {ref.id}
                                </span>
                                <span className="text-slate-500">
                                  {ref.label} &middot; {ref.dateOrStatus}
                                </span>
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* SECTION 5: SIMULATED AI-ASSISTED NEXT BEST ACTION */}
          <section
            aria-labelledby="nba-recommendation-heading"
            className="rounded-xl border border-indigo-200/80 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-start gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
                  <SparklesIcon className="h-4 w-4" />
                </div>
                <div>
                  <h3
                    id="nba-recommendation-heading"
                    className="text-sm font-semibold text-slate-900"
                  >
                    AI-Assisted Next Best Action
                  </h3>
                  <p className="text-xs text-slate-500">
                    Simulated AI-assisted suggestion grounded in deterministic
                    rules &mdash; does not generate medical advice or initiate
                    contact.
                  </p>
                </div>
              </div>
              <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-800 ring-1 ring-inset ring-indigo-200/80">
                Simulated AI Suggestion
              </span>
            </div>

            <div className="mt-4 space-y-4">
              {/* Primary Action Banner */}
              <div className="flex flex-col gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Recommended Action
                  </p>
                  <div className="mt-1.5">
                    <NextBestActionBadge
                      action={item.recommendation.recommendedAction}
                    />
                  </div>
                </div>
                <div className="sm:text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    Responsible Team
                  </p>
                  <p className="mt-1 text-xs font-semibold text-slate-900">
                    {item.recommendation.responsibleTeam}
                  </p>
                </div>
              </div>

              {/* Reason & Rule-based Rationale */}
              <div className="space-y-3 text-xs">
                <div>
                  <h4 className="font-semibold text-slate-900">
                    Reason for Recommendation
                  </h4>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    {item.recommendation.reason}
                  </p>
                </div>

                <div className="rounded-lg border border-indigo-100 bg-indigo-50/40 p-3">
                  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-indigo-900">
                    Rule-Based Rationale (Explainable Logic)
                  </h4>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    {item.recommendation.ruleBasedRationale}
                  </p>
                </div>
              </div>

              {/* Country & Consent Context */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200/80 bg-white p-3 text-xs">
                  <p className="text-[11px] font-medium text-slate-500">
                    Country &amp; Market Context
                  </p>
                  <p className="mt-1 font-semibold text-slate-900">
                    {item.recommendation.countryContext}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {item.recommendation.marketContext}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200/80 bg-white p-3 text-xs">
                  <p className="text-[11px] font-medium text-slate-500">
                    Communication Consent &amp; Preferred Channel
                  </p>
                  <div className="mt-1.5">
                    <ConsentStatusBadge
                      status={item.recommendation.consentStatus}
                    />
                  </div>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Preferred: {item.recommendation.preferredChannel}
                  </p>
                </div>
              </div>

              {/* Supporting References */}
              <div>
                <h4 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Supporting Interaction &amp; Medical Inquiry References
                </h4>
                {item.recommendation.supportingReferences.length === 0 ? (
                  <p className="mt-1 text-xs text-slate-500">
                    Grounded in HCP profile compliance record ({item.hcpId}).
                  </p>
                ) : (
                  <div className="mt-1.5 flex flex-wrap gap-2">
                    {item.recommendation.supportingReferences.map((ref) =>
                      ref.kind === "Medical Inquiry" ? (
                        <button
                          key={`nba-${ref.kind}-${ref.id}`}
                          type="button"
                          onClick={() => {
                            onRecordEvidenceInspection(
                              item,
                              `Inspected linked Medical Inquiry ${ref.id} from Next Best Action panel.`
                            );
                            onSelectInquiryById(ref.id);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50/80 px-2.5 py-1 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100"
                        >
                          <LinkIcon className="h-3.5 w-3.5 text-blue-700" />
                          <span className="font-mono">{ref.id}</span>
                          <span className="font-normal text-blue-700">
                            &middot; {ref.label}
                          </span>
                        </button>
                      ) : (
                        <span
                          key={`nba-${ref.kind}-${ref.id}`}
                          className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700"
                        >
                          <span className="font-mono font-semibold text-slate-900">
                            {ref.id}
                          </span>
                          <span>
                            {ref.label} ({ref.dateOrStatus})
                          </span>
                        </span>
                      )
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 cols): Consent & Compliance Guardrails + Human Decision Workflow */}
        <div className="space-y-6 xl:col-span-5">
          {/* SECTION 7: CONSENT & COMPLIANCE GUARDRAILS */}
          <section
            aria-labelledby="compliance-guardrails-heading"
            className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <ShieldCheckIcon className="h-4.5 w-4.5 text-blue-700" />
                <div>
                  <h3
                    id="compliance-guardrails-heading"
                    className="text-sm font-semibold text-slate-900"
                  >
                    Consent &amp; Compliance Guardrails
                  </h3>
                  <p className="text-xs text-slate-500">
                    Mandatory pre-approval checks (cannot be bypassed by any
                    role)
                  </p>
                </div>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                  item.guardrails.approvalPermitted
                    ? "bg-emerald-50 text-emerald-800 ring-emerald-200/80"
                    : "bg-rose-50 text-rose-800 ring-rose-200/80"
                }`}
              >
                {item.guardrails.approvalPermitted
                  ? "Guardrails Passed"
                  : "Approval Blocked"}
              </span>
            </div>

            {/* 6-Point Checklist */}
            <ul className="mt-4 space-y-2.5">
              {item.guardrails.checks.map((check) => (
                <li
                  key={check.id}
                  className={`rounded-lg border p-3 text-xs ${
                    check.status === "Blocked"
                      ? "border-rose-200 bg-rose-50/50"
                      : check.status === "Warning"
                        ? "border-amber-200 bg-amber-50/40"
                        : "border-slate-200/80 bg-slate-50/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {check.label}
                    </span>
                    <span
                      className={`shrink-0 rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ring-1 ring-inset ${
                        check.status === "Blocked"
                          ? "bg-rose-100 text-rose-800 ring-rose-200"
                          : check.status === "Warning"
                            ? "bg-amber-100 text-amber-900 ring-amber-200"
                            : "bg-emerald-100 text-emerald-800 ring-emerald-200"
                      }`}
                    >
                      {check.status}
                    </span>
                  </div>
                  <p className="mt-1 leading-relaxed text-slate-700">
                    {check.detail}
                  </p>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-start gap-2 rounded-lg border border-blue-200/80 bg-blue-50/50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-700">
              <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
              <span>
                Consent is never assumed from a previous interaction. No emails,
                messages, or telephone calls are sent or initiated by this
                prototype.
              </span>
            </div>
          </section>

          {/* SECTION 6: HUMAN DECISION WORKFLOW */}
          <section
            aria-labelledby="human-decision-heading"
            className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2">
                <UserCheckIcon className="h-4.5 w-4.5 text-teal-700" />
                <div>
                  <h3
                    id="human-decision-heading"
                    className="text-sm font-semibold text-slate-900"
                  >
                    Human Decision Workflow
                  </h3>
                  <p className="text-xs text-slate-500">
                    Acting as <strong>{activeUser.roleTitle}</strong> (
                    {activeUser.accessLabel})
                  </p>
                </div>
              </div>
            </div>

            {/* Role Restriction Banner */}
            {!activeUser.canDecideCoordination && (
              <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950">
                <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                <div>
                  <p className="font-semibold">
                    Role Restriction Active ({activeUser.roleTitle})
                  </p>
                  <p className="mt-0.5 leading-relaxed">
                    {activeUser.canRequestMedicalAffairsReview
                      ? "Field / Commercial users can inspect evidence, propose outreach actions, and request Medical Affairs review, but cannot finalize approval, rejection, or deferral decisions."
                      : `${activeUser.roleTitle} has read-only access to Engagement Coordination decisions. Switch to Medical Affairs Reviewer in the top-right menu to record review decisions.`}
                  </p>
                </div>
              </div>
            )}

            {/* Compliance Blocking Callout */}
            {!item.guardrails.approvalPermitted && (
              <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50/70 p-3 text-xs text-rose-950">
                <p className="font-semibold">
                  Outreach Approval Disabled by Compliance Guardrails
                </p>
                <ul className="mt-1 list-disc space-y-1 pl-4 leading-relaxed">
                  {item.guardrails.blockingReasons.map((reason) => (
                    <li key={reason}>{reason}</li>
                  ))}
                </ul>
                <p className="mt-1.5 text-[11px] font-medium text-rose-800">
                  No role can bypass consent, country restrictions, or active
                  safety holds. Use Reject, Defer, or Request Medical Affairs
                  Review instead.
                </p>
              </div>
            )}

            {/* Mandatory Decision Reason */}
            <div className="mt-4">
              <label
                htmlFor="coordination-decision-reason"
                className="block text-xs font-semibold text-slate-800"
              >
                Decision Reason / Governance Comment{" "}
                <span className="text-rose-600">*</span>
              </label>
              <textarea
                id="coordination-decision-reason"
                rows={3}
                value={decisionReason}
                onChange={(e) => {
                  setDecisionReason(e.target.value);
                  if (formFeedback) setFormFeedback(null);
                }}
                disabled={
                  !permissions.canApprove &&
                  !permissions.canReject &&
                  !permissions.canDefer &&
                  !permissions.canRequestMedicalReview
                }
                placeholder="Document why you are approving, rejecting, deferring, or routing this coordination recommendation..."
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400"
              />
            </div>

            {/* Inline Feedback */}
            {formFeedback && (
              <div
                role={formFeedback.kind === "error" ? "alert" : "status"}
                aria-live="polite"
                className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
                  formFeedback.kind === "error"
                    ? "border-rose-200 bg-rose-50 text-rose-800"
                    : "border-emerald-200 bg-emerald-50 text-emerald-900"
                }`}
              >
                {formFeedback.message}
              </div>
            )}

            {/* Four Decision Action Buttons */}
            <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <button
                type="button"
                disabled={!permissions.canApprove}
                title={permissions.approveBlockedReason}
                onClick={() => handleDecision("Approved")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <CheckCircleIcon className="h-3.5 w-3.5" />
                Approve Recommendation
              </button>

              <button
                type="button"
                disabled={!permissions.canRequestMedicalReview}
                title={permissions.requestMedicalReviewBlockedReason}
                onClick={() =>
                  handleDecision("Medical Affairs Review Requested")
                }
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-violet-700 px-3 py-2 text-xs font-semibold text-white shadow-2xs transition-colors hover:bg-violet-800 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-500"
              >
                <ShieldCheckIcon className="h-3.5 w-3.5" />
                Request Medical Affairs Review
              </button>

              <button
                type="button"
                disabled={!permissions.canDefer}
                title={permissions.deferBlockedReason}
                onClick={() => handleDecision("Deferred")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
              >
                <PauseCircleIcon className="h-3.5 w-3.5" />
                Defer Recommendation
              </button>

              <button
                type="button"
                disabled={!permissions.canReject}
                title={permissions.rejectBlockedReason}
                onClick={() => handleDecision("Rejected")}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
              >
                <SlashCircleIcon className="h-3.5 w-3.5" />
                Reject Recommendation
              </button>
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-slate-500">
              Approval authorizes the proposed next step only. It does not send
              emails, initiate calls, or trigger marketing automation.
            </p>

            {/* Recorded Decision History */}
            {item.decisionHistory.length > 0 && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Recorded Coordination Decisions ({item.decisionHistory.length}
                  )
                </h4>
                <ul className="mt-2.5 space-y-2">
                  {[...item.decisionHistory].reverse().map((record) => (
                    <li
                      key={record.id}
                      className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <CoordinationStatusBadge status={record.newStatus} />
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {record.decidedAt}
                        </span>
                      </div>
                      <p className="mt-1.5 font-medium text-slate-800">
                        {record.actor}
                      </p>
                      <p className="mt-1 leading-relaxed text-slate-600">
                        {record.reason}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Case-Specific Audit Trail Preview */}
      <section
        aria-labelledby="coord-audit-preview-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <ClockIcon className="h-4 w-4 text-slate-500" />
            <h3
              id="coord-audit-preview-heading"
              className="text-sm font-semibold text-slate-900"
            >
              Prototype Audit Trail for {item.id} ({item.hcpId})
            </h3>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600 tabular-nums">
              {caseAuditEntries.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenAuditTrailForHCP(item.hcpId)}
            className="text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline"
          >
            Open Full Audit Trail &rarr;
          </button>
        </div>

        {caseAuditEntries.length === 0 ? (
          <p className="px-5 py-6 text-xs text-slate-500">
            No audit entries recorded yet for this coordination case.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50/80">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap py-2.5 pr-3 pl-5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Event ID
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Event
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Actor / Role
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Timestamp
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Status
                  </th>
                  <th
                    scope="col"
                    className="py-2.5 pr-5 pl-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Reason / Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {[...caseAuditEntries]
                  .reverse()
                  .slice(0, 8)
                  .map((entry) => (
                    <tr key={entry.id} className="align-top text-xs">
                      <td className="whitespace-nowrap py-3 pr-3 pl-5 font-mono font-semibold text-slate-600 tabular-nums">
                        {entry.id}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        <AuditEventBadge event={entry.event} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-800">
                        {entry.actor}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 font-mono text-slate-500 tabular-nums">
                        {entry.timestamp}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3">
                        {entry.newStatus ? (
                          <AuditStatusBadge status={entry.newStatus} />
                        ) : (
                          <span className="text-slate-400">&mdash;</span>
                        )}
                      </td>
                      <td className="min-w-[220px] py-3 pr-5 pl-3 leading-relaxed text-slate-700">
                        {entry.details}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
