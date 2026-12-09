// Checks the built Mobile tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/mobile/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

// The page's steps: the HTML from one step heading to the next.
const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

test('seven steps, each with why, see and a way to check or recover', { skip }, () => {
    const all = steps();
    assert.equal(all.length, 7);
    for (const [n, step] of all.entries()) {
        assert.match(step, /data-block="why"/, `step ${n + 1} why`);
        assert.match(step, /data-block="see"/, `step ${n + 1} see`);
        assert.match(step, /data-block="(check|failed)"/, `step ${n + 1} check or failed`);
    }
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/mobile\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 12, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('phone screenshots only, the app linked on Google Play, no old app screenshots', { skip }, () => {
    assert.match(html, /href="https:\/\/play\.google\.com\/store\/apps\/details\?id=com\.brainlife\.mobile"/);
    assert.match(html, /href="https:\/\/connects\.brainlife\.io"/);
    assert.doesNotMatch(html, /src="\/img\//);
    for (const ref of new Set([...html.matchAll(/src="(\/tutorials\/mobile\/[^"]+\.webp)"/g)].map((m) => m[1]))) {
        const bytes = readFileSync(`public${ref}`);
        // WebP VP8/VP8L headers hold the width; phone shots are 780 px wide (390 points at 2x)
        const width = bytes.toString('ascii', 12, 16) === 'VP8L' ? 1 + (bytes.readUInt16LE(21) & 0x3fff) : bytes.readUInt16LE(26) & 0x3fff;
        assert.equal(width, 780, `${ref} is ${width} px wide`);
    }
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-08/);
});
