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

test('code blocks show angle-bracket placeholders as text, not as HTML tags', () => {
    const { html } = processMarkdown('```bash\nbl data download --id <dataset-id> && echo "a & b"\n```\n');
    assert.match(html, /--id &lt;dataset-id&gt; &amp;&amp; echo &quot;a &amp; b&quot;/);
    assert.doesNotMatch(html, /<dataset-id>/);
});
