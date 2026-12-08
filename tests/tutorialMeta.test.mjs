import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTutorialMeta } from '../lib/tutorialMeta.ts';
import { processMarkdown } from '../lib/markdown.ts';

const raw =
    '---\ntitle: Introduction to brainlife\nsummary: Your first project.\ntime: 60 min\nlevel: Beginner\ncaptured: 2026-12-09\nbefore:\n- A web browser\ngoals:\n- Create a project\n- Run an App\n---\n# Introduction to brainlife\n';

test('front matter is read and removed', () => {
    const { meta, body } = parseTutorialMeta(raw);
    assert.deepEqual(meta.goals, ['Create a project', 'Run an App']);
    assert.deepEqual(meta.before, ['A web browser']);
    assert.equal(meta.time, '60 min');
    assert.equal(meta.captured, '2026-12-09');
    assert.ok(body.startsWith('# Introduction'));
});

test('no front matter, no meta', () => {
    assert.equal(parseTutorialMeta('# Page\n').meta, null);
});

test('processMarkdown returns the meta and drops the front matter from the page', () => {
    const out = processMarkdown(raw);
    assert.equal(out.tutorial.level, 'Beginner');
    assert.doesNotMatch(out.html, /captured:/);
});

test('step heading carries number and time', () => {
    const { html, headings } = processMarkdown('## Step 2: Copy the data {time=5 min}\n');
    assert.match(html, /data-step="2"/);
    assert.match(html, /data-time="5 min"/);
    assert.doesNotMatch(html, /\{time=/);
    assert.equal(headings[0].text, 'Step 2: Copy the data');
});

test('ordinary headings are unchanged', () => {
    assert.doesNotMatch(processMarkdown('## Background\n').html, /data-step/);
});

test('step headings can wrap their Done control onto a new line on phones', () => {
    assert.match(processMarkdown('## Step 1: Sign in {time=5 min}\n').html, /<h2[^>]*data-step="1"[^>]*class="[^"]*flex-wrap/);
});

test('a step time is escaped in its attribute', () => {
    assert.match(processMarkdown('## Step 1: X {time=5 "min}\n').html, /data-time="5 &quot;min"/);
});
