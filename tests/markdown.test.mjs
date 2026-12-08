import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processMarkdown } from '../lib/markdown.ts';

test('a tip admonition renders its title and body', () => {
    const { html } = processMarkdown('!!! tip "Linking Accounts"\n    Connect providers.\n');
    assert.match(html, /Linking Accounts/);
    assert.match(html, /Connect providers\./);
    assert.match(html, /border-emerald-500/);
});

test('the first h1 is the page title', () => {
    assert.equal(processMarkdown('# Introduction to brainlife.io\n\ntext').title, 'Introduction to brainlife.io');
});
