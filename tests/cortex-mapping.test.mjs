// Checks the built Cortex Tissue Mapping tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/cortex-tissue-mapping/index.html';
const source = readFileSync('content/tutorial/cortex-tissue-mapping.md', 'utf8');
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

// Runs without a build: a page must never point at media that hasn't been captured yet.
test('every image and clip the text references is in public/', () => {
    const refs = [...source.matchAll(/(?:\]\(|src:\s*|poster:\s*)(\/tutorials\/[^\s)]+)/g)].map((m) => m[1]);
    assert.ok(refs.length >= 1, 'no media references at all');
    for (const ref of new Set(refs)) assert.ok(existsSync(`public${ref}`), `the text references ${ref}, which is not in public/`);
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/cortex-mapping\/[^"]+)"/g)].map((m) => m[1]);
    // 7 today (examples from a public project); raise as this tutorial's own run screens replace the 'coming' notes
    assert.ok(media.length >= 7, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('the Apps and settings a learner must find are named as in the interface', { skip }, () => {
    for (const label of [
        'FSL DTIFIT',
        'Noddi Amico',
        'Cortex Tissue Mapping (Native Space)',
        'Generate images of data mapped to cortical surface',
        'Compute summary statistics of diffusion measures mapped to cortical surface - Freesurfer computations',
        'Image Tile',
        'dPar',
        'aparc.a2009s',
    ]) {
        assert.ok(html.includes(label), `missing "${label}"`);
    }
    assert.match(html, /0\.0011/); // NODDI's parallel diffusivity for cortex
});

test('the background cites the method the pipeline follows and the models it maps', { skip }, () => {
    assert.match(html, /10\.1016\/j\.neuroimage\.2018\.02\.017/); // Fukutomi et al. 2018
    assert.match(html, /10\.1016\/j\.neuroimage\.2012\.03\.072/); // Zhang et al. 2012, NODDI
    assert.match(html, /partial volume/i);
});

test('no old screenshots, no mermaid, no links to the old interface', { skip }, () => {
    assert.doesNotMatch(html, /src="\/img\//);
    assert.doesNotMatch(html, /mermaid/);
    assert.doesNotMatch(html, /href="https:\/\/brainlife\.io\/(project|app)\//);
    assert.doesNotMatch(html, /github\.com\/brainlife\/app-cortex-tissue-mapping\/blob/);
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-0\d/);
});
