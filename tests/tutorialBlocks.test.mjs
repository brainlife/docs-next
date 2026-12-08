import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processMarkdown } from '../lib/markdown.ts';

test('why block', () => {
    const { html } = processMarkdown('!!! why\n    Brains sit at different angles.\n');
    assert.match(html, /data-block="why"/);
    assert.match(html, />Why</);
    assert.match(html, /different angles/);
});

test('see block default title', () => {
    assert.match(processMarkdown('!!! see\n    x\n').html, /You should see/);
});

test('check block is a details with the question as summary', () => {
    const { html } = processMarkdown('!!! check "Why align first?"\n    Because ...\n');
    assert.match(html, /<details[^>]*data-block="check"/);
    assert.match(html, /<summary[^>]*>Check yourself: Why align first\?<\/summary>/);
});

test('failed block is closed details', () => {
    const { html } = processMarkdown('!!! failed\n    Open the logs.\n');
    assert.match(html, /<details[^>]*data-block="failed"/);
    assert.match(html, /If it failed/);
    assert.doesNotMatch(html, /<details[^>]*\bopen\b/);
});

test('local clip: controls, no autoplay, preload none, poster, full width, caption', () => {
    const { html } = processMarkdown(
        '!!! video "Copy a dataset"\n    src: /tutorials/introduction/copy.mp4\n    poster: /tutorials/introduction/copy.webp\n'
    );
    assert.match(html, /<video[^>]*controls/);
    assert.doesNotMatch(html, /autoplay/);
    assert.match(html, /preload="none"/);
    assert.match(html, /poster="\/tutorials\/introduction\/copy\.webp"/);
    assert.match(html, /<video[^>]*class="[^"]*w-full/);
    assert.match(html, /type="video\/mp4"/);
    assert.match(html, /Copy a dataset/);
});

test('youtube clip uses the no-cookie host and scales', () => {
    const { html } = processMarkdown('!!! video "Overview"\n    youtube: mY3_bmt_e80\n');
    assert.match(html, /https:\/\/www\.youtube-nocookie\.com\/embed\/mY3_bmt_e80/);
    assert.match(html, /aspect-video w-full/);
});

test('a video with no source renders nothing', () => {
    assert.doesNotMatch(processMarkdown('!!! video "Nothing"\n    poster: /x.webp\n').html, /<video|<iframe/);
});

test('every new box has dark-mode classes', () => {
    for (const t of ['why', 'see', 'check "q"', 'failed']) {
        assert.match(processMarkdown(`!!! ${t}\n    x\n`).html, /dark:/, t);
    }
});

test('captions are escaped', () => {
    assert.doesNotMatch(processMarkdown('!!! video "<b>x</b>"\n    youtube: abc\n').html, /<b>x<\/b>/);
});

test('Markdown inside a block still renders', () => {
    assert.match(processMarkdown('!!! why\n    It is **important**.\n').html, /<strong>important<\/strong>/);
});
