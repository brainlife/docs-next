// Renders figures of an fMRIPrep report (downloaded `report/html` dataset) to PNG, for the fMRI tutorial's
// "you should see" images. Then crop them face-safe with compose.py (coronal and axial above the eyes only).
//   node scripts/capture/fmri-figures/reportlets.mjs <report html dir> <out dir>
// Writes sdc-before.png, sdc-after.png, coreg.png (the BOLD with the T1's boundaries), reconall.png, carpet.png and
// report-top.png (the top of the report, cut above its first brain image) and report-func-summary.png.
// The report is untrusted data: its figures are opened offline; only the report page itself loads its stylesheet.
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const [htmlDir, outDir] = process.argv.slice(2);
const find = (suffix) => {
    const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
    const hit = walk(htmlDir).find((f) => f.endsWith(suffix));
    if (!hit) throw new Error(`no *${suffix} in ${htmlDir}`);
    return hit;
};

const browser = await chromium.launch();
const offline = await browser.newContext({ viewport: { width: 1108, height: 470 }, offline: true });
const page = await offline.newPage();
// a before/after reportlet: `keep` is the layer to show (background-svg = after/fixed, foreground-svg = before/moving)
async function reportlet(file, keep, out) {
    await page.goto(`file://${file}`);
    await page.waitForTimeout(1000);
    await page.evaluate((keep) => {
        const svg = document.documentElement;
        svg.setAttribute('width', '1108');
        svg.setAttribute('height', '470');
        const drop = keep === 'background-svg' ? 'foreground-svg' : 'background-svg';
        document.querySelectorAll(`.${drop}`).forEach((g) => g.remove());
        document.querySelectorAll('.foreground-svg').forEach((g) => (g.style.animation = 'none'));
    }, keep);
    await page.screenshot({ path: path.join(outDir, out), animations: 'disabled', timeout: 120000 });
}
await reportlet(find('_desc-sdc_bold.svg'), 'foreground-svg', 'sdc-before.png');
await reportlet(find('_desc-sdc_bold.svg'), 'background-svg', 'sdc-after.png');
await reportlet(find('_desc-bbregister_bold.svg'), 'foreground-svg', 'coreg.png');
await reportlet(find('_desc-reconall_T1w.svg'), 'background-svg', 'reconall.png');

const carpet = await (await browser.newContext({ viewport: { width: 1100, height: 900 }, offline: true })).newPage();
await carpet.goto(`file://${find('_desc-carpetplot_bold.svg')}`);
await carpet.evaluate(() => {
    const svg = document.documentElement;
    const [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number);
    svg.setAttribute('width', '1100');
    svg.setAttribute('height', String((1100 * h) / w));
});
await carpet.screenshot({ path: path.join(outDir, 'carpet.png'), timeout: 120000 });

const report = await (await browser.newContext({ viewport: { width: 1200, height: 900 } })).newPage();
await report.goto(`file://${readdirSync(htmlDir).map((f) => path.join(htmlDir, f)).find((f) => f.endsWith('.html'))}`);
await report.waitForTimeout(3000);
const firstFigure = await report.locator('img, object, svg').first().boundingBox();
await report.screenshot({ path: path.join(outDir, 'report-top.png'), clip: { x: 0, y: 0, width: 1200, height: Math.min(900, firstFigure ? firstFigure.y - 10 : 900) } });
// the functional run's summary: which corrections were applied (slice timing, distortion, registration)
const summary = report.locator('h2.sub-report-group').first();
await summary.scrollIntoViewIfNeeded();
const top = await summary.boundingBox();
const next = await report.locator('h3.run-title', { hasText: 'Susceptibility distortion correction' }).first().boundingBox();
await report.screenshot({ path: path.join(outDir, 'report-func-summary.png'), clip: { x: 0, y: top.y - 10, width: 1200, height: next.y - top.y } });
await browser.close();
