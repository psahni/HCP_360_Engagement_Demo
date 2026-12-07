import { promises as fs } from "node:fs";
import path from "node:path";
import {
  QA_LATEST_REPORT_RELATIVE,
  QA_STATIC_SNAPSHOT_RELATIVE,
  sanitizePlaywrightReportForStaticSnapshot,
  type PlaywrightJsonReport,
} from "@/lib/qa-e2e-report";

async function main() {
  const projectRoot = process.cwd();
  const sourcePath = path.join(projectRoot, QA_LATEST_REPORT_RELATIVE);
  const outputPath = path.join(projectRoot, QA_STATIC_SNAPSHOT_RELATIVE);

  const raw = await fs.readFile(sourcePath, "utf-8");
  const parsed = JSON.parse(raw) as PlaywrightJsonReport;
  if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.suites)) {
    throw new Error(
      `Invalid Playwright JSON report at ${QA_LATEST_REPORT_RELATIVE}: missing suites array.`
    );
  }

  const sanitized = sanitizePlaywrightReportForStaticSnapshot(
    parsed,
    projectRoot
  );
  const serialized = `${JSON.stringify(sanitized, null, 2)}\n`;

  await fs.mkdir(path.dirname(outputPath), { recursive: true });
  await fs.writeFile(outputPath, serialized, "utf-8");

  console.log(
    `Generated sanitized QA static report snapshot at ${QA_STATIC_SNAPSHOT_RELATIVE} (${serialized.length} bytes).`
  );
}

main().catch((error) => {
  console.error(
    error instanceof Error ? error.message : "Failed to generate QA snapshot."
  );
  process.exit(1);
});
