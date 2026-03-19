import { test, expect } from "@playwright/test";

test.describe("User Profile Page", () => {
  test("displays profile page with user data", async ({ page }) => {
    await page.goto("/profile");
    await page.waitForLoadState("networkidle");

    // Take screenshot of the profile page in view mode
    await page.screenshot({
      path: "screenshots/profile-view.png",
      fullPage: true,
    });

    // Verify the profile page rendered with key elements
    await expect(page.locator("text=User Profile")).toBeVisible();
  });

  test("enters edit mode and shows form fields", async ({ page }) => {
    await page.goto("/profile");
    await page.waitForLoadState("networkidle");

    // Wait for profile to load (look for Edit Profile button)
    const editButton = page.locator("text=Edit Profile");
    await expect(editButton).toBeVisible({ timeout: 10000 });

    // Take screenshot before editing
    await page.screenshot({
      path: "screenshots/profile-before-edit.png",
      fullPage: true,
    });

    // Click Edit Profile
    await editButton.click();

    // Verify edit form appears
    await expect(page.locator('input[placeholder="Name"]')).toBeVisible();
    await expect(page.locator('input[placeholder="Email"]')).toBeVisible();
    await expect(page.locator('textarea[placeholder="Bio"]')).toBeVisible();
    await expect(page.locator("text=Save")).toBeVisible();
    await expect(page.locator("text=Cancel")).toBeVisible();

    // Take screenshot of edit mode
    await page.screenshot({
      path: "screenshots/profile-edit-mode.png",
      fullPage: true,
    });
  });

  test("cancels edit mode and returns to view", async ({ page }) => {
    await page.goto("/profile");
    await page.waitForLoadState("networkidle");

    const editButton = page.locator("text=Edit Profile");
    await expect(editButton).toBeVisible({ timeout: 10000 });
    await editButton.click();

    // Click Cancel
    await page.locator("text=Cancel").click();

    // Should be back in view mode
    await expect(page.locator("text=Edit Profile")).toBeVisible();
    await expect(page.locator('input[placeholder="Name"]')).not.toBeVisible();

    await page.screenshot({
      path: "screenshots/profile-after-cancel.png",
      fullPage: true,
    });
  });

  test("validates form - shows error for empty name", async ({ page }) => {
    await page.goto("/profile");
    await page.waitForLoadState("networkidle");

    const editButton = page.locator("text=Edit Profile");
    await expect(editButton).toBeVisible({ timeout: 10000 });
    await editButton.click();

    // Clear the name field
    const nameInput = page.locator('input[placeholder="Name"]');
    await nameInput.clear();

    // Click Save
    await page.locator("text=Save").click();

    // Should show validation error
    await expect(page.locator("text=Name is required")).toBeVisible();

    await page.screenshot({
      path: "screenshots/profile-validation-name-error.png",
      fullPage: true,
    });
  });

  test("validates form - shows error for invalid email", async ({ page }) => {
    await page.goto("/profile");
    await page.waitForLoadState("networkidle");

    const editButton = page.locator("text=Edit Profile");
    await expect(editButton).toBeVisible({ timeout: 10000 });
    await editButton.click();

    // Set invalid email
    const emailInput = page.locator('input[placeholder="Email"]');
    await emailInput.clear();
    await emailInput.fill("not-an-email");

    // Click Save
    await page.locator("text=Save").click();

    // Should show validation error
    await expect(page.locator("text=A valid email is required")).toBeVisible();

    await page.screenshot({
      path: "screenshots/profile-validation-email-error.png",
      fullPage: true,
    });
  });

  test("saves profile update successfully", async ({ page }) => {
    await page.goto("/profile");
    await page.waitForLoadState("networkidle");

    const editButton = page.locator("text=Edit Profile");
    await expect(editButton).toBeVisible({ timeout: 10000 });
    await editButton.click();

    // Update the name
    const nameInput = page.locator('input[placeholder="Name"]');
    await nameInput.clear();
    await nameInput.fill("Jane Updated");

    // Click Save
    await page.locator("text=Save").click();

    // Should return to view mode with updated name
    await expect(page.locator("text=Jane Updated")).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator("text=Edit Profile")).toBeVisible();

    await page.screenshot({
      path: "screenshots/profile-after-save.png",
      fullPage: true,
    });
  });
});
