import { test, expect } from "@playwright/test";

for (const width of [320, 1280]) {
  test(`Pengalih bahasa ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 800 });
    const html = page.locator("html");
    const toggle = (name: string) =>
      page.getByRole("navigation").getByRole("link", { name });
    await page.goto("/layanan/strategi");
    await expect(html).toHaveAttribute("lang", "id-ID");
    await toggle("EN – English").click();
    await expect(page).toHaveURL(/\/en\/layanan\/strategi\/?$/);
    await expect(html).toHaveAttribute("lang", "en");
    await expect(page.locator("h1")).toHaveText("Strategy");
    await expect(toggle("EN – English")).toHaveAttribute(
      "aria-current",
      "true",
    );
    await page.getByRole("link", { name: "Prepare a consultation" }).click();
    await expect(page).toHaveURL(/\/en\/#konsultasi$/);
    await expect(page.locator("h1")).toHaveText(
      "Turn audience attention into sales opportunities.",
    );
    await info.attach("english", {
      body: await page.screenshot({ fullPage: true }),
      contentType: "image/png",
    });
    await toggle("ID – Indonesia").click();
    await expect(page).toHaveURL(/:\d+\/#konsultasi$/);
    await expect(html).toHaveAttribute("lang", "id-ID");
  });
}

test("Formulir kontak berbahasa Inggris", async ({ page }) => {
  await page.goto("/en/kontak");
  await page.getByRole("button", { name: "Check entry" }).click();
  await expect(page.locator("#errors")).toContainText(
    "Name must be 2–100 characters long.",
  );
  await page.getByLabel("Name (required)").fill("Sample");
  await page.getByLabel("Email").fill("sample@example.com");
  await page.getByLabel("Message (required)").fill("Discuss a campaign");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Check entry" }).click();
  await expect(page.getByRole("status")).toHaveText(
    "Entry complete. No data was sent.",
  );
});
