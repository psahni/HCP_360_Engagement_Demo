import { expect, test } from "@playwright/test";

test.describe("Smoke: Application Boot & Dashboard Render", () => {
  test("opens the application and renders the MedConnect AI Dashboard cleanly", async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    const consoleErrors: string[] = [];

    page.on("pageerror", (error) => {
      pageErrors.push(error.message);
    });
    page.on("console", (msg) => {
      if (msg.type() === "error") {
        consoleErrors.push(msg.text());
      }
    });

    const response = await page.goto("/");
    expect(response?.status()).toBe(200);

    await expect(
      page.getByRole("heading", { level: 1, name: "MedConnect AI Dashboard" })
    ).toBeVisible();
    await expect(page.getByText("DEMO · SYNTHETIC DATA")).toBeVisible();

    const primaryNav = page.getByRole("navigation", {
      name: "Primary navigation",
    });
    await expect(primaryNav).toBeVisible();
    await expect(
      primaryNav.getByRole("button", { name: "Dashboard" })
    ).toHaveAttribute("aria-current", "page");

    await expect(page.getByText("Total Inquiries")).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Recent Medical Inquiries" })
    ).toBeVisible();
    await expect(page.getByText("Showing 8 of 8")).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
