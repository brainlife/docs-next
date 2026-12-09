// Checks the built Clairvoy tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/using-clairvoy/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

test('five steps, each with what it is for, what you should see and a check or help', { skip }, () => {
    const all = steps();
    assert.equal(all.length, 5);
    for (const [n, step] of all.entries()) {
        assert.match(step, /data-block="why"/, `step ${n + 1} why`);
        assert.match(step, /data-block="see"/, `step ${n + 1} see`);
        assert.match(step, /data-block="(check|failed)"/, `step ${n + 1} check or failed`);
    }
});

test('keeps the narrated walkthrough and cites the paper behind the model', { skip }, () => {
    assert.match(html, /youtube-nocookie\.com\/embed\/TvVmsXITP_0/);
    assert.match(html, /10\.1016\/j\.nicl\.2024\.103646/);
});

test('every image exists and is within budget, including the pipeline diagram', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/clairvoy\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.includes('/tutorials/clairvoy/pipeline.svg'), 'pipeline diagram');
    assert.ok(media.length >= 4, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        assert.ok(statSync(file).size <= 400 * 1024, `${file} over budget`);
    }
});

test('the result is a message, not an output dataset to visualize', { skip }, () => {
    assert.doesNotMatch(html, /Visualize<\/strong> next to the output/);
    assert.match(html, /low risk of developing PPCS/);
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-08/);
});
