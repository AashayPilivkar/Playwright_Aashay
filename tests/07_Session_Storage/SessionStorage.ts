//Email - cerepek131@knyda.com from temp-email.com

import { chromium } from "playwright";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

function requireEnv(name: string): string {
    const value = process.env[name];
    if (!value) {
        throw new Error(`${name} is missing. Set it in the project root .env file.`);
    }
    return value;
}

const VWO_USER = requireEnv("VWO_USER");
const VWO_PWD = requireEnv("VWO_PWD");
const SESSION_PATH = path.resolve(__dirname, "../../user-session.json");

async function saveSession(): Promise<void> {
    console.log("Launching Chromium for VWO login...");
    const browser = await chromium.launch({ headless: false });
    const context = await browser.newContext();
    const page = await context.newPage();
    await page.goto("https://app.wingify.com/#/login");

    await page.fill("#login-username", VWO_USER);
    await page.fill("#login-password", VWO_PWD);

    await page.click("#js-login-btn");
    await page.waitForURL(/#\/(dashboard|home)/, { timeout: 15000 });

    await context.storageState({ path: SESSION_PATH });
    console.log(`Session saved to ${SESSION_PATH}`);

    await browser.close();
    // Keep the browser open so the login session can be inspected.
}

void saveSession().catch((error: unknown) => {
    console.error("Could not save the VWO session:", error);
    process.exitCode = 1;
});