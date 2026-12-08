import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encodeArgs, posterArgs, overBudget, webpCommand } from '../scripts/capture/media.mjs';

test('encode args make a silent, web-ready H.264 clip', () => {
    const a = encodeArgs('in.webm', 'out.mp4', { trimStart: 1.5 });
    assert.ok(a.includes('-an'));
    assert.ok(a.includes('libx264'));
    assert.ok(a.includes('+faststart'));
    assert.deepEqual(a.slice(a.indexOf('-ss'), a.indexOf('-ss') + 2), ['-ss', '1.5']);
    assert.equal(a.at(-1), 'out.mp4');
});

test('trimEnd sets the clip length', () => {
    const a = encodeArgs('in.webm', 'out.mp4', { trimStart: 1, trimEnd: 11 });
    assert.deepEqual(a.slice(a.indexOf('-t'), a.indexOf('-t') + 2), ['-t', '10']);
});

test('poster is one webp frame', () => {
    const a = posterArgs('out.mp4', 'out.webp');
    assert.ok(a.includes('-frames:v'));
    assert.equal(a.at(-1), 'out.webp');
});

test('budgets: 400 KB per screenshot, 5 MB per clip', () => {
    assert.equal(overBudget('a.webp', 400 * 1024), false);
    assert.equal(overBudget('a.webp', 400 * 1024 + 1), true);
    assert.equal(overBudget('a.mp4', 5 * 1024 * 1024 + 1), true);
    assert.equal(overBudget('a.mp4', 1024), false);
});

test('screenshots become WebP through Pillow, not ffmpeg', () => {
    const [cmd, args] = webpCommand('in.png', 'out.webp');
    assert.equal(cmd, 'python3');
    assert.match(args.join(' '), /PIL/);
    assert.deepEqual(args.slice(-2), ['in.png', 'out.webp']);
});
