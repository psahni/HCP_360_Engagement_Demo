import { promises as fs } from "node:fs";
import path from "node:path";
import staticQaReportSnapshot from "@/data/qa-e2e-report-snapshot.json";
import {
  buildQaE2EDashboardData,
  QA_LATEST_REPORT_RELATIVE,
  QA_REPORT_DIR_RELATIVE,
  QA_STATIC_SNAPSHOT_RELATIVE,
  type PlaywrightJsonReport,
} from "@/lib/qa-e2e-report";
import type { QaE2EDashboardData } from "@/types/qa-e2e";

/**
 * QA E2E report dashboard is enabled automatically in local development, and
 * disabled by default in production / Vercel builds unless explicitly opted in
 * via ENABLE_QA_REPORT_DASHBOARD="true".
 */
export function isQaDashboardEnabled(): boolean {
  return (
    process.env.NODE_ENV === "development" ||
    process.env.ENABLE_QA_REPORT_DASHBOARD === "true"
  );
}

/**
 * Raw local Playwright failure artifacts (screenshots, traces) are served ONLY
 * in local development and are always disabled in production / Vercel builds.
 */
export function isLocalQaArtifactServingEnabled(): boolean {
  return process.env.NODE_ENV === "development";
}

/**
 * Backwards-compatible alias kept for any internal callers.
 */
export function isLocalQaDashboardEnabled(): boolean {
  return isQaDashboardEnabled();
}

interface DiscoveredReportFile {
  absolutePath: string;
  relativePath: string;
  fileName: string;
  mtimeIso: string;
}

async function discoverLatestReportFile(
  projectRoot: string
): Promise<DiscoveredReportFile | null> {
  const canonicalAbs = path.join(
    /* turbopackIgnore: true */ projectRoot,
    QA_LATEST_REPORT_RELATIVE
  );

  try {
    const stat = await fs.stat(/* turbopackIgnore: true */ canonicalAbs);
    if (stat.isFile()) {
      return {
        absolutePath: canonicalAbs,
        relativePath: QA_LATEST_REPORT_RELATIVE,
        fileName: path.basename(canonicalAbs),
        mtimeIso: stat.mtime.toISOString(),
      };
    }
  } catch {
    // Fall back to checking other JSON reports in qa-reports/e2e if present.
  }

  const reportDirAbs = path.join(
    /* turbopackIgnore: true */ projectRoot,
    QA_REPORT_DIR_RELATIVE
  );
  try {
    const entries = await fs.readdir(
      /* turbopackIgnore: true */ reportDirAbs,
      { withFileTypes: true }
    );
    const jsonCandidates: DiscoveredReportFile[] = [];

    for (const entry of entries) {
      if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
      const absPath = path.join(
        /* turbopackIgnore: true */ reportDirAbs,
        entry.name
      );
      const stat = await fs.stat(/* turbopackIgnore: true */ absPath);
      jsonCandidates.push({
        absolutePath: absPath,
        relativePath: `${QA_REPORT_DIR_RELATIVE}/${entry.name}`,
        fileName: entry.name,
        mtimeIso: stat.mtime.toISOString(),
      });
    }

    if (jsonCandidates.length === 0) return null;

    jsonCandidates.sort(
      (a, b) => Date.parse(b.mtimeIso) - Date.parse(a.mtimeIso)
    );
    return jsonCandidates[0];
  } catch {
    return null;
  }
}

export async function loadLatestQaE2EDashboardData(): Promise<QaE2EDashboardData> {
  if (!isQaDashboardEnabled()) {
    return buildQaE2EDashboardData(null, {
      reportPath: QA_STATIC_SNAPSHOT_RELATIVE,
      sourceMode: "static-snapshot",
      includeAttachments: false,
    });
  }

  // In production / Vercel builds with ENABLE_QA_REPORT_DASHBOARD="true",
  // serve only the bundled, sanitized static snapshot — never touch local disk.
  if (process.env.NODE_ENV !== "development") {
    const parsed = staticQaReportSnapshot as unknown as PlaywrightJsonReport;
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.suites)) {
      return buildQaE2EDashboardData(null, {
        reportPath: QA_STATIC_SNAPSHOT_RELATIVE,
        reportFileName: "qa-e2e-report-snapshot.json",
        parseError:
          "Bundled static QA report snapshot is invalid (missing suites array).",
        sourceMode: "static-snapshot",
        includeAttachments: false,
      });
    }

    return buildQaE2EDashboardData(parsed, {
      reportPath: QA_STATIC_SNAPSHOT_RELATIVE,
      reportFileName: "qa-e2e-report-snapshot.json",
      sourceMode: "static-snapshot",
      includeAttachments: false,
    });
  }

  const projectRoot = process.cwd();
  const discovered = await discoverLatestReportFile(projectRoot);

  if (!discovered) {
    return buildQaE2EDashboardData(null, {
      reportPath: QA_LATEST_REPORT_RELATIVE,
      reportFileName: null,
      projectRoot,
      sourceMode: "local-live",
      includeAttachments: true,
    });
  }

  try {
    const rawContent = await fs.readFile(
      /* turbopackIgnore: true */ discovered.absolutePath,
      "utf-8"
    );
    const parsed = JSON.parse(rawContent) as PlaywrightJsonReport;

    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.suites)) {
      return buildQaE2EDashboardData(null, {
        reportPath: discovered.relativePath,
        reportFileName: discovered.fileName,
        parseError:
          "The report file does not match Playwright's JSON reporter schema (missing suites array).",
        projectRoot,
        sourceMode: "local-live",
        includeAttachments: true,
      });
    }

    return buildQaE2EDashboardData(parsed, {
      reportPath: discovered.relativePath,
      reportFileName: discovered.fileName,
      projectRoot,
      fileMtimeIso: discovered.mtimeIso,
      sourceMode: "local-live",
      includeAttachments: true,
    });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Unable to read or parse Playwright JSON report.";
    return buildQaE2EDashboardData(null, {
      reportPath: discovered.relativePath,
      reportFileName: discovered.fileName,
      parseError: `Failed to parse ${discovered.relativePath}: ${message}`,
      projectRoot,
      sourceMode: "local-live",
      includeAttachments: true,
    });
  }
}
