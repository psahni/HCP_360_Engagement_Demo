"use client";

import { useMemo, useState } from "react";
import {
  ChevronRightIcon,
  ClipboardCheckIcon,
  CloseIcon,
  LockIcon,
  SearchIcon,
  ShieldCheckIcon,
} from "@/components/icons";
import {
  PriorityBadge,
  ProcessingStatusBadge,
  StatusBadge,
} from "@/components/dashboard/StatusBadges";
import { INQUIRY_PRIORITIES, isInquiryPriority } from "@/data/mock-inquiries";
import {
  getAssignedReviewer,
  REVIEW_QUEUE_STATUSES,
} from "@/lib/review-workflow";
import type {
  DemoUserProfile,
  InquiryPriority,
  InquiryStatus,
  MedicalInquiry,
} from "@/types/inquiry";

interface ReviewQueueViewProps {
  queueInquiries: readonly MedicalInquiry[];
  activeUser: DemoUserProfile;
  globalSearchQuery: string;
  processingInquiryIds: ReadonlySet<string>;
  onOpenReview: (inquiry: MedicalInquiry) => void;
  onSelectHCP?: (hcpId: string) => void;
  onClearGlobalSearch: () => void;
}

function isQueueStatus(value: string): value is InquiryStatus {
  return (REVIEW_QUEUE_STATUSES as readonly string[]).includes(value);
}

