import { readFile } from "node:fs/promises";
import { test, expect } from "@playwright/test";

test("keeps mixed-precision quote units legible without overflow on a narrow screen", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.setContent(`
    <section class="withdrawal-quote-units" aria-label="Withdrawal quote units">
      <h4>Withdrawal quote units</h4>
      <dl>
        <div><dt>Shares to withdraw</dt><dd><strong>12.3456789</strong><span>Vault shares</span></dd></div>
        <div><dt>Estimated wallet output</dt><dd><strong>123456.789012</strong><span>USDC</span></dd></div>
        <div><dt>Configured fee ceiling</dt><dd><strong>5</strong><span>XLM</span></dd></div>
      </dl>
      <p>The exact maximum fee is shown in the reviewed transaction.</p>
    </section>
  `);
  await page.addStyleTag({
    content: await readFile(new URL("../src/style.css", import.meta.url), "utf8"),
  });

  const units = page.locator(".withdrawal-quote-units dl");
  await expect(units.locator("dd")).toHaveCount(3);
  expect(
    await units.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(" ").length),
  ).toBe(1);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  ).toBe(true);
});
