// Checks the built ezBIDS tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/ezBIDS/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

// The page's steps: the HTML from one step heading to the next.
const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

test('ten steps, each with why, see and a way to check or recover', { skip }, () => {
    const all = steps();
    assert.equal(all.length, 10);
    for (const [n, step] of all.entries()) {
        assert.match(step, /data-block="why"/, `step ${n + 1} why`);
        assert.match(step, /data-block="see"/, `step ${n + 1} see`);
        assert.match(step, /data-block="(check|failed)"/, `step ${n + 1} check or failed`);
    }
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/ezbids\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 20, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('links the sample data, the live ezBIDS and the guide page', { skip }, () => {
    assert.match(html, /href="https:\/\/drive\.google\.com\/drive\/folders\/18Y0SuSAevh2pu7Wuv3BFnbrLZNlVMeJr"/);
    assert.match(html, /href="https:\/\/brainlife\.io\/ezbids\/"/);
    assert.match(html, /href="\/docs\/using_ezBIDS"/); // the guide page (EzBidsGuide), linked, not absorbed
    assert.doesNotMatch(html, /src="\/img\//);
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-08/);
});
