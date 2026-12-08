// A browser session on the brainlife interface for capturing tutorial media. Signed in with the token in
// ~/.config/brainlife/jwt (never copied anywhere else). The account's name, email, username and picture are
// replaced on every page, including during recordings, so no capture shows who made it.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

export const STAND_IN = { fullname: 'Tutorial Learner', email: 'learner@example.org', username: 'learner' };

function readToken() {
    const token = readFileSync(path.join(homedir(), '.config/brainlife/jwt'), 'utf8').trim();
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
    if (payload.exp * 1000 < Date.now() + 10 * 60 * 1000) {
        throw new Error('the brainlife token in ~/.config/brainlife/jwt expires within 10 minutes: sign in again');
    }
    return { token, profile: payload.profile || {}, sub: String(payload.sub) };
}

// Runs in the page: swaps the account's details for stand-ins in text, attributes and inputs, and hides avatars.
function maskAccount({ pairs, sub }) {
    const swap = (text) => pairs.reduce((out, [from, to]) => (from ? out.split(from).join(to) : out), text);
    const sweep = (root) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const next = swap(node.nodeValue);
            if (next !== node.nodeValue) node.nodeValue = next;
        }
        for (const el of root.querySelectorAll ? root.querySelectorAll('[title],[aria-label],[alt],input') : []) {
            for (const attr of ['title', 'aria-label', 'alt']) {
                const value = el.getAttribute(attr);
                if (value && swap(value) !== value) el.setAttribute(attr, swap(value));
            }
            if (el.tagName === 'INPUT' && el.value && swap(el.value) !== el.value) el.value = swap(el.value);
        }
        for (const img of root.querySelectorAll ? root.querySelectorAll('.MuiAvatar-root img') : []) {
            if (img.src.includes(sub) || img.src.includes('gravatar')) img.style.visibility = 'hidden';
        }
    };
    const start = () => {
        sweep(document.body);
        new MutationObserver((changes) => {
            for (const change of changes) {
                if (change.type === 'characterData') sweep(change.target.parentNode || document.body);
                for (const node of change.addedNodes) sweep(node.nodeType === 1 ? node : node.parentNode || document.body);
            }
        }).observe(document.body, { childList: true, subtree: true, characterData: true });
    };
    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
}

export async function openSession({
    baseUrl = 'https://connects.brainlife.io',
    signedIn = true,
    width = 1440,
    height = 900,
    recordVideoDir,
} = {}) {
    const browser = await chromium.launch();
    const context = await browser.newContext({
        viewport: { width, height },
        deviceScaleFactor: 1,
        colorScheme: 'light',
        ...(recordVideoDir ? { recordVideo: { dir: recordVideoDir, size: { width, height } } } : {}),
    });
    if (signedIn) {
        const { token, profile, sub } = readToken();
        const pairs = [
            [profile.fullname, STAND_IN.fullname],
            [profile.email, STAND_IN.email],
            [profile.username, STAND_IN.username],
            [(profile.fullname || '').split(' ')[0], STAND_IN.fullname.split(' ')[0]],
        ].filter(([from]) => from && from.length > 2);
        await context.addInitScript(
            ({ token, origin }) => {
                if (window.location.origin === origin) window.localStorage.setItem('jwt', token);
            },
            { token, origin: new URL(baseUrl).origin }
        );
        await context.addInitScript(maskAccount, { pairs, sub });
    }
    const page = await context.newPage();
    return {
        page,
        context,
        baseUrl,
        async close() {
            await context.close();
            await browser.close();
        },
    };
}
