import { expect, test } from "@playwright/test";
import {
  attachRuntimeGuards,
  navigateTo,
  openApp,
} from "./fixtures/medconnect";

test.describe("Core P0 — Engagement Coordination, Consent & Country Guardrails", () => {
  test("E2E-09: Detect overlapping outreach", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    await navigateTo(page, "Engagement Coordination");

    // Case A: Concurrent Multi-Team Overlap (COORD-2026-503 — Dr. Claire Beaumont)
    const row503 = page.locator("tbody tr", { hasText: "COORD-2026-503" });
    await expect(row503).toBeVisible();
    await expect(row503).toContainText("Conflict Flagged");
    await expect(row503).toContainText("Wait before contacting");
    await row503.getByRole("button", { name: "Inspect & Decide" }).click();

    await expect(page.getByText("COORD-2026-503").first()).toBeVisible();
    await expect(
      page.getByText("France Cardiology Field Force").first()
    ).toBeVisible();
    await expect(
      page.getByText("France Digital Engagement Team").first()
    ).toBeVisible();
    await expect(
      page.getByText("RULE-OVERLAP-04", { exact: true })
    ).toBeVisible();
    await expect(
      page.getByText("RULE-INQUIRY-02", { exact: true })
    ).toBeVisible();
    await expect(
      page
        .getByText("Detected Outreach Conflict (Coordination Required)")
        .first()
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /MI-2026-0416/ }).first()
    ).toBeVisible();
    await expect(
      page.getByText("Wait before contacting").first()
    ).toBeVisible();
    await expect(
      page.getByText("Simulated AI Suggestion").first()
    ).toBeVisible();
    await expect(page.getByText(/Rule NBA-04/)).toBeVisible();

    // Case B: Recent Field Visit vs Planned Marketing Email (COORD-2026-509 — Dr. Clara Lindner)
    await page
      .getByRole("button", { name: "Back to Engagement Coordination" })
      .click();
    const row509 = page.locator("tbody tr", { hasText: "COORD-2026-509" });
    await expect(row509).toBeVisible();
    await row509.getByRole("button", { name: "Inspect & Decide" }).click();

    await expect(
      page.getByText("RULE-OVERLAP-03", { exact: true })
    ).toBeVisible();
    await expect(page.getByText("INT-2026-1036").first()).toBeVisible();
    await expect(
      page.getByText("Wait before contacting").first()
    ).toBeVisible();

    guards.assertClean();
  });

  test("E2E-10: Pending consent or opt-out blocks outreach", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    await navigateTo(page, "Engagement Coordination");

    // 1. Missing/Pending Consent (COORD-2026-506 — Dr. Lukas Vermeulen)
    const row506 = page.locator("tbody tr", { hasText: "COORD-2026-506" });
    await expect(row506).toContainText("Compliance Blocked");
    await row506.getByRole("button", { name: "Inspect & Decide" }).click();

    await expect(page.getByText("Approval Blocked").first()).toBeVisible();
    await expect(page.getByText("RULE-CONSENT-06").first()).toBeVisible();
    await expect(
      page.getByText(/Consent Pending Verification/).first()
    ).toBeVisible();
    await expect(
      page.getByText("Review communication consent").first()
    ).toBeVisible();
    await expect(
      page.getByText("Outreach Approval Disabled by Compliance Guardrails")
    ).toBeVisible();

    // Even as Medical Affairs Reviewer with valid rationale, Approve remains strictly disabled
    await page
      .locator("#coordination-decision-reason")
      .fill("Attempting approval to confirm consent guardrail cannot be bypassed.");
    await expect(
      page.getByRole("button", { name: "Approve Recommendation" })
    ).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Reject Recommendation" })
    ).toBeEnabled();
    await expect(
      page.getByRole("button", { name: "Defer Recommendation" })
    ).toBeEnabled();
    await expect(
      page.getByRole("button", { name: "Request Medical Affairs Review" })
    ).toBeEnabled();

    // 2. Promotional Opt-Out (COORD-2026-502 — Dr. Amara Okafor)
    await page
      .getByRole("button", { name: "Back to Engagement Coordination" })
      .click();
    const row502 = page.locator("tbody tr", { hasText: "COORD-2026-502" });
    await expect(row502).toContainText("Compliance Blocked");
    await row502.getByRole("button", { name: "Inspect & Decide" }).click();

    await expect(page.getByText("Approval Blocked").first()).toBeVisible();
    await expect(
      page.getByText(/Opted Out – Promotional/).first()
    ).toBeVisible();
    await page
      .locator("#coordination-decision-reason")
      .fill("Attempting approval on opted-out HCP.");
    await expect(
      page.getByRole("button", { name: "Approve Recommendation" })
    ).toBeDisabled();

    // 3. New Session Proposal on Pending Consent HCP (HCP-UK-5198 -> COORD-2026-511)
    await page
      .getByRole("button", { name: "Back to Engagement Coordination" })
      .click();
    await page
      .getByRole("button", { name: "Propose Outreach Action" })
      .click();
    const modal = page.getByRole("dialog", {
      name: "Propose HCP Outreach Action",
    });
    await expect(modal).toBeVisible();

    await modal.locator("#propose-hcp-select").selectOption("HCP-UK-5198");
    await modal.locator("#propose-product-select").selectOption("Renalix");
    await modal
      .locator("#propose-channel-select")
      .selectOption("Marketing automation");
    await modal.locator("#propose-activity-select").selectOption("Promotional");
    await modal
      .locator("#propose-summary-textarea")
      .fill("Promotional renal monitoring update.");
    await modal
      .getByRole("button", { name: "Evaluate & Submit Proposal" })
      .click();
    await expect(modal).toBeHidden();

    // Newly evaluated COORD-2026-511 must immediately be Compliance Blocked with Approve disabled
    await expect(page.getByText("COORD-2026-511").first()).toBeVisible();
    await expect(page.getByText("Compliance Blocked").first()).toBeVisible();
    await expect(page.getByText("Approval Blocked").first()).toBeVisible();
    await page
      .locator("#coordination-decision-reason")
      .fill("Checking new unconsented proposal cannot be approved.");
    await expect(
      page.getByRole("button", { name: "Approve Recommendation" })
    ).toBeDisabled();

    guards.assertClean();
  });

  test("E2E-11: Country restrictions block outreach", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    await navigateTo(page, "Engagement Coordination");

    // 1. Spain (COORD-2026-504 — ES-MEDAFFAIRS-ONLY despite Opt-In Confirmed)
    const row504 = page.locator("tbody tr", { hasText: "COORD-2026-504" });
    await expect(row504).toContainText("Compliance Blocked");
    await row504.getByRole("button", { name: "Inspect & Decide" }).click();

    await expect(page.getByText("Approval Blocked").first()).toBeVisible();
    await expect(
      page.getByText(
        /Spain market rule: Unsolicited clinical trial subgroup requests must be handled strictly by Medical Affairs/
      ).first()
    ).toBeVisible();
    await expect(page.getByText("Opt-In Confirmed").first()).toBeVisible();
    await page
      .locator("#coordination-decision-reason")
      .fill("Verifying Spain market restriction cannot be bypassed.");
    await expect(
      page.getByRole("button", { name: "Approve Recommendation" })
    ).toBeDisabled();

    // 2. Switzerland (COORD-2026-508 — CH-NO-UNSOLICITED-PHONE)
    await page
      .getByRole("button", { name: "Back to Engagement Coordination" })
      .click();
    const row508 = page.locator("tbody tr", { hasText: "COORD-2026-508" });
    await expect(row508).toContainText("Compliance Blocked");
    await row508.getByRole("button", { name: "Inspect & Decide" }).click();

    await expect(page.getByText("Approval Blocked").first()).toBeVisible();
    await expect(
      page.getByText(
        /Switzerland market rule: Unsolicited outbound telephone outreach is prohibited/
      ).first()
    ).toBeVisible();
    await page
      .locator("#coordination-decision-reason")
      .fill("Verifying Switzerland phone restriction cannot be bypassed.");
    await expect(
      page.getByRole("button", { name: "Approve Recommendation" })
    ).toBeDisabled();

    // 3. Germany (COORD-2026-509 — DE-EMAIL-CADENCE despite Opt-In Confirmed)
    await page
      .getByRole("button", { name: "Back to Engagement Coordination" })
      .click();
    const row509 = page.locator("tbody tr", { hasText: "COORD-2026-509" });
    await expect(row509).toContainText("Compliance Blocked");
    await row509.getByRole("button", { name: "Inspect & Decide" }).click();

    await expect(page.getByText("Approval Blocked").first()).toBeVisible();
    await expect(page.getByText("Opt-In Confirmed").first()).toBeVisible();
    await expect(
      page.getByText(
        /Germany market rule: Quarterly educational\/marketing email cadence cap reached/
      ).first()
    ).toBeVisible();
    await page
      .locator("#coordination-decision-reason")
      .fill("Verifying Germany quarterly cadence cap cannot be bypassed.");
    await expect(
      page.getByRole("button", { name: "Approve Recommendation" })
    ).toBeDisabled();

    guards.assertClean();
  });
});
