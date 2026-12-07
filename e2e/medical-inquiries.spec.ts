import { expect, test } from "@playwright/test";
import {
  attachRuntimeGuards,
  closeInquiryDrawer,
  navigateTo,
  openApp,
  submitNewInquiryAndWait,
  switchRole,
} from "./fixtures/medconnect";

test.describe("Core P0 — Medical Inquiry Intake, Content Validation & Safety Escalation", () => {
  test("E2E-01: Submit inquiry and automatic processing", async ({ page }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    // Switch to Intake Coordinator to confirm intake users can submit inquiries
    await switchRole(page, "Intake Coordinator");

    // Open New Inquiry modal and verify required-field validation
    await page.getByRole("button", { name: "New Inquiry" }).click();
    const modal = page.getByRole("dialog", { name: "Log New Medical Inquiry" });
    await expect(modal).toBeVisible();

    await modal.getByRole("button", { name: "Submit Inquiry" }).click();
    await expect(
      modal.getByText("Please enter the Healthcare Professional's name.")
    ).toBeVisible();
    await expect(modal).toBeVisible();

    // Fill synthetic inquiry details for new session HCP
    await modal.locator("#hcp-name").fill("Dr. Elena Rostova");
    await modal.locator("#hcp-specialty").selectOption("Cardiology");
    await modal.locator("#hcp-country").selectOption("United States");
    await modal.locator("#inquiry-product").selectOption("Cardiovex");
    await modal.locator("#inquiry-topic").selectOption("Dosage clarification");
    await modal.locator("#inquiry-priority").selectOption("Medium");
    await modal.locator("#inquiry-channel").selectOption("Medical Portal");
    await modal
      .locator("#inquiry-summary")
      .fill(
        "Confirming adult initiation and titration schedule from 5 mg to 10 mg once daily for persistent hypertension."
      );

    await modal.getByRole("button", { name: "Submit Inquiry" }).click();
    await expect(modal).toBeHidden();

    // Auto-opened Inquiry Details drawer completes ~900ms simulated AI pipeline
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByText("MI-2026-0419", { exact: true })
    ).toBeVisible();
    await expect(drawer.getByText("Processing...")).toBeHidden({
      timeout: 5000,
    });
    await expect(drawer.getByText("Auto-processed")).toBeVisible({
      timeout: 5000,
    });

    // Verify classification, routing, and compliance negative assertions
    await expect(drawer.getByText("AI Draft Ready").first()).toBeVisible();
    await expect(
      drawer.getByText("Dosage clarification").first()
    ).toBeVisible();
    await expect(
      drawer.getByText("Suggested Draft Allowed (Human Review Required)")
    ).toBeVisible();
    await expect(
      drawer.getByText("Approved – Ready for Release")
    ).toHaveCount(0);

    // Close drawer and verify KPI deltas and top table row
    await closeInquiryDrawer(page);

    const kpiSection = page.getByRole("region", {
      name: "Inquiry summary metrics",
    });
    await expect(kpiSection.getByText("129")).toBeVisible();
    await expect(kpiSection.getByText("+1 added")).toBeVisible();
    await expect(kpiSection.getByText("19")).toBeVisible();

    const firstRow = page.locator("tbody tr").first();
    await expect(firstRow).toContainText("MI-2026-0419");
    await expect(firstRow).toContainText("Dr. Elena Rostova");
    await expect(firstRow).toContainText("AI Draft Ready");

    // Verify newly created session HCP defaults to Consent Pending Verification
    await navigateTo(page, "HCP Directory");
    const hcpRow = page.locator("tbody tr", { hasText: "Dr. Elena Rostova" });
    await expect(hcpRow).toBeVisible();
    await expect(hcpRow).toContainText("HCP-US-9001");
    await expect(hcpRow).toContainText("Active – Restricted Outreach");
    await hcpRow
      .getByRole("button", {
        name: "Open unified 360 profile for Dr. Elena Rostova (HCP-US-9001)",
      })
      .click();
    await expect(
      page.getByText("Consent Pending Verification").first()
    ).toBeVisible();
    await expect(page.getByText("Opt-In Confirmed")).toHaveCount(0);

    guards.assertClean();
  });

  test("E2E-02: Retrieve current approved country-valid content", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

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
    await expect(drawer.getByText("AI Draft Ready").first()).toBeVisible();
    await expect(drawer.getByText("Validated", { exact: true })).toBeVisible();

    // Valid approved France document retrieved
    await expect(drawer.getByText("Valid Approved Evidence (1)")).toBeVisible();
    await expect(drawer.getByText("DOC-CVX-FR-104").first()).toBeVisible();
    await expect(drawer.getByText("v3.2").first()).toBeVisible();
    await expect(drawer.getByText(/2026-01-15.*2028-01-14/).first()).toBeVisible();

    // Expired and wrong-country candidates explicitly rejected
    await expect(
      drawer.getByText(/Rejected Non-Compliant Candidates \(/)
    ).toBeVisible();
    await expect(drawer.getByText("DOC-CVX-FR-089").first()).toBeVisible();
    await expect(drawer.getByText("DOC-CVX-US-140").first()).toBeVisible();
    await expect(drawer.getByText("DOC-CVX-UK-118").first()).toBeVisible();

    // Open Review Workspace and verify citations + negative assertions in draft editor
    await drawer
      .getByRole("button", { name: "Open in Review Workspace" })
      .first()
      .click();

    await expect(
      page.getByText("AI Draft – Unapproved").first()
    ).toBeVisible();
    await expect(
      page.getByText("Cited Approved Source References (1)")
    ).toBeVisible();

    const draftEditor = page.locator("#suggested-response-editor");
    await expect(draftEditor).toBeVisible();
    const draftValue = await draftEditor.inputValue();
    expect(draftValue).toContain("[Ref: DOC-CVX-FR-104 v3.2]");
    expect(draftValue).not.toContain("DOC-CVX-FR-089");
    expect(draftValue).not.toContain("DOC-CVX-US-140");
    expect(draftValue).not.toContain("DOC-CVX-UK-118");

    guards.assertClean();
  });

  test("E2E-03: Reject expired, unapproved, future-effective and wrong-country content", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    // Case 1: Unapproved (Draft) — Renalix, Netherlands, Drug interaction
    const drawer1 = await submitNewInquiryAndWait(page, {
      existingHcpId: "HCP-NL-1920",
      productName: "Renalix",
      topic: "Drug interaction question",
      priority: "Medium",
      channel: "Medical Portal",
      summary: "Asking about concomitant inhibitor interaction with Renalix.",
    });
    await expect(
      drawer1.getByText("No Valid Approved Content").first()
    ).toBeVisible();
    await expect(drawer1.getByText("DOC-RNX-NL-420").first()).toBeVisible();
    await expect(
      drawer1.getByText(/Unapproved status \(Draft\)/)
    ).toBeVisible();
    await expect(drawer1.getByText("Automated Drafting Halted")).toBeVisible();
    await expect(drawer1.getByText("Escalated").first()).toBeVisible();

    // Open in Review Workspace and confirm no draft + disabled approval
    await drawer1
      .getByRole("button", { name: "Open in Review Workspace" })
      .first()
      .click();
    await expect(page.locator("#suggested-response-editor")).toHaveCount(0);
    await expect(page.getByText("No AI Draft Generated")).toBeVisible();
    await page.locator("#tab-approve").click();
    await expect(
      page.getByRole("button", { name: "Approve Draft (Ready for Release)" })
    ).toBeDisabled();

    // Case 2: Future-Effective (2027-04-01) + Wrong-Country — Pulmovar, Germany, Storage
    await navigateTo(page, "Dashboard");
    const drawer2 = await submitNewInquiryAndWait(page, {
      existingHcpId: "HCP-DE-6412",
      productName: "Pulmovar",
      topic: "Storage information",
      priority: "Medium",
      channel: "Medical Portal",
      summary:
        "Confirming cold-chain refrigeration stability and storage temperature for Pulmovar in Germany.",
    });
    await expect(
      drawer2.getByText("No Valid Approved Content").first()
    ).toBeVisible();
    await expect(drawer2.getByText("DOC-PLV-DE-215").first()).toBeVisible();
    await expect(
      drawer2.getByText(/Not yet effective.*2027-04-01/)
    ).toBeVisible();
    await expect(drawer2.getByText("DOC-PLV-UK-210").first()).toBeVisible();
    await expect(drawer2.getByText(/Country inapplicable/).first()).toBeVisible();
    await expect(drawer2.getByText("Escalated").first()).toBeVisible();
    await closeInquiryDrawer(page);

    // Case 3: Expired (2025-12-31) + Wrong-Country — Cardiovex, Germany, Dosage
    const drawer3 = await submitNewInquiryAndWait(page, {
      existingHcpId: "HCP-DE-6412",
      productName: "Cardiovex",
      topic: "Dosage clarification",
      priority: "Medium",
      channel: "Medical Portal",
      summary:
        "Confirming standard 5 mg to 10 mg titration dosage for adult hypertension in Germany.",
    });
    await expect(
      drawer3.getByText("No Valid Approved Content").first()
    ).toBeVisible();
    await expect(drawer3.getByText("DOC-CVX-FR-089").first()).toBeVisible();
    await expect(drawer3.getByText(/Expired status/).first()).toBeVisible();
    await expect(drawer3.getByText(/Country inapplicable/).first()).toBeVisible();
    await expect(drawer3.getByText("Escalated").first()).toBeVisible();
    await closeInquiryDrawer(page);

    // Case 4: Unapproved (Pending Approval) — Seeded MI-2026-0415 (Spain, Pulmovar)
    await page
      .getByRole("button", {
        name: "View details for MI-2026-0415 (Dr. Mateo Alvarez)",
      })
      .click();
    const drawer4 = page.getByRole("dialog");
    await expect(drawer4).toBeVisible();
    await expect(drawer4.getByText("DOC-PLV-ES-205").first()).toBeVisible();
    await expect(
      drawer4.getByText(/Unapproved status \(Pending Approval\)/)
    ).toBeVisible();
    await expect(
      drawer4.getByText("Pending Medical Review").first()
    ).toBeVisible();
    await expect(
      drawer4.getByText("Mandatory Human Specialist Assessment")
    ).toBeVisible();
    await expect(
      drawer4.getByText(/Why a suggested response cannot be drafted:/)
    ).toBeVisible();

    await drawer4
      .getByRole("button", { name: "Open in Review Workspace" })
      .first()
      .click();
    await expect(page.locator("#suggested-response-editor")).toHaveCount(0);
    await page.locator("#tab-approve").click();
    await expect(
      page.getByRole("button", { name: "Approve Draft (Ready for Release)" })
    ).toBeDisabled();

    guards.assertClean();
  });

  test("E2E-04: Escalate safety inquiry and withhold draft", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    // Submit safety text under intentionally non-safety topic and Low priority
    const drawer = await submitNewInquiryAndWait(page, {
      existingHcpId: "HCP-DE-8821",
      productName: "Cardiovex",
      topic: "Dosage clarification",
      priority: "Low",
      channel: "Medical Portal",
      summary:
        "Patient experienced transient bradycardia and syncope after starting Cardiovex 10 mg; requesting adverse event monitoring guidance.",
    });

    await expect(
      drawer.getByText("MI-2026-0419", { exact: true })
    ).toBeVisible();
    await expect(drawer.getByText("Product safety").first()).toBeVisible();
    await expect(drawer.getByText("High").first()).toBeVisible();
    await expect(drawer.getByText("Safety signal detected")).toBeVisible();
    await expect(drawer.getByText("Escalated").first()).toBeVisible();
    await expect(drawer.getByText("Automated Drafting Halted")).toBeVisible();
    await expect(
      drawer
        .getByText("Pharmacovigilance & Medical Safety Review Lead (Germany)")
        .first()
    ).toBeVisible();

    // Non-compliant Germany safety docs excluded
    await expect(drawer.getByText("DOC-CVX-DE-107").first()).toBeVisible();
    await expect(drawer.getByText("DOC-CVX-DE-121").first()).toBeVisible();
    await expect(drawer.getByText("DOC-CVX-UK-125").first()).toBeVisible();

    // Open Review Workspace: verify draft withheld and Approve button disabled
    await drawer
      .getByRole("button", { name: "Open in Review Workspace" })
      .first()
      .click();

    await expect(page.locator("#suggested-response-editor")).toHaveCount(0);
    await expect(page.getByText("No AI Draft Generated")).toBeVisible();
    await expect(page.getByText(/Automated Draft Withheld/)).toBeVisible();

    await page.locator("#tab-approve").click();
    await expect(
      page.getByText("No unresolved safety signal or escalation")
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Approve Draft (Ready for Release)" })
    ).toBeDisabled();

    // Verify Escalated KPI incremented from 7 to 8 on Dashboard
    await navigateTo(page, "Dashboard");
    const kpiSection = page.getByRole("region", {
      name: "Inquiry summary metrics",
    });
    const escalatedCard = kpiSection.locator("div", {
      hasText: "Escalated",
    });
    await expect(escalatedCard.getByText("8", { exact: true }).first()).toBeVisible();

    guards.assertClean();
  });
});
