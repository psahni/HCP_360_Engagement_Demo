"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  BriefcaseIcon,
  BuildingIcon,
  ChevronRightIcon,
  ClockIcon,
  CoordinationIcon,
  FileTextIcon,
  GlobeIcon,
  InboxIcon,
  LinkIcon,
  LockIcon,
  MailIcon,
  PhoneIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "@/components/icons";
import {
  ConflictRiskBadge,
  ConsentStatusBadge,
  CoordinationStatusBadge,
  HCPStatusBadge,
  InteractionChannelBadge,
  NextBestActionBadge,
  OutreachActivityTypeBadge,
  PriorityBadge,
  ProcessingStatusBadge,
  StatusBadge,
} from "@/components/dashboard/StatusBadges";
import { INTERACTION_CHANNELS } from "@/data/mock-hcps";
import {
  computeHCPEngagementInsights,
  computeHCPEngagementSummary,
  getInquiryDateInfo,
} from "@/lib/hcp-insights";
import type { CoordinationItem } from "@/types/coordination";
import type {
  HCPInteraction,
  HCPProfile,
  InteractionChannel,
} from "@/types/hcp";
import type { MedicalInquiry } from "@/types/inquiry";

interface HCPProfileViewProps {
  profile: HCPProfile;
  inquiries: readonly MedicalInquiry[];
  interactions: readonly HCPInteraction[];
  coordinationItems: readonly CoordinationItem[];
  processingInquiryIds: ReadonlySet<string>;
  backLabel?: string;
  onBack: () => void;
  onBackToDirectory?: () => void;
  onSelectInquiry: (inquiry: MedicalInquiry) => void;
  onOpenCoordination: (item: CoordinationItem) => void;
}

