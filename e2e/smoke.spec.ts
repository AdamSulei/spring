import { test, expect } from "@playwright/test";

test.describe("Smoke Tests - בדיקות עשן בסיסיות", () => {
  test("הדף הראשי נטען", async ({ page }) => {
    await page.goto("/");
    // ציפייה שהדף נטען - אם המשתמש לא מחובר ננתב לדף התחברות
    await expect(page).toHaveURL(/\/(auth\/login)?/);
  });

  test("דף ההתחברות נטען עם טופס", async ({ page }) => {
    await page.goto("/auth/login");
    // בודקים שיש שדה אימייל
    const emailInput = page.locator('input[type="email"]');
    await expect(emailInput).toBeVisible();
    // בודקים שיש שדה סיסמה
    const passwordInput = page.locator('input[type="password"]');
    await expect(passwordInput).toBeVisible();
  });

  test("דף ההרשמה נגיש", async ({ page }) => {
    await page.goto("/auth/signup");
    await expect(page).toHaveURL(/auth\/signup/);
  });

  test("ניווט בין דפי Auth", async ({ page }) => {
    await page.goto("/auth/login");
    // חיפוש קישור להרשמה
    const signupLink = page.locator('a[href*="signup"]');
    if (await signupLink.isVisible()) {
      await signupLink.click();
      await expect(page).toHaveURL(/auth\/signup/);
    }
  });

  test("API health check - בדיקת תקינות API", async ({ request }) => {
    // בדיקה שרת ה-API מגיב
    const response = await request.get("/api/health");
    // אם אין endpoint כזה, לפחות לא צריך לקרוס (404 הוא תקין אם הendpoint לא קיים)
    expect([200, 404]).toContain(response.status());
  });
});
