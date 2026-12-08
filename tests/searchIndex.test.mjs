import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseMarkdownSections } from '../scripts/generate-search-index.mjs';

const tutorial = '---\ntitle: T\nsummary: A summary.\ngoals:\n- One\n---\n# Title\n\nIntro.\n\n## Step 1: Sign in {time=5 min}\n\nSign in here.\n';

test('step headings link to the anchor the page uses, without their time', () => {
    const step = parseMarkdownSections('tutorial/x.md', tutorial).find((s) => s.section.startsWith('Step 1'));
    assert.equal(step.section, 'Step 1: Sign in');
    assert.match(step.url, /#step-1-sign-in$/);
});

test('front matter is not indexed as page text', () => {
    for (const s of parseMarkdownSections('tutorial/x.md', tutorial)) assert.doesNotMatch(s.content, /summary:|goals:/);
});
