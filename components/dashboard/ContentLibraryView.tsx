"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangleIcon,
  BookOpenIcon,
  CheckCircleIcon,
  CloseIcon,
  LockIcon,
  SearchIcon,
  ShieldCheckIcon,
  SlashCircleIcon,
} from "@/components/icons";
import {
  ClassificationCategoryBadge,
  DocumentApprovalBadge,
} from "@/components/dashboard/StatusBadges";
import {
  APPROVED_CONTENT_LIBRARY,
  CONTENT_VALIDATION_REFERENCE_DATE,
} from "@/data/approved-content";
import type {
  ApprovedContentDocument,
  ContentApprovalStatus,
} from "@/types/inquiry";

interface ContentLibraryViewProps {
  globalSearchQuery: string;
  onClearGlobalSearch: () => void;
}

type EligibilityBucket = "Active & Eligible" | "Excluded";

function evaluateDocumentEligibility(doc: ApprovedContentDocument): {
  bucket: EligibilityBucket;
  reason: string;
} {
  if (doc.approvalStatus !== "Approved") {
    return {
      bucket: "Excluded",
      reason:
        doc.approvalStatus === "Expired"
          ? `Expired on ${doc.expiryDate} — never cited as approved evidence.`
          : `Status is "${doc.approvalStatus}" — excluded until formal Medical & Regulatory approval.`,
    };
  }
  if (CONTENT_VALIDATION_REFERENCE_DATE < doc.effectiveDate) {
    return {
      bucket: "Excluded",
      reason: `Future-effective (${doc.effectiveDate}) — ineligible prior to effective date (ref ${CONTENT_VALIDATION_REFERENCE_DATE}).`,
    };
  }
  if (CONTENT_VALIDATION_REFERENCE_DATE > doc.expiryDate) {
    return {
      bucket: "Excluded",
      reason: `Past expiry date (${doc.expiryDate}) — excluded from valid evidence.`,
    };
  }
  return {
    bucket: "Active & Eligible",
    reason: `Approved and active for ${doc.applicableCountries.join(", ")} (${doc.effectiveDate} to ${doc.expiryDate}).`,
  };
}

const APPROVAL_STATUS_OPTIONS: readonly ContentApprovalStatus[] = [
  "Approved",
  "Pending Approval",
  "Draft",
  "Expired",
];

function isApprovalStatusOption(value: string): value is ContentApprovalStatus {
  return (APPROVAL_STATUS_OPTIONS as readonly string[]).includes(value);
}

