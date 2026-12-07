export type MandatoryScenarioId =
  | "E2E-01"
  | "E2E-02"
  | "E2E-03"
  | "E2E-04"
  | "E2E-05"
  | "E2E-06"
  | "E2E-07"
  | "E2E-08"
  | "E2E-09"
  | "E2E-10"
  | "E2E-11"
  | "E2E-12";

export type ScenarioExecutionStatus = "Passed" | "Failed" | "Skipped" | "Not Run";

export type QaReportSourceMode = "local-live" | "static-snapshot";

export interface MandatoryScenarioDefinition {
  id: MandatoryScenarioId;
  title: string;
  planName: string;
  priority: "P0";
  userRole: string;
  description: string;
  preconditions: string;
  testData: readonly string[];
  steps: readonly string[];
  expectedResults: readonly string[];
  negativeAssertions: readonly string[];
  evidence: readonly string[];
}

export interface QaErrorDetail {
  message: string;
  stack?: string;
  location?: string;
}

export interface QaAttachment {
  name: string;
  contentType: string;
  relativePath: string;
  artifactUrl: string;
  kind: "screenshot" | "trace" | "video" | "other";
}

export interface QaRecordedStep {
  title: string;
  durationMs: number;
  failed: boolean;
  errorMessage?: string;
}

export interface QaExecutedTestDetail {
  specTitle: string;
  suitePath: string[];
  file: string;
  line: number;
  projectName: string;
  playwrightStatus: "skipped" | "expected" | "unexpected" | "flaky";
  mappedStatus: Exclude<ScenarioExecutionStatus, "Not Run">;
  durationMs: number;
  startTime: string | null;
  retryCount: number;
  errors: QaErrorDetail[];
  steps: QaRecordedStep[];
  attachments: QaAttachment[];
  stdout: string[];
  stderr: string[];
}

export interface QaScenarioReportItem {
  definition: MandatoryScenarioDefinition;
  status: ScenarioExecutionStatus;
  durationMs: number | null;
  lastExecutedAt: string | null;
  shortErrorSummary: string | null;
  matchedTests: QaExecutedTestDetail[];
  errors: QaErrorDetail[];
  attachments: QaAttachment[];
}

export interface QaAdditionalTestItem {
  title: string;
  suitePath: string[];
  file: string;
  line: number;
  projectName: string;
  status: Exclude<ScenarioExecutionStatus, "Not Run">;
  durationMs: number;
  startTime: string | null;
  shortErrorSummary: string | null;
}

export interface QaE2ESummary {
  totalScenarios: number;
  passed: number;
  failed: number;
  skipped: number;
  notRun: number;
  overallDurationMs: number | null;
  lastExecutedAt: string | null;
}

export interface QaE2EDashboardData {
  hasReport: boolean;
  sourceMode: QaReportSourceMode;
  reportPath: string;
  reportFileName: string | null;
  parseError: string | null;
  suiteErrors: QaErrorDetail[];
  summary: QaE2ESummary;
  scenarios: QaScenarioReportItem[];
  additionalTests: QaAdditionalTestItem[];
}
