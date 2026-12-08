// Signs in to the tutorial account once: opens a Chrome window on brainlife; sign in there and the token is saved
// to ~/.config/brainlife/tutorial-jwt (only you can read it). npm run capture:login [-- <email to fill in>]
// Use the account's email and password: Google sign-in refuses to run in a window controlled by a script.
import { chromium } from 'playwright';
import { saveToken, tokenFile } from './token.mjs';

const browser = await chromium.launch({ headless: false, channel: 'chrome' }); // a visible window in the installed Google Chrome
const context = await browser.newContext();
const page = await context.newPage();
const email = process.argv[2];
const callback = encodeURIComponent('https://connects.brainlife.io/dashboard');
await page.goto(`https://brainlife.io/auth/#!/signin?app=connects&callback=${callback}`);
if (email) {
    const emailBox = page.getByPlaceholder('Username or Email');
    await emailBox.waitFor({ timeout: 30000 }).catch(() => {}); // the sign-in page builds its form after loading
    await emailBox.fill(email).catch(() => {});
    await page.getByPlaceholder('Password').focus().catch(() => {});
}
console.log(
    'In the Chrome window: select Login and sign in to the TUTORIAL account with its email and password\n' +
        '(not Google: it refuses windows run by a script). Waiting up to 10 minutes...'
);

async function findToken() {
    for (const tab of context.pages()) {
        const token = await tab
            .evaluate(() => (location.hostname === 'connects.brainlife.io' ? localStorage.getItem('jwt') : null))
            .catch(() => null);
        if (token) return token;
    }
    return null;
}

const deadline = Date.now() + 10 * 60 * 1000;
let token = null;
while (!token && Date.now() < deadline && browser.isConnected()) {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    token = await findToken();
}
await browser.close().catch(() => {});
if (!token) {
    console.error(
        browser.isConnected() ? 'No sign-in seen in 10 minutes; nothing saved.' : 'The window was closed before signing in; nothing saved.'
    );
    process.exit(1);
}
saveToken(token);
const profile = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8')).profile || {};
console.log(`Saved the token for "${profile.username}" to ${tokenFile()}. You can close this.`);
