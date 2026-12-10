// Checks the built Diffusion tractography tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/diffusion-tractography/index.html';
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

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/tractography\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 18, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('the Apps are the current ones, linked on the current interface', { skip }, () => {
    for (const id of ['5e9dced9f1745d6994f692c0', '5cc73ef44ed9df00317f6288', '5cc9eca04b5e4502275edba6', '5ed02b780a8ed88a57482c92', '5cc9c6b44b5e4502275edb4b', '5e7f90e9dd840e81aae91906']) {
        assert.ok(html.includes(`https://connects.brainlife.io/apps/${id}`), `missing link to App ${id}`);
    }
});

test('tracts are shown in WMC NiiVue, not the old viewers', { skip }, () => {
    assert.ok(html.includes('WMC NiiVue'));
    assert.doesNotMatch(html, /WMC Tract View|3D Tract Viewer/);
});

test('the theory cites the methods behind each step', { skip }, () => {
    for (const doi of [
        '10.1016/j.neuroimage.2007.02.016', // Tournier CSD
        '10.1016/j.neuroimage.2012.06.005', // Smith ACT
        '10.1371/journal.pcbi.1004692', // Takemura ensemble
        '10.1007/s00429-019-01907-8', // Bullock WMA
        '10.1371/journal.pone.0049790', // Yeatman tract profiles
        '10.1038/s41592-024-02237-2', // Hayashi brainlife
    ]) {
        assert.ok(html.includes(doi), `missing ${doi}`);
    }
});

test('no example images from other projects and no pending screenshots are left', { skip }, () => {
    assert.doesNotMatch(html, /\/tutorials\/tractography\/example-/);
    assert.doesNotMatch(html, /Screenshot coming/);
});

test('no old screenshots, no mermaid, no links to the old interface', { skip }, () => {
    assert.doesNotMatch(html, /src="\/img\//);
    assert.doesNotMatch(html, /mermaid/);
    assert.doesNotMatch(html, /href="https:\/\/brainlife\.io\/(project|app)\//);
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-\d\d/);
});
