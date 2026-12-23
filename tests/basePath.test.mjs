import { test } from 'node:test';
import assert from 'node:assert/strict';

async function pathsAt(base) {
    const previous = process.env.NEXT_PUBLIC_BASE_PATH;
    try {
        process.env.NEXT_PUBLIC_BASE_PATH = base;
        return await import(`../lib/basePath.ts?base=${base}`);
    } finally {
        if (previous === undefined) delete process.env.NEXT_PUBLIC_BASE_PATH;
        else process.env.NEXT_PUBLIC_BASE_PATH = previous;
    }
}

test('production links and search results use the docs mount exactly once', async () => {
    const { getAppPath, getAssetPath, DOCS_AT_BASE } = await pathsAt('/docs');
    assert.equal(DOCS_AT_BASE, true);
    assert.equal(getAppPath('/docs/tutorial/mobile/'), '/tutorial/mobile/');
    assert.equal(getAppPath('/docs/apps/register/?example=1#inputs'), '/apps/register/?example=1#inputs');
    assert.equal(getAppPath('/tutorial/mobile/'), '/tutorial/mobile/');
    assert.equal(getAppPath('/using_ezBIDS/'), '/using_ezBIDS/');
    assert.equal(getAppPath('/'), '/');
    assert.equal(getAppPath('/#apps'), '/#apps');
    assert.equal(getAppPath('https://example.org/docs/'), 'https://example.org/docs/');
    assert.equal(getAssetPath('/docs/user/project'), '/docs/user/project');
    assert.equal(getAssetPath('/tutorials/mobile/phone.webp'), '/docs/tutorials/mobile/phone.webp');
    assert.equal(getAssetPath('/docs-example.svg'), '/docs/docs-example.svg');
});

test('GitHub Pages and local development retain the docs route segment', async () => {
    for (const base of ['/docs-next', '']) {
        const { getAppPath, getAssetPath, DOCS_AT_BASE } = await pathsAt(base);
        assert.equal(DOCS_AT_BASE, false);
        assert.equal(getAppPath('/docs/tutorial/mobile/'), '/docs/tutorial/mobile/');
        assert.equal(getAssetPath('/docs/tutorial/mobile/'), base + '/docs/tutorial/mobile/');
        assert.equal(getAssetPath('/img/logo.png'), base + '/img/logo.png');
    }
});
