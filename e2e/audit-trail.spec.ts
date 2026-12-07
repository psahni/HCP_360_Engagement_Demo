import { expect, test } from "@playwright/test";
import {
  attachRuntimeGuards,
  closeInquiryDrawer,
  navigateTo,
  openApp,
  submitNewInquiryAndWait,
} from "./fixtures/medconnect";

test.describe("Core P0 — Append-Only Audit Trail Traceability", () => {
  test("E2E-12: Append-only audit trail", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    // Step 1: Verify baseline Audit Trail count (64 Total Events, AUD-0064 top)
    await navigateTo(page, "Audit Trail");
    await expect(page.getByText("64 Total Events")).toBeVisible();
    await expect(page.locator("tbody tr").first()).toContainText("AUD-0064");
    await expect(
      page.getByText(/Prototype \/ Session Data/i).first()
    ).toBeVisible();

    // Action 1: Submit + AI Process MI-2026-0419 (+5 events: AUD-0065..AUD-0069)
    await navigateTo(page, "Dashboard");
    const drawer = await submitNewInquiryAndWait(page, {
      existingHcpId: "HCP-FR-2194",
      productName: "Cardiovex",
      topic: "Dosage clarification",
      priority: "Medium",
      channel: "Medical Portal",
      summary:
        "Confirming adult titration interval from 5 mg to 10 mg once daily for persistent hypertension in France.",
    });
    await expect(
      drawer.getByText("MI-2026-0419", { exact: true })
    ).toBeVisible();
    await closeInquiryDrawer(page);

    // Action 2: Edit + Approve MI-2026-0416 (+2 events: AUD-0070, AUD-0071)
    await navigateTo(page, "Review Queue");
    await page
      .getByRole("button", {
        name: "Review MI-2026-0416 (Dr. Claire Beaumont)",
      })
      .click();
    const editor = page.locator("#suggested-response-editor");
    const originalDraft = await editor.inputValue();
    await editor.fill(
      `${originalDraft}\n\nAudit test edit: confirmed France dosing wording.`
    );
    await page.getByRole("button", { name: "Save Draft Edit" }).click();
    await page
      .locator("#approve-comments")
      .fill("Approved after audit trail edit check.");
    await page
      .getByRole("button", { name: "Approve Draft (Ready for Release)" })
      .click();
    await expect(
      page.getByText("Approved – Ready for Release").first()
    ).toBeVisible();

    // Action 3: Reject MI-2026-0414 (+1 event: AUD-0072)
    await navigateTo(page, "Review Queue");
    await page
      .getByRole("button", { name: "Review MI-2026-0414 (Dr. Hannah Sato)" })
      .click();
    await page.locator("#tab-reject").click();
    await page
      .locator("#reject-reason")
      .fill("Needs pharmacy temperature log confirmation.");
    await page.getByRole("button", { name: "Reject Draft" }).click();
    await expect(page.getByText("Draft Rejected").first()).toBeVisible();

    // Action 4: Escalate MI-2026-0417 (+1 event: AUD-0073)
    await navigateTo(page, "Review Queue");
    await page
      .getByRole("button", { name: "Review MI-2026-0417 (Dr. Amara Okafor)" })
      .click();
    await page.locator("#tab-escalate").click();
    await page
      .locator("#escalate-reason")
      .fill("Combined CYP3A4 + Stage 3 CKD specialist review.");
    await page.getByRole("button", { name: "Escalate Inquiry" }).click();
    await expect(page.getByText("Escalated").first()).toBeVisible();

    // Action 5: Open + Approve COORD-2026-507 (+2 events: AUD-0074, AUD-0075)
    await navigateTo(page, "Engagement Coordination");
    const row507 = page.locator("tbody tr", { hasText: "COORD-2026-507" });
    await row507.getByRole("button", { name: "Inspect & Decide" }).click();
    await page
      .locator("#coordination-decision-reason")
      .fill("CASL consent confirmed post-MI-2026-0412.");
    await page
      .getByRole("button", { name: "Approve Recommendation" })
      .click();
    await expect(page.getByText("Approved").first()).toBeVisible();

    // Action 6: Open + Defer + Reject COORD-2026-503 (+3 events: AUD-0076, AUD-0077, AUD-0078)
    await page
      .getByRole("button", { name: "Back to Engagement Coordination" })
      .click();
    const row503 = page.locator("tbody tr", { hasText: "COORD-2026-503" });
    await row503.getByRole("button", { name: "Inspect & Decide" }).click();
    await page
      .locator("#coordination-decision-reason")
      .fill("Deferring overlapping outreach until after field visit.");
    await page.getByRole("button", { name: "Defer Recommendation" }).click();
    await expect(page.getByText("Deferred").first()).toBeVisible();

    await page
      .locator("#coordination-decision-reason")
      .fill("Rejecting duplicate email after commercial review.");
    await page.getByRole("button", { name: "Reject Recommendation" }).click();
    await expect(page.getByText("Rejected").first()).toBeVisible();

    // Verify Audit Trail exact delta: 64 + 14 = 78 Total Events (AUD-0065..AUD-0078)
    await navigateTo(page, "Audit Trail");
    await expect(page.getByText("78 Total Events")).toBeVisible();
    await expect(page.locator("tbody tr").first()).toContainText("AUD-0078");
    await expect(page.locator("tbody tr").first()).toContainText("#78");

    // Verify no edit or delete buttons exist in the Audit Trail table
    await expect(
      page.locator("tbody").getByRole("button", { name: /edit|delete|remove/i })
    ).toHaveCount(0);

    // Filter to COORD-2026-503: both Deferred (AUD-0077) and Rejected (AUD-0078) preserved verbatim
    await page.locator("#audit-inquiry-filter").selectOption("COORD-2026-503");
    await expect(
      page.locator("tbody tr", { hasText: "AUD-0077" })
    ).toContainText("Recommendation deferred");
    await expect(
      page.locator("tbody tr", { hasText: "AUD-0078" })
    ).toContainText("Recommendation rejected");

    // Reset Case filter & verify oldest entry AUD-0001 (#1) remains intact
    await page.locator("#audit-inquiry-filter").selectOption("All");
    await page.locator("#audit-sort-order").selectOption("oldest");
    await expect(page.locator("tbody tr").first()).toContainText("AUD-0001");
    await expect(page.locator("tbody tr").first()).toContainText("#1");

    // Cross-module links: MI-2026-0416, HCP-FR-2194, and COORD-2026-503
    await page.locator("#audit-sort-order").selectOption("newest");
    await page
      .locator("tbody")
      .getByRole("button", { name: "MI-2026-0416" })
      .first()
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(
      page.getByRole("dialog").getByText("MI-2026-0416", { exact: true })
    ).toBeVisible();
    await closeInquiryDrawer(page);

    await page
      .locator("tbody")
      .getByRole("button", { name: "HCP-FR-2194" })
      .first()
      .click();
    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /HCP 360° Profile — Dr\. Claire Beaumont/,
      })
    ).toBeVisible();

    await navigateTo(page, "Audit Trail");
    await page
      .locator("tbody")
      .getByRole("button", { name: "COORD-2026-503" })
      .first()
      .click();
    await expect(page.getByText("COORD-2026-503").first()).toBeVisible();

    // Navigating to COORD-2026-503 appends AUD-0079 (Supporting evidence inspected -> 79 total)
    await navigateTo(page, "Audit Trail");
    await expect(page.getByText("79 Total Events")).toBeVisible();
    await expect(page.locator("tbody tr").first()).toContainText("AUD-0079");

    guards.assertClean();
  });
});
