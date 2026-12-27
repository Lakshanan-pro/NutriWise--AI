import { chromium } from "playwright";
import assert from "node:assert/strict";
let browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  let p = await browser.newPage({ viewport: { width: 1440, height: 960 } });
  p.on("pageerror", console.error);
  p.setDefaultTimeout(5000);
  await p.goto("http://localhost:" + (process.env.PORT || 3000) + "");
  await p.waitForSelector(".ring");
  await p.evaluate(() => document.fonts.ready);
  await p.screenshot({ path: "/tmp/dashboard.png" });
  await p.setViewportSize({ width: 390, height: 844 });
  await p.screenshot({ path: "/tmp/mobile.png" });
  let btn = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await btn("Add food");
  await p.locator("textarea").fill("I had three idlis with sambar for lunch");
  await btn("Review");
  await btn("Log lunch");
  await p.reload();
  await p.getByText("Idli", { exact: false }).first().waitFor();
  for (let name of [
    "Analytics",
    "AI insights",
    "Settings",
    "My foods",
    "Food diary",
    "Dashboard",
  ]) {
    await btn(name);
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= 390),
      name,
    );
  }
  let fixture = await p.evaluate(() => {
    let c = document.createElement("canvas");
    c.width = 900;
    c.height = 660;
    let ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "black";
    ctx.font = "44px Arial";
    [
      "Oat Biscuits",
      "Net weight 50 g",
      "Nutrition Facts",
      "Per 100 g",
      "Energy 450 kcal",
      "Protein 8 g",
      "Sugar 20 g",
      "Ingredients: oats, sugar",
    ].forEach((x, i) => ctx.fillText(x, 55, 70 + i * 73));
    return c.toDataURL().split(",")[1];
  });
  await btn("Add food");
  await p
    .locator("input[type=file]")
    .nth(1)
    .setInputFiles({
      name: "box.png",
      mimeType: "image/png",
      buffer: Buffer.from(fixture, "base64"),
    });
  try {
    await p.getByText("How much did you eat?").waitFor({ timeout: 30000 });
    await btn("0.5 packet");
    await btn("Save & review");
    await p
      .locator("[role=dialog] small")
      .filter({ hasText: /112.5 kcal/ })
      .waitFor();
    await p
      .getByRole("button", { name: /^Log (breakfast|lunch|dinner|snacks)$/ })
      .click();
    const biscuit = await p.evaluate(() =>
      Object.values(JSON.parse(localStorage.wise).days)
        .flatMap((d) => d.rows)
        .find((f) => f.name.includes("Biscuits")),
    );
    assert.equal(biscuit.n.Protein * biscuit.qty, 2);
    assert.equal(biscuit.n.Sugar * biscuit.qty, 5);
  } catch (e) {
    console.error(await p.locator("[role=dialog]").innerText());
    throw e;
  }
  console.log("passed");
} finally {
  await browser.close();
}
