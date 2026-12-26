import { test, expect } from "@playwright/test";
test("FR05 FR11 FR13 pemeriksaan lokal dan pemulihan isian", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/");
  await page.getByRole("link", { name: "Siapkan konsultasi" }).click();
  await page.getByText("Buka pratinjau formulir").click();
  const check = page.getByRole("button", { name: "Periksa isian" });
  await expect(check).toBeEnabled();
  const requests: string[] = [];
  page.on("request", (r) => requests.push(r.url()));
  await check.click();
  const errors = page.locator("#errors");
  await expect(errors).toBeFocused();
  await expect(errors.getByRole("link")).toHaveCount(4);
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.locator("#nama")).toBeFocused();
  await page.keyboard.type("Contoh");
  await page.locator("#email").fill("salah");
  await page.locator("#telepon").fill("abc");
  await page.locator("#pesan").fill("Contoh kebutuhan kampanye");
  await check.click();
  await expect(errors.getByRole("link")).toHaveCount(3);
  const popup = page.waitForEvent("popup");
  await page.getByText("Baca draf privasi (tab baru)").click();
  const privacy = await popup;
  await expect(privacy.locator("h1")).toHaveText("Draf pemberitahuan privasi");
  await privacy.close();
  await expect(page.locator("#pesan")).toHaveValue("Contoh kebutuhan kampanye");
  await page.getByRole("checkbox").check();
  await page.locator("#email").fill("");
  await page.locator("#telepon").fill("+62 812 0000 0000");
  await check.click();
  await expect(page.getByRole("status")).toContainText(
    "Tidak ada data yang dikirim",
  );
  const chat = await page.locator('a[href^="https://wa.me/"]').all();
  expect(chat).toHaveLength(1);
  expect(await chat[0].getAttribute("href")).not.toMatch(/Contoh|812/);
  await page.locator("#telepon").fill("");
  await expect(page.getByRole("status")).toBeEmpty();
  await page.locator("#email").fill("contoh@example.com");
  await page.locator("#email").press("Enter");
  await expect(page.getByRole("status")).toContainText("Isian lengkap");
  expect(requests).toEqual([]);
  await expect(page).toHaveURL(/\/kontak\/?(#nama)?$/);
});
test("Tanpa JavaScript, kontak tidak dapat dikirim", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/kontak");
  await expect(page.getByRole("button")).toBeDisabled();
  await expect(page.getByText(/Aktifkan JavaScript/)).toBeVisible();
  await expect(page.locator('a[href^="https://wa.me/"]')).toBeVisible();
  await page.locator('footer a[href="/privasi"]').click();
  await expect(page.locator("h1")).toHaveText("Draf pemberitahuan privasi");
  await page.close();
});
