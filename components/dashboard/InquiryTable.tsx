"use client";

import {
  ChevronRightIcon,
  FileTextIcon,
  PlusIcon,
} from "@/components/icons";
import {
  PriorityBadge,
  ProcessingStatusBadge,
  StatusBadge,
} from "@/components/dashboard/StatusBadges";
import {
  INQUIRY_PRIORITIES,
  INQUIRY_STATUSES,
  isInquiryPriority,
  isInquiryStatus,
} from "@/data/mock-inquiries";
import type {
  InquiryPriority,
  InquiryStatus,
  MedicalInquiry,
} from "@/types/inquiry";

interface InquiryTableProps {
  heading?: string;
  subtitle?: string;
  inquiries: MedicalInquiry[];
  totalCount: number;
  statusFilter: InquiryStatus | "All";
  priorityFilter: InquiryPriority | "All";
  countryFilter?: string;
  availableCountries?: readonly string[];
  productFilter?: string;
  availableProducts?: readonly string[];
  searchQuery: string;
  processingInquiryIds: ReadonlySet<string>;
  canSubmitInquiry: boolean;
  onStatusFilterChange: (status: InquiryStatus | "All") => void;
  onPriorityFilterChange: (priority: InquiryPriority | "All") => void;
  onCountryFilterChange?: (country: string) => void;
  onProductFilterChange?: (product: string) => void;
  onResetFilters: () => void;
  onSelectInquiry: (inquiry: MedicalInquiry) => void;
  onSelectHCP?: (hcpId: string) => void;
  onOpenNewInquiry: () => void;
}

