// Checks the built Functional Network Neuroscience tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/networkneuroscience-functional/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

// The page's steps: the HTML from one step heading to the next.
const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

// Runs without a build: every image or clip the Markdown names must already be in public/ (no broken images while
// captures are pending; use a "Screenshot coming" note instead).
test('every media file the Markdown references exists', () => {
    const md = readFileSync('content/tutorial/networkneuroscience-functional.md', 'utf8');
    const refs = [...md.matchAll(/(\/tutorials\/[^\s)"]+)/g)].map((m) => m[1]);
    for (const ref of new Set(refs)) assert.ok(existsSync(`public${ref}`), `missing public${ref}`);
});

test('every step has why, see and at least one way to check or recover', { skip }, () => {
    const all = steps();
    assert.equal(all.length, 7);
    for (const [n, step] of all.entries()) {
        assert.match(step, /data-block="why"/, `step ${n + 1} why`);
        assert.match(step, /data-block="see"/, `step ${n + 1} see`);
        assert.match(step, /data-block="(check|failed)"/, `step ${n + 1} check or failed`);
    }
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/network-functional\/[^"]+)"/g)].map((m) => m[1]);
    // 10 today (examples from public projects); raise as this tutorial's own run screens replace the 'coming' notes
    assert.ok(media.length >= 10, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('the Apps and labels a learner must find are named as in the interface', { skip }, () => {
    for (const label of ['Multi-Atlas Transfer Tool', 'fMRI Timeseries Extraction', 'Time series to network', 'Network Preprocess', 'Network Communities', 'Network Measurements', 'Archive Output']) {
        assert.ok(html.includes(label), `missing "${label}"`);
    }
    assert.match(html, /test002/);
});

test('no old screenshots, no mermaid, no links to the old interface or deprecated Apps', { skip }, () => {
    assert.doesNotMatch(html, /src="\/img\//);
    assert.doesNotMatch(html, /mermaid/);
    assert.doesNotMatch(html, /href="https:\/\/brainlife\.io\/(project|app)\//);
    assert.doesNotMatch(html, /626840bbf3858674a29fe791/); // SCMRT v1.0, deprecated
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-\d\d/);
});
