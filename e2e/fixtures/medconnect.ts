import { expect, type Locator, type Page } from "@playwright/test";

export type NavSectionLabel =
  | "Dashboard"
  | "Medical Inquiries"
  | "Review Queue"
  | "Content Library"
  | "HCP Directory"
  | "Engagement Coordination"
  | "Audit Trail";

export type SimulatedRoleTitle =
  | "Medical Affairs Reviewer"
  | "Field / Commercial User"
  | "Intake Coordinator"
  | "Compliance Auditor";

export interface RuntimeGuards {
  pageErrors: string[];
  consoleErrors: string[];
  externalRequests: string[];
  assertClean: () => void;
}

/**
 * Attaches pageerror, console.error, and non-localhost outbound network guards
 * to verify zero JS crashes and zero external communication (Compliance N2).
 */
export function attachRuntimeGuards(page: Page): RuntimeGuards {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const externalRequests: string[] = [];

  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  page.on("console", (msg) => {
    if (msg.type() === "error") {
      consoleErrors.push(msg.text());
    }
  });

  page.on("request", (request) => {
    const rawUrl = request.url();
    if (
      rawUrl.startsWith("data:") ||
      rawUrl.startsWith("blob:") ||
      rawUrl.startsWith("about:")
    ) {
      return;
    }
    try {
      const parsed = new URL(rawUrl);
      const isLocal =
        parsed.hostname === "127.0.0.1" ||
        parsed.hostname === "localhost" ||
        parsed.hostname === "::1";
      if (!isLocal) {
        externalRequests.push(`${request.method()} ${rawUrl}`);
      }
    } catch {
      externalRequests.push(`${request.method()} ${rawUrl}`);
    }
  });

  return {
    pageErrors,
    consoleErrors,
    externalRequests,
    assertClean() {
      expect(pageErrors, "Expected zero uncaught page errors").toEqual([]);
      expect(consoleErrors, "Expected zero console errors").toEqual([]);
      expect(
        externalRequests,
        "Expected zero outbound non-localhost network requests"
      ).toEqual([]);
    },
  };
}

export async function openApp(page: Page): Promise<void> {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { level: 1, name: "MedConnect AI Dashboard" })
  ).toBeVisible();
}

export async function navigateTo(
  page: Page,
  section: NavSectionLabel
): Promise<void> {
  const primaryNav = page.getByRole("navigation", {
    name: "Primary navigation",
  });
  await primaryNav
    .getByRole("button", { name: new RegExp(`^${section}\\b`) })
    .click();
}

export async function switchRole(
  page: Page,
  roleTitle: SimulatedRoleTitle
): Promise<void> {
  const roleTrigger = page.getByRole("button", {
    name: /Switch simulated role/i,
  });
  await roleTrigger.click();

  const roleMenu = page.getByRole("region", {
    name: "Simulated demo user roles",
  });
  await expect(roleMenu).toBeVisible();
  await roleMenu.getByRole("button", { name: new RegExp(roleTitle) }).click();
  await expect(roleMenu).toBeHidden();
  await expect(
    page.getByRole("button", {
      name: new RegExp(`Active demo role: ${roleTitle}`),
    })
  ).toBeVisible();
}

export interface SubmitInquiryOptions {
  existingHcpId?: string;
  hcpName?: string;
  specialty?: string;
  country?: string;
  productName: string;
  topic: string;
  priority: "Low" | "Medium" | "High";
  channel?: string;
  summary: string;
}

export async function submitNewInquiryAndWait(
  page: Page,
  options: SubmitInquiryOptions
): Promise<Locator> {
  await page.getByRole("button", { name: "New Inquiry" }).click();

  const modal = page.getByRole("dialog", { name: "Log New Medical Inquiry" });
  await expect(modal).toBeVisible();

  if (options.existingHcpId) {
    await modal
      .getByLabel("Link existing HCP from directory (optional)")
      .selectOption(options.existingHcpId);
  } else {
    if (options.hcpName) {
      await modal.locator("#hcp-name").fill(options.hcpName);
    }
    if (options.specialty) {
      await modal.locator("#hcp-specialty").selectOption(options.specialty);
    }
    if (options.country) {
      await modal.locator("#hcp-country").selectOption(options.country);
    }
  }

  await modal.locator("#inquiry-product").selectOption(options.productName);
  await modal.locator("#inquiry-topic").selectOption(options.topic);
  await modal.locator("#inquiry-priority").selectOption(options.priority);
  if (options.channel) {
    await modal.locator("#inquiry-channel").selectOption(options.channel);
  }
  await modal.locator("#inquiry-summary").fill(options.summary);

  await modal.getByRole("button", { name: "Submit Inquiry" }).click();
  await expect(modal).toBeHidden();

  const drawer = page.getByRole("dialog");
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("Processing...")).toBeHidden({ timeout: 5000 });
  await expect(drawer.getByText("Auto-processed")).toBeVisible({
    timeout: 5000,
  });

  return drawer;
}

export async function closeInquiryDrawer(page: Page): Promise<void> {
  const closeBtn = page.getByRole("button", { name: "Close inquiry details" });
  if (await closeBtn.isVisible()) {
    await closeBtn.click();
  }
  await expect(page.getByRole("dialog")).toBeHidden();
}
