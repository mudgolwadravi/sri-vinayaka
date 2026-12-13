import { expect, test } from "@playwright/test";

test.describe("Sri Vinayaka All Celebrations E2E", () => {
  test("customer can browse homepage, check availability, and reach booking wizard", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: /Sri Vinayaka All Celebrations/i }).first()).toBeVisible();
    await expect(page.getByRole("link", { name: /Book Now/i }).first()).toBeVisible();

    await page.goto("/availability");
    await expect(page.getByRole("heading", { name: /Venue Availability Calendar/i })).toBeVisible();

    await page.goto("/book");
    await expect(page.getByRole("heading", { name: /Book Sri Vinayaka All Celebrations/i })).toBeVisible();
    await expect(page.getByText(/Booking Summary/i)).toBeVisible();
  });

  test("admin console is protected by authentication gate", async ({ page }) => {
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", {
        name: /Admin Console Sign In|Claim Preview Admin Access|Administrator Access Required/i,
      })
    ).toBeVisible();
  });
});
