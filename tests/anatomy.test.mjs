// Checks the built Anatomy tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/t1w-preprocessing/index.html';
const source = readFileSync('content/tutorial/t1w-preprocessing.md', 'utf8');
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';
const REFERENCE = '6b18d40b0931a8a24230e49d'; // public "brainlife tutorials: reference results"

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

// Runs without a build: a page must never point at media that hasn't been captured yet.
test('every image and clip the text references is in public/', () => {
    const refs = [...source.matchAll(/(?:\]\(|src:\s*|poster:\s*)(\/tutorials\/[^\s)]+)/g)].map((m) => m[1]);
    assert.ok(refs.length >= 1, 'no media references at all');
    for (const ref of new Set(refs)) assert.ok(existsSync(`public${ref}`), `the text references ${ref}, which is not in public/`);
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/anatomy\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 35, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('the Apps, versions and settings a learner must find are named as in the interface', { skip }, () => {
    for (const label of ['Freesurfer 7.3.2', 'Multi-Atlas Transfer Tool', 'Compute Anatomical Statistics', 'hcp-mmp-b',
        'Archive Output', 'notalcheck', 'parc_surf_vertices', 'New analysis', 'Blank Template Notebooks']) {
        assert.ok(html.includes(label), `missing "${label}"`);
    }
    assert.doesNotMatch(html, /FreeSurfer 7\.1\.1|5fe1056057aacd480f2f8e48/); // the old text's link to 7.1.1
});

test('the shortcut links the public reference project, and automation links the Pipeline tutorial', { skip }, () => {
    assert.ok(html.includes(`connects.brainlife.io/projects/${REFERENCE}/data`), 'no link to the reference project');
    assert.match(html, /href="[^"]*\/docs\/tutorial\/anat-t1-pipeline-tutorial"/);
    assert.match(html, /show the method|shows the method/); // four subjects are not a finding
});

test('the background cites the methods behind each step', { skip }, () => {
    for (const doi of ['10.1006/nimg.1998.0395', '10.1016/j.neuroimage.2012.01.021', '10.1016/j.neuroimage.2006.01.021',
        '10.1016/j.neuroimage.2010.06.010', '10.1038/nature18933', '10.1038/s41592-024-02237-2']) {
        assert.ok(html.includes(doi), `missing doi ${doi}`);
    }
});

test('no old screenshots and no links to the old interface', { skip }, () => {
    assert.doesNotMatch(html, /src="\/img\//);
    assert.doesNotMatch(html, /href="https:\/\/brainlife\.io\/(project|app)\//);
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-0\d/);
});
