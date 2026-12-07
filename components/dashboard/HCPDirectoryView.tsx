"use client";

import { useMemo, useState } from "react";
import {
  BuildingIcon,
  ChevronRightIcon,
  CloseIcon,
  SearchIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/icons";
import { HCPStatusBadge } from "@/components/dashboard/StatusBadges";
import {
  computeHCPEngagementSummary,
  getHCPInquiries,
  getHCPInteractions,
} from "@/lib/hcp-insights";
import type { HCPInteraction, HCPProfile } from "@/types/hcp";
import type { MedicalInquiry } from "@/types/inquiry";

interface HCPDirectoryViewProps {
  hcps: readonly HCPProfile[];
  inquiries: readonly MedicalInquiry[];
  interactions: readonly HCPInteraction[];
  globalSearchQuery: string;
  onSelectHCP: (hcpId: string) => void;
  onClearGlobalSearch: () => void;
}

type InquiryActivityFilter =
  | "All"
  | "With Open Inquiries"
  | "With Inquiries"
  | "Interactions Only";

const INQUIRY_ACTIVITY_FILTERS: readonly InquiryActivityFilter[] = [
  "All",
  "With Open Inquiries",
  "With Inquiries",
  "Interactions Only",
];

function isInquiryActivityFilter(value: string): value is InquiryActivityFilter {
  return (INQUIRY_ACTIVITY_FILTERS as readonly string[]).includes(value);
}

function getInitials(fullName: string): string {
  const cleaned = fullName.replace(/^Dr\.?\s*/i, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "HC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function HCPDirectoryView({
  hcps,
  inquiries,
  interactions,
  globalSearchQuery,
  onSelectHCP,
  onClearGlobalSearch,
}: HCPDirectoryViewProps) {
  const [localSearch, setLocalSearch] = useState("");
  const [specialtyFilter, setSpecialtyFilter] = useState<string>("All");
  const [countryFilter, setCountryFilter] = useState<string>("All");
  const [activityFilter, setActivityFilter] =
    useState<InquiryActivityFilter>("All");

  const effectiveSearch = (localSearch || globalSearchQuery)
    .trim()
    .toLowerCase();

  const uniqueSpecialties = useMemo(
    () => Array.from(new Set(hcps.map((h) => h.specialty))).sort(),
    [hcps]
  );

  const uniqueCountries = useMemo(
    () => Array.from(new Set(hcps.map((h) => h.country))).sort(),
    [hcps]
  );

  const enrichedHCPs = useMemo(() => {
    return hcps
      .map((profile) => {
        const hcpInquiries = getHCPInquiries(profile.hcpId, inquiries);
        const hcpInteractions = getHCPInteractions(
          profile.hcpId,
          interactions,
          inquiries
        );
        const summary = computeHCPEngagementSummary(
          hcpInquiries,
          hcpInteractions
        );
        return {
          profile,
          summary,
        };
      })
      .sort((a, b) =>
        b.summary.lastEngagementSortKey.localeCompare(
          a.summary.lastEngagementSortKey
        )
      );
  }, [hcps, inquiries, interactions]);

  const directoryTotals = useMemo(() => {
    let hcpsWithOpenInquiries = 0;
    let totalInquiries = 0;
    let totalInteractions = 0;

    for (const item of enrichedHCPs) {
      if (item.summary.openMedicalInquiries > 0) {
        hcpsWithOpenInquiries += 1;
      }
      totalInquiries += item.summary.totalMedicalInquiries;
      totalInteractions += item.summary.totalRecordedInteractions;
    }

    return {
      totalProfiles: enrichedHCPs.length,
      hcpsWithOpenInquiries,
      totalInquiries,
      totalInteractions,
    };
  }, [enrichedHCPs]);

  const filteredHCPs = useMemo(() => {
    return enrichedHCPs.filter(({ profile, summary }) => {
      const matchesSearch =
        effectiveSearch.length === 0 ||
        profile.fullName.toLowerCase().includes(effectiveSearch) ||
        profile.hcpId.toLowerCase().includes(effectiveSearch) ||
        profile.specialty.toLowerCase().includes(effectiveSearch) ||
        profile.country.toLowerCase().includes(effectiveSearch) ||
        profile.organization.toLowerCase().includes(effectiveSearch);

      const matchesSpecialty =
        specialtyFilter === "All" || profile.specialty === specialtyFilter;

      const matchesCountry =
        countryFilter === "All" || profile.country === countryFilter;

      const matchesActivity =
        activityFilter === "All" ||
        (activityFilter === "With Open Inquiries" &&
          summary.openMedicalInquiries > 0) ||
        (activityFilter === "With Inquiries" &&
          summary.totalMedicalInquiries > 0) ||
        (activityFilter === "Interactions Only" &&
          summary.totalMedicalInquiries === 0);

      return (
        matchesSearch && matchesSpecialty && matchesCountry && matchesActivity
      );
    });
  }, [
    enrichedHCPs,
    effectiveSearch,
    specialtyFilter,
    countryFilter,
    activityFilter,
  ]);

  const hasActiveFilters =
    specialtyFilter !== "All" ||
    countryFilter !== "All" ||
    activityFilter !== "All" ||
    localSearch.trim().length > 0 ||
    globalSearchQuery.trim().length > 0;

  function handleResetFilters() {
    setLocalSearch("");
    setSpecialtyFilter("All");
    setCountryFilter("All");
    setActivityFilter("All");
    if (globalSearchQuery.trim().length > 0) {
      onClearGlobalSearch();
    }
  }

  return (
    <div className="space-y-5">
      {/* Synthetic Data & Terminology Scope Notice */}
      <section
        aria-label="Synthetic demonstration data and terminology scope"
        className="flex items-start gap-2.5 rounded-xl border border-blue-200/80 bg-blue-50/45 px-4 py-3.5 text-xs leading-relaxed text-slate-700"
      >
        <ShieldCheckIcon className="mt-0.5 h-4.5 w-4.5 shrink-0 text-blue-700" />
        <div>
          <p className="font-semibold text-slate-900">
            HCP 360° Directory &middot; Synthetic Demonstration Data
          </p>
          <p className="mt-0.5">
            All Healthcare Professional identities, organizations, contact
            details, interactions, and consent records are synthetic.{" "}
            <span className="font-medium text-slate-800">
              Medical Inquiries
            </span>{" "}
            (questions requiring processing, review, or resolution) are tracked
            separately from multi-channel{" "}
            <span className="font-medium text-slate-800">Interactions</span>{" "}
            (Field CRM, Contact Centre, Web Portal, and Marketing Automation).
          </p>
        </div>
      </section>

      {/* Summary Cards — Inquiry Metrics Kept Distinct from Interaction Metrics */}
      <section aria-label="HCP directory overview metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              Unified HCP Profiles
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {directoryTotals.totalProfiles}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Shared HCP reference IDs across workspace
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              HCPs with Open Medical Inquiries
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-amber-700 tabular-nums">
              {directoryTotals.hcpsWithOpenInquiries}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Active inquiries awaiting review or resolution
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              Linked Medical Inquiries
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-blue-700 tabular-nums">
              {directoryTotals.totalInquiries}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Medical Inquiry records (separate from interactions)
            </p>
          </div>

          <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
            <p className="text-xs font-medium text-slate-500">
              Recorded Multi-Channel Interactions
            </p>
            <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
              {directoryTotals.totalInteractions}
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              Synthetic CRM, contact centre, portal &amp; marketing events
            </p>
          </div>
        </div>
      </section>

      {/* Directory Table */}
      <section
        aria-labelledby="hcp-directory-table-heading"
        className="overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-xs"
      >
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id="hcp-directory-table-heading"
                className="text-sm font-semibold text-slate-900 sm:text-base"
              >
                HCP Directory
              </h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
                Showing {filteredHCPs.length} of {hcps.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Select any Healthcare Professional to open their unified 360°
              profile, Medical Inquiry history, and multi-channel Interaction
              timeline.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Local directory search */}
            <div className="relative w-full sm:w-56">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                placeholder="Search HCP, ID, hospital..."
                aria-label="Filter HCP directory by name, reference ID, specialty, country, or organization"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-7 pl-8 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              />
              {localSearch && (
                <button
                  type="button"
                  onClick={() => setLocalSearch("")}
                  aria-label="Clear directory search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <CloseIcon className="h-3 w-3" />
                </button>
              )}
            </div>

            {/* Specialty filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="hcp-specialty-filter"
                className="text-xs font-medium text-slate-500"
              >
                Specialty
              </label>
              <select
                id="hcp-specialty-filter"
                value={specialtyFilter}
                onChange={(e) => setSpecialtyFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Specialties</option>
                {uniqueSpecialties.map((specialty) => (
                  <option key={specialty} value={specialty}>
                    {specialty}
                  </option>
                ))}
              </select>
            </div>

            {/* Country filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="hcp-country-filter"
                className="text-xs font-medium text-slate-500"
              >
                Country
              </label>
              <select
                id="hcp-country-filter"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                <option value="All">All Countries</option>
                {uniqueCountries.map((country) => (
                  <option key={country} value={country}>
                    {country}
                  </option>
                ))}
              </select>
            </div>

            {/* Inquiry activity filter */}
            <div className="flex items-center gap-1.5">
              <label
                htmlFor="hcp-activity-filter"
                className="text-xs font-medium text-slate-500"
              >
                Inquiries
              </label>
              <select
                id="hcp-activity-filter"
                value={activityFilter}
                onChange={(e) => {
                  const value = e.target.value;
                  if (isInquiryActivityFilter(value)) {
                    setActivityFilter(value);
                  }
                }}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
              >
                {INQUIRY_ACTIVITY_FILTERS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Table or Empty State */}
        {filteredHCPs.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
              <UsersIcon className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">
              No matching HCP profiles found
            </h3>
            <p className="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              No Healthcare Professionals match your current search or filter
              criteria. Try adjusting your filters or clearing the search box.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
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
                    Organization / Hospital
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Medical Inquiries
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Last Engagement Date
                  </th>
                  <th
                    scope="col"
                    className="whitespace-nowrap py-3 pr-5 pl-3 text-right text-[11px] font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Profile
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {filteredHCPs.map(({ profile, summary }) => (
                  <tr
                    key={profile.hcpId}
                    onClick={() => onSelectHCP(profile.hcpId)}
                    className="group cursor-pointer transition-colors hover:bg-slate-50/90"
                  >
                    <td className="whitespace-nowrap py-3.5 pr-3 pl-5">
                      <div className="flex items-center gap-3">
                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-200/70">
                          {getInitials(profile.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-slate-900 group-hover:text-blue-700">
                              {profile.fullName}
                            </span>
                            {profile.status !== "Active" && (
                              <HCPStatusBadge status={profile.status} />
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {profile.hcpId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-sm text-slate-700">
                      {profile.specialty}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-sm text-slate-600">
                      {profile.country}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex items-center gap-1.5 text-sm text-slate-700">
                        <BuildingIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                        <span className="max-w-[240px] truncate">
                          {profile.organization}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 tabular-nums">
                          {summary.totalMedicalInquiries}
                        </span>
                        {summary.openMedicalInquiries > 0 ? (
                          <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200/80 tabular-nums">
                            {summary.openMedicalInquiries} open
                          </span>
                        ) : summary.totalMedicalInquiries > 0 ? (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-inset ring-emerald-200/80">
                            Resolved
                          </span>
                        ) : (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                            None
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5">
                      <div className="font-mono text-xs text-slate-700 tabular-nums">
                        {summary.lastEngagementDate}
                      </div>
                      <div className="text-[11px] text-slate-400 tabular-nums">
                        {summary.totalRecordedInteractions}{" "}
                        {summary.totalRecordedInteractions === 1
                          ? "interaction"
                          : "interactions"}
                      </div>
                    </td>
                    <td className="whitespace-nowrap py-3.5 pr-5 pl-3 text-right">
                      <button
                        type="button"
                        aria-label={`Open unified 360 profile for ${profile.fullName} (${profile.hcpId})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectHCP(profile.hcpId);
                        }}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700"
                      >
                        View 360° Profile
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
    </div>
  );
}
