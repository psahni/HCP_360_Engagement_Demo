"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClockIcon,
  CloseIcon,
  CoordinationIcon,
  LockIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/icons";
import {
  ConflictRiskBadge,
  CoordinationStatusBadge,
  InteractionChannelBadge,
  NextBestActionBadge,
  OutreachActivityTypeBadge,
} from "@/components/dashboard/StatusBadges";
import {
  COORDINATION_STATUSES,
  isCoordinationStatus,
} from "@/data/mock-coordination";
import {
  INTERACTION_CHANNELS,
  isInteractionChannel,
} from "@/data/mock-hcps";
import type {
  CoordinationItem,
  CoordinationStatus,
} from "@/types/coordination";
import type { InteractionChannel } from "@/types/hcp";
import type { DemoUserProfile } from "@/types/inquiry";

interface EngagementCoordinationViewProps {
  items: readonly CoordinationItem[];
  totalRecentInteractions: number;
  activeUser: DemoUserProfile;
  globalSearchQuery: string;
  onSelectCoordination: (item: CoordinationItem) => void;
  onSelectHCP: (hcpId: string) => void;
  onOpenProposeModal: () => void;
  onClearGlobalSearch: () => void;
}

export function EngagementCoordinationView({
  items,
  totalRecentInteractions,
  activeUser,
  globalSearchQuery,
  onSelectCoordination,
  onSelectHCP,
  onOpenProposeModal,
  onClearGlobalSearch,
}: EngagementCoordinationViewProps) {
  const [localSearch, setLocalSearch] = useState("");
  const [countryFilter, setCountryFilter] = useState<string>("All");
  const [channelFilter, setChannelFilter] = useState<
    InteractionChannel | "All"
  >("All");
  const [topicFilter, setTopicFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<CoordinationStatus | "All">(
    "All"
  );

  // KPI computations (strictly derived from live data)
  const kpis = useMemo(() => {
    const hcpsWithOverlap = new Set(
      items.filter((item) => item.conflicts.length > 0).map((item) => item.hcpId)
    ).size;

    const pendingDecisions = items.filter(
      (item) =>
        item.status === "Pending Decision" ||
        item.status === "Conflict Flagged" ||
        item.status === "Compliance Blocked" ||
        item.status === "Medical Affairs Review Requested"
    ).length;

    const approvedRecommendations = items.filter(
      (item) => item.status === "Approved"
    ).length;

    return {
      totalRecentInteractions,
      hcpsWithOverlap,
      pendingDecisions,
      approvedRecommendations,
    };
  }, [items, totalRecentInteractions]);

  const availableCountries = useMemo(() => {
    const set = new Set(items.map((item) => item.country));
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const availableTopics = useMemo(() => {
    const set = new Set<string>();
    for (const item of items) {
      set.add(item.recentTopic);
      if (item.proposedOutreach.topic) {
        set.add(item.proposedOutreach.topic);
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [items]);

  const effectiveSearch = (localSearch || globalSearchQuery)
    .trim()
    .toLowerCase();

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCountry =
        countryFilter === "All" || item.country === countryFilter;

      const matchesChannel =
        channelFilter === "All" ||
        item.lastInteractionChannel === channelFilter ||
        item.proposedOutreach.proposedChannel === channelFilter ||
        item.proposedOutreach.concurrentProposal?.channel === channelFilter;

      const matchesTopic =
        topicFilter === "All" ||
        item.recentTopic === topicFilter ||
        item.proposedOutreach.topic === topicFilter;

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesSearch =
        effectiveSearch.length === 0 ||
        item.hcpName.toLowerCase().includes(effectiveSearch) ||
        item.hcpId.toLowerCase().includes(effectiveSearch) ||
        item.id.toLowerCase().includes(effectiveSearch) ||
        item.specialty.toLowerCase().includes(effectiveSearch) ||
        item.country.toLowerCase().includes(effectiveSearch) ||
        item.productName.toLowerCase().includes(effectiveSearch) ||
        item.recentTopic.toLowerCase().includes(effectiveSearch) ||
        item.proposedOutreach.topic.toLowerCase().includes(effectiveSearch) ||
        item.recommendation.recommendedAction
          .toLowerCase()
          .includes(effectiveSearch);

      return (
        matchesCountry &&
        matchesChannel &&
        matchesTopic &&
        matchesStatus &&
        matchesSearch
      );
    });
  }, [
    items,
    countryFilter,
    channelFilter,
    topicFilter,
    statusFilter,
    effectiveSearch,
  ]);

  const hasActiveFilters =
    countryFilter !== "All" ||
    channelFilter !== "All" ||
    topicFilter !== "All" ||
    statusFilter !== "All" ||
    localSearch.trim().length > 0 ||
    globalSearchQuery.trim().length > 0;

  function handleResetFilters() {
    setLocalSearch("");
    setCountryFilter("All");
    setChannelFilter("All");
    setTopicFilter("All");
    setStatusFilter("All");
    if (globalSearchQuery.trim().length > 0) {
      onClearGlobalSearch();
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Cards */}
      <section aria-label="Engagement coordination summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Card 1: Total recent HCP interactions */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium text-slate-500">
                Total Recent HCP Interactions
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100">
                <CoordinationIcon className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {kpis.totalRecentInteractions}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Synthetic touchpoints across 4 engagement channels
              </p>
            </div>
          </div>

          {/* Card 2: HCPs with overlapping outreach */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium text-slate-500">
                HCPs with Overlapping Outreach
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/70">
                <AlertTriangleIcon className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-semibold tracking-tight text-amber-900 tabular-nums">
                {kpis.hcpsWithOverlap}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Flagged by deterministic conflict or guardrail rules
              </p>
            </div>
          </div>

          {/* Card 3: Pending coordination decisions */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium text-slate-500">
                Pending Coordination Decisions
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700 ring-1 ring-inset ring-indigo-100">
                <ClockIcon className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-semibold tracking-tight text-slate-900 tabular-nums">
                {kpis.pendingDecisions}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Awaiting human review, hold, or Medical Affairs input
              </p>
            </div>
          </div>

          {/* Card 4: Approved recommendations */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
            <div className="flex items-start justify-between gap-3">
              <p className="text-xs font-medium text-slate-500">
                Approved Recommendations
              </p>
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                <CheckCircleIcon className="h-4.5 w-4.5" />
              </div>
            </div>
            <div className="mt-3">
              <p className="text-3xl font-semibold tracking-tight text-emerald-800 tabular-nums">
                {kpis.approvedRecommendations}
              </p>
              <p className="mt-1.5 text-xs text-slate-500">
                Next step approved only &middot; no auto-communication
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Governance & Role Safeguard Banner */}
      <section
        aria-label="Engagement coordination governance safeguards"
        className="flex flex-col gap-3 rounded-xl border border-blue-200/90 bg-blue-50/45 px-4 py-3.5 lg:flex-row lg:items-center lg:justify-between"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheckIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-700" />
          <div className="text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              Human-in-the-Loop Multi-Channel Coordination &middot; Active Role:{" "}
              {activeUser.roleTitle} ({activeUser.accessLabel})
            </p>
            <p className="mt-0.5">
              Unifies synthetic records from <strong>Field force CRM</strong>,{" "}
              <strong>Contact centre</strong>, <strong>Web portal</strong>, and{" "}
              <strong>Marketing automation</strong>. Recommendations are
              simulated AI-assisted suggestions based on explainable rules.
              Approval confirms the next step only &mdash; no emails, calls, or
              messages are sent.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {activeUser.canProposeCoordination ? (
            <button
              type="button"
              onClick={onOpenProposeModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-blue-600/30"
            >
              <PlusIcon className="h-3.5 w-3.5" />
              Propose Outreach Action
            </button>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-500">
              <LockIcon className="h-3.5 w-3.5 text-slate-400" />
              Read-only for {activeUser.roleTitle}
            </span>
          )}
        </div>
      </section>

      {/* Unified Engagement Coordination Table */}
      <section
        aria-labelledby="unified-engagement-table-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        {/* Table Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="unified-engagement-table-heading"
                className="text-sm font-semibold text-slate-900 sm:text-base"
              >
                Unified HCP Engagement &amp; Coordination Queue
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                Showing {filteredItems.length} of {items.length}
              </span>
              <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 ring-1 ring-inset ring-amber-200/80">
                Simulated AI-Assisted
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Select a row to inspect conflicts, compliance guardrails, and
              record human decisions.
            </p>
          </div>

          {/* Search & Multi-Facet Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search */}
            <div className="relative w-full sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search HCP, ID, product, topic..."
                aria-label="Search engagement coordination records"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  aria-label="Clear coordination search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Country filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="coord-country-filter"
                className="text-xs font-medium text-slate-500"
              >
                Country
              </label>
              <select
                id="coord-country-filter"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Countries</option>
                {availableCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            {/* Channel filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="coord-channel-filter"
                className="text-xs font-medium text-slate-500"
              >
                Channel
              </label>
              <select
                id="coord-channel-filter"
                value={channelFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isInteractionChannel(val)) {
                    setChannelFilter(val);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Channels</option>
                {INTERACTION_CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            {/* Topic filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="coord-topic-filter"
                className="text-xs font-medium text-slate-500"
              >
                Topic
              </label>
              <select
                id="coord-topic-filter"
                value={topicFilter}
                onChange={(e) => setTopicFilter(e.target.value)}
                className="max-w-[200px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Topics</option>
                {availableTopics.map((topic) => (
                  <option key={topic} value={topic}>
                    {topic}
                  </option>
                ))}
              </select>
            </div>

            {/* Coordination status filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="coord-status-filter"
                className="text-xs font-medium text-slate-500"
              >
                Status
              </label>
              <select
                id="coord-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isCoordinationStatus(val)) {
                    setStatusFilter(val);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Statuses</option>
                {COORDINATION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Table or Empty State */}
        {filteredItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <CoordinationIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No engagement coordination records match your filters
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Adjust or clear your search, country, channel, topic, or status
              filters to view all synthetic HCP coordination cases.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear filters
              </button>
            )}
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
                    HCP Name
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Specialty
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Country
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
                    Recent Engagement Topic
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Last Interaction Channel
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Last Engagement Date
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Coordination Status
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap py-3 pr-5 pl-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Recommended Next Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    onClick={() => onSelectCoordination(item)}
                    className="group cursor-pointer align-top transition-colors hover:bg-slate-50/90"
                  >
                    {/* 1. HCP Name + ID (clickable to HCP 360° Profile) */}
                    <td className="whitespace-nowrap py-3.5 pr-3 pl-5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectHCP(item.hcpId);
                        }}
                        className="text-left text-sm font-semibold text-blue-700 hover:text-blue-900 hover:underline"
                      >
                        {item.hcpName}
                      </button>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                          {item.hcpId}
                        </span>
                        <span className="text-[10px] text-slate-300">
                          &middot;
                        </span>
                        <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                          {item.id}
                        </span>
                      </div>
                    </td>

                    {/* 2. Specialty */}
                    <td className="whitespace-nowrap px-3 py-3.5 text-xs font-medium text-slate-700">
                      {item.specialty}
                    </td>

                    {/* 3. Country */}
                    <td className="whitespace-nowrap px-3 py-3.5 text-xs text-slate-700">
                      {item.country}
                    </td>

                    {/* 4. Product */}
                    <td className="whitespace-nowrap px-3 py-3.5 text-xs font-semibold text-slate-900">
                      {item.productName}
                    </td>

                    {/* 5. Recent Engagement Topic + proposed activity */}
                    <td className="px-3 py-3.5">
                      <div className="max-w-[200px] text-xs font-medium text-slate-900">
                        {item.recentTopic}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <OutreachActivityTypeBadge
                          activityType={item.proposedOutreach.activityType}
                        />
                        {item.conflicts.length > 0 && (
                          <ConflictRiskBadge risk={item.highestRiskLevel} />
                        )}
                      </div>
                    </td>

                    {/* 6. Last Interaction Channel */}
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <InteractionChannelBadge
                        channel={item.lastInteractionChannel}
                      />
                      {!item.proposedOutreach.noOutboundPlanned && (
                        <div className="mt-1 text-[11px] text-slate-500">
                          Proposed:{" "}
                          <span className="font-medium text-slate-700">
                            {item.proposedOutreach.proposedChannel}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* 7. Last Engagement Date */}
                    <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                      {item.lastEngagementDate}
                    </td>

                    {/* 8. Coordination Status */}
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <CoordinationStatusBadge status={item.status} />
                      {item.conflicts.length > 0 && (
                        <div className="mt-1 text-[11px] text-slate-500 tabular-nums">
                          {item.conflicts.length}{" "}
                          {item.conflicts.length === 1
                            ? "conflict / check"
                            : "conflicts / checks"}
                        </div>
                      )}
                    </td>

                    {/* 9. Recommended Next Action + Inspect action */}
                    <td className="whitespace-nowrap py-3.5 pr-5 pl-3">
                      <div className="flex flex-col items-start gap-2">
                        <NextBestActionBadge
                          action={item.recommendation.recommendedAction}
                        />
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectCoordination(item);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                          >
                            Inspect &amp; Decide
                            <ChevronRightIcon className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectHCP(item.hcpId);
                            }}
                            className="text-[11px] font-medium text-slate-500 hover:text-blue-700 hover:underline"
                          >
                            HCP 360°
                          </button>
                        </div>
                      </div>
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
