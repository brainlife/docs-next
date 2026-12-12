// Checks the built Diffusion preprocessing tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/diffusion-preprocessing/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

// The page's steps: the HTML from one step heading to the next.
const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

test('every step has why, see and at least one way to check or recover', { skip }, () => {
    const all = steps();
    assert.equal(all.length, 9);
    for (const [n, step] of all.entries()) {
        assert.match(step, /data-block="why"/, `step ${n + 1} why`);
        assert.match(step, /data-block="see"/, `step ${n + 1} see`);
        assert.match(step, /data-block="(check|failed)"/, `step ${n + 1} check or failed`);
    }
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/diffusion-preprocessing\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 33, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('each correction has its before/after figure, and no figure is still to come', { skip }, () => {
    for (const name of ['noise', 'gibbs', 'susceptibility', 'eddy', 'bias', 't1-alignment']) {
        assert.match(html, new RegExp(`src="/tutorials/diffusion-preprocessing/compare-${name}\\.webp"`), name);
    }
    assert.doesNotMatch(html, /Figure coming/);
});

test('no old screenshots and no links to the old interface', { skip }, () => {
    assert.doesNotMatch(html, /src="\/img\//);
    assert.doesNotMatch(html, /href="https:\/\/brainlife\.io\/(project|app)\//);
});

test('the Apps it teaches are linked by their current ids', { skip }, () => {
    for (const id of ['5a813e52dc4031003b8b36f9', '5c63a9c3f2362b00318046c2', '5e3c87ae9362b7166cf9c7f4']) {
        assert.match(html, new RegExp(`href="https://connects\\.brainlife\\.io/apps/${id}"`), id);
    }
    assert.doesNotMatch(html, /5c1d67383e9c170177733d3f/, 'the deprecated FSL DTIFIT');
});

test('the methods are referenced', { skip }, () => {
    for (const doi of [
        '10.1016/j.neuroimage.2016.08.016', // MP-PCA denoising
        '10.1002/mrm.26054', // Gibbs ringing removal
        '10.1016/S1053-8119(03)00336-7', // topup
        '10.1016/j.neuroimage.2015.10.019', // eddy
        '10.1109/TMI.2010.2046908', // N4
        '10.1016/j.neuroimage.2019.116137', // MRtrix3
        '10.1038/s41592-021-01185-5', // QSIPrep
    ]) {
        assert.ok(html.includes(`doi.org/${doi}`), doi);
    }
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-0\d/);
});

// Runs without a build: the Markdown must never point at a picture or clip that hasn't been captured yet (a
// "Screenshot coming" note stands in for it until it is).
test('every file the Markdown references exists', () => {
    const source = readFileSync('content/tutorial/diffusion-preprocessing.md', 'utf8');
    const refs = [...source.matchAll(/\/tutorials\/diffusion-preprocessing\/[^\s)"]+/g)].map((m) => m[0]);
    assert.ok(refs.length > 0);
    for (const ref of new Set(refs)) assert.ok(existsSync(`public${ref}`), `missing public${ref}`);
});
