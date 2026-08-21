import { chromium } from "playwright";
import fs from "node:fs";

const OUT = new URL("../screenshots/", import.meta.url);
fs.mkdirSync(OUT, { recursive: true });
const shot = (name) => new URL(name, OUT).pathname;

const browser = await chromium.launch({ headless: true });
const errors = [];

async function attach(page) {
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
}

const desktop = await browser.newPage({ viewport: { width: 1400, height: 900 } });
await attach(desktop);
await desktop.goto("http://127.0.0.1:8080/", { waitUntil: "networkidle" });
await desktop.waitForTimeout(400);
await desktop.screenshot({ path: shot("landing-desktop.png"), fullPage: true });

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
await attach(mobile);
await mobile.goto("http://127.0.0.1:8080/", { waitUntil: "networkidle" });
await mobile.waitForTimeout(400);
await mobile.screenshot({ path: shot("landing-mobile.png"), fullPage: true });
await mobile.close();

const page = desktop;
await page.getByRole("button", { name: "Sample video" }).click();
await page.getByRole("button", { name: "Create clips" }).waitFor({ timeout: 60000 });
await page.waitForTimeout(800);
await page.screenshot({ path: shot("editor-video.png"), fullPage: true });

const timeText = await page.locator("text=/00:\\d\\d:\\d\\d\\./").first().textContent();
console.log("timecode visible:", timeText);

await page.getByRole("button", { name: "Keyboard shortcuts" }).click();
await page.getByText("Keyboard controls for the timeline.").waitFor();
await page.screenshot({ path: shot("editor-shortcuts.png") });
await page.getByRole("button", { name: "Close" }).click();

await page.getByRole("button", { name: "7s" }).click();
await page.waitForTimeout(300);
await page.getByRole("button", { name: "Play" }).click();
await page.waitForTimeout(1200);
await page.screenshot({ path: shot("editor-playing.png") });
await page.getByRole("button", { name: "Pause" }).click().catch(() => {});

await page.getByRole("button", { name: "Create clips" }).click();
await page.getByRole("button", { name: "Save ZIP to Downloads" }).waitFor({ timeout: 120000 });
await page.waitForTimeout(500);
await page.screenshot({ path: shot("results-video.png"), fullPage: true });
const clipCards = await page.getByText(/Clip \d+/).count();
console.log("clip labels", clipCards);

await page.setViewportSize({ width: 390, height: 844 });
await page.waitForTimeout(300);
await page.screenshot({ path: shot("results-mobile.png"), fullPage: true });
await page.setViewportSize({ width: 1400, height: 900 });

await page.getByRole("button", { name: "New file" }).click();
await page.getByRole("button", { name: "New file" }).last().click();
await page.getByRole("button", { name: "Sample audio" }).click();
await page.getByRole("button", { name: "Create clips" }).waitFor({ timeout: 60000 });
await page.waitForTimeout(600);
await page.screenshot({ path: shot("editor-audio.png"), fullPage: true });
await page.getByRole("button", { name: "Manual" }).click();
await page.waitForTimeout(200);
await page.screenshot({ path: shot("editor-audio-manual.png") });

console.log("ERRORS", errors);
await browser.close();
if (errors.length) process.exit(1);
