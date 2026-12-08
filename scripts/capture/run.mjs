// Captures one tutorial's media: npm run capture -- <tutorial> [--phase launch|results]
// Writes to public/tutorials/<tutorial>/ and fails if any file is over its size budget.
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { openSession } from './session.mjs';
import { ffmpeg, encodeArgs, posterArgs, toWebp, overBudget, clipSeconds } from './media.mjs';

const [tutorial, ...rest] = process.argv.slice(2);
if (!tutorial) {
    console.error('usage: npm run capture -- <tutorial> [--phase launch|results]');
    process.exit(2);
}
const phase = rest.includes('--phase') ? rest[rest.indexOf('--phase') + 1] : 'launch';
const outDir = path.join('public/tutorials', tutorial);
const rawDir = path.join('scripts/capture/.raw', tutorial);
mkdirSync(outDir, { recursive: true });
mkdirSync(rawDir, { recursive: true });
const written = [];

// A screenshot of the page (or of `clip`), with an orange ring drawn over `highlight` (a locator or selector):
// an overlay on top of the page, so no element's own styles or clipping can hide it.
// `blur` lists locators to blur while the shot is taken (people's names that aren't the learner's own).
async function shot(page, name, { highlight, clip, fullPage = false, blur = [] } = {}) {
    for (const target of blur) {
        for (const el of await target.all()) await el.evaluate((node) => (node.style.filter = 'blur(5px)'));
    }
    if (highlight) {
        const target = typeof highlight === 'string' ? page.locator(highlight).first() : highlight.first();
        await target.scrollIntoViewIfNeeded();
        const box = await target.boundingBox();
        if (!box) throw new Error(`${name}: the element to highlight is not visible`);
        await page.evaluate(({ x, y, width, height }) => {
            const ring = document.createElement('div');
            ring.id = 'capture-ring';
            Object.assign(ring.style, {
                position: 'fixed', left: `${x - 5}px`, top: `${y - 5}px`, width: `${width + 10}px`, height: `${height + 10}px`,
                border: '3px solid #e57536', borderRadius: '8px', boxShadow: '0 0 0 4px rgba(229, 117, 54, 0.3)',
                pointerEvents: 'none', zIndex: 2147483647,
            });
            document.body.appendChild(ring);
        }, box);
    }
    const png = path.join(rawDir, `${name}.png`);
    await page.screenshot({ path: png, clip, fullPage });
    await page.evaluate(() => document.getElementById('capture-ring')?.remove());
    for (const target of blur) {
        for (const el of await target.all()) await el.evaluate((node) => (node.style.filter = ''));
    }
    const webp = path.join(outDir, `${name}.webp`);
    toWebp(png, webp);
    written.push(webp);
}

// Clips: each is its own recorded browser session (Playwright records a whole page).
async function clip(name, record, { trimStart = 4, signedIn = true } = {}) {
    const dir = path.join(rawDir, `clip-${name}`);
    rmSync(dir, { recursive: true, force: true });
    const session = await openSession({ signedIn, recordVideoDir: dir });
    let fromRecord = {};
    try {
        // `record` may return { trimStart, crop }: when the part worth showing starts, and which part of the screen
        fromRecord = (await record(session.page, session)) || {};
    } finally {
        await session.close();
    }
    const webm = readdirSync(dir).find((f) => f.endsWith('.webm'));
    const mp4 = path.join(outDir, `${name}.mp4`);
    ffmpeg(encodeArgs(path.join(dir, webm), mp4, { trimStart, ...fromRecord }));
    const posterPng = path.join(dir, 'poster.png');
    ffmpeg(posterArgs(mp4, posterPng, { at: Math.max(0, clipSeconds(mp4) - 1.5) })); // the end: what the action made
    toWebp(posterPng, path.join(outDir, `${name}.webp`));
    written.push(mp4, path.join(outDir, `${name}.webp`));
}

const script = await import(path.resolve('scripts/capture', `${tutorial}.mjs`));
await script.default({ openSession, shot, clip, phase, outDir });

let failed = false;
for (const file of [...new Set(written)]) {
    const bytes = statSync(file).size;
    const over = overBudget(file, bytes);
    failed ||= over;
    console.log(`${over ? 'OVER ' : ''}${file}  ${(bytes / 1024).toFixed(0)} KB`);
}
process.exit(failed ? 1 : 0);
