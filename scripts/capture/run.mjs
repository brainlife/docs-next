// Captures one tutorial's media: npm run capture -- <tutorial> [--phase launch|results]
// Writes to public/tutorials/<tutorial>/ and fails if any file is over its size budget.
import { mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { openSession } from './session.mjs';
import { ffmpeg, encodeArgs, posterArgs, toWebp, overBudget } from './media.mjs';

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

// A screenshot of the page (or of `clip`), with an outline ring on `highlight` while it is taken.
async function shot(page, name, { highlight, clip, fullPage = false } = {}) {
    let ring;
    if (highlight) {
        ring = highlight.first ? highlight.first() : page.locator(highlight).first();
        await ring.scrollIntoViewIfNeeded();
        await ring.evaluate((el) => {
            el.dataset.captureRing = el.style.outline || ' ';
            el.style.outline = '3px solid #e57536';
            el.style.outlineOffset = '3px';
            el.style.borderRadius = el.style.borderRadius || '6px';
        });
    }
    const png = path.join(rawDir, `${name}.png`);
    await page.screenshot({ path: png, clip, fullPage });
    if (ring) {
        await ring.evaluate((el) => {
            el.style.outline = el.dataset.captureRing.trim();
            el.style.outlineOffset = '';
        });
    }
    const webp = path.join(outDir, `${name}.webp`);
    toWebp(png, webp);
    written.push(webp);
}

// Clips: each is its own recorded browser session (Playwright records a whole page).
async function clip(name, record, { trimStart = 0.5, signedIn = true } = {}) {
    const dir = path.join(rawDir, `clip-${name}`);
    rmSync(dir, { recursive: true, force: true });
    const session = await openSession({ signedIn, recordVideoDir: dir });
    try {
        await record(session.page, session);
    } finally {
        await session.close();
    }
    const webm = readdirSync(dir).find((f) => f.endsWith('.webm'));
    const mp4 = path.join(outDir, `${name}.mp4`);
    ffmpeg(encodeArgs(path.join(dir, webm), mp4, { trimStart }));
    const posterPng = path.join(dir, 'poster.png');
    ffmpeg(posterArgs(mp4, posterPng));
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