export function ReviewQueueView({
  queueInquiries,
  activeUser,
  globalSearchQuery,
  processingInquiryIds,
  onOpenReview,
  onSelectHCP,
  onClearGlobalSearch,
}: ReviewQueueViewProps) {
  const [queueSearch, setQueueSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<InquiryStatus | "All">(
    "All"
  );
  const [priorityFilter, setPriorityFilter] = useState<InquiryPriority | "All">(
    "All"
  );

  const effectiveSearch = (queueSearch || globalSearchQuery).trim().toLowerCase();

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const status of REVIEW_QUEUE_STATUSES) {
      counts[status] = 0;
    }
    for (const inquiry of queueInquiries) {
      counts[inquiry.status] = (counts[inquiry.status] ?? 0) + 1;
    }
    return counts;
  }, [queueInquiries]);

  const filteredQueue = useMemo(() => {
    return queueInquiries.filter((inquiry) => {
      const assigned = getAssignedReviewer(inquiry).toLowerCase();
      const matchesSearch =
        effectiveSearch.length === 0 ||
        inquiry.id.toLowerCase().includes(effectiveSearch) ||
        inquiry.hcpName.toLowerCase().includes(effectiveSearch) ||
        inquiry.country.toLowerCase().includes(effectiveSearch) ||
        inquiry.topic.toLowerCase().includes(effectiveSearch) ||
        inquiry.productName.toLowerCase().includes(effectiveSearch) ||
        assigned.includes(effectiveSearch);

      const matchesStatus =
        statusFilter === "All" || inquiry.status === statusFilter;

      const matchesPriority =
        priorityFilter === "All" || inquiry.priority === priorityFilter;

      return matchesSearch && matchesStatus && matchesPriority;
    });
  }, [queueInquiries, effectiveSearch, statusFilter, priorityFilter]);

  const hasActiveFilters =
    statusFilter !== "All" ||
    priorityFilter !== "All" ||
    queueSearch.trim().length > 0 ||
    globalSearchQuery.trim().length > 0;

  function handleResetFilters() {
    setQueueSearch("");
    setStatusFilter("All");
    setPriorityFilter("All");
    if (globalSearchQuery.trim().length > 0) {
      onClearGlobalSearch();
    }
  }

  return (
    <div className="space-y-5">
      {/* Role & Simulated Access Governance Banner */}
      <section
        aria-label="Simulated role and compliance notice"
        className={`flex flex-col gap-3 rounded-xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between ${
          activeUser.canApproveResponse
            ? "border-teal-200/90 bg-teal-50/50"
            : "border-amber-200/90 bg-amber-50/50"
        }`}
      >
        <div className="flex items-start gap-2.5">
          {activeUser.canApproveResponse ? (
            <ShieldCheckIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-teal-700" />
          ) : (
            <LockIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-amber-700" />
          )}
          <div className="text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              Active Simulated Role: {activeUser.roleTitle} (
              {activeUser.accessLabel})
            </p>
            <p className="mt-0.5">
              {activeUser.permissionSummary}{" "}
              <span className="font-medium text-slate-600">
                Simulated role controls for prototype demonstration only — not
                production authentication. No response is ever approved or sent
                automatically.
              </span>
            </p>
          </div>
        </div>
      </section>

      {/* Queue Status Quick-Filter Cards */}
      <section aria-label="Review queue breakdown by status">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <button
            type="button"
            onClick={() => setStatusFilter("All")}
            className={`rounded-xl border p-3.5 text-left transition-colors ${
              statusFilter === "All"
                ? "border-blue-300 bg-blue-50/60 ring-1 ring-blue-200"
                : "border-slate-200/90 bg-white hover:border-slate-300"
            }`}
          >
            <p className="text-[11px] font-medium text-slate-500">
              Total in Queue
            </p>
            <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
              {queueInquiries.length}
            </p>
          </button>

          {REVIEW_QUEUE_STATUSES.map((status) => {
            const isSelected = statusFilter === status;
            return (
              <button
                key={status}
                type="button"
                onClick={() =>
                  setStatusFilter(isSelected ? "All" : status)
                }
                className={`rounded-xl border p-3.5 text-left transition-colors ${
                  isSelected
                    ? "border-blue-300 bg-blue-50/60 ring-1 ring-blue-200"
                    : "border-slate-200/90 bg-white hover:border-slate-300"
                }`}
              >
                <p className="truncate text-[11px] font-medium text-slate-500">
                  {status}
                </p>
                <p className="mt-1 text-xl font-semibold text-slate-900 tabular-nums">
                  {statusCounts[status] ?? 0}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Review Queue Table Container */}
      <section
        aria-labelledby="review-queue-table-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="review-queue-table-heading"
                className="text-sm font-semibold text-slate-900 sm:text-base"
              >
                Inquiries Requiring Human Action
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                Showing {filteredQueue.length} of {queueInquiries.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Excludes unprocessed (New) intake items and closed (Resolved)
              records. Open any inquiry to inspect AI reasoning, approved
              evidence, and record a human decision.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Queue Search */}
            <div className="relative w-full sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={queueSearch}
                onChange={(e) => setQueueSearch(e.target.value)}
                placeholder="Filter queue..."
                aria-label="Filter review queue by ID, HCP, topic, country, or reviewer"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {queueSearch && (
                <button
                  type="button"
                  onClick={() => setQueueSearch("")}
                  aria-label="Clear queue filter"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Status Filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="queue-status-filter"
                className="text-xs font-medium text-slate-500"
              >
                Status
              </label>
              <select
                id="queue-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isQueueStatus(val)) {
                    setStatusFilter(val);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Queue Statuses</option>
                {REVIEW_QUEUE_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </div>

            {/* Priority Filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="queue-priority-filter"
                className="text-xs font-medium text-slate-500"
              >
                Priority
              </label>
              <select
                id="queue-priority-filter"
                value={priorityFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isInquiryPriority(val)) {
                    setPriorityFilter(val);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Priorities</option>
                {INQUIRY_PRIORITIES.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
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
        {filteredQueue.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <ClipboardCheckIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No inquiries match this review queue filter
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Try clearing your search or status/priority filters to view all
              inquiries currently awaiting Medical Affairs attention.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs hover:bg-slate-50"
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
                    Inquiry ID
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    HCP Name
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
                    Inquiry Topic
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
                    Date Received
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Assigned Reviewer / Role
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
                {filteredQueue.map((inquiry) => {
                  const assigned = getAssignedReviewer(inquiry);
                  return (
                    <tr
                      key={inquiry.id}
                      onClick={() => onOpenReview(inquiry)}
                      className="group cursor-pointer transition-colors hover:bg-slate-50/90"
                    >
                      <td className="whitespace-nowrap py-3.5 pr-3 pl-5 font-mono text-xs font-semibold text-blue-700 tabular-nums">
                        {inquiry.id}
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5">
                        {inquiry.hcpId && onSelectHCP ? (
                          <button
                            type="button"
                            aria-label={`Open HCP 360 profile for ${inquiry.hcpName}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              if (inquiry.hcpId) {
                                onSelectHCP(inquiry.hcpId);
                              }
                            }}
                            className="rounded text-left text-sm font-medium text-slate-900 underline-offset-2 transition-colors hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600/25"
                          >
                            {inquiry.hcpName}
                          </button>
                        ) : (
                          <div className="text-sm font-medium text-slate-900">
                            {inquiry.hcpName}
                          </div>
                        )}
                        <div className="text-[11px] text-slate-500">
                          {inquiry.specialty} &middot; {inquiry.channel}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3.5 text-sm text-slate-600">
                        {inquiry.country}
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="text-sm font-medium text-slate-800">
                          {inquiry.topic}
                        </div>
                        <div className="text-[11px] font-medium text-slate-500">
                          Product: {inquiry.productName}
                        </div>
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
                      <td className="whitespace-nowrap px-3 py-3.5 text-xs text-slate-500">
                        {inquiry.receivedAt}
                      </td>
                      <td className="max-w-[240px] px-3 py-3.5 text-xs leading-snug text-slate-700">
                        {assigned}
                      </td>
                      <td className="whitespace-nowrap py-3.5 pr-5 pl-3 text-right">
                        <button
                          type="button"
                          aria-label={`${
                            activeUser.canApproveResponse
                              ? "Review"
                              : "Inspect"
                          } ${inquiry.id} (${inquiry.hcpName})`}
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenReview(inquiry);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100/80"
                        >
                          {activeUser.canApproveResponse
                            ? "Review"
                            : "Inspect"}
                          <ChevronRightIcon className="h-3.5 w-3.5 text-blue-600" />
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
    </div>
  );
}
