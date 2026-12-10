// A browser session on the brainlife interface for capturing tutorial media, signed in as the tutorial account
// (token.mjs). The account's name, email, username and picture are
// replaced on every page, including during recordings, so no capture shows who made it.
import { chromium } from 'playwright';
import { readToken } from './token.mjs';

export const STAND_IN = { fullname: 'Tutorial Learner', email: 'learner@example.org', username: 'learner' };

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

// The browser context's options: a desktop window by default, or with `phone` a touch screen the size of a common
// phone (390 x 844 CSS pixels, drawn at 2x), which the interface treats as a phone.
export const PHONE = {
    width: 390,
    height: 844,
    userAgent:
        'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
};

export function contextOptions({ width = 1440, height = 900, recordVideoDir, phone = false } = {}) {
    const size = phone ? { width: PHONE.width, height: PHONE.height } : { width, height };
    return {
        viewport: size,
        deviceScaleFactor: phone ? 2 : 1,
        colorScheme: 'light',
        ...(phone ? { isMobile: true, hasTouch: true, userAgent: PHONE.userAgent } : {}),
        ...(recordVideoDir ? { recordVideo: { dir: recordVideoDir, size } } : {}),
    };
}

// The browser's launch options. `gpu` draws WebGL on the GPU (Metal through ANGLE on macOS): NiiVue's 3D tract views
// are too heavy for the software renderer, whose screenshots time out.
export function launchOptions({ gpu = false } = {}) {
    return gpu ? { args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] } : {};
}

export async function openSession({
    baseUrl = 'https://connects.brainlife.io',
    signedIn = true,
    width = 1440,
    height = 900,
    recordVideoDir,
    phone = false,
    gpu = false,
} = {}) {
    const browser = await chromium.launch(launchOptions({ gpu }));
    const context = await browser.newContext(contextOptions({ width, height, recordVideoDir, phone }));
    if (signedIn) {
        const { token, profile, sub } = readToken();
        const pairs = [
            [profile.fullname, STAND_IN.fullname],
            [profile.email, STAND_IN.email],
            [profile.username, STAND_IN.username],
            [(profile.fullname || '').split(' ')[0], STAND_IN.fullname.split(' ')[0]],
        ].filter(([from]) => from && from.length > 2);
        // the interface, and brainlife.io's own pages it embeds (viewers), both read the token from localStorage
        await context.addInitScript(
            ({ token, origins }) => {
                if (origins.includes(window.location.origin)) window.localStorage.setItem('jwt', token);
            },
            { token, origins: [new URL(baseUrl).origin, 'https://brainlife.io'] }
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
