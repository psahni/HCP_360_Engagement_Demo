import { expect, test } from "@playwright/test";
import {
  attachRuntimeGuards,
  closeInquiryDrawer,
  navigateTo,
  openApp,
} from "./fixtures/medconnect";

test.describe("Core P0 — HCP 360° Unified Profile & Interaction Separation", () => {
  test("E2E-07: HCP 360° profile and four-channel interaction history", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    await navigateTo(page, "HCP Directory");
    await expect(page.getByText("Showing 10 of 10")).toBeVisible();

    // Open Dr. Claire Beaumont (HCP-FR-2194)
    await page
      .getByRole("button", {
        name: "Open unified 360 profile for Dr. Claire Beaumont (HCP-FR-2194)",
      })
      .click();

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /HCP 360° Profile — Dr\. Claire Beaumont/,
      })
    ).toBeVisible();
    await expect(page.getByText("HCP-FR-2194").first()).toBeVisible();
    await expect(
      page.getByText("Hôpital Val-de-Seine Cardiologie").first()
    ).toBeVisible();
    await expect(page.getByText("Opt-In Confirmed").first()).toBeVisible();
    await expect(page.getByText("Read-Only 360° Reference View")).toBeVisible();

    // No outbound mailto: or tel: links anywhere on the profile
    await expect(page.locator('a[href^="mailto:"], a[href^="tel:"]')).toHaveCount(0);

    // Distinct Medical Inquiry History vs Interaction History sections
    const inquirySection = page.locator("section", {
      has: page.locator("#hcp-inquiry-history-heading"),
    });
    await expect(inquirySection.getByText("1 inquiry")).toBeVisible();
    await expect(inquirySection.getByText("MI-2026-0416")).toBeVisible();
    await expect(inquirySection.getByText("INT-2026-1028")).toHaveCount(0);
    await expect(inquirySection.getByText("INT-2026-1014")).toHaveCount(0);
    await expect(inquirySection.getByText("INT-2026-1003")).toHaveCount(0);

    const interactionSection = page.locator("section", {
      has: page.locator("#hcp-interaction-history-heading"),
    });
    const channelFilterGroup = interactionSection.getByRole("group", {
      name: "Filter interactions by channel",
    });

    // Verify all 4 channels have non-zero counts
    await expect(
      channelFilterGroup.getByRole("button", { name: /Field force CRM.*1/ })
    ).toBeVisible();
    await expect(
      channelFilterGroup.getByRole("button", { name: /Contact centre.*1/ })
    ).toBeVisible();
    await expect(
      channelFilterGroup.getByRole("button", { name: /Web portal.*1/ })
    ).toBeVisible();
    await expect(
      channelFilterGroup.getByRole("button", {
        name: /Marketing automation.*1/,
      })
    ).toBeVisible();

    // Filter across each of the 4 channels, then reset to All Channels
    for (const channelName of [
      "Field force CRM",
      "Contact centre",
      "Web portal",
      "Marketing automation",
    ]) {
      await channelFilterGroup
        .getByRole("button", { name: new RegExp(channelName) })
        .click();
      await expect(
        interactionSection.getByText("1 of 4")
      ).toBeVisible();
    }
    await channelFilterGroup
      .getByRole("button", { name: /All Channels/ })
      .click();
    await expect(interactionSection.getByText("4 of 4")).toBeVisible();

    // Open linked Medical Inquiry MI-2026-0416 from the interaction card
    await interactionSection
      .getByRole("button", { name: /Linked Medical Inquiry:\s*MI-2026-0416/ })
      .click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toBeVisible();
    await expect(
      drawer.getByText("MI-2026-0416", { exact: true })
    ).toBeVisible();
    await closeInquiryDrawer(page);

    // Cross-check second 4-channel demo HCP: Dr. Henrik Lindholm (HCP-DE-8821)
    await navigateTo(page, "HCP Directory");
    await page
      .getByRole("button", {
        name: "Open unified 360 profile for Dr. Henrik Lindholm (HCP-DE-8821)",
      })
      .click();

    await expect(
      page.getByRole("heading", {
        level: 1,
        name: /HCP 360° Profile — Dr\. Henrik Lindholm/,
      })
    ).toBeVisible();

    const deInquirySection = page.locator("section", {
      has: page.locator("#hcp-inquiry-history-heading"),
    });
    await expect(deInquirySection.getByText("1 inquiry")).toBeVisible();
    await expect(deInquirySection.getByText("MI-2026-0418")).toBeVisible();

    const deInteractionSection = page.locator("section", {
      has: page.locator("#hcp-interaction-history-heading"),
    });
    const deChannelGroup = deInteractionSection.getByRole("group", {
      name: "Filter interactions by channel",
    });
    await expect(deInteractionSection.getByText("5 of 5")).toBeVisible();
    await expect(
      deChannelGroup.getByRole("button", { name: /Field force CRM.*1/ })
    ).toBeVisible();
    await expect(
      deChannelGroup.getByRole("button", { name: /Contact centre.*1/ })
    ).toBeVisible();
    await expect(
      deChannelGroup.getByRole("button", { name: /Web portal.*2/ })
    ).toBeVisible();
    await expect(
      deChannelGroup.getByRole("button", { name: /Marketing automation.*1/ })
    ).toBeVisible();

    guards.assertClean();
  });

  test("E2E-08: Routine interaction does not become a medical inquiry", async ({
    page,
  }) => {
    const guards = attachRuntimeGuards(page);
    await openApp(page);

    await navigateTo(page, "HCP Directory");
    await page
      .locator("#hcp-activity-filter")
      .selectOption("Interactions Only");

    // Exactly 2 engagement-only HCPs with 0 medical inquiries
    await expect(page.getByText("Showing 2 of 10")).toBeVisible();
    await expect(page.getByText("Dr. Clara Lindner")).toBeVisible();
    await expect(page.getByText("Dr. Oliver Vance")).toBeVisible();

    // Inspect Dr. Clara Lindner (HCP-DE-6412): 3 routine interactions, 0 inquiries
    await page
      .getByRole("button", {
        name: "Open unified 360 profile for Dr. Clara Lindner (HCP-DE-6412)",
      })
      .click();

    const inquirySection = page.locator("section", {
      has: page.locator("#hcp-inquiry-history-heading"),
    });
    await expect(inquirySection.getByText("0 inquiries")).toBeVisible();
    await expect(
      inquirySection.getByText("No Medical Inquiries Recorded")
    ).toBeVisible();
    await expect(
      inquirySection.getByText(
        /Multi-channel engagements in the Interaction History below do not automatically create medical inquiries/
      )
    ).toBeVisible();

    const interactionSection = page.locator("section", {
      has: page.locator("#hcp-interaction-history-heading"),
    });
    await expect(interactionSection.getByText("3 of 3")).toBeVisible();
    await expect(interactionSection.getByText("INT-2026-1036")).toBeVisible();
    await expect(interactionSection.getByText("INT-2026-1020")).toBeVisible();
    await expect(interactionSection.getByText("INT-2026-1005")).toBeVisible();
    await expect(
      interactionSection.getByText(
        /Engagement record only.*No medical inquiry created/
      )
    ).toHaveCount(3);
    await expect(
      interactionSection.getByText(/Linked Medical Inquiry:/)
    ).toHaveCount(0);

    // Inspect mixed HCP Dr. Claire Beaumont (HCP-FR-2194): 3 routine + 1 linked inquiry
    await navigateTo(page, "HCP Directory");
    await page.locator("#hcp-activity-filter").selectOption("All");
    await page
      .getByRole("button", {
        name: "Open unified 360 profile for Dr. Claire Beaumont (HCP-FR-2194)",
      })
      .click();

    const frInquirySection = page.locator("section", {
      has: page.locator("#hcp-inquiry-history-heading"),
    });
    await expect(frInquirySection.locator("tbody tr")).toHaveCount(1);
    await expect(frInquirySection.getByText("MI-2026-0416")).toBeVisible();

    const frInteractionSection = page.locator("section", {
      has: page.locator("#hcp-interaction-history-heading"),
    });
    await expect(
      frInteractionSection.getByText(/Linked Medical Inquiry:\s*MI-2026-0416/)
    ).toHaveCount(1);
    await expect(
      frInteractionSection.getByText(
        /Engagement record only.*No medical inquiry created/
      )
    ).toHaveCount(3);

    // Dashboard inquiry count must remain unchanged at 8
    await navigateTo(page, "Dashboard");
    await expect(page.getByText("Showing 8 of 8")).toBeVisible();

    guards.assertClean();
  });
});
