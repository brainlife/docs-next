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

test('poster is one frame, taken after the page has drawn', () => {
    const a = posterArgs('out.mp4', 'poster.png');
    assert.ok(a.includes('-frames:v'));
    assert.deepEqual(a.slice(a.indexOf('-ss'), a.indexOf('-ss') + 2), ['-ss', '2']);
    assert.equal(a.at(-1), 'poster.png');
    assert.deepEqual(posterArgs('a.mp4', 'b.png', { at: 5 }).slice(1, 3), ['-ss', '5']);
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

test('a clip can be cropped to part of the screen before scaling', () => {
    const a = encodeArgs('in.webm', 'out.mp4', { crop: { x: 668, y: 132, width: 726, height: 363 } });
    assert.equal(a[a.indexOf('-vf') + 1], 'crop=726:363:668:132,scale=1280:-2');
});
