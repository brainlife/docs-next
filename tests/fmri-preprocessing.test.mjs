// Checks the built fMRI preprocessing tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/fmri-preprocessing-tutorial/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

// The page's steps: the HTML from one step heading to the next.
const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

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
    // any reference at all (src, poster, href) to a file of this tutorial must exist: media not captured yet is a
    // "Screenshot coming" note, never a broken image
    const media = [...html.matchAll(/(?:src|poster|href)="(\/tutorials\/fmri-preprocessing\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 8, `only ${media.length} media references`);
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
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-09/);
});

test('the background has the pipeline diagram and the methods are referenced', { skip }, () => {
    assert.match(html, /src="\/tutorials\/fmri-preprocessing\/pipeline\.svg"/);
    for (const doi of ['10.1038/s41592-018-0235-4', '10.1073/pnas.87.24.9868', '10.1002/mrm.1910340111', '10.1016/j.neuroimage.2009.06.060', '10.1016/j.neuroimage.2011.10.018']) {
        assert.ok(html.includes(doi), `missing reference ${doi}`);
    }
});

test('the Markdown references no file missing from public/', () => {
    const source = readFileSync('content/tutorial/fmri-preprocessing-tutorial.md', 'utf8');
    for (const [, ref] of source.matchAll(/(\/tutorials\/fmri-preprocessing\/[\w.-]+)/g)) {
        assert.ok(existsSync(`public${ref}`), `referenced but missing: public${ref}`);
    }
});
