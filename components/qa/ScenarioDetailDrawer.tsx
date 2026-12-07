"use client";

import { useEffect, useRef } from "react";
import {
  AlertTriangleIcon,
  CheckCircleIcon,
  ClipboardCheckIcon,
  ClockIcon,
  CloseIcon,
  FileTextIcon,
  LinkIcon,
  PauseCircleIcon,
  SlashCircleIcon,
} from "@/components/icons";
import type { QaScenarioReportItem, ScenarioExecutionStatus } from "@/types/qa-e2e";

export function formatDurationMs(durationMs: number | null): string {
  if (durationMs === null || !Number.isFinite(durationMs)) return "—";
  if (durationMs < 1000) return `${Math.round(durationMs)} ms`;
  if (durationMs < 60_000) return `${(durationMs / 1000).toFixed(2)} s`;
  const minutes = Math.floor(durationMs / 60_000);
  const seconds = ((durationMs % 60_000) / 1000).toFixed(1);
  return `${minutes}m ${seconds}s`;
}

export function formatExecutionTimestamp(iso: string | null): string {
  if (!iso) return "Not executed";
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  const year = parsed.getUTCFullYear();
  const month = String(parsed.getUTCMonth() + 1).padStart(2, "0");
  const day = String(parsed.getUTCDate()).padStart(2, "0");
  const hours = String(parsed.getUTCHours()).padStart(2, "0");
  const minutes = String(parsed.getUTCMinutes()).padStart(2, "0");
  const seconds = String(parsed.getUTCSeconds()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds} UTC`;
}

const STATUS_BADGE_STYLES: Record<
  ScenarioExecutionStatus,
  { badge: string; dot: string }
> = {
  Passed: {
    badge: "bg-emerald-50 text-emerald-800 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  Failed: {
    badge: "bg-rose-50 text-rose-800 ring-rose-200",
    dot: "bg-rose-500",
  },
  Skipped: {
    badge: "bg-amber-50 text-amber-800 ring-amber-200",
    dot: "bg-amber-500",
  },
  "Not Run": {
    badge: "bg-slate-100 text-slate-700 ring-slate-200",
    dot: "bg-slate-400",
  },
};

export function QaStatusBadge({ status }: { status: ScenarioExecutionStatus }) {
  const style = STATUS_BADGE_STYLES[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      {status}
    </span>
  );
}

interface ScenarioDetailDrawerProps {
  scenario: QaScenarioReportItem | null;
  onClose: () => void;
}

export function ScenarioDetailDrawer({
  scenario,
  onClose,
}: ScenarioDetailDrawerProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!scenario) return;
    const previouslyFocused =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [scenario, onClose]);

  if (!scenario) return null;

  const { definition, status, durationMs, lastExecutedAt, matchedTests, errors, attachments } =
    scenario;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
        aria-hidden="true"
        onClick={onClose}
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="qa-scenario-drawer-title"
        className="relative z-10 flex h-full w-full max-w-3xl flex-col bg-white shadow-2xl ring-1 ring-slate-200"
      >
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 bg-slate-50/80 px-6 py-5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-slate-900 px-2 py-0.5 font-mono text-xs font-semibold text-white">
                {definition.id}
              </span>
              <QaStatusBadge status={status} />
              <span className="inline-flex items-center rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700 ring-1 ring-inset ring-blue-200/80">
                {definition.priority} Mandatory
              </span>
            </div>
            <h2
              id="qa-scenario-drawer-title"
              className="mt-2.5 text-lg font-semibold leading-snug text-slate-900"
            >
              {definition.title}
            </h2>
            {definition.planName !== definition.title && (
              <p className="mt-0.5 text-xs text-slate-500">
                Test plan specification: {definition.planName}
              </p>
            )}
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            aria-label="Close scenario details"
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-200/70 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        </div>

        {/* Drawer Body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Quick Execution Metadata */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">
                Execution Status
              </p>
              <div className="mt-1.5">
                <QaStatusBadge status={status} />
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">Duration</p>
              <p className="mt-1.5 flex items-center gap-1.5 text-sm font-semibold text-slate-900 tabular-nums">
                <ClockIcon className="h-3.5 w-3.5 text-slate-400" />
                {formatDurationMs(durationMs)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
              <p className="text-[11px] font-medium text-slate-500">
                Last Execution
              </p>
              <p className="mt-1.5 text-xs font-medium text-slate-800 tabular-nums">
                {formatExecutionTimestamp(lastExecutedAt)}
              </p>
            </div>
          </div>

          {/* 1. Scenario Description */}
          <section aria-labelledby="drawer-description-heading">
            <h3
              id="drawer-description-heading"
              className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              <FileTextIcon className="h-4 w-4 text-slate-400" />
              Scenario Description
            </h3>
            <div className="mt-2.5 space-y-3 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-700">
              <p className="leading-relaxed">{definition.description}</p>
              <div className="grid grid-cols-1 gap-2 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2">
                <div>
                  <span className="font-semibold text-slate-700">User Role: </span>
                  <span className="text-slate-600">{definition.userRole}</span>
                </div>
                <div>
                  <span className="font-semibold text-slate-700">Source: </span>
                  <span className="font-mono text-slate-600">
                    docs/qa/E2E-TEST-PLAN.md
                  </span>
                </div>
              </div>
              <div className="border-t border-slate-100 pt-3 text-xs">
                <p className="font-semibold text-slate-700">Preconditions</p>
                <p className="mt-1 leading-relaxed text-slate-600">
                  {definition.preconditions}
                </p>
              </div>
              {definition.testData.length > 0 && (
                <div className="border-t border-slate-100 pt-3 text-xs">
                  <p className="font-semibold text-slate-700">
                    Synthetic Test Data
                  </p>
                  <ul className="mt-1.5 list-disc space-y-1 pl-4 text-slate-600">
                    {definition.testData.map((item) => (
                      <li key={item} className="leading-relaxed">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>

          {/* 2. Assertion Failures & Stack Traces (Prominent when Failed) */}
          {errors.length > 0 && (
            <section aria-labelledby="drawer-failures-heading">
              <h3
                id="drawer-failures-heading"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider text-rose-700 uppercase"
              >
                <AlertTriangleIcon className="h-4 w-4 text-rose-600" />
                Assertion Failures & Stack Traces ({errors.length})
              </h3>
              <div className="mt-2.5 space-y-3">
                {errors.map((err, idx) => (
                  <div
                    key={`${err.location ?? "err"}-${idx}`}
                    className="rounded-xl border border-rose-200 bg-rose-50/50 p-4"
                  >
                    {err.location && (
                      <p className="mb-2 inline-flex items-center rounded bg-rose-100/80 px-2 py-0.5 font-mono text-[11px] font-medium text-rose-800">
                        {err.location}
                      </p>
                    )}
                    <pre className="overflow-x-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-rose-900">
                      {err.message}
                    </pre>
                    {err.stack && err.stack !== err.message && (
                      <details className="mt-3 border-t border-rose-200/70 pt-2.5">
                        <summary className="cursor-pointer text-xs font-semibold text-rose-800 hover:text-rose-950">
                          View stack trace
                        </summary>
                        <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-slate-950 p-3 font-mono text-[11px] leading-relaxed text-slate-100">
                          {err.stack}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. Actual Results (Strictly from Playwright Report) */}
          <section aria-labelledby="drawer-actual-heading">
            <h3
              id="drawer-actual-heading"
              className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              <ClipboardCheckIcon className="h-4 w-4 text-slate-400" />
              Actual Results (From Latest Playwright Report)
            </h3>

            {matchedTests.length === 0 ? (
              <div className="mt-2.5 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-600">
                <p className="font-semibold text-slate-800">
                  Not executed in the latest Playwright report.
                </p>
                <p className="mt-1 leading-relaxed text-slate-600">
                  No Playwright test matching <span className="font-mono font-semibold">{definition.id}</span>{" "}
                  was found in the latest JSON report. When a spec includes{" "}
                  <span className="font-mono">{definition.id}</span> in its test title, describe block, tag, or annotation, its real execution results will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="mt-2.5 space-y-3">
                {matchedTests.map((test, index) => (
                  <div
                    key={`${test.file}-${test.line}-${test.specTitle}-${index}`}
                    className="rounded-xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        {test.suitePath.length > 0 && (
                          <p className="text-[11px] font-medium text-slate-500">
                            {test.suitePath.join(" › ")}
                          </p>
                        )}
                        <p className="text-sm font-semibold text-slate-900">
                          {test.specTitle}
                        </p>
                      </div>
                      <QaStatusBadge status={test.mappedStatus} />
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-2.5 text-xs text-slate-600">
                      <span className="font-mono">
                        {test.file}
                        {test.line > 0 ? `:${test.line}` : ""}
                      </span>
                      <span>Project: {test.projectName}</span>
                      <span className="tabular-nums">
                        Duration: {formatDurationMs(test.durationMs)}
                      </span>
                      <span className="tabular-nums">
                        Retries: {test.retryCount}
                      </span>
                      {test.playwrightStatus === "flaky" && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-inset ring-amber-200">
                          Flaky (passed on retry)
                        </span>
                      )}
                    </div>

                    {test.steps.length > 0 && (
                      <div className="mt-3 border-t border-slate-100 pt-3">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                          Recorded Playwright Steps ({test.steps.length})
                        </p>
                        <ol className="mt-2 space-y-1.5">
                          {test.steps.map((step, sIdx) => (
                            <li
                              key={`${step.title}-${sIdx}`}
                              className="flex items-start justify-between gap-3 rounded-md bg-slate-50 px-2.5 py-1.5 text-xs"
                            >
                              <div className="flex min-w-0 items-start gap-2">
                                {step.failed ? (
                                  <SlashCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                                ) : (
                                  <CheckCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                                )}
                                <span
                                  className={
                                    step.failed
                                      ? "font-medium text-rose-800"
                                      : "text-slate-700"
                                  }
                                >
                                  {step.title}
                                </span>
                              </div>
                              <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                                {formatDurationMs(step.durationMs)}
                              </span>
                            </li>
                          ))}
                        </ol>
                      </div>
                    )}

                    {(test.stdout.length > 0 || test.stderr.length > 0) && (
                      <div className="mt-3 space-y-2 border-t border-slate-100 pt-3">
                        {test.stdout.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                              Standard Output
                            </p>
                            <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-slate-900 p-2.5 font-mono text-[11px] text-slate-100">
                              {test.stdout.join("\n")}
                            </pre>
                          </div>
                        )}
                        {test.stderr.length > 0 && (
                          <div>
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-600">
                              Standard Error
                            </p>
                            <pre className="mt-1 max-h-40 overflow-auto rounded-lg bg-rose-950 p-2.5 font-mono text-[11px] text-rose-100">
                              {test.stderr.join("\n")}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* 4. Screenshots & Traces */}
          {attachments.length > 0 && (
            <section aria-labelledby="drawer-attachments-heading">
              <h3
                id="drawer-attachments-heading"
                className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase"
              >
                <LinkIcon className="h-4 w-4 text-slate-400" />
                Playwright Artifacts — Screenshots & Traces ({attachments.length})
              </h3>
              <div className="mt-2.5 space-y-3">
                {attachments.map((attachment) => (
                  <div
                    key={attachment.relativePath}
                    className="rounded-xl border border-slate-200 bg-white p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900">
                          {attachment.name}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[11px] text-slate-500">
                          {attachment.relativePath}
                        </p>
                      </div>
                      <a
                        href={attachment.artifactUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-blue-700 transition-colors hover:border-blue-200 hover:bg-blue-50"
                      >
                        <LinkIcon className="h-3.5 w-3.5" />
                        {attachment.kind === "trace"
                          ? "Download Trace"
                          : attachment.kind === "screenshot"
                            ? "Open Screenshot"
                            : "Open Artifact"}
                      </a>
                    </div>

                    {attachment.kind === "screenshot" && (
                      <div className="mt-3 overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
                        {/* Local QA failure screenshot preview served via dev-only artifact endpoint */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={attachment.artifactUrl}
                          alt={`Playwright failure screenshot for ${definition.id}`}
                          className="max-h-72 w-full object-contain"
                        />
                      </div>
                    )}

                    {attachment.kind === "trace" && (
                      <p className="mt-2 rounded-md bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] text-slate-600">
                        npx playwright show-trace {attachment.relativePath}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. Test Steps (From E2E Plan) */}
          <section aria-labelledby="drawer-steps-heading">
            <h3
              id="drawer-steps-heading"
              className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              <PauseCircleIcon className="h-4 w-4 text-slate-400" />
              Test Steps ({definition.steps.length})
            </h3>
            <ol className="mt-2.5 space-y-2 rounded-xl border border-slate-200 bg-white p-4">
              {definition.steps.map((step, index) => (
                <li
                  key={`${definition.id}-step-${index}`}
                  className="flex items-start gap-3 text-xs leading-relaxed text-slate-700"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-semibold text-slate-600 tabular-nums">
                    {index + 1}
                  </span>
                  <span className="pt-0.5">{step}</span>
                </li>
              ))}
            </ol>
          </section>

          {/* 6. Expected Results & Negative Assertions */}
          <section aria-labelledby="drawer-expected-heading">
            <h3
              id="drawer-expected-heading"
              className="flex items-center gap-2 text-xs font-semibold tracking-wider text-slate-500 uppercase"
            >
              <CheckCircleIcon className="h-4 w-4 text-emerald-600" />
              Expected Results
            </h3>
            <div className="mt-2.5 space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <ul className="space-y-2 text-xs leading-relaxed text-slate-700">
                {definition.expectedResults.map((result) => (
                  <li key={result} className="flex items-start gap-2">
                    <CheckCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    <span>{result}</span>
                  </li>
                ))}
              </ul>

              {definition.negativeAssertions.length > 0 && (
                <div className="border-t border-slate-100 pt-3.5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-rose-700">
                    Compliance Negative Assertions (Must Never Happen)
                  </p>
                  <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-slate-700">
                    {definition.negativeAssertions.map((assertion) => (
                      <li key={assertion} className="flex items-start gap-2">
                        <SlashCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span>{assertion}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
