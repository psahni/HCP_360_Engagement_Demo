import { MANDATORY_E2E_SCENARIOS } from "@/data/qa-e2e-scenarios";
import type {
  MandatoryScenarioId,
  QaAdditionalTestItem,
  QaAttachment,
  QaE2EDashboardData,
  QaErrorDetail,
  QaExecutedTestDetail,
  QaRecordedStep,
  QaReportSourceMode,
  QaScenarioReportItem,
  ScenarioExecutionStatus,
} from "@/types/qa-e2e";

export const QA_REPORT_DIR_RELATIVE = "qa-reports/e2e";
export const QA_LATEST_REPORT_RELATIVE = "qa-reports/e2e/latest.json";
export const QA_STATIC_SNAPSHOT_RELATIVE = "data/qa-e2e-report-snapshot.json";

export interface PlaywrightJsonLocation {
  file?: string;
  line?: number;
  column?: number;
}

export interface PlaywrightJsonError {
  message?: string;
  stack?: string;
  snippet?: string;
  value?: string;
  location?: PlaywrightJsonLocation;
}

export interface PlaywrightJsonAttachment {
  name?: string;
  path?: string;
  body?: string;
  contentType?: string;
}

export interface PlaywrightJsonStep {
  title?: string;
  subtitle?: string;
  duration?: number;
  error?: PlaywrightJsonError;
  steps?: PlaywrightJsonStep[];
}

export interface PlaywrightJsonStdioEntry {
  text?: string;
  buffer?: string;
}

export interface PlaywrightJsonTestResult {
  status?: string;
  duration?: number;
  error?: PlaywrightJsonError;
  errors?: PlaywrightJsonError[];
  stdout?: PlaywrightJsonStdioEntry[];
  stderr?: PlaywrightJsonStdioEntry[];
  retry?: number;
  steps?: PlaywrightJsonStep[];
  startTime?: string;
  attachments?: PlaywrightJsonAttachment[];
  errorLocation?: PlaywrightJsonLocation;
}

export interface PlaywrightJsonAnnotation {
  type?: string;
  description?: string;
}

export interface PlaywrightJsonTest {
  timeout?: number;
  annotations?: PlaywrightJsonAnnotation[];
  expectedStatus?: string;
  projectName?: string;
  projectId?: string;
  results?: PlaywrightJsonTestResult[];
  status?: "skipped" | "expected" | "unexpected" | "flaky";
}

export interface PlaywrightJsonSpec {
  tags?: string[];
  title?: string;
  ok?: boolean;
  tests?: PlaywrightJsonTest[];
  id?: string;
  file?: string;
  line?: number;
  column?: number;
}

export interface PlaywrightJsonSuite {
  title?: string;
  file?: string;
  column?: number;
  line?: number;
  specs?: PlaywrightJsonSpec[];
  suites?: PlaywrightJsonSuite[];
}

export interface PlaywrightJsonReport {
  config?: {
    rootDir?: string;
  };
  suites?: PlaywrightJsonSuite[];
  errors?: PlaywrightJsonError[];
  stats?: {
    startTime?: string;
    duration?: number;
    expected?: number;
    unexpected?: number;
    flaky?: number;
    skipped?: number;
  };
}

export interface BuildDashboardOptions {
  reportPath?: string;
  reportFileName?: string | null;
  parseError?: string | null;
  projectRoot?: string;
  fileMtimeIso?: string | null;
  sourceMode?: QaReportSourceMode;
  includeAttachments?: boolean;
}

