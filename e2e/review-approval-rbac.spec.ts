import { expect, test } from "@playwright/test";
import {
  attachRuntimeGuards,
  navigateTo,
  openApp,
  switchRole,
} from "./fixtures/medconnect";

test.describe("Core P0 — Medical Affairs Review, Approval, Controlled Release & RBAC", () => {
  test("E2E-05: Medical Affairs review, edit, approve and controlled release", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    await expect(
      page.getByRole("button", {
        name: /Active demo role: Medical Affairs Reviewer/,
      })
    ).toBeVisible();

    // Open Review Queue and launch MI-2026-0416
    await navigateTo(page, "Review Queue");
    await page
      .getByRole("button", {
        name: "Review MI-2026-0416 (Dr. Claire Beaumont)",
      })
      .click();

    // Verify sections and approved vs excluded evidence
    await expect(page.getByText("DOC-CVX-FR-104").first()).toBeVisible();
    await expect(page.getByText("DOC-CVX-FR-089").first()).toBeVisible();
    await expect(
      page.getByText("AI Draft – Unapproved").first()
    ).toBeVisible();

    // Edit suggested draft and save edit
    const draftEditor = page.locator("#suggested-response-editor");
    await expect(draftEditor).toBeVisible();
    const originalText = await draftEditor.inputValue();
    const editNote =
      "\n\nMedical Affairs note: Reassess seated blood pressure at 2 to 4 weeks per FR SmPC.";
    await draftEditor.fill(`${originalText}${editNote}`);

    await expect(page.getByText("Unsaved edits")).toBeVisible();
    const saveEditBtn = page.getByRole("button", { name: "Save Draft Edit" });
    await expect(saveEditBtn).toBeEnabled();
    await saveEditBtn.click();

    // Saving draft edit records Revision #1 and must NOT auto-approve
    await expect(page.getByText(/Revision #1/)).toBeVisible();
    await expect(
      page.getByText("AI Draft – Unapproved").first()
    ).toBeVisible();

    // Approve draft -> transitions to Approved – Ready for Release (NOT Resolved)
    await page
      .locator("#approve-comments")
      .fill(
        "Verified alignment with DOC-CVX-FR-104 v3.2 for France adult hypertension titration."
      );
    const approveBtn = page.getByRole("button", {
      name: "Approve Draft (Ready for Release)",
    });
    await expect(approveBtn).toBeEnabled();
    await approveBtn.click();

    await expect(
      page.getByText("Approved – Ready for Release").first()
    ).toBeVisible();
    await expect(page.locator("#suggested-response-editor")).toHaveCount(0);
    await expect(
      page.getByText("Reassess seated blood pressure at 2 to 4 weeks per FR SmPC.")
    ).toBeVisible();
    await expect(
      page.getByText("Separate Controlled Release & Closure Step (Simulated)")
    ).toBeVisible();

    // Verify Case Audit History appended both Draft edited and Response approved
    const caseAuditSection = page.locator("section", {
      hasText: "Case Audit History",
    });
    await expect(caseAuditSection.getByText("Draft edited")).toBeVisible();
    await expect(
      caseAuditSection.getByText("Response approved")
    ).toBeVisible();

    // Verify Dashboard Resolved Today KPI did NOT increment upon approval alone
    // and InquiryDetailDrawer locks AI re-processing after human decision
    await navigateTo(page, "Dashboard");
    const kpiSection = page.getByRole("region", {
      name: "Inquiry summary metrics",
    });
    await expect(kpiSection.getByText("24", { exact: true })).toBeVisible();

    await page
      .getByRole("button", {
        name: "View details for MI-2026-0416 (Dr. Claire Beaumont)",
      })
      .click();
    const lockedDrawer = page.getByRole("dialog");
    await expect(
      lockedDrawer.getByText("Human decision recorded · AI re-processing locked")
    ).toBeVisible();
    await lockedDrawer
      .getByRole("button", { name: "Open in Review Workspace" })
      .first()
      .click();
    await page
      .locator("#release-comments")
      .fill("Logged simulated controlled dispatch via FR Medical Information.");
    await page
      .getByRole("button", {
        name: "Record Controlled Release & Close (Simulated)",
      })
      .click();

    await expect(page.getByText("Resolved").first()).toBeVisible();
    await expect(
      page.getByText("Final release authorization").first()
    ).toBeVisible();

    await navigateTo(page, "Dashboard");
    await expect(kpiSection.getByText("25", { exact: true })).toBeVisible();

    guards.assertClean();
  });

  test("E2E-06: Intake Coordinator cannot approve", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    // Switch simulated role to Intake Coordinator
    await switchRole(page, "Intake Coordinator");

    // Navigate to Review Queue and inspect MI-2026-0416
    await navigateTo(page, "Review Queue");
    const inspectBtn = page.getByRole("button", {
      name: "Inspect MI-2026-0416 (Dr. Claire Beaumont)",
    });
    await expect(inspectBtn).toBeVisible();
    await inspectBtn.click();

    // Capture baseline Case Audit History heading text
    const caseAuditHeading = page.getByRole("heading", {
      name: /Case Audit History \(\d+\)/,
    });
    await expect(caseAuditHeading).toBeVisible();
    const initialAuditHeadingText = await caseAuditHeading.textContent();

    // Draft must be read-only (no editable textarea, no Save Draft Edit button)
    await expect(page.locator("#suggested-response-editor")).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Save Draft Edit" })
    ).toHaveCount(0);
    await expect(page.getByText("Response Draft (Read-Only)")).toBeVisible();
    await expect(
      page.getByText(/Draft editing is restricted to authorized Medical Affairs Reviewers/)
    ).toBeVisible();

    // Section E role restriction banner & approval gate failure
    await expect(
      page.getByText("Decision Controls Restricted for Intake Coordinator")
    ).toBeVisible();
    await expect(
      page
        .getByText(
          "Current simulated role (Intake Coordinator) is not authorized to approve medical responses."
        )
        .first()
    ).toBeVisible();

    // Approve tab controls disabled
    await expect(page.locator("#approve-comments")).toBeDisabled();
    await expect(
      page.getByRole("button", { name: "Approve Draft (Ready for Release)" })
    ).toBeDisabled();

    // Reject and Escalate tabs also disabled
    await page.locator("#tab-reject").click();
    await expect(
      page.getByRole("button", { name: "Reject Draft" })
    ).toBeDisabled();

    await page.locator("#tab-escalate").click();
    await expect(
      page.getByRole("button", { name: "Escalate Inquiry" })
    ).toBeDisabled();

    // Status and Case Audit History remain completely unchanged
    await expect(page.getByText("AI Draft Ready").first()).toBeVisible();
    await expect(caseAuditHeading).toHaveText(initialAuditHeadingText ?? "");

    guards.assertClean();
  });
});
