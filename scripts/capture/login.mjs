// Signs in to the tutorial account once: opens a browser window on brainlife; sign in there and the token is saved
// to ~/.config/brainlife/tutorial-jwt (only you can read it). npm run capture:login
import { chromium } from 'playwright';
import { saveToken, tokenFile } from './token.mjs';

const browser = await chromium.launch({ headless: false });
const page = await (await browser.newContext()).newPage();
await page.goto('https://connects.brainlife.io/');
console.log('Sign in to the TUTORIAL account in the window that opened (not your own). Waiting up to 10 minutes...');
const deadline = Date.now() + 10 * 60 * 1000;
let token = null;
while (!token && Date.now() < deadline) {
    await page.waitForTimeout(2000);
    token = await page
        .evaluate(() => (location.hostname === 'connects.brainlife.io' ? localStorage.getItem('jwt') : null))
        .catch(() => null);
}
await browser.close();
if (!token) {
    console.error('No sign-in seen; nothing saved.');
    process.exit(1);
}
saveToken(token);
const profile = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).profile || {};
console.log(`Saved the token for "${profile.username}" to ${tokenFile()}.`);
