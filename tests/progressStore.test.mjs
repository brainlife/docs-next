import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progressStore } from '../lib/progressStore.ts';

test('round trip', () => {
    const m = new Map();
    const s = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
    progressStore(s, 'k').save(['1', '3']);
    assert.deepEqual(progressStore(s, 'k').load(), ['1', '3']);
});

test('blocked storage never throws', () => {
    const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    assert.deepEqual(progressStore(bad, 'k').load(), []);
    assert.doesNotThrow(() => progressStore(bad, 'k').save(['1']));
});

test('null storage and junk values', () => {
    assert.deepEqual(progressStore(null, 'k').load(), []);
    assert.deepEqual(progressStore({ getItem: () => '{bad', setItem() {} }, 'k').load(), []);
    assert.deepEqual(progressStore({ getItem: () => '{"a":1}', setItem() {} }, 'k').load(), []);
});

test('ticks for steps no longer on the page are not counted', () => {
    const s = { getItem: () => '["1","2","9"]', setItem() {} };
    assert.deepEqual(progressStore(s, 'k').load(['1', '2', '3']), ['1', '2']);
});