const ANSI_ESCAPE_REGEX =
  /[\u001B\u009B][[\]()#;?]*(?:(?:(?:[a-zA-Z\d]*(?:;[-a-zA-Z\d\/#&.:=?%@~_]*)*)?\u0007)|(?:(?:\d{1,4}(?:;\d{0,4})*)?[\dA-PR-TZcf-ntqry=><~]))/g;

// Matches mandatory core IDs E2E-01 through E2E-12 only (never E2E-S01..E2E-S09).
const MANDATORY_SCENARIO_ID_REGEX = /\b(E2E-(?:0[1-9]|1[0-2]))\b/gi;

const ALLOWED_ARTIFACT_ROOTS = [
  "test-results/",
  "playwright-report/",
] as const;

export function stripAnsi(input: string): string {
  return input.replace(ANSI_ESCAPE_REGEX, "");
}

function normalizeSlashPath(value: string): string {
  return value.replaceAll("\\", "/");
}

/**
 * Scrubs local workspace paths, user home directories, and local loopback URLs
 * so QA error logs and static report snapshots never expose developer machine details.
 */
export function sanitizeSensitivePaths(
  input: string,
  projectRoot?: string
): string {
  let sanitized = stripAnsi(input);

  if (projectRoot) {
    const normalizedRoot = normalizeSlashPath(projectRoot).replace(/\/+$/, "");
    if (normalizedRoot) {
      sanitized = sanitized.replaceAll(normalizedRoot, "<workspace>");
      const backslashRoot = normalizedRoot.replaceAll("/", "\\");
      if (backslashRoot !== normalizedRoot) {
        sanitized = sanitized.replaceAll(backslashRoot, "<workspace>");
      }
    }
  }

  sanitized = sanitized
    .replace(/\/Users\/[^/\s:'")\]}]+/g, "<home>")
    .replace(/\/home\/[^/\s:'")\]}]+/g, "<home>")
    .replace(/[A-Za-z]:\\Users\\[^\\\s:'")\]}]+/g, "<home>")
    .replace(/https?:\/\/(?:127\.0\.0\.1|localhost|\[::1\])(?::\d+)?/gi, "<local-server>");

  return sanitized;
}

function toSafeRelativeArtifactPath(
  rawPath: string | undefined,
  projectRoot: string | undefined
): string | null {
  if (!rawPath) return null;
  const normalizedRaw = normalizeSlashPath(rawPath).trim();
  if (!normalizedRaw) return null;

  let candidate = normalizedRaw;
  if (projectRoot) {
    const normalizedRoot = normalizeSlashPath(projectRoot).replace(/\/+$/, "");
    if (candidate.startsWith(`${normalizedRoot}/`)) {
      candidate = candidate.slice(normalizedRoot.length + 1);
    }
  }

  candidate = candidate.replace(/^\.\//, "");
  if (candidate.startsWith("/") || candidate.includes("..") || candidate.includes("\0")) {
    return null;
  }

  const isAllowed = ALLOWED_ARTIFACT_ROOTS.some((prefix) =>
    candidate.startsWith(prefix)
  );
  return isAllowed ? candidate : null;
}

function classifyAttachmentKind(
  name: string,
  contentType: string,
  relativePath: string
): QaAttachment["kind"] {
  const lowerName = name.toLowerCase();
  const lowerType = contentType.toLowerCase();
  const lowerPath = relativePath.toLowerCase();

  if (
    lowerType.startsWith("image/") ||
    lowerName.includes("screenshot") ||
    lowerPath.endsWith(".png") ||
    lowerPath.endsWith(".jpg") ||
    lowerPath.endsWith(".jpeg")
  ) {
    return "screenshot";
  }
  if (
    lowerName.includes("trace") ||
    lowerPath.endsWith("trace.zip") ||
    (lowerType === "application/zip" && lowerPath.includes("trace"))
  ) {
    return "trace";
  }
  if (
    lowerType.startsWith("video/") ||
    lowerName.includes("video") ||
    lowerPath.endsWith(".webm")
  ) {
    return "video";
  }
  return "other";
}

function formatLocation(
  loc?: PlaywrightJsonLocation,
  projectRoot?: string
): string | undefined {
  if (!loc?.file) return undefined;
  let filePath = normalizeSlashPath(loc.file);
  if (projectRoot) {
    const normalizedRoot = normalizeSlashPath(projectRoot).replace(/\/+$/, "");
    if (filePath.startsWith(`${normalizedRoot}/`)) {
      filePath = filePath.slice(normalizedRoot.length + 1);
    }
  }
  const linePart = typeof loc.line === "number" ? `:${loc.line}` : "";
  const colPart = typeof loc.column === "number" ? `:${loc.column}` : "";
  return `${filePath}${linePart}${colPart}`;
}

function extractErrorDetails(
  result?: PlaywrightJsonTestResult,
  projectRoot?: string
): QaErrorDetail[] {
  if (!result) return [];
  const rawErrors: PlaywrightJsonError[] = [];

  if (Array.isArray(result.errors) && result.errors.length > 0) {
    if (result.errors.length === 1 && result.error) {
      // Playwright populates `result.error` with separate message, stack, and snippet,
      // whereas `result.errors[0]` flattens them into `message`. Prefer structured fields.
      rawErrors.push({
        message: result.error.message ?? result.errors[0].message,
        stack: result.error.stack ?? result.errors[0].stack,
        snippet: result.error.snippet,
        value: result.error.value ?? result.errors[0].value,
        location: result.error.location ?? result.errors[0].location,
      });
    } else {
      rawErrors.push(...result.errors);
    }
  } else if (result.error) {
    rawErrors.push(result.error);
  }

  const details: QaErrorDetail[] = [];
  const seen = new Set<string>();

  for (const err of rawErrors) {
    const message = sanitizeSensitivePaths(
      err.message ?? err.value ?? "",
      projectRoot
    ).trim();
    const stackParts = [
      err.snippet
        ? sanitizeSensitivePaths(err.snippet, projectRoot).trimEnd()
        : "",
      err.stack ? sanitizeSensitivePaths(err.stack, projectRoot).trim() : "",
    ].filter((part) => part.length > 0);
    const stack = stackParts.length > 0 ? stackParts.join("\n\n") : undefined;
    const location = formatLocation(
      err.location ?? result.errorLocation,
      projectRoot
    );

    if (!message && !stack) continue;
    const dedupeKey = `${message}||${stack ?? ""}||${location ?? ""}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    details.push({
      message: message || "Test assertion failed",
      ...(stack ? { stack } : {}),
      ...(location ? { location } : {}),
    });
  }

  return details;
}

export function extractShortErrorSummary(errors: readonly QaErrorDetail[]): string | null {
  for (const err of errors) {
    const lines = err.message
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    if (lines.length === 0) continue;

    // Combine first two short lines when line 1 is just "Error: expect(...)"
    let summary = lines[0];
    if (lines.length > 1 && summary.length < 70 && !lines[1].startsWith("at ")) {
      summary = `${summary} — ${lines[1]}`;
    }

    return summary.length > 180 ? `${summary.slice(0, 177)}...` : summary;
  }
  return null;
}

function flattenSteps(steps?: PlaywrightJsonStep[]): QaRecordedStep[] {
  if (!Array.isArray(steps) || steps.length === 0) return [];
  const flattened: QaRecordedStep[] = [];

  const visit = (items: PlaywrightJsonStep[], prefix: string) => {
    for (const step of items) {
      const title = step.title?.trim();
      if (title) {
        const fullTitle = prefix ? `${prefix} › ${title}` : title;
        const errMessage = step.error?.message
          ? stripAnsi(step.error.message).trim().split(/\r?\n/)[0]
          : undefined;
        flattened.push({
          title: fullTitle,
          durationMs: typeof step.duration === "number" ? step.duration : 0,
          failed: Boolean(step.error),
          ...(errMessage ? { errorMessage: errMessage } : {}),
        });
      }
      if (Array.isArray(step.steps) && step.steps.length > 0) {
        visit(step.steps, title ? (prefix ? `${prefix} › ${title}` : title) : prefix);
      }
    }
  };

  visit(steps, "");
  return flattened;
}

function extractStdioLines(
  entries?: PlaywrightJsonStdioEntry[],
  projectRoot?: string
): string[] {
  if (!Array.isArray(entries)) return [];
  const lines: string[] = [];
  for (const entry of entries) {
    if (typeof entry.text === "string" && entry.text.trim().length > 0) {
      lines.push(sanitizeSensitivePaths(entry.text, projectRoot).trimEnd());
    }
  }
  return lines;
}

function extractAttachments(
  results: readonly PlaywrightJsonTestResult[],
  projectRoot?: string
): QaAttachment[] {
  const attachments: QaAttachment[] = [];
  const seenPaths = new Set<string>();

  for (const result of results) {
    if (!Array.isArray(result.attachments)) continue;
    for (const attachment of result.attachments) {
      const relativePath = toSafeRelativeArtifactPath(attachment.path, projectRoot);
      if (!relativePath || seenPaths.has(relativePath)) continue;
      seenPaths.add(relativePath);

      const name = attachment.name?.trim() || relativePath.split("/").pop() || "artifact";
      const contentType = attachment.contentType?.trim() || "application/octet-stream";
      attachments.push({
        name,
        contentType,
        relativePath,
        artifactUrl: `/qa/e2e-report/api/artifact?path=${encodeURIComponent(relativePath)}`,
        kind: classifyAttachmentKind(name, contentType, relativePath),
      });
    }
  }

  return attachments;
}

function mapSinglePlaywrightTestStatus(
  test: PlaywrightJsonTest,
  finalResult?: PlaywrightJsonTestResult
): Exclude<ScenarioExecutionStatus, "Not Run"> {
  const resultStatus = finalResult?.status;

  if (
    test.status === "unexpected" ||
    resultStatus === "failed" ||
    resultStatus === "timedOut" ||
    resultStatus === "interrupted"
  ) {
    return "Failed";
  }

  if (test.status === "skipped" || resultStatus === "skipped") {
    return "Skipped";
  }

  if (test.status === "expected" || test.status === "flaky" || resultStatus === "passed") {
    return "Passed";
  }

  return "Failed";
}

export function extractMandatoryScenarioIds(sources: readonly (string | undefined)[]): MandatoryScenarioId[] {
  const found = new Set<MandatoryScenarioId>();
  for (const text of sources) {
    if (!text) continue;
    for (const match of text.matchAll(MANDATORY_SCENARIO_ID_REGEX)) {
      const normalized = match[1]?.toUpperCase() as MandatoryScenarioId | undefined;
      if (normalized) {
        found.add(normalized);
      }
    }
  }
  return Array.from(found);
}

function getLatestIsoTimestamp(timestamps: readonly (string | null | undefined)[]): string | null {
  let latestMs = -Infinity;
  let latestIso: string | null = null;

  for (const ts of timestamps) {
    if (!ts) continue;
    const parsed = Date.parse(ts);
    if (!Number.isNaN(parsed) && parsed > latestMs) {
      latestMs = parsed;
      latestIso = ts;
    }
  }

  return latestIso;
}

function aggregateScenarioStatus(
  tests: readonly QaExecutedTestDetail[]
): ScenarioExecutionStatus {
  if (tests.length === 0) return "Not Run";
  if (tests.some((t) => t.mappedStatus === "Failed")) return "Failed";
  if (tests.every((t) => t.mappedStatus === "Skipped")) return "Skipped";
  return "Passed";
}

export function buildQaE2EDashboardData(
  report: PlaywrightJsonReport | null,
  options: BuildDashboardOptions = {}
): QaE2EDashboardData {
  const reportPath = options.reportPath ?? QA_LATEST_REPORT_RELATIVE;
  const reportFileName = options.reportFileName ?? null;
  const parseError = options.parseError ?? null;
  const projectRoot = options.projectRoot ?? report?.config?.rootDir;
  const sourceMode: QaReportSourceMode = options.sourceMode ?? "local-live";
  const includeAttachments = options.includeAttachments ?? true;

  const matchedByScenario = new Map<MandatoryScenarioId, QaExecutedTestDetail[]>();
  const additionalTests: QaAdditionalTestItem[] = [];
  const suiteErrors: QaErrorDetail[] = [];

  if (report && !parseError) {
    if (Array.isArray(report.errors)) {
      for (const err of report.errors) {
        const message = sanitizeSensitivePaths(
          err.message ?? err.value ?? "",
          projectRoot
        ).trim();
        const stack = err.stack
          ? sanitizeSensitivePaths(err.stack, projectRoot).trim()
          : undefined;
        const location = formatLocation(err.location, projectRoot);
        if (message || stack) {
          suiteErrors.push({
            message: message || "Playwright execution error",
            ...(stack ? { stack } : {}),
            ...(location ? { location } : {}),
          });
        }
      }
    }

    const walkSuites = (suites: PlaywrightJsonSuite[] | undefined, parentTitles: string[]) => {
      if (!Array.isArray(suites)) return;

      for (const suite of suites) {
        const currentTitle = suite.title?.trim();
        const nextTitles =
          currentTitle && currentTitle !== suite.file
            ? [...parentTitles, currentTitle]
            : parentTitles;

        if (Array.isArray(suite.specs)) {
          for (const spec of suite.specs) {
            const specTitle = spec.title?.trim() || "Untitled Playwright spec";
            const specFile = normalizeSlashPath(spec.file ?? suite.file ?? "");
            const specLine = typeof spec.line === "number" ? spec.line : 0;
            const tests = Array.isArray(spec.tests) ? spec.tests : [];

            for (const test of tests) {
              const results = Array.isArray(test.results) ? test.results : [];
              const finalResult =
                results.length > 0 ? results[results.length - 1] : undefined;

              const mappedStatus = mapSinglePlaywrightTestStatus(test, finalResult);
              const durationMs =
                typeof finalResult?.duration === "number"
                  ? finalResult.duration
                  : results.reduce(
                      (sum, item) => sum + (typeof item.duration === "number" ? item.duration : 0),
                      0
                    );
              const startTime =
                finalResult?.startTime ??
                results.find((item) => Boolean(item.startTime))?.startTime ??
                null;

              // Collect errors from the final attempt (or all failed attempts if final has none)
              let errors = extractErrorDetails(finalResult, projectRoot);
              if (errors.length === 0 && mappedStatus === "Failed") {
                for (const attempt of results) {
                  errors = errors.concat(extractErrorDetails(attempt, projectRoot));
                }
              }

              const detail: QaExecutedTestDetail = {
                specTitle,
                suitePath: nextTitles,
                file: specFile,
                line: specLine,
                projectName: test.projectName?.trim() || "default",
                playwrightStatus: test.status ?? (mappedStatus === "Passed" ? "expected" : mappedStatus === "Skipped" ? "skipped" : "unexpected"),
                mappedStatus,
                durationMs,
                startTime,
                retryCount: Math.max(0, results.length - 1),
                errors,
                steps: flattenSteps(finalResult?.steps),
                attachments: includeAttachments
                  ? extractAttachments(results, projectRoot)
                  : [],
                stdout: extractStdioLines(finalResult?.stdout, projectRoot),
                stderr: extractStdioLines(finalResult?.stderr, projectRoot),
              };

              const candidateStrings: (string | undefined)[] = [
                specTitle,
                ...(spec.tags ?? []),
                ...nextTitles,
                ...(test.annotations ?? []).flatMap((a) => [a.type, a.description]),
              ];
              const scenarioIds = extractMandatoryScenarioIds(candidateStrings);

              if (scenarioIds.length > 0) {
                for (const scenarioId of scenarioIds) {
                  const existing = matchedByScenario.get(scenarioId) ?? [];
                  existing.push(detail);
                  matchedByScenario.set(scenarioId, existing);
                }
              } else {
                additionalTests.push({
                  title: specTitle,
                  suitePath: nextTitles,
                  file: specFile,
                  line: specLine,
                  projectName: detail.projectName,
                  status: detail.mappedStatus,
                  durationMs: detail.durationMs,
                  startTime: detail.startTime,
                  shortErrorSummary: extractShortErrorSummary(detail.errors),
                });
              }
            }
          }
        }

        if (Array.isArray(suite.suites) && suite.suites.length > 0) {
          walkSuites(suite.suites, nextTitles);
        }
      }
    };

    walkSuites(report.suites, []);
  }

  const scenarios: QaScenarioReportItem[] = MANDATORY_E2E_SCENARIOS.map((definition) => {
    const matchedTests = matchedByScenario.get(definition.id) ?? [];
    const status = aggregateScenarioStatus(matchedTests);

    if (matchedTests.length === 0) {
      return {
        definition,
        status: "Not Run",
        durationMs: null,
        lastExecutedAt: null,
        shortErrorSummary: null,
        matchedTests: [],
        errors: [],
        attachments: [],
      };
    }

    const durationMs = matchedTests.reduce((sum, test) => sum + test.durationMs, 0);
    const lastExecutedAt = getLatestIsoTimestamp(matchedTests.map((t) => t.startTime));
    const errors = matchedTests.flatMap((t) => t.errors);
    const attachments = matchedTests.flatMap((t) => t.attachments);

    return {
      definition,
      status,
      durationMs,
      lastExecutedAt,
      shortErrorSummary: status === "Failed" ? extractShortErrorSummary(errors) : null,
      matchedTests,
      errors,
      attachments,
    };
  });

  const passed = scenarios.filter((s) => s.status === "Passed").length;
  const failed = scenarios.filter((s) => s.status === "Failed").length;
  const skipped = scenarios.filter((s) => s.status === "Skipped").length;
  const notRun = scenarios.filter((s) => s.status === "Not Run").length;

  const hasReport = Boolean(report && !parseError);
  const overallDurationMs =
    hasReport && typeof report?.stats?.duration === "number" && Number.isFinite(report.stats.duration)
      ? report.stats.duration
      : null;
  const lastExecutedAt = hasReport
    ? report?.stats?.startTime ??
      getLatestIsoTimestamp([
        ...scenarios.map((s) => s.lastExecutedAt),
        ...additionalTests.map((t) => t.startTime),
        options.fileMtimeIso,
      ])
    : null;

  return {
    hasReport,
    sourceMode,
    reportPath,
    reportFileName,
    parseError,
    suiteErrors,
    summary: {
      totalScenarios: MANDATORY_E2E_SCENARIOS.length,
      passed,
      failed,
      skipped,
      notRun,
      overallDurationMs,
      lastExecutedAt,
    },
    scenarios,
    additionalTests,
  };
}

function sanitizeJsonError(
  error: PlaywrightJsonError | undefined,
  projectRoot?: string
): PlaywrightJsonError | undefined {
  if (!error) return undefined;
  const sanitizedLocation = error.location?.file
    ? {
        file: sanitizeSensitivePaths(
          normalizeSlashPath(error.location.file),
          projectRoot
        ),
        ...(typeof error.location.line === "number"
          ? { line: error.location.line }
          : {}),
        ...(typeof error.location.column === "number"
          ? { column: error.location.column }
          : {}),
      }
    : undefined;

  return {
    ...(typeof error.message === "string"
      ? { message: sanitizeSensitivePaths(error.message, projectRoot) }
      : {}),
    ...(typeof error.stack === "string"
      ? { stack: sanitizeSensitivePaths(error.stack, projectRoot) }
      : {}),
    ...(typeof error.snippet === "string"
      ? { snippet: sanitizeSensitivePaths(error.snippet, projectRoot) }
      : {}),
    ...(typeof error.value === "string"
      ? { value: sanitizeSensitivePaths(error.value, projectRoot) }
      : {}),
    ...(sanitizedLocation ? { location: sanitizedLocation } : {}),
  };
}

function sanitizeJsonSteps(
  steps: PlaywrightJsonStep[] | undefined,
  projectRoot?: string
): PlaywrightJsonStep[] | undefined {
  if (!Array.isArray(steps) || steps.length === 0) return undefined;
  return steps.map((step) => ({
    ...(typeof step.title === "string"
      ? { title: sanitizeSensitivePaths(step.title, projectRoot) }
      : {}),
    ...(typeof step.subtitle === "string"
      ? { subtitle: sanitizeSensitivePaths(step.subtitle, projectRoot) }
      : {}),
    ...(typeof step.duration === "number" ? { duration: step.duration } : {}),
    ...(step.error
      ? { error: sanitizeJsonError(step.error, projectRoot) }
      : {}),
    ...(Array.isArray(step.steps) && step.steps.length > 0
      ? { steps: sanitizeJsonSteps(step.steps, projectRoot) }
      : {}),
  }));
}

function sanitizeJsonSuites(
  suites: PlaywrightJsonSuite[] | undefined,
  projectRoot?: string
): PlaywrightJsonSuite[] {
  if (!Array.isArray(suites)) return [];

  return suites.map((suite) => ({
    ...(typeof suite.title === "string" ? { title: suite.title } : {}),
    ...(typeof suite.file === "string"
      ? { file: sanitizeSensitivePaths(normalizeSlashPath(suite.file), projectRoot) }
      : {}),
    ...(typeof suite.line === "number" ? { line: suite.line } : {}),
    ...(typeof suite.column === "number" ? { column: suite.column } : {}),
    ...(Array.isArray(suite.specs)
      ? {
          specs: suite.specs.map((spec) => ({
            ...(typeof spec.title === "string" ? { title: spec.title } : {}),
            ...(typeof spec.ok === "boolean" ? { ok: spec.ok } : {}),
            ...(Array.isArray(spec.tags) ? { tags: [...spec.tags] } : {}),
            ...(typeof spec.file === "string"
              ? {
                  file: sanitizeSensitivePaths(
                    normalizeSlashPath(spec.file),
                    projectRoot
                  ),
                }
              : {}),
            ...(typeof spec.line === "number" ? { line: spec.line } : {}),
            ...(typeof spec.column === "number" ? { column: spec.column } : {}),
            ...(Array.isArray(spec.tests)
              ? {
                  tests: spec.tests.map((test) => ({
                    ...(typeof test.projectName === "string"
                      ? { projectName: test.projectName }
                      : {}),
                    ...(typeof test.expectedStatus === "string"
                      ? { expectedStatus: test.expectedStatus }
                      : {}),
                    ...(test.status ? { status: test.status } : {}),
                    ...(Array.isArray(test.annotations) &&
                    test.annotations.length > 0
                      ? { annotations: test.annotations }
                      : {}),
                    ...(Array.isArray(test.results)
                      ? {
                          results: test.results.map((result) => ({
                            ...(typeof result.status === "string"
                              ? { status: result.status }
                              : {}),
                            ...(typeof result.duration === "number"
                              ? { duration: result.duration }
                              : {}),
                            ...(typeof result.retry === "number"
                              ? { retry: result.retry }
                              : {}),
                            ...(typeof result.startTime === "string"
                              ? { startTime: result.startTime }
                              : {}),
                            ...(result.error
                              ? {
                                  error: sanitizeJsonError(
                                    result.error,
                                    projectRoot
                                  ),
                                }
                              : {}),
                            ...(Array.isArray(result.errors) &&
                            result.errors.length > 0
                              ? {
                                  errors: result.errors
                                    .map((e) =>
                                      sanitizeJsonError(e, projectRoot)
                                    )
                                    .filter(
                                      (e): e is PlaywrightJsonError =>
                                        Boolean(e)
                                    ),
                                }
                              : {}),
                            ...(Array.isArray(result.steps) &&
                            result.steps.length > 0
                              ? {
                                  steps: sanitizeJsonSteps(
                                    result.steps,
                                    projectRoot
                                  ),
                                }
                              : {}),
                          })),
                        }
                      : {}),
                  })),
                }
              : {}),
          })),
        }
      : {}),
    ...(Array.isArray(suite.suites) && suite.suites.length > 0
      ? { suites: sanitizeJsonSuites(suite.suites, projectRoot) }
      : {}),
  }));
}

/**
 * Strips machine-specific config (argv, absolute paths, localhost URLs, local
 * attachments, stdout/stderr) from a Playwright JSON report so a clean static
 * snapshot can be bundled safely for Vercel when QA reporting is opted in.
 */
export function sanitizePlaywrightReportForStaticSnapshot(
  report: PlaywrightJsonReport,
  projectRoot?: string
): PlaywrightJsonReport {
  const effectiveRoot = projectRoot ?? report.config?.rootDir;
  const sanitizedErrors = Array.isArray(report.errors)
    ? report.errors
        .map((err) => sanitizeJsonError(err, effectiveRoot))
        .filter((err): err is PlaywrightJsonError => Boolean(err))
    : [];

  return {
    suites: sanitizeJsonSuites(report.suites, effectiveRoot),
    errors: sanitizedErrors,
    ...(report.stats
      ? {
          stats: {
            ...(typeof report.stats.startTime === "string"
              ? { startTime: report.stats.startTime }
              : {}),
            ...(typeof report.stats.duration === "number"
              ? { duration: report.stats.duration }
              : {}),
            ...(typeof report.stats.expected === "number"
              ? { expected: report.stats.expected }
              : {}),
            ...(typeof report.stats.unexpected === "number"
              ? { unexpected: report.stats.unexpected }
              : {}),
            ...(typeof report.stats.flaky === "number"
              ? { flaky: report.stats.flaky }
              : {}),
            ...(typeof report.stats.skipped === "number"
              ? { skipped: report.stats.skipped }
              : {}),
          },
        }
      : {}),
  };
}
