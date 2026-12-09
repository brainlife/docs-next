// Checks the built AWS & Cloud Storage tutorial. Build first: NEXT_PUBLIC_BASE_PATH='' npm run build
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';

const page = 'out/docs/tutorial/aws-brainlife/index.html';
const built = existsSync(page);
const html = built ? readFileSync(page, 'utf8') : '';
const skip = built ? false : 'build the site first';

const steps = () => html.split(/(?=<h2[^>]*data-step=)/).slice(1).map((s) => s.split(/<h2(?![^>]*data-step=)/)[0]);

test('six steps, each with what it is for, what you should see and a check or help', { skip }, () => {
    const all = steps();
    assert.equal(all.length, 6);
    for (const [n, step] of all.entries()) {
        assert.match(step, /data-block="why"/, `step ${n + 1} why`);
        assert.match(step, /data-block="see"/, `step ${n + 1} see`);
        assert.match(step, /data-block="(check|failed)"/, `step ${n + 1} check or failed`);
    }
});

test('every image and clip exists and is within budget', { skip }, () => {
    const media = [...html.matchAll(/(?:src|poster)="(\/tutorials\/aws\/[^"]+)"/g)].map((m) => m[1]);
    assert.ok(media.length >= 10, `only ${media.length} media references`);
    for (const ref of new Set(media)) {
        const file = `public${ref}`;
        assert.ok(existsSync(file), `missing ${file}`);
        const limit = ref.endsWith('.mp4') ? 5 * 1024 * 1024 : 400 * 1024;
        assert.ok(statSync(file).size <= limit, `${file} over budget`);
    }
});

test('no real bucket, key or account id; placeholders only', { skip }, () => {
    assert.doesNotMatch(html, /s3:\/\/brainlife\b/);
    assert.doesNotMatch(html, /AKIA[0-9A-Z]{16}/); // AWS access key ids
    assert.doesNotMatch(html, /\b\d{12}\b/); // AWS account ids
    assert.match(html, /&lt;your-bucket&gt;/);
});

test('the header shows the capture date', { skip }, () => {
    assert.match(html, /Screens captured on (<!-- -->)?2026-12-08/);
});