function getInitials(fullName: string): string {
  const cleaned = fullName.replace(/^Dr\.?\s*/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function ChannelIcon({
  channel,
  className = "h-3.5 w-3.5",
}: {
  channel: InteractionChannel;
  className?: string;
}) {
  if (channel === "Field force CRM") {
    return <BriefcaseIcon className={className} />;
  }
  if (channel === "Contact centre") {
    return <PhoneIcon className={className} />;
  }
  if (channel === "Web portal") {
    return <GlobeIcon className={className} />;
  }
  return <MailIcon className={className} />;
}

export function HCPProfileView({
  profile,
  inquiries,
  interactions,
  coordinationItems,
  processingInquiryIds,
  backLabel = "Back to HCP Directory",
  onBack,
  onBackToDirectory,
  onSelectInquiry,
  onOpenCoordination,
}: HCPProfileViewProps) {
  const [channelFilter, setChannelFilter] = useState<
    InteractionChannel | "All"
  >("All");

  const summary = useMemo(
    () => computeHCPEngagementSummary(inquiries, interactions),
    [inquiries, interactions]
  );

  const insights = useMemo(
    () => computeHCPEngagementInsights(inquiries, interactions),
    [inquiries, interactions]
  );

  const inquiryById = useMemo(
    () => new Map(inquiries.map((item) => [item.id, item])),
    [inquiries]
  );

  const filteredInteractions = useMemo(() => {
    if (channelFilter === "All") return interactions;
    return interactions.filter((item) => item.channel === channelFilter);
  }, [interactions, channelFilter]);

  const unresolvedCoordinationConflicts = useMemo(
    () =>
      coordinationItems
        .filter(
          (item) =>
            item.status !== "Approved" &&
            item.status !== "Rejected" &&
            item.conflicts.length > 0
        )
        .flatMap((item) =>
          item.conflicts.map((conflict) => ({ item, conflict }))
        ),
    [coordinationItems]
  );

  const recentOutreachDecisions = useMemo(
    () =>
      coordinationItems
        .flatMap((item) =>
          item.decisionHistory.map((decision) => ({ item, decision }))
        )
        .reverse(),
    [coordinationItems]
  );

  return (
    <div className="space-y-6">
      {/* Top Navigation & Synthetic Data Identification */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 hover:text-slate-900"
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            {backLabel}
          </button>
          {onBackToDirectory && backLabel !== "Back to HCP Directory" && (
            <button
              type="button"
              onClick={onBackToDirectory}
              className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50"
            >
              View All HCPs
            </button>
          )}
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Synthetic Demonstration Profile &middot; Outbound Communication
          Disabled
        </span>
      </div>

      {/* SECTION 4: HCP PROFILE OVERVIEW (BASIC INFO + SEPARATE ENGAGEMENT SUMMARY) */}
      <section
        aria-labelledby="hcp-profile-overview-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        {/* Profile Header + Basic Information */}
        <div className="border-b border-slate-200 px-5 py-5 sm:px-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-blue-700 text-base font-semibold text-white shadow-xs">
                {getInitials(profile.fullName)}
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2
                    id="hcp-profile-overview-heading"
                    className="text-lg font-semibold tracking-tight text-slate-900 sm:text-xl"
                  >
                    {profile.fullName}
                  </h2>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 tabular-nums">
                    {profile.hcpId}
                  </span>
                  <HCPStatusBadge status={profile.status} />
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {profile.specialty} &middot; {profile.organization} &middot;{" "}
                  {profile.country}
                </p>
                {profile.isSessionAdded && (
                  <p className="mt-1 text-xs font-medium text-amber-700">
                    Session-created synthetic HCP profile linked from an
                    in-session Medical Inquiry submission.
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-700">
                <LockIcon className="h-3.5 w-3.5 text-slate-500" />
                Read-Only 360° Reference View
              </div>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Unified across Medical Inquiries &amp; multi-channel
                Interactions.
              </p>
            </div>
          </div>

          {/* Basic Information Grid */}
          <dl className="mt-5 grid grid-cols-1 gap-4 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Full Name &amp; Reference ID
              </dt>
              <dd className="mt-0.5 text-sm font-semibold text-slate-900">
                {profile.fullName}
              </dd>
              <dd className="font-mono text-xs text-slate-600 tabular-nums">
                {profile.hcpId}
              </dd>
            </div>

            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Specialty &amp; Country
              </dt>
              <dd className="mt-0.5 text-sm font-medium text-slate-900">
                {profile.specialty}
              </dd>
              <dd className="text-xs text-slate-600">{profile.country}</dd>
            </div>

            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Organization / Hospital
              </dt>
              <dd className="mt-0.5 flex items-start gap-1.5 text-sm font-medium text-slate-900">
                <BuildingIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{profile.organization}</span>
              </dd>
              <dd className="mt-0.5 text-[11px] text-slate-500">
                Status: {profile.status}
              </dd>
            </div>

            <div>
              <dt className="text-[11px] font-medium text-slate-500">
                Contact Information{" "}
                <span className="font-semibold text-amber-700">
                  (Synthetic)
                </span>
              </dt>
              <dd className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-800">
                <MailIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span className="truncate">{profile.contact.email}</span>
              </dd>
              <dd className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                <PhoneIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                <span>{profile.contact.phone}</span>
              </dd>
            </div>
          </dl>
        </div>

        {/* Engagement Summary — Strictly Separating Medical Inquiry Metrics from Interaction Metrics */}
        <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
          {/* Group A: Medical Inquiry Metrics */}
          <div className="p-5 sm:px-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <InboxIcon className="h-4 w-4 text-blue-700" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Medical Inquiry Metrics
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">
                Formal questions requiring processing or review
              </span>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-3">
              <div className="rounded-lg border border-blue-100 bg-blue-50/40 p-3">
                <p className="text-[11px] font-medium text-slate-600">
                  Total Medical Inquiries
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                  {summary.totalMedicalInquiries}
                </p>
              </div>

              <div className="rounded-lg border border-amber-100 bg-amber-50/45 p-3">
                <p className="text-[11px] font-medium text-slate-600">
                  Open Medical Inquiries
                </p>
                <p className="mt-1 text-2xl font-semibold text-amber-800 tabular-nums">
                  {summary.openMedicalInquiries}
                </p>
              </div>

              <div className="rounded-lg border border-emerald-100 bg-emerald-50/45 p-3">
                <p className="text-[11px] font-medium text-slate-600">
                  Resolved Medical Inquiries
                </p>
                <p className="mt-1 text-2xl font-semibold text-emerald-800 tabular-nums">
                  {summary.resolvedMedicalInquiries}
                </p>
              </div>
            </div>
          </div>

          {/* Group B: Interaction & Engagement Metrics */}
          <div className="bg-slate-50/40 p-5 sm:px-6 lg:col-span-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClockIcon className="h-4 w-4 text-indigo-700" />
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                  Interaction Metrics
                </h3>
              </div>
              <span className="text-[11px] text-slate-500">
                Separate from inquiries
              </span>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] font-medium text-slate-600">
                  Total Recorded Interactions
                </p>
                <p className="mt-1 text-2xl font-semibold text-slate-900 tabular-nums">
                  {summary.totalRecordedInteractions}
                </p>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-white p-3">
                <p className="text-[11px] font-medium text-slate-600">
                  Last Engagement Date
                </p>
                <p className="mt-1.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {summary.lastEngagementDate}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTIONS 7 & 8: ENGAGEMENT INSIGHTS + COMPLIANCE & COMMUNICATION PREFERENCES */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Section 7: Engagement Insights */}
        <section
          aria-labelledby="hcp-engagement-insights-heading"
          className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-7"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div>
              <h3
                id="hcp-engagement-insights-heading"
                className="text-sm font-semibold text-slate-900"
              >
                Engagement Insights
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Explainable factual summary derived from recorded interactions
                and inquiries &mdash; clearly separate from Medical Inquiry KPIs
                with no clinical or behavioural conclusions.
              </p>
            </div>
            <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
              Explainable · Factual Only
            </span>
          </div>

          <div className="mt-4 space-y-4">
            {/* Frequently discussed topics */}
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Frequently Discussed Topics
              </h4>
              {insights.frequentlyDiscussedTopics.length === 0 ? (
                <p className="mt-1.5 text-xs text-slate-500">
                  No products or topics recorded yet.
                </p>
              ) : (
                <div className="mt-2 flex flex-wrap gap-2">
                  {insights.frequentlyDiscussedTopics.map((topic) => {
                    const countParts: string[] = [];
                    if (topic.interactionCount > 0) {
                      countParts.push(
                        `${topic.interactionCount} ${
                          topic.interactionCount === 1
                            ? "interaction"
                            : "interactions"
                        }`
                      );
                    }
                    if (topic.inquiryCount > 0) {
                      countParts.push(
                        `${topic.inquiryCount} ${
                          topic.inquiryCount === 1 ? "inquiry" : "inquiries"
                        }`
                      );
                    }
                    return (
                      <span
                        key={topic.label}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-800"
                      >
                        <span className="font-semibold">{topic.label}</span>
                        {countParts.length > 0 && (
                          <span className="text-[11px] text-slate-500 tabular-nums">
                            ({countParts.join(", ")})
                          </span>
                        )}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Recent engagement activity */}
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Recent Engagement Activity
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-700">
                {insights.recentActivitySummary}
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2">
                {insights.channelBreakdown.map(({ channel, count }) => (
                  <span
                    key={channel}
                    className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-medium tabular-nums ${
                      count > 0
                        ? "bg-white text-slate-700 ring-1 ring-inset ring-slate-200"
                        : "bg-slate-100/70 text-slate-400"
                    }`}
                  >
                    {channel}: <strong>{count}</strong>
                  </span>
                ))}
              </div>
            </div>

            {/* Outstanding follow-ups vs Open Medical Inquiries */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              {/* Outstanding follow-ups (interaction-level) */}
              <div className="rounded-lg border border-slate-200/80 bg-white p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-800">
                    Outstanding Follow-Ups
                  </h4>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                    {insights.outstandingFollowUps.length}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  Operational interaction notes (not medical inquiries)
                </p>
                {insights.outstandingFollowUps.length === 0 ? (
                  <p className="mt-2.5 text-xs text-slate-500">
                    No outstanding engagement follow-ups flagged.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {insights.outstandingFollowUps.map((followUp) => (
                      <li
                        key={followUp.interactionId}
                        className="rounded-md border border-slate-100 bg-slate-50/80 p-2.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1">
                          <span className="font-mono text-[11px] font-semibold text-slate-700">
                            {followUp.interactionId}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            {followUp.channel}
                          </span>
                        </div>
                        <p className="mt-1 leading-relaxed text-slate-700">
                          {followUp.note}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Open medical inquiries (separate from interaction follow-ups) */}
              <div className="rounded-lg border border-amber-200/80 bg-amber-50/30 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-xs font-semibold text-slate-900">
                    Open Medical Inquiries
                  </h4>
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900 tabular-nums">
                    {insights.openMedicalInquiries.length}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Tracked in the Medical Inquiry workflow
                </p>
                {insights.openMedicalInquiries.length === 0 ? (
                  <p className="mt-2.5 text-xs text-slate-600">
                    No open medical inquiries for this HCP.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-2">
                    {insights.openMedicalInquiries.map((openInq) => {
                      const fullInquiry = inquiryById.get(openInq.id);
                      return (
                        <li
                          key={openInq.id}
                          className="rounded-md border border-amber-200/70 bg-white p-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-mono font-semibold text-blue-700 tabular-nums">
                              {openInq.id}
                            </span>
                            <StatusBadge status={openInq.status} />
                          </div>
                          <p className="mt-1 font-medium text-slate-800">
                            {openInq.topic} &middot; {openInq.productName}
                          </p>
                          {fullInquiry && (
                            <button
                              type="button"
                              onClick={() => onSelectInquiry(fullInquiry)}
                              className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                            >
                              Open Inquiry Details
                              <ChevronRightIcon className="h-3 w-3" />
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Section 8: Compliance and Communication Preferences */}
        <section
          aria-labelledby="hcp-compliance-preferences-heading"
          className="flex flex-col rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs xl:col-span-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 pb-3.5">
            <div className="flex items-center gap-2">
              <ShieldCheckIcon className="h-4.5 w-4.5 text-blue-700" />
              <div>
                <h3
                  id="hcp-compliance-preferences-heading"
                  className="text-sm font-semibold text-slate-900"
                >
                  Compliance &amp; Communication Preferences
                </h3>
                <p className="text-xs text-slate-500">
                  Synthetic market governance &amp; consent profile
                </p>
              </div>
            </div>
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-600">
              Synthetic
            </span>
          </div>

          <dl className="mt-4 space-y-3.5 text-xs">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                <dt className="text-[11px] font-medium text-slate-500">
                  Country &amp; Market
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {profile.compliance.country}
                </dd>
                <dd className="mt-0.5 text-[11px] text-slate-600">
                  {profile.compliance.market}
                </dd>
              </div>

              <div className="rounded-lg border border-slate-200/80 bg-slate-50/70 p-3">
                <dt className="text-[11px] font-medium text-slate-500">
                  Preferred Communication Channel
                </dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {profile.compliance.preferredChannel}
                </dd>
                <dd className="mt-0.5 text-[11px] text-slate-500">
                  Reference only &middot; no outbound trigger
                </dd>
              </div>
            </div>

            <div className="rounded-lg border border-slate-200/80 bg-white p-3">
              <dt className="text-[11px] font-medium text-slate-500">
                Communication Consent Status
              </dt>
              <dd className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                <ConsentStatusBadge status={profile.compliance.consentStatus} />
                <span className="text-[11px] text-slate-500">
                  Last verified:{" "}
                  <strong className="font-medium text-slate-700">
                    {profile.compliance.consentLastVerified}
                  </strong>
                </span>
              </dd>
            </div>

            <div>
              <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Relevant Communication Restrictions
              </dt>
              <dd className="mt-2">
                <ul className="space-y-1.5">
                  {profile.compliance.restrictions.map((restriction) => (
                    <li
                      key={restriction}
                      className="flex items-start gap-2 rounded-lg border border-slate-200/70 bg-slate-50/60 px-3 py-2 leading-relaxed text-slate-700"
                    >
                      <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                      <span>{restriction}</span>
                    </li>
                  ))}
                </ul>
              </dd>
            </div>
          </dl>

          {/* Explicit Consent & Outbound Communication Guardrail */}
          <div className="mt-auto pt-4">
            <div className="flex items-start gap-2 rounded-lg border border-blue-200/80 bg-blue-50/50 px-3 py-2.5 text-[11px] leading-relaxed text-slate-700">
              <LockIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" />
              <span>
                Consent is never assumed from interaction or inquiry history.
                Outbound communication is intentionally disabled in this
                prototype.
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* MILESTONE 5: ENGAGEMENT COORDINATION & OUTREACH GOVERNANCE */}
      <section
        aria-labelledby="hcp-coordination-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <CoordinationIcon className="h-4.5 w-4.5 text-blue-700" />
              <h3
                id="hcp-coordination-heading"
                className="text-sm font-semibold text-slate-900 sm:text-base"
              >
                Engagement Coordination &amp; Outreach Governance
              </h3>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 ring-1 ring-inset ring-indigo-200/80 tabular-nums">
                {coordinationItems.length}{" "}
                {coordinationItems.length === 1
                  ? "recommendation"
                  : "recommendations"}
              </span>
              {unresolvedCoordinationConflicts.length > 0 && (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900 tabular-nums">
                  {unresolvedCoordinationConflicts.length} unresolved{" "}
                  {unresolvedCoordinationConflicts.length === 1
                    ? "conflict"
                    : "conflicts"}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Simulated AI-assisted outreach recommendations, unresolved
              cross-channel conflicts, and human governance decisions linked to{" "}
              <span className="font-mono font-medium text-slate-700">
                {profile.hcpId}
              </span>
              . Separate from Medical Inquiry History and Interaction History
              below.
            </p>
          </div>
        </div>

        {coordinationItems.length === 0 ? (
          <div className="px-5 py-8 text-center text-xs text-slate-500">
            No active outreach coordination proposals are queued for{" "}
            {profile.fullName}.
          </div>
        ) : (
          <div className="grid grid-cols-1 divide-y divide-slate-200 xl:grid-cols-12 xl:divide-x xl:divide-y-0">
            {/* Coordination Recommendations + Supporting Evidence Links */}
            <div className="space-y-3 p-5 xl:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                  <SparklesIcon className="h-3.5 w-3.5 text-indigo-600" />
                  Coordination Recommendations (Simulated AI-Assisted)
                </h4>
              </div>

              <div className="space-y-3">
                {coordinationItems.map((coord) => (
                  <article
                    key={coord.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {coord.id}
                        </span>
                        <NextBestActionBadge
                          action={coord.recommendation.recommendedAction}
                        />
                        <CoordinationStatusBadge status={coord.status} />
                        <OutreachActivityTypeBadge
                          activityType={coord.proposedOutreach.activityType}
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenCoordination(coord)}
                        className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50"
                      >
                        Review &amp; Decide
                        <ChevronRightIcon className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      <strong className="font-semibold text-slate-900">
                        {coord.productName} &middot;{" "}
                        {coord.proposedOutreach.topic}:
                      </strong>{" "}
                      {coord.recommendation.reason}
                    </p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      Responsible team:{" "}
                      <strong className="font-medium text-slate-700">
                        {coord.recommendation.responsibleTeam}
                      </strong>
                    </p>

                    {/* Supporting Interactions & Inquiries */}
                    {coord.recommendation.supportingReferences.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2">
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          Supporting Refs:
                        </span>
                        {coord.recommendation.supportingReferences.map((ref) => {
                          const linkedInq =
                            ref.kind === "Medical Inquiry"
                              ? inquiryById.get(ref.id)
                              : undefined;
                          if (linkedInq) {
                            return (
                              <button
                                key={`${coord.id}-${ref.kind}-${ref.id}`}
                                type="button"
                                onClick={() => onSelectInquiry(linkedInq)}
                                className="inline-flex items-center gap-1 rounded border border-blue-200 bg-blue-50/80 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-800 hover:bg-blue-100"
                              >
                                <LinkIcon className="h-3 w-3" />
                                {ref.id}
                              </button>
                            );
                          }
                          return (
                            <span
                              key={`${coord.id}-${ref.kind}-${ref.id}`}
                              className="inline-flex items-center rounded border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] text-slate-600"
                            >
                              {ref.id}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </article>
                ))}
              </div>
            </div>

            {/* Unresolved Conflicts & Recent Outreach Decisions */}
            <div className="space-y-4 bg-slate-50/35 p-5 xl:col-span-5">
              {/* Unresolved Conflicts */}
              <div>
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Unresolved Coordination Conflicts (
                  {unresolvedCoordinationConflicts.length})
                </h4>
                {unresolvedCoordinationConflicts.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-emerald-200/80 bg-emerald-50/50 px-3 py-2 text-xs text-emerald-900">
                    No unresolved overlapping outreach conflicts for this HCP.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {unresolvedCoordinationConflicts.map(
                      ({ item, conflict }) => (
                        <li
                          key={conflict.id}
                          className="rounded-lg border border-amber-200/80 bg-white p-3 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="font-semibold text-slate-900">
                              {conflict.ruleTitle}
                            </span>
                            <ConflictRiskBadge risk={conflict.riskLevel} />
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-600">
                            {conflict.reason}
                          </p>
                          <button
                            type="button"
                            onClick={() => onOpenCoordination(item)}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                          >
                            Inspect {item.id}
                            <ChevronRightIcon className="h-3 w-3" />
                          </button>
                        </li>
                      )
                    )}
                  </ul>
                )}
              </div>

              {/* Recent Outreach Decisions */}
              <div className="border-t border-slate-200/80 pt-4">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Recent Outreach Decisions ({recentOutreachDecisions.length})
                </h4>
                {recentOutreachDecisions.length === 0 ? (
                  <p className="mt-2 text-xs text-slate-500">
                    No human coordination decisions have been recorded for{" "}
                    {profile.fullName} yet.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2">
                    {recentOutreachDecisions.map(({ item, decision }) => (
                      <li
                        key={decision.id}
                        className="rounded-lg border border-slate-200/80 bg-white p-3 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] font-semibold text-slate-600">
                              {item.id}
                            </span>
                            <CoordinationStatusBadge
                              status={decision.newStatus}
                            />
                          </div>
                          <span className="font-mono text-[11px] text-slate-400">
                            {decision.decidedAt}
                          </span>
                        </div>
                        <p className="mt-1 font-medium text-slate-800">
                          {decision.actor}
                        </p>
                        <p className="mt-0.5 leading-relaxed text-slate-600">
                          {decision.reason}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {/* SECTION 5: MEDICAL INQUIRY HISTORY (REUSES EXISTING INQUIRY RECORDS & DRAWER) */}
      <section
        aria-labelledby="hcp-inquiry-history-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h3
                id="hcp-inquiry-history-heading"
                className="text-sm font-semibold text-slate-900 sm:text-base"
              >
                Medical Inquiry History
              </h3>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-200/80 tabular-nums">
                {inquiries.length}{" "}
                {inquiries.length === 1 ? "inquiry" : "inquiries"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              All Medical Inquiries linked to{" "}
              <span className="font-mono font-medium text-slate-700">
                {profile.hcpId}
              </span>
              . Select any row to open the existing Inquiry Details panel and
              workflow.
            </p>
          </div>
        </div>

        {inquiries.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <FileTextIcon className="h-5 w-5" />
            </div>
            <h4 className="mt-3 text-sm font-semibold text-slate-900">
              No Medical Inquiries Recorded
            </h4>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              {profile.fullName} has no recorded Medical Inquiries in the
              current workspace. Multi-channel engagements in the Interaction
              History below do not automatically create medical inquiries.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left">
              <thead className="bg-slate-50/80">
                <tr>
                  <th
                    scope="col"
                    className="whitespace-nowrap py-3 pr-3 pl-5 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Inquiry ID
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Topic
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Product
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Priority
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Current Status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Submission Date
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap py-3 pr-5 pl-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {inquiries.map((inquiry) => {
                  const dateInfo = getInquiryDateInfo(inquiry);
                  return (
                    <tr
                      key={inquiry.id}
                      onClick={() => onSelectInquiry(inquiry)}
                      className="group cursor-pointer transition-colors hover:bg-slate-50/90"
                    >
                      <td className="whitespace-nowrap py-3.5 pr-3 pl-5 font-mono text-xs font-semibold text-blue-700 tabular-nums">
                        {inquiry.id}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-sm font-medium text-slate-900">
                          {inquiry.topic}
                        </div>
                        <div className="max-w-md truncate text-xs text-slate-500">
                          {inquiry.questionSummary}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-sm font-medium text-slate-800">
                        {inquiry.productName}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <PriorityBadge priority={inquiry.priority} />
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        {processingInquiryIds.has(inquiry.id) ? (
                          <ProcessingStatusBadge />
                        ) : (
                          <StatusBadge status={inquiry.status} />
                        )}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <div className="font-mono text-xs text-slate-700 tabular-nums">
                          {dateInfo.displayDate}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          via {inquiry.channel}
                        </div>
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-5 pl-3 text-right">
                        <button
                          type="button"
                          aria-label={`Open Inquiry Details for ${inquiry.id}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectInquiry(inquiry);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                        >
                          Open Inquiry Details
                          <ChevronRightIcon className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* SECTION 6: INTERACTION HISTORY (SEPARATE CHRONOLOGICAL MULTI-CHANNEL TIMELINE) */}
      <section
        aria-labelledby="hcp-interaction-history-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div className="border-b border-slate-200 px-5 py-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h3
                  id="hcp-interaction-history-heading"
                  className="text-sm font-semibold text-slate-900 sm:text-base"
                >
                  Interaction History
                </h3>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 tabular-nums">
                  {filteredInteractions.length} of {interactions.length}
                </span>
                <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 ring-1 ring-inset ring-amber-200/80">
                  Synthetic Demonstration Data
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Separate chronological engagement timeline across Field force
                CRM, Contact centre, Web portal, and Marketing automation.
                Meetings, emails, and content views do not automatically become
                medical inquiries.
              </p>
            </div>

            {/* Channel filter buttons */}
            <div
              role="group"
              aria-label="Filter interactions by channel"
              className="flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => setChannelFilter("All")}
                aria-pressed={channelFilter === "All"}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                  channelFilter === "All"
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                All Channels
              </button>
              {INTERACTION_CHANNELS.map((channel) => {
                const count = interactions.filter(
                  (item) => item.channel === channel
                ).length;
                const isSelected = channelFilter === channel;
                return (
                  <button
                    key={channel}
                    type="button"
                    onClick={() => setChannelFilter(channel)}
                    aria-pressed={isSelected}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors tabular-nums ${
                      isSelected
                        ? "bg-blue-700 text-white"
                        : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    {channel} ({count})
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {filteredInteractions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/50 px-6 py-10 text-center">
              <p className="text-sm font-semibold text-slate-800">
                No recorded interactions{" "}
                {channelFilter !== "All" ? `in ${channelFilter}` : ""}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {channelFilter !== "All"
                  ? "Select 'All Channels' to view this HCP's complete synthetic engagement timeline."
                  : "No multi-channel engagement events are recorded for this HCP yet."}
              </p>
              {channelFilter !== "All" && (
                <button
                  type="button"
                  onClick={() => setChannelFilter("All")}
                  className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Show All Channels
                </button>
              )}
            </div>
          ) : (
            <ol
              aria-label="Chronological HCP interaction timeline"
              className="space-y-0"
            >
              {filteredInteractions.map((interaction, index) => {
                const isLast = index === filteredInteractions.length - 1;
                const linkedInquiry = interaction.linkedInquiryId
                  ? inquiryById.get(interaction.linkedInquiryId)
                  : undefined;

                return (
                  <li key={interaction.id} className="relative flex gap-4">
                    {/* Timeline Rail */}
                    <div className="flex flex-col items-center">
                      <span
                        aria-hidden="true"
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ${
                          linkedInquiry
                            ? "bg-blue-50 text-blue-700 ring-blue-200"
                            : "bg-slate-50 text-slate-600 ring-slate-200"
                        }`}
                      >
                        <ChannelIcon
                          channel={interaction.channel}
                          className="h-4 w-4"
                        />
                      </span>
                      {!isLast && (
                        <div
                          aria-hidden="true"
                          className="my-1 w-0.5 flex-1 bg-slate-200"
                        />
                      )}
                    </div>

                    {/* Timeline Card */}
                    <div
                      className={`min-w-0 flex-1 ${isLast ? "pb-0" : "pb-5"}`}
                    >
                      <article className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-colors hover:border-slate-300">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-slate-800 tabular-nums">
                              {interaction.id}
                            </span>
                            <InteractionChannelBadge
                              channel={interaction.channel}
                            />
                            <span className="text-xs font-semibold text-slate-900">
                              {interaction.interactionType}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs text-slate-500 tabular-nums">
                              {interaction.occurredAt}
                            </span>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                              Synthetic
                            </span>
                          </div>
                        </div>

                        <p className="mt-2 text-xs leading-relaxed text-slate-700 sm:text-sm">
                          {interaction.description}
                        </p>

                        {/* Metadata & Genuine Linked Inquiry Pill */}
                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
                          <div className="flex flex-wrap items-center gap-2">
                            {interaction.productOrTopic && (
                              <span className="inline-flex items-center rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-medium text-slate-700 ring-1 ring-inset ring-slate-200/80">
                                {interaction.productOrTopic}
                              </span>
                            )}
                            {interaction.followUpRequired &&
                              interaction.followUpNote && (
                                <span className="inline-flex items-center rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200/80">
                                  Follow-up flagged
                                </span>
                              )}
                          </div>

                          {linkedInquiry ? (
                            <button
                              type="button"
                              onClick={() => onSelectInquiry(linkedInquiry)}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/80 px-2.5 py-1 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-100"
                            >
                              <LinkIcon className="h-3.5 w-3.5 text-blue-700" />
                              Linked Medical Inquiry:{" "}
                              <span className="font-mono tabular-nums">
                                {linkedInquiry.id}
                              </span>
                              <ChevronRightIcon className="h-3.5 w-3.5" />
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Engagement record only &middot; No medical inquiry
                              created
                            </span>
                          )}
                        </div>
                      </article>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </section>
    </div>
  );
}
