import assert from "node:assert/strict";
import staticQaReportSnapshot from "@/data/qa-e2e-report-snapshot.json";
import { MANDATORY_E2E_SCENARIOS } from "@/data/qa-e2e-scenarios";
import {
  buildQaE2EDashboardData,
  extractMandatoryScenarioIds,
  sanitizePlaywrightReportForStaticSnapshot,
  sanitizeSensitivePaths,
  stripAnsi,
  type PlaywrightJsonReport,
} from "@/lib/qa-e2e-report";

function runTest(name: string, fn: () => void) {
  try {
    fn();
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

runTest("QA-1: Exactly 12 mandatory scenarios E2E-01 through E2E-12 are defined", () => {
  assert.equal(MANDATORY_E2E_SCENARIOS.length, 12);
  const expectedIds = [
    "E2E-01",
    "E2E-02",
    "E2E-03",
    "E2E-04",
    "E2E-05",
    "E2E-06",
    "E2E-07",
    "E2E-08",
    "E2E-09",
    "E2E-10",
    "E2E-11",
    "E2E-12",
  ];
  assert.deepEqual(
    MANDATORY_E2E_SCENARIOS.map((s) => s.id),
    expectedIds
  );
  for (const scenario of MANDATORY_E2E_SCENARIOS) {
    assert.ok(scenario.description.length > 20);
    assert.ok(scenario.steps.length >= 5);
    assert.ok(scenario.expectedResults.length >= 3);
  }
});

runTest("QA-2: No-report state displays all 12 scenarios as Not Run", () => {
  const data = buildQaE2EDashboardData(null);
  assert.equal(data.hasReport, false);
  assert.equal(data.parseError, null);
  assert.equal(data.summary.totalScenarios, 12);
  assert.equal(data.summary.passed, 0);
  assert.equal(data.summary.failed, 0);
  assert.equal(data.summary.skipped, 0);
  assert.equal(data.summary.notRun, 12);
  assert.equal(data.summary.overallDurationMs, null);
  assert.equal(data.summary.lastExecutedAt, null);
  assert.ok(data.scenarios.every((s) => s.status === "Not Run"));
  assert.ok(data.scenarios.every((s) => s.durationMs === null));
  assert.ok(data.scenarios.every((s) => s.lastExecutedAt === null));
  assert.equal(data.additionalTests.length, 0);
});

runTest("QA-3: Smoke-only Playwright report keeps all 12 mandatory scenarios Not Run and surfaces smoke test separately", () => {
  const smokeReport: PlaywrightJsonReport = {
    stats: {
      startTime: "2026-12-06T13:30:00.000Z",
      duration: 2410,
      expected: 1,
      unexpected: 0,
      flaky: 0,
      skipped: 0,
    },
    suites: [
      {
        title: "smoke.spec.ts",
        file: "smoke.spec.ts",
        suites: [
          {
            title: "Smoke: Application Boot & Dashboard Render",
            file: "smoke.spec.ts",
            specs: [
              {
                title:
                  "opens the application and renders the MedConnect AI Dashboard cleanly",
                file: "smoke.spec.ts",
                line: 4,
                ok: true,
                tests: [
                  {
                    projectName: "chromium",
                    status: "expected",
                    results: [
                      {
                        status: "passed",
                        duration: 1234,
                        startTime: "2026-12-06T13:30:01.000Z",
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  const data = buildQaE2EDashboardData(smokeReport);
  assert.equal(data.hasReport, true);
  assert.equal(data.summary.passed, 0);
  assert.equal(data.summary.failed, 0);
  assert.equal(data.summary.skipped, 0);
  assert.equal(data.summary.notRun, 12);
  assert.equal(data.summary.overallDurationMs, 2410);
  assert.equal(data.summary.lastExecutedAt, "2026-12-06T13:30:00.000Z");
  assert.equal(data.additionalTests.length, 1);
  assert.equal(data.additionalTests[0]?.status, "Passed");
});

runTest("QA-4: Scenario ID extraction excludes supporting IDs (E2E-S01) and normalizes case", () => {
  assert.deepEqual(
    extractMandatoryScenarioIds(["e2e-01: Submit inquiry", "E2E-S01: Navigation"]),
    ["E2E-01"]
  );
  assert.deepEqual(
    extractMandatoryScenarioIds(["E2E-13 invalid", "E2E-00 invalid", "E2E-12 audit"]),
    ["E2E-12"]
  );
});

runTest("QA-5: Passed, Failed (with ANSI error + attachments), Skipped, and Absent scenarios map accurately", () => {
  const projectRoot = "/tmp/fake-workspace";
  const mixedReport: PlaywrightJsonReport = {
    stats: {
      startTime: "2026-12-06T14:00:00.000Z",
      duration: 5400,
      expected: 1,
      unexpected: 1,
      flaky: 0,
      skipped: 1,
    },
    suites: [
      {
        title: "core.spec.ts",
        file: "core.spec.ts",
        specs: [
          {
            title: "E2E-01: Submit inquiry and automatic processing",
            file: "core.spec.ts",
            line: 10,
            ok: true,
            tests: [
              {
                projectName: "chromium",
                status: "expected",
                results: [
                  {
                    status: "passed",
                    duration: 1800,
                    startTime: "2026-12-06T14:00:01.000Z",
                  },
                ],
              },
            ],
          },
          {
            title: "E2E-04: Escalate safety inquiry",
            file: "core.spec.ts",
            line: 30,
            ok: false,
            tests: [
              {
                projectName: "chromium",
                status: "unexpected",
                results: [
                  {
                    status: "failed",
                    duration: 2100,
                    startTime: "2026-12-06T14:00:03.000Z",
                    errors: [
                      {
                        message:
                          "\u001b[31mError: expect(locator).toBeVisible() failed\u001b[39m\nExpected: visible\nReceived: hidden",
                        stack: "Error: expect failed\n    at core.spec.ts:42:5",
                        location: { file: "e2e/core.spec.ts", line: 42, column: 5 },
                      },
                    ],
                    attachments: [
                      {
                        name: "screenshot",
                        contentType: "image/png",
                        path: "/tmp/fake-workspace/test-results/core-e2e-04/test-failed-1.png",
                      },
                      {
                        name: "trace",
                        contentType: "application/zip",
                        path: "/tmp/fake-workspace/test-results/core-e2e-04/trace.zip",
                      },
                      {
                        name: "unsafe-traversal",
                        contentType: "text/plain",
                        path: "/etc/passwd",
                      },
                    ],
                  },
                ],
              },
            ],
          },
          {
            title: "E2E-06: Intake Coordinator cannot approve",
            file: "core.spec.ts",
            line: 60,
            ok: true,
            tests: [
              {
                projectName: "chromium",
                status: "skipped",
                results: [
                  {
                    status: "skipped",
                    duration: 0,
                    startTime: "2026-12-06T14:00:05.000Z",
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  };

  const data = buildQaE2EDashboardData(mixedReport, { projectRoot });
  assert.equal(data.summary.totalScenarios, 12);
  assert.equal(data.summary.passed, 1);
  assert.equal(data.summary.failed, 1);
  assert.equal(data.summary.skipped, 1);
  assert.equal(data.summary.notRun, 9);

  const e2e01 = data.scenarios.find((s) => s.definition.id === "E2E-01");
  assert.equal(e2e01?.status, "Passed");
  assert.equal(e2e01?.durationMs, 1800);

  const e2e04 = data.scenarios.find((s) => s.definition.id === "E2E-04");
  assert.equal(e2e04?.status, "Failed");
  assert.ok(e2e04?.shortErrorSummary?.includes("expect(locator).toBeVisible() failed"));
  assert.equal(e2e04?.shortErrorSummary?.includes("\u001b"), false);
  assert.equal(e2e04?.errors.length, 1);
  assert.equal(e2e04?.errors[0]?.location, "e2e/core.spec.ts:42:5");
  // Safe local attachments preserved; unsafe /etc/passwd stripped
  assert.equal(e2e04?.attachments.length, 2);
  assert.equal(e2e04?.attachments[0]?.kind, "screenshot");
  assert.equal(e2e04?.attachments[1]?.kind, "trace");

  const e2e06 = data.scenarios.find((s) => s.definition.id === "E2E-06");
  assert.equal(e2e06?.status, "Skipped");

  const e2e12 = data.scenarios.find((s) => s.definition.id === "E2E-12");
  assert.equal(e2e12?.status, "Not Run");
  assert.equal(stripAnsi("\u001b[32mOK\u001b[39m"), "OK");
});

runTest("QA-6: Static snapshot sanitizer strips config, local paths, localhost URLs, attachments, and stdio", () => {
  const rawReport = {
    config: {
      argv: ["/Users/alice/.local/node/bin/node", "/Users/alice/project/node_modules/.bin/playwright"],
      rootDir: "/Users/alice/project/e2e",
      webServer: { url: "http://127.0.0.1:3100" },
    },
    suites: [
      {
        title: "smoke.spec.ts",
        file: "smoke.spec.ts",
        specs: [
          {
            title: "E2E-01: Submit inquiry",
            file: "smoke.spec.ts",
            line: 10,
            ok: false,
            tests: [
              {
                projectName: "chromium",
                status: "unexpected" as const,
                results: [
                  {
                    status: "failed",
                    duration: 900,
                    startTime: "2026-12-06T14:00:01.000Z",
                    error: {
                      message:
                        "Failed navigating to http://127.0.0.1:3100/ in /Users/alice/project/e2e/smoke.spec.ts",
                      stack: "at /Users/alice/project/e2e/smoke.spec.ts:10:3",
                    },
                    stdout: [{ text: "SECRET_DEBUG_LINE" }],
                    stderr: [{ text: "LOCAL_STDERR_LINE" }],
                    attachments: [
                      {
                        name: "screenshot",
                        contentType: "image/png",
                        path: "/Users/alice/project/test-results/fail.png",
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
    errors: [
      {
        message: "Global failure in /home/runner/repo at http://localhost:3100",
      },
    ],
    stats: {
      startTime: "2026-12-06T14:00:00.000Z",
      duration: 900,
      expected: 0,
      unexpected: 1,
      flaky: 0,
      skipped: 0,
    },
  } as PlaywrightJsonReport;

  const sanitized = sanitizePlaywrightReportForStaticSnapshot(
    rawReport,
    "/Users/alice/project"
  );
  const serialized = JSON.stringify(sanitized);

  assert.equal("config" in sanitized, false);
  assert.equal(serialized.includes("/Users/alice"), false);
  assert.equal(serialized.includes("/home/runner"), false);
  assert.equal(serialized.includes("127.0.0.1"), false);
  assert.equal(serialized.includes("localhost"), false);
  assert.equal(serialized.includes("SECRET_DEBUG_LINE"), false);
  assert.equal(serialized.includes("LOCAL_STDERR_LINE"), false);
  assert.equal(serialized.includes("test-results/fail.png"), false);
  assert.ok(serialized.includes("<workspace>"));
  assert.ok(serialized.includes("<local-server>"));

  const dashboard = buildQaE2EDashboardData(sanitized, {
    sourceMode: "static-snapshot",
    includeAttachments: false,
  });
  assert.equal(dashboard.sourceMode, "static-snapshot");
  assert.equal(dashboard.scenarios[0]?.attachments.length, 0);
  assert.equal(
    sanitizeSensitivePaths("Error at /Users/bob/app on http://127.0.0.1:3000"),
    "Error at <home>/app on <local-server>"
  );
});

runTest("QA-7: Bundled static QA snapshot parses all 12 scenarios cleanly without exposing machine paths or config", () => {
  const serialized = JSON.stringify(staticQaReportSnapshot);
  assert.equal(serialized.includes("/Users/"), false);
  assert.equal(serialized.includes("/home/"), false);
  assert.equal(serialized.includes("127.0.0.1"), false);
  assert.equal(serialized.includes("localhost"), false);
  assert.equal(serialized.includes('"argv"'), false);
  assert.equal(serialized.includes('"config"'), false);

  const dashboard = buildQaE2EDashboardData(
    staticQaReportSnapshot as unknown as PlaywrightJsonReport,
    {
      sourceMode: "static-snapshot",
      includeAttachments: false,
    }
  );
  assert.equal(dashboard.hasReport, true);
  assert.equal(dashboard.parseError, null);
  assert.equal(dashboard.summary.totalScenarios, 12);
  assert.equal(dashboard.summary.passed, 12);
  assert.equal(dashboard.summary.failed, 0);
  assert.equal(dashboard.summary.notRun, 0);
});

console.log("\nAll QA E2E report parser tests passed.");
