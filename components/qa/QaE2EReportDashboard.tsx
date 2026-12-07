"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircleIcon,
  ChevronRightIcon,
  ClipboardCheckIcon,
  ClockIcon,
  CloseIcon,
  LockIcon,
  PauseCircleIcon,
  RefreshIcon,
  SearchIcon,
  SlashCircleIcon,
} from "@/components/icons";
import {
  formatDurationMs,
  formatExecutionTimestamp,
  QaStatusBadge,
  ScenarioDetailDrawer,
} from "@/components/qa/ScenarioDetailDrawer";
import type {
  MandatoryScenarioId,
  QaE2EDashboardData,
  ScenarioExecutionStatus,
} from "@/types/qa-e2e";

type StatusFilter = "All" | ScenarioExecutionStatus;

interface QaE2EReportDashboardProps {
  initialData: QaE2EDashboardData;
}

const CARD_ACCENT_STYLES: Record<ScenarioExecutionStatus, string> = {
  Passed: "border-l-emerald-500",
  Failed: "border-l-rose-500",
  Skipped: "border-l-amber-500",
  "Not Run": "border-l-slate-300",
};

export function QaE2EReportDashboard({
  initialData,
}: QaE2EReportDashboardProps) {
  const [reportData, setReportData] = useState<QaE2EDashboardData>(initialData);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedScenarioId, setSelectedScenarioId] =
    useState<MandatoryScenarioId | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);

  const selectedScenario = useMemo(() => {
    if (!selectedScenarioId) return null;
    return (
      reportData.scenarios.find(
        (item) => item.definition.id === selectedScenarioId
      ) ?? null
    );
  }, [reportData.scenarios, selectedScenarioId]);

  const filteredScenarios = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return reportData.scenarios.filter((item) => {
      if (statusFilter !== "All" && item.status !== statusFilter) {
        return false;
      }
      if (!query) return true;
      return (
        item.definition.id.toLowerCase().includes(query) ||
        item.definition.title.toLowerCase().includes(query) ||
        item.definition.planName.toLowerCase().includes(query)
      );
    });
  }, [reportData.scenarios, statusFilter, searchQuery]);

  async function handleRefresh() {
    setIsRefreshing(true);
    setRefreshError(null);
    try {
      const response = await fetch("/qa/e2e-report/api/report", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const nextData = (await response.json()) as QaE2EDashboardData;
      setReportData(nextData);
    } catch (error) {
      setRefreshError(
        error instanceof Error
          ? `Could not reload report (${error.message}).`
          : "Could not reload report."
      );
    } finally {
      setIsRefreshing(false);
    }
  }

  const { summary } = reportData;
  const isStaticSnapshot = reportData.sourceMode === "static-snapshot";
  const total = summary.totalScenarios || 12;
  const passedPct = (summary.passed / total) * 100;
  const failedPct = (summary.failed / total) * 100;
  const skippedPct = (summary.skipped / total) * 100;

  const filterButtons: { label: StatusFilter; count: number }[] = [
    { label: "All", count: summary.totalScenarios },
    { label: "Passed", count: summary.passed },
    { label: "Failed", count: summary.failed },
    { label: "Skipped", count: summary.skipped },
    { label: "Not Run", count: summary.notRun },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-white uppercase">
                <LockIcon className="h-3 w-3" />
                {isStaticSnapshot
                  ? "Static Build Snapshot · QA Report"
                  : "Local Dev Only · Live QA"}
              </span>
              <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 ring-1 ring-inset ring-slate-200/80">
                {reportData.reportPath}
              </span>
            </div>
            <h1 className="mt-2 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">
              Playwright E2E Test Report Dashboard
            </h1>
            <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
              Live status of the 12 mandatory E2E scenarios defined in{" "}
              <span className="font-mono text-slate-700">
                docs/qa/E2E-TEST-PLAN.md
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <RefreshIcon
                className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`}
              />
              {isRefreshing ? "Reloading..." : "Reload Report"}
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <ArrowLeftIcon className="h-3.5 w-3.5" />
              Open App
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {isStaticSnapshot && (
          <div
            role="note"
            className="rounded-xl border border-blue-200/90 bg-blue-50/70 px-4 py-3 text-xs text-blue-900"
          >
            <span className="font-semibold">Static QA Snapshot Mode:</span>{" "}
            Displaying the sanitized Playwright E2E report bundled at build time
            (no live test runner or local filesystem access in deployed
            environments). Restrict access with Vercel Deployment Protection or
            leave <code className="rounded bg-blue-100 px-1 py-0.5 font-mono">ENABLE_QA_REPORT_DASHBOARD</code>{" "}
            unset for public deployments.
          </div>
        )}

        {refreshError && (
          <div
            role="alert"
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
          >
            <div className="flex items-center gap-2">
              <AlertTriangleIcon className="h-4 w-4 shrink-0 text-rose-600" />
              <span>{refreshError}</span>
            </div>
            <button
              type="button"
              onClick={() => setRefreshError(null)}
              aria-label="Dismiss error"
              className="rounded p-1 text-rose-600 hover:bg-rose-100"
            >
              <CloseIcon className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Parse Error or No-Report Notice */}
        {reportData.parseError ? (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50/80 p-4 text-xs text-rose-900"
          >
            <div className="flex items-start gap-3">
              <AlertTriangleIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">
                  Unable to parse the latest Playwright JSON report
                </p>
                <p className="mt-1 text-rose-800">{reportData.parseError}</p>
                <p className="mt-2 text-rose-700">
                  Run <code className="rounded bg-rose-100 px-1.5 py-0.5 font-mono">npm run test:e2e</code>{" "}
                  to regenerate a valid report. All 12 mandatory scenarios are shown as{" "}
                  <span className="font-semibold">Not Run</span>.
                </p>
              </div>
            </div>
          </div>
        ) : !reportData.hasReport ? (
          <div
            role="status"
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                  <ClipboardCheckIcon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    No Playwright report found yet
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
                    Expected machine-readable JSON report at{" "}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800">
                      {reportData.reportPath}
                    </code>
                    . All 12 mandatory scenarios are accurately shown as{" "}
                    <span className="font-semibold text-slate-800">Not Run</span>.
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Generate Fresh Report
                </p>
                <code className="mt-0.5 block font-mono text-xs font-semibold text-slate-800">
                  npm run test:e2e
                </code>
              </div>
            </div>
          </div>
        ) : null}

        {/* Suite-level Playwright Errors (e.g., global setup / config errors) */}
        {reportData.suiteErrors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50/70 p-4 text-xs text-rose-900"
          >
            <p className="flex items-center gap-2 font-semibold text-rose-800">
              <AlertTriangleIcon className="h-4 w-4 text-rose-600" />
              Playwright Top-Level Execution Errors ({reportData.suiteErrors.length})
            </p>
            <ul className="mt-2 space-y-2">
              {reportData.suiteErrors.map((err, idx) => (
                <li
                  key={`suite-err-${idx}`}
                  className="rounded-lg border border-rose-200/80 bg-white/80 p-2.5 font-mono text-[11px] whitespace-pre-wrap"
                >
                  {err.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Summary Metrics Grid */}
        <section aria-label="E2E execution summary">
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    Total Scenarios
                  </p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
                    {summary.totalScenarios}
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-700 ring-1 ring-inset ring-blue-100">
                  <ClipboardCheckIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Mandatory P0 core plan
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-emerald-700">Passed</p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-emerald-700 tabular-nums">
                    {summary.passed}
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-100">
                  <CheckCircleIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Verified in latest run
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-rose-700">Failed</p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-rose-700 tabular-nums">
                    {summary.failed}
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-100">
                  <SlashCircleIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Assertion or runtime errors
              </p>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-amber-700">Skipped</p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-amber-700 tabular-nums">
                    {summary.skipped}
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-100">
                  <PauseCircleIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Marked skipped by Playwright
              </p>
            </div>

            <div className="col-span-2 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs sm:col-span-1">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-medium text-slate-600">Not Run</p>
                  <p className="mt-1.5 text-2xl font-semibold tracking-tight text-slate-700 tabular-nums">
                    {summary.notRun}
                  </p>
                </div>
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200">
                  <ClockIcon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Absent from latest report
              </p>
            </div>
          </div>

          {/* Execution Metadata & Progress Strip */}
          <div className="mt-3.5 rounded-xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5">
                <div className="flex items-center gap-2">
                  <ClockIcon className="h-3.5 w-3.5 text-slate-400" />
                  <span className="text-slate-500">Overall Duration:</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatDurationMs(summary.overallDurationMs)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Last Execution:</span>
                  <span className="font-semibold text-slate-900 tabular-nums">
                    {formatExecutionTimestamp(summary.lastExecutedAt)}
                  </span>
                </div>
              </div>
              <div className="text-[11px] text-slate-500">
                {isStaticSnapshot ? (
                  <>
                    Report source:{" "}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                      Bundled sanitized static artifact
                    </code>
                  </>
                ) : (
                  <>
                    Run fresh suite:{" "}
                    <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-700">
                      npm run test:e2e
                    </code>
                  </>
                )}
              </div>
            </div>

            {/* Segmented Progress Bar */}
            <div
              className="mt-3 flex h-2 w-full overflow-hidden rounded-full bg-slate-100"
              role="img"
              aria-label={`${summary.passed} passed, ${summary.failed} failed, ${summary.skipped} skipped, ${summary.notRun} not run out of ${summary.totalScenarios} mandatory scenarios`}
            >
              {passedPct > 0 && (
                <div
                  className="h-full bg-emerald-500 transition-all"
                  style={{ width: `${passedPct}%` }}
                />
              )}
              {failedPct > 0 && (
                <div
                  className="h-full bg-rose-500 transition-all"
                  style={{ width: `${failedPct}%` }}
                />
              )}
              {skippedPct > 0 && (
                <div
                  className="h-full bg-amber-400 transition-all"
                  style={{ width: `${skippedPct}%` }}
                />
              )}
            </div>
          </div>
        </section>

        {/* Filter & Search Toolbar */}
        <section
          aria-label="Filter scenarios"
          className="flex flex-col gap-3 rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs lg:flex-row lg:items-center lg:justify-between"
        >
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter by status"
          >
            {filterButtons.map(({ label, count }) => {
              const isActive = statusFilter === label;
              return (
                <button
                  key={label}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setStatusFilter(label)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    isActive
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100/80 text-slate-700 hover:bg-slate-200/80"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                      isActive
                        ? "bg-white/20 text-white"
                        : "bg-white text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative min-w-60 flex-1 sm:flex-initial">
              <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="qa-scenario-search"
                name="qa-scenario-search"
                type="search"
                role="searchbox"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Search E2E ID or title..."
                aria-label="Search scenarios by ID or title"
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 py-1.5 pr-8 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                >
                  <CloseIcon className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
            <p className="text-xs font-medium text-slate-500 tabular-nums">
              Showing {filteredScenarios.length} of {summary.totalScenarios}
            </p>
          </div>
        </section>

        {/* Mandatory 12 Scenario Cards */}
        <section aria-label="Mandatory E2E scenario cards">
          {filteredScenarios.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              <p className="text-sm font-semibold text-slate-900">
                No matching scenarios
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Adjust your status filter or search query to view the 12 mandatory scenarios.
              </p>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("All");
                  setSearchQuery("");
                }}
                className="mt-4 inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredScenarios.map((item) => {
                const { definition, status, durationMs, lastExecutedAt, shortErrorSummary } =
                  item;
                return (
                  <button
                    key={definition.id}
                    type="button"
                    onClick={() => setSelectedScenarioId(definition.id)}
                    aria-label={`${definition.id}: ${definition.title} — ${status}. Open details`}
                    className={`group flex h-full flex-col justify-between rounded-xl border border-slate-200/90 border-l-4 ${CARD_ACCENT_STYLES[status]} bg-white p-4 text-left shadow-xs transition-all hover:border-slate-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 ring-1 ring-inset ring-slate-200/80">
                          {definition.id}
                        </span>
                        <QaStatusBadge status={status} />
                      </div>

                      <h2 className="mt-3 text-sm font-semibold leading-snug text-slate-900 group-hover:text-blue-700">
                        {definition.title}
                      </h2>

                      {status === "Failed" && shortErrorSummary && (
                        <div className="mt-3 rounded-lg border border-rose-200/90 bg-rose-50/70 px-2.5 py-2 text-[11px] leading-relaxed text-rose-800">
                          <span className="font-semibold">Error: </span>
                          <span className="break-words font-mono">
                            {shortErrorSummary}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-end justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                      <div className="space-y-0.5 tabular-nums">
                        <p>
                          Duration:{" "}
                          <span className="font-medium text-slate-700">
                            {formatDurationMs(durationMs)}
                          </span>
                        </p>
                        <p>
                          Last run:{" "}
                          <span className="font-medium text-slate-700">
                            {formatExecutionTimestamp(lastExecutedAt)}
                          </span>
                        </p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold text-blue-700 group-hover:translate-x-0.5 transition-transform">
                        Details
                        <ChevronRightIcon className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Transparent Secondary Section for Other Executed Playwright Tests (e.g., smoke.spec.ts) */}
        {reportData.additionalTests.length > 0 && (
          <section
            aria-labelledby="additional-tests-heading"
            className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="additional-tests-heading"
                  className="text-sm font-semibold text-slate-900"
                >
                  Other Executed Playwright Tests ({reportData.additionalTests.length})
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Executed in the latest Playwright run but not tagged with a mandatory scenario ID (E2E-01 to E2E-12). Excluded from the 12-scenario summary counts above.
                </p>
              </div>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
                <thead>
                  <tr className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th className="py-2 pr-4">Test</th>
                    <th className="px-3 py-2">Spec File</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 text-right">Duration</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportData.additionalTests.map((test, idx) => (
                    <tr key={`${test.file}-${test.line}-${idx}`}>
                      <td className="py-2.5 pr-4">
                        {test.suitePath.length > 0 && (
                          <span className="block text-[11px] text-slate-400">
                            {test.suitePath.join(" › ")}
                          </span>
                        )}
                        <span className="font-medium text-slate-800">
                          {test.title}
                        </span>
                        {test.shortErrorSummary && (
                          <span className="mt-0.5 block font-mono text-[11px] text-rose-700">
                            {test.shortErrorSummary}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-[11px] text-slate-600">
                        {test.file}
                        {test.line > 0 ? `:${test.line}` : ""}
                      </td>
                      <td className="px-3 py-2.5">
                        <QaStatusBadge status={test.status} />
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-slate-700 tabular-nums">
                        {formatDurationMs(test.durationMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>

      <ScenarioDetailDrawer
        scenario={selectedScenario}
        onClose={() => setSelectedScenarioId(null)}
      />
    </div>
  );
}