export function ContentLibraryView({
  globalSearchQuery,
  onClearGlobalSearch,
}: ContentLibraryViewProps) {
  const [localSearch, setLocalSearch] = useState("");
  const [productFilter, setProductFilter] = useState<string>("All");
  const [countryFilter, setCountryFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<
    ContentApprovalStatus | "All"
  >("All");
  const [eligibilityFilter, setEligibilityFilter] = useState<
    EligibilityBucket | "All"
  >("All");

  const products = useMemo(
    () =>
      Array.from(
        new Set(APPROVED_CONTENT_LIBRARY.map((doc) => doc.productName))
      ).sort(),
    []
  );

  const countries = useMemo(
    () =>
      Array.from(
        new Set(
          APPROVED_CONTENT_LIBRARY.flatMap((doc) => doc.applicableCountries)
        )
      ).sort(),
    []
  );

  const enrichedDocs = useMemo(
    () =>
      APPROVED_CONTENT_LIBRARY.map((doc) => ({
        doc,
        eligibility: evaluateDocumentEligibility(doc),
      })),
    []
  );

  const totals = useMemo(() => {
    let activeEligible = 0;
    let pendingOrDraft = 0;
    let expiredOrScheduled = 0;

    for (const { doc, eligibility } of enrichedDocs) {
      if (eligibility.bucket === "Active & Eligible") {
        activeEligible += 1;
      } else if (
        doc.approvalStatus === "Pending Approval" ||
        doc.approvalStatus === "Draft"
      ) {
        pendingOrDraft += 1;
      } else {
        expiredOrScheduled += 1;
      }
    }

    return {
      total: enrichedDocs.length,
      activeEligible,
      pendingOrDraft,
      expiredOrScheduled,
    };
  }, [enrichedDocs]);

  const effectiveSearch = (localSearch || globalSearchQuery)
    .trim()
    .toLowerCase();

  const filteredDocs = useMemo(() => {
    return enrichedDocs.filter(({ doc, eligibility }) => {
      const matchesProduct =
        productFilter === "All" || doc.productName === productFilter;
      const matchesCountry =
        countryFilter === "All" ||
        doc.applicableCountries.includes(countryFilter);
      const matchesStatus =
        statusFilter === "All" || doc.approvalStatus === statusFilter;
      const matchesEligibility =
        eligibilityFilter === "All" ||
        eligibility.bucket === eligibilityFilter;
      const matchesSearch =
        effectiveSearch.length === 0 ||
        doc.id.toLowerCase().includes(effectiveSearch) ||
        doc.title.toLowerCase().includes(effectiveSearch) ||
        doc.productName.toLowerCase().includes(effectiveSearch) ||
        doc.contentSummary.toLowerCase().includes(effectiveSearch) ||
        doc.applicableCountries.some((c) =>
          c.toLowerCase().includes(effectiveSearch)
        ) ||
        doc.coveredCategories.some((cat) =>
          cat.toLowerCase().includes(effectiveSearch)
        );

      return (
        matchesProduct &&
        matchesCountry &&
        matchesStatus &&
        matchesEligibility &&
        matchesSearch
      );
    });
  }, [
    enrichedDocs,
    productFilter,
    countryFilter,
    statusFilter,
    eligibilityFilter,
    effectiveSearch,
  ]);

  const hasActiveFilters =
    productFilter !== "All" ||
    countryFilter !== "All" ||
    statusFilter !== "All" ||
    eligibilityFilter !== "All" ||
    localSearch.trim().length > 0 ||
    globalSearchQuery.trim().length > 0;

  function handleResetFilters() {
    setLocalSearch("");
    setProductFilter("All");
    setCountryFilter("All");
    setStatusFilter("All");
    setEligibilityFilter("All");
    if (globalSearchQuery.trim().length > 0) {
      onClearGlobalSearch();
    }
  }

  return (
    <div className="space-y-5">
      {/* Synthetic Content Governance Banner */}
      <section
        aria-label="Synthetic approved content library governance notice"
        className="flex flex-col gap-3 rounded-xl border border-blue-200/80 bg-blue-50/45 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start gap-2.5">
          <ShieldCheckIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-700" />
          <div className="text-xs leading-relaxed text-slate-700">
            <p className="font-semibold text-slate-900">
              Read-Only Synthetic Approved Content Library &middot; Validation
              Date{" "}
              <span className="font-mono">
                {CONTENT_VALIDATION_REFERENCE_DATE}
              </span>
            </p>
            <p className="mt-0.5">
              All products (<strong>Cardiovex</strong>,{" "}
              <strong>Pulmovar</strong>, <strong>Neuroclir</strong>,{" "}
              <strong>Renalix</strong>), document IDs, and passages are 100%
              synthetic demonstration content. Expired, unapproved,
              future-effective, and non-matching country documents are
              intentionally included so stakeholders can verify how simulated AI
              excludes non-compliant sources.
            </p>
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600">
          <LockIcon className="h-3.5 w-3.5 text-slate-400" />
          Read-Only Demo Reference
        </span>
      </section>

      {/* Summary Cards */}
      <section aria-label="Content library summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <button
            type="button"
            aria-pressed={eligibilityFilter === "All"}
            onClick={() => setEligibilityFilter("All")}
            className={`rounded-xl border p-4 text-left shadow-xs transition-colors ${
              eligibilityFilter === "All"
                ? "border-blue-300 bg-blue-50/40 ring-1 ring-blue-200"
                : "border-slate-200/90 bg-white hover:border-slate-300"
            }`}
          >
            <p className="text-xs font-medium text-slate-500">
              Total Synthetic Documents
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {totals.total}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Across 4 invented products &amp; 8 markets
            </p>
          </button>

          <button
            type="button"
            aria-pressed={eligibilityFilter === "Active & Eligible"}
            onClick={() =>
              setEligibilityFilter(
                eligibilityFilter === "Active & Eligible"
                  ? "All"
                  : "Active & Eligible"
              )
            }
            className={`rounded-xl border p-4 text-left shadow-xs transition-colors ${
              eligibilityFilter === "Active & Eligible"
                ? "border-emerald-300 bg-emerald-50/45 ring-1 ring-emerald-200"
                : "border-slate-200/90 bg-white hover:border-slate-300"
            }`}
          >
            <p className="text-xs font-medium text-slate-500">
              Active Approved &amp; Current
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
              {totals.activeEligible}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Eligible for country-matched AI evidence retrieval
            </p>
          </button>

          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              Pending Approval / Draft
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-amber-700 tabular-nums">
              {totals.pendingOrDraft}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Automatically rejected by content validator
            </p>
          </div>

          <button
            type="button"
            aria-pressed={eligibilityFilter === "Excluded"}
            onClick={() =>
              setEligibilityFilter(
                eligibilityFilter === "Excluded" ? "All" : "Excluded"
              )
            }
            className={`rounded-xl border p-4 text-left shadow-xs transition-colors ${
              eligibilityFilter === "Excluded"
                ? "border-rose-300 bg-rose-50/45 ring-1 ring-rose-200"
                : "border-slate-200/90 bg-white hover:border-slate-300"
            }`}
          >
            <p className="text-xs font-medium text-slate-500">
              Expired / Scheduled (Excluded)
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-rose-700 tabular-nums">
              {totals.expiredOrScheduled}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Blocked by date-window or retired-status checks
            </p>
          </button>
        </div>
      </section>

      {/* Content Catalogue */}
      <section
        aria-labelledby="content-library-catalogue-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="content-library-catalogue-heading"
                className="text-sm font-semibold text-slate-900 sm:text-base"
              >
                Synthetic Medical Information Documents
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                Showing {filteredDocs.length} of {APPROVED_CONTENT_LIBRARY.length}
              </span>
            </div>
            <p className="text-xs text-slate-500">
              Country, approval status, and effective/expiry dates are validated
              deterministically on every inquiry.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative w-full sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search DOC ID, title, topic..."
                aria-label="Filter approved content documents"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  aria-label="Clear content search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="content-product-filter"
                className="text-xs font-medium text-slate-500"
              >
                Product
              </label>
              <select
                id="content-product-filter"
                value={productFilter}
                onChange={(e) => setProductFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Products</option>
                {products.map((product) => (
                  <option key={product} value={product}>
                    {product}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="content-country-filter"
                className="text-xs font-medium text-slate-500"
              >
                Country
              </label>
              <select
                id="content-country-filter"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Markets</option>
                {countries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1.5">
              <label
                htmlFor="content-status-filter"
                className="text-xs font-medium text-slate-500"
              >
                Status
              </label>
              <select
                id="content-status-filter"
                value={statusFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  if (val === "All" || isApprovalStatusOption(val)) {
                    setStatusFilter(val);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Approval Statuses</option>
                {APPROVAL_STATUS_OPTIONS.map((status) => (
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

        {filteredDocs.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <BookOpenIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No synthetic content documents match your filters
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Try clearing your search, product, country, or approval status
              filters to browse all reference documents.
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
          <div className="grid grid-cols-1 gap-4 p-5 lg:grid-cols-2">
            {filteredDocs.map(({ doc, eligibility }) => {
              const isEligible = eligibility.bucket === "Active & Eligible";
              return (
                <article
                  key={doc.id}
                  className={`flex flex-col rounded-xl border p-4 shadow-2xs ${
                    isEligible
                      ? "border-slate-200/90 bg-white"
                      : "border-rose-200/80 bg-rose-50/25"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="font-mono text-xs font-semibold text-blue-700 tabular-nums">
                          {doc.id}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                          {doc.version}
                        </span>
                        <DocumentApprovalBadge status={doc.approvalStatus} />
                      </div>
                      <h3 className="mt-1.5 text-sm font-semibold leading-snug text-slate-900">
                        {doc.title}
                      </h3>
                    </div>

                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ring-1 ring-inset ${
                        isEligible
                          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                          : "bg-rose-100/80 text-rose-800 ring-rose-200"
                      }`}
                    >
                      {isEligible ? (
                        <CheckCircleIcon className="h-3.5 w-3.5" />
                      ) : (
                        <SlashCircleIcon className="h-3.5 w-3.5" />
                      )}
                      {eligibility.bucket}
                    </span>
                  </div>

                  {/* Metadata */}
                  <dl className="mt-3 grid grid-cols-1 gap-x-4 gap-y-2 rounded-lg bg-slate-50/90 px-3 py-2.5 text-xs sm:grid-cols-3">
                    <div>
                      <dt className="text-[11px] font-medium text-slate-500">
                        Product (Demo)
                      </dt>
                      <dd className="font-semibold text-slate-900">
                        {doc.productName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-slate-500">
                        Applicable Markets
                      </dt>
                      <dd className="font-semibold text-slate-800">
                        {doc.applicableCountries.join(", ")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[11px] font-medium text-slate-500">
                        Effective / Expiry
                      </dt>
                      <dd className="font-mono text-[11px] font-medium text-slate-700 tabular-nums">
                        {doc.effectiveDate} &rarr; {doc.expiryDate}
                      </dd>
                    </div>
                  </dl>

                  {/* Categories */}
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                    {doc.coveredCategories.map((cat) => (
                      <ClassificationCategoryBadge key={cat} category={cat} />
                    ))}
                  </div>

                  {/* Source Passage */}
                  <div
                    className={`mt-3 rounded-lg border-l-2 px-3 py-2 text-xs leading-relaxed ${
                      isEligible
                        ? "border-emerald-500 bg-emerald-50/35 text-slate-700"
                        : "border-rose-400 bg-white/80 text-slate-600"
                    }`}
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                      Synthetic Source Excerpt
                    </p>
                    <p className="mt-1">{doc.sourcePassage}</p>
                  </div>

                  {/* Scope limitation */}
                  {doc.scopeLimitation && (
                    <div className="mt-2.5 flex items-start gap-2 rounded-lg border border-amber-200/80 bg-amber-50/60 px-3 py-2 text-[11px] leading-relaxed text-amber-950">
                      <AlertTriangleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                      <span>
                        <strong>Scope Limitation:</strong> {doc.scopeLimitation}
                      </span>
                    </div>
                  )}

                  {/* Eligibility Footer */}
                  <p
                    className={`mt-auto pt-3 text-[11px] font-medium ${
                      isEligible ? "text-emerald-800" : "text-rose-800"
                    }`}
                  >
                    {eligibility.reason}
                  </p>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
