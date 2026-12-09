// Checks the built pRF mapping tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/prf-mapping/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

// The page's steps: the HTML from one step heading to the next.
const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

test('every step has why, see and at least one way to check or recover', { skip }, () => {
    const all = steps();
    assert.equal(all.length, 6);
    for (const [n, step] of all.entries()) {
        assert.match(step, /data-block="why"/, `step ${n + 1} why`);
        assert.match(step, /data-block="see"/, `step ${n + 1} see`);
        assert.match(step, /data-block="(check|failed)"/, `step ${n + 1} check or failed`);
    }
});

test('every local image, clip or poster the page references exists in public/', { skip }, () => {
    const refs = [...html.matchAll(/(?:src|poster)="(\/(?!_next\/)[^"#?]+)"/g)].map((m) => m[1]);
    for (const ref of new Set(refs)) assert.ok(existsSync(`public${ref}`), `missing public${ref}`);
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/prf\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 18, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('no old screenshots and no links to the old interface', { skip }, () => {
    assert.doesNotMatch(html, /src="\/img\//);
    assert.doesNotMatch(html, /href="https:\/\/brainlife\.io\/(project|app)\//);
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-08/);
});

test('it explains the pRF model, the maps and where the measured data comes from', { skip }, () => {
    for (const words of [/population receptive field/i, /variance explained/i, /polar angle/i, /eccentricity/i, /V1/, /Dumoulin/, /Benson/, /ds004698/]) {
        assert.match(html, words);
    }
    assert.match(html, /src="\/tutorials\/prf\/prf-model\.svg"/);
    assert.match(html, /src="\/tutorials\/prf\/pipeline\.svg"/);
});

test('it names the Benson14 App that runs on public compute', { skip }, () => {
    assert.match(html, /pRFs \/ Benson14-Retinotopy - Deprecated/);
    assert.match(html, /Show deprecated apps/);
});
