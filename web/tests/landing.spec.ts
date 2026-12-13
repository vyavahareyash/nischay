import { expect, test } from "@playwright/test";
import { setupPage } from "./helpers";

test("landing page links to both practice pathways and back", async ({ page }) => {
  await setupPage(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Nischay" })).toBeVisible();

  await page.getByRole("link", { name: /Coding practice/ }).click();
  await expect(page).toHaveURL(/\/coding$/);
  await expect(page.getByRole("heading", { name: "Two Sum", exact: true })).toBeVisible();

  await page.goto("/");
  await page.getByRole("link", { name: /Project interview/ }).click();
  await expect(page).toHaveURL(/\/interview$/);
  await expect(page.getByRole("heading", { name: "Project interview", exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Back to home" }).click();
  await expect(page).toHaveURL(/\/$/);
});