export function InquiryTable({
  heading = "Recent Medical Inquiries",
  subtitle,
  inquiries,
  totalCount,
  statusFilter,
  priorityFilter,
  countryFilter = "All",
  availableCountries,
  productFilter = "All",
  availableProducts,
  searchQuery,
  processingInquiryIds,
  canSubmitInquiry,
  onStatusFilterChange,
  onPriorityFilterChange,
  onCountryFilterChange,
  onProductFilterChange,
  onResetFilters,
  onSelectInquiry,
  onSelectHCP,
  onOpenNewInquiry,
}: InquiryTableProps) {
  const hasActiveFilters =
    statusFilter !== "All" ||
    priorityFilter !== "All" ||
    countryFilter !== "All" ||
    productFilter !== "All" ||
    searchQuery.trim().length > 0;

  return (
    <section
      aria-labelledby="inquiries-table-heading"
      className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
    >
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <h2
              id="inquiries-table-heading"
              className="text-sm font-semibold text-slate-900 sm:text-base"
            >
              {heading}
            </h2>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              Showing {inquiries.length} of {totalCount}
            </span>
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Status Filter */}
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="status-filter"
              className="text-xs font-medium text-slate-500"
            >
              Status
            </label>
            <select
              id="status-filter"
              value={statusFilter}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "All" || isInquiryStatus(value)) {
                  onStatusFilterChange(value);
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              <option value="All">All Statuses</option>
              {INQUIRY_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {/* Priority Filter */}
          <div className="flex items-center gap-1.5">
            <label
              htmlFor="priority-filter"
              className="text-xs font-medium text-slate-500"
            >
              Priority
            </label>
            <select
              id="priority-filter"
              value={priorityFilter}
              onChange={(e) => {
                const value = e.target.value;
                if (value === "All" || isInquiryPriority(value)) {
                  onPriorityFilterChange(value);
                }
              }}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              <option value="All">All Priorities</option>
              {INQUIRY_PRIORITIES.map((priority) => (
                <option key={priority} value={priority}>
                  {priority}
                </option>
              ))}
            </select>
          </div>

          {/* Optional Product Filter */}
          {availableProducts && onProductFilterChange && (
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="product-filter"
                className="text-xs font-medium text-slate-500"
              >
                Product
              </label>
              <select
                id="product-filter"
                value={productFilter}
                onChange={(e) => onProductFilterChange(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Products</option>
                {availableProducts.map((product) => (
                  <option key={product} value={product}>
                    {product}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Optional Country Filter */}
          {availableCountries && onCountryFilterChange && (
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="country-filter"
                className="text-xs font-medium text-slate-500"
              >
                Country
              </label>
              <select
                id="country-filter"
                value={countryFilter}
                onChange={(e) => onCountryFilterChange(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Countries</option>
                {availableCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              Reset filters
            </button>
          )}

          {/* New Inquiry primary CTA */}
          <button
            type="button"
            disabled={!canSubmitInquiry}
            title={
              canSubmitInquiry
                ? "Submit a new simulated HCP medical inquiry"
                : "Read-only role cannot submit inquiries"
            }
            onClick={onOpenNewInquiry}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold shadow-xs transition-colors focus:outline-none focus:ring-2 focus:ring-blue-600/30 sm:text-sm ${
              canSubmitInquiry
                ? "bg-blue-700 text-white hover:bg-blue-800"
                : "cursor-not-allowed bg-slate-200 text-slate-500"
            }`}
          >
            <PlusIcon className="h-4 w-4" />
            New Inquiry
          </button>
        </div>
      </div>

      {/* Data Table or Empty State */}
      {inquiries.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FileTextIcon className="h-5 w-5" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No matching inquiries found
          </h3>
          <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
            No medical inquiries match your current search or filter selection.
            Try clearing a filter or adjusting your search query.
          </p>
          {/* Optional Product Filter */}
          {availableProducts && onProductFilterChange && (
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="product-filter"
                className="text-xs font-medium text-slate-500"
              >
                Product
              </label>
              <select
                id="product-filter"
                value={productFilter}
                onChange={(e) => onProductFilterChange(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Products</option>
                {availableProducts.map((product) => (
                  <option key={product} value={product}>
                    {product}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Optional Country Filter */}
          {availableCountries && onCountryFilterChange && (
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="country-filter"
                className="text-xs font-medium text-slate-500"
              >
                Country
              </label>
              <select
                id="country-filter"
                value={countryFilter}
                onChange={(e) => onCountryFilterChange(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Countries</option>
                {availableCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 rounded-lg border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-700 shadow-xs transition-colors hover:bg-slate-50"
            >
              Clear all filters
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
                  Status
                </th>
                <th
                  scope="col"
                  className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                >
                  Received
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
              {inquiries.map((inquiry) => (
                <tr
                  key={inquiry.id}
                  onClick={() => onSelectInquiry(inquiry)}
                  className="group cursor-pointer transition-colors hover:bg-slate-50/90"
                >
                  <td className="whitespace-nowrap py-3.5 pr-3 pl-5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectInquiry(inquiry);
                      }}
                      className="rounded font-mono text-xs font-semibold text-blue-700 underline-offset-2 hover:text-blue-900 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600/25 tabular-nums"
                    >
                      {inquiry.id}
                    </button>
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
                        className="text-left text-sm font-medium text-slate-900 underline-offset-2 transition-colors hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-blue-600/25 rounded"
                      >
                        {inquiry.hcpName}
                      </button>
                    ) : (
                      <div className="text-sm font-medium text-slate-900">
                        {inquiry.hcpName}
                      </div>
                    )}
                    <div className="text-[11px] text-slate-500">
                      {inquiry.hcpId ? (
                        <>
                          <span className="font-mono">{inquiry.hcpId}</span>{" "}
                          &middot; {inquiry.channel}
                        </>
                      ) : (
                        inquiry.channel
                      )}
                    </div>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-sm text-slate-700">
                    {inquiry.specialty}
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
                  <td className="whitespace-nowrap py-3.5 pr-5 pl-3 text-right">
                    <button
                      type="button"
                      aria-label={`View details for ${inquiry.id} (${inquiry.hcpName})`}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectInquiry(inquiry);
                      }}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                    >
                      View Details
                      <ChevronRightIcon className="h-3.5 w-3.5 text-slate-400 group-hover:text-blue-600" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
