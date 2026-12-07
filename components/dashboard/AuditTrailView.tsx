"use client";

import { useMemo, useState } from "react";
import {
  CloseIcon,
  HistoryIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/icons";
import {
  AuditActorTypeBadge,
  AuditEventBadge,
  AuditStatusBadge,
} from "@/components/dashboard/StatusBadges";
import type {
  AuditActorType,
  AuditDomain,
  AuditEventType,
  AuditLogEntry,
  DemoUserProfile,
} from "@/types/inquiry";

const AUDIT_EVENT_TYPES: readonly AuditEventType[] = [
  "Inquiry submitted",
  "AI classification completed",
  "Content retrieved and validated",
  "Workflow routing decision",
  "Reviewer assigned",
  "Draft edited",
  "Response approved",
  "Draft rejected",
  "Inquiry escalated",
  "Final release authorization",
  "Inquiry re-processed",
  "Coordination recommendation generated",
  "Conflict detected",
  "Supporting evidence inspected",
  "Recommendation approved",
  "Recommendation rejected",
  "Recommendation deferred",
  "Medical Affairs review requested",
  "Compliance restriction triggered",
];

const AUDIT_ACTOR_TYPES: readonly AuditActorType[] = [
  "System",
  "Simulated AI",
  "Human Reviewer",
];

const AUDIT_DOMAINS: readonly AuditDomain[] = [
  "Medical Inquiry",
  "Engagement Coordination",
];

function isAuditEventType(value: string): value is AuditEventType {
  return (AUDIT_EVENT_TYPES as readonly string[]).includes(value);
}

function isAuditActorType(value: string): value is AuditActorType {
  return (AUDIT_ACTOR_TYPES as readonly string[]).includes(value);
}

function isAuditDomain(value: string): value is AuditDomain {
  return (AUDIT_DOMAINS as readonly string[]).includes(value);
}

interface AuditTrailViewProps {
  entries: readonly AuditLogEntry[];
  activeUser: DemoUserProfile;
  globalSearchQuery: string;
  initialInquiryFilter?: string;
  initialHcpFilter?: string;
  onSelectInquiryById: (inquiryId: string) => void;
  onSelectHCPById?: (hcpId: string) => void;
  onSelectCoordinationById?: (coordinationId: string) => void;
  onClearGlobalSearch: () => void;
}

export function AuditTrailView({
  entries,
  activeUser,
  globalSearchQuery,
  initialInquiryFilter = "All",
  initialHcpFilter = "All",
  onSelectInquiryById,
  onSelectHCPById,
  onSelectCoordinationById,
  onClearGlobalSearch,
}: AuditTrailViewProps) {
  const [localSearch, setLocalSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState<AuditDomain | "All">("All");
  const [inquiryFilter, setInquiryFilter] =
    useState<string>(initialInquiryFilter);
  const [hcpFilter, setHcpFilter] = useState<string>(initialHcpFilter);
  const [eventFilter, setEventFilter] = useState<AuditEventType | "All">("All");
  const [actorTypeFilter, setActorTypeFilter] = useState<
    AuditActorType | "All"
  >("All");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  const uniqueInquiryIds = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of entries) {
      if (entry.inquiryId) {
        ids.add(entry.inquiryId);
      }
      if (entry.coordinationId) {
        ids.add(entry.coordinationId);
      }
    }
    return Array.from(ids).sort((a, b) => b.localeCompare(a));
  }, [entries]);

  const uniqueHcpIds = useMemo(() => {
    const ids = new Set<string>();
    for (const entry of entries) {
      if (entry.hcpId) {
        ids.add(entry.hcpId);
      }
    }
    return Array.from(ids).sort((a, b) => a.localeCompare(b));
  }, [entries]);

  const humanDecisionCount = useMemo(
    () =>
      entries.filter(
        (e) =>
          e.event === "Response approved" ||
          e.event === "Draft rejected" ||
          e.event === "Inquiry escalated" ||
          e.event === "Final release authorization" ||
          e.event === "Recommendation approved" ||
          e.event === "Recommendation rejected" ||
          e.event === "Recommendation deferred" ||
          e.event === "Medical Affairs review requested"
      ).length,
    [entries]
  );

  const coordinationEventCount = useMemo(
    () => entries.filter((e) => e.domain === "Engagement Coordination").length,
    [entries]
  );

  const effectiveSearch = (localSearch || globalSearchQuery)
    .trim()
    .toLowerCase();

  const filteredEntries = useMemo(() => {
    const matches = entries.filter((entry) => {
      const entryDomain: AuditDomain = entry.domain ?? "Medical Inquiry";
      const matchesDomain =
        domainFilter === "All" || entryDomain === domainFilter;
      const matchesInquiry =
        inquiryFilter === "All" ||
        entry.inquiryId === inquiryFilter ||
        entry.coordinationId === inquiryFilter;
      const matchesHcp = hcpFilter === "All" || entry.hcpId === hcpFilter;
      const matchesEvent = eventFilter === "All" || entry.event === eventFilter;
      const matchesActorType =
        actorTypeFilter === "All" || entry.actorType === actorTypeFilter;
      const matchesSearch =
        effectiveSearch.length === 0 ||
        entry.inquiryId.toLowerCase().includes(effectiveSearch) ||
        (entry.hcpId?.toLowerCase().includes(effectiveSearch) ?? false) ||
        (entry.coordinationId?.toLowerCase().includes(effectiveSearch) ??
          false) ||
        (entry.relatedReferenceIds?.some((ref) =>
          ref.toLowerCase().includes(effectiveSearch)
        ) ??
          false) ||
        entry.event.toLowerCase().includes(effectiveSearch) ||
        entry.actor.toLowerCase().includes(effectiveSearch) ||
        entry.details.toLowerCase().includes(effectiveSearch) ||
        (entry.decisionReason?.toLowerCase().includes(effectiveSearch) ??
          false) ||
        entry.id.toLowerCase().includes(effectiveSearch);

      return (
        matchesDomain &&
        matchesInquiry &&
        matchesHcp &&
        matchesEvent &&
        matchesActorType &&
        matchesSearch
      );
    });

    return sortOrder === "newest" ? [...matches].reverse() : matches;
  }, [
    entries,
    domainFilter,
    inquiryFilter,
    hcpFilter,
    eventFilter,
    actorTypeFilter,
    effectiveSearch,
    sortOrder,
  ]);

  const hasActiveFilters =
    domainFilter !== "All" ||
    inquiryFilter !== "All" ||
    hcpFilter !== "All" ||
    eventFilter !== "All" ||
    actorTypeFilter !== "All" ||
    localSearch.trim().length > 0 ||
    globalSearchQuery.trim().length > 0;

  function handleReset() {
    setLocalSearch("");
    setDomainFilter("All");
    setInquiryFilter("All");
    setHcpFilter("All");
    setEventFilter("All");
    setActorTypeFilter("All");
    if (globalSearchQuery.trim().length > 0) {
      onClearGlobalSearch();
    }
  }

  return (
    <div className="space-y-5">
      {/* Append-Only Audit Integrity Banner */}
      <section
        aria-label="Append-only audit trail governance notice"
        className="flex flex-col gap-3 rounded-xl border border-blue-200/90 bg-blue-50/45 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheckIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-700" />
          <div className="text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              Append-Only Compliance Audit Log (Prototype / Session Data) &middot;
              Viewing as {activeUser.roleTitle} ({activeUser.accessLabel})
            </p>
            <p className="mt-0.5">
              Every medical inquiry event, simulated AI step, conflict alert,
              evidence inspection, compliance restriction, and human decision is
              appended sequentially with Event ID, HCP ID, actor role, and
              rationale. Prior entries are never edited or overwritten in-session;
              prototype data resets on full page reload.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2 text-xs">
          <span className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700 tabular-nums">
            {entries.length} Total Events
          </span>
          <span className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 font-medium text-teal-800 tabular-nums">
            {humanDecisionCount} Human Decisions
          </span>
          <span className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1 font-medium text-violet-800 tabular-nums">
            {coordinationEventCount} Coordination Events
          </span>
        </div>
      </section>

      {/* Audit Trail Table Section */}
      <section
        aria-labelledby="audit-trail-table-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="audit-trail-table-heading"
                className="text-sm font-semibold text-slate-900 sm:text-base"
              >
                Recorded Workflow, Coordination &amp; Decision Events
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                Showing {filteredEntries.length} of {entries.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="audit-sort-order"
                className="text-xs font-medium text-slate-500"
              >
                Order
              </label>
              <select
                id="audit-sort-order"
                value={sortOrder}
                onChange={(e) =>
                  setSortOrder(
                    e.target.value === "oldest" ? "oldest" : "newest"
                  )
                }
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First (Chronological)</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Local Search */}
            <div className="relative w-full sm:w-52">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Filter audit entries..."
                aria-label="Filter audit log entries"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  aria-label="Clear audit search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Domain Filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="audit-domain-filter"
                className="text-xs font-medium text-slate-500"
              >
                Module
              </label>
              <select
                id="audit-domain-filter"
                value={domainFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isAuditDomain(val)) {
                    setDomainFilter(val);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Modules</option>
                {AUDIT_DOMAINS.map((domain) => (
                  <option key={domain} value={domain}>
                    {domain}
                  </option>
                ))}
              </select>
            </div>

            {/* HCP Filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="audit-hcp-filter"
                className="text-xs font-medium text-slate-500"
              >
                HCP
              </label>
              <select
                id="audit-hcp-filter"
                value={hcpFilter}
                onChange={(e) => setHcpFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All HCPs</option>
                {uniqueHcpIds.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>

            {/* Inquiry / Case Filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="audit-inquiry-filter"
                className="text-xs font-medium text-slate-500"
              >
                Case
              </label>
              <select
                id="audit-inquiry-filter"
                value={inquiryFilter}
                onChange={(e) => setInquiryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Cases</option>
                {uniqueInquiryIds.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </div>

            {/* Event Filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="audit-event-filter"
                className="text-xs font-medium text-slate-500"
              >
                Event
              </label>
              <select
                id="audit-event-filter"
                value={eventFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isAuditEventType(val)) {
                    setEventFilter(val);
                  }
                }}
                className="max-w-[220px] rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Events</option>
                {AUDIT_EVENT_TYPES.map((evt) => (
                  <option key={evt} value={evt}>
                    {evt}
                  </option>
                ))}
              </select>
            </div>

            {/* Actor Type Filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="audit-actor-filter"
                className="text-xs font-medium text-slate-500"
              >
                Actor
              </label>
              <select
                id="audit-actor-filter"
                value={actorTypeFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isAuditActorType(val)) {
                    setActorTypeFilter(val);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Actors</option>
                {AUDIT_ACTOR_TYPES.map((actorType) => (
                  <option key={actorType} value={actorType}>
                    {actorType}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Table or Empty State */}
        {filteredEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <HistoryIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No audit entries match your filters
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Clear your search or filter selections to inspect the complete
              append-only audit trail.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleReset}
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
                    Event ID
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    HCP &amp; Related Refs
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Event
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Actor &amp; Role
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Timestamp
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Status Transition
                  </th>
                  <th
                    scope="col"
                    className="py-3 pr-5 pl-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Decision Reason / Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredEntries.map((entry) => {
                  const isInquiryRef = entry.inquiryId.startsWith("MI-");
                  const entryHcpId = entry.hcpId;
                  const entryCoordId = entry.coordinationId;
                  return (
                    <tr
                      key={entry.id}
                      className="align-top transition-colors hover:bg-slate-50/70"
                    >
                      <td className="whitespace-nowrap py-3.5 pr-3 pl-5">
                        <div className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                          {entry.id}
                        </div>
                        <div className="font-mono text-[10px] text-slate-400 tabular-nums">
                          #{entry.sequence}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <div className="flex flex-col items-start gap-1">
                          {entryHcpId &&
                            (onSelectHCPById ? (
                              <button
                                type="button"
                                onClick={() => onSelectHCPById(entryHcpId)}
                                className="font-mono text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline tabular-nums"
                              >
                                {entryHcpId}
                              </button>
                            ) : (
                              <span className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
                                {entryHcpId}
                              </span>
                            ))}
                          {entryCoordId &&
                            (onSelectCoordinationById ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onSelectCoordinationById(entryCoordId)
                                }
                                className="font-mono text-[11px] font-medium text-indigo-700 hover:text-indigo-900 hover:underline tabular-nums"
                              >
                                {entryCoordId}
                              </button>
                            ) : (
                              <span className="font-mono text-[11px] font-medium text-slate-600 tabular-nums">
                                {entryCoordId}
                              </span>
                            ))}
                          {isInquiryRef ? (
                            <button
                              type="button"
                              onClick={() => onSelectInquiryById(entry.inquiryId)}
                              className="font-mono text-[11px] font-medium text-blue-600 hover:text-blue-900 hover:underline tabular-nums"
                            >
                              {entry.inquiryId}
                            </button>
                          ) : !entryCoordId ? (
                            <span className="font-mono text-[11px] font-medium text-slate-600 tabular-nums">
                              {entry.inquiryId}
                            </span>
                          ) : null}
                          {entry.relatedReferenceIds &&
                            entry.relatedReferenceIds.length > 0 && (
                              <span className="font-mono text-[10px] text-slate-400">
                                Refs: {entry.relatedReferenceIds.slice(0, 3).join(", ")}
                              </span>
                            )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        <AuditEventBadge event={entry.event} />
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-xs font-medium text-slate-900">
                          {entry.actor}
                        </div>
                        <div className="mt-1">
                          <AuditActorTypeBadge actorType={entry.actorType} />
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-slate-600 tabular-nums">
                        {entry.timestamp}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        {entry.previousStatus || entry.newStatus ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            {entry.previousStatus ? (
                              <AuditStatusBadge status={entry.previousStatus} />
                            ) : (
                              <span className="text-xs text-slate-400">
                                Initial
                              </span>
                            )}
                            <span className="text-xs text-slate-400">
                              &rarr;
                            </span>
                            {entry.newStatus && (
                              <AuditStatusBadge status={entry.newStatus} />
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">&mdash;</span>
                        )}
                      </td>
                      <td className="min-w-[260px] max-w-md py-3.5 pr-5 pl-3 text-xs leading-relaxed text-slate-700">
                        <p>{entry.details}</p>
                        {entry.decisionReason &&
                          !entry.details.includes(entry.decisionReason) && (
                            <p className="mt-1 text-[11px] font-medium text-slate-500">
                              Reason: {entry.decisionReason}
                            </p>
                          )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
