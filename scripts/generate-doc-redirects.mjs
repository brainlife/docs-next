import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';

// The first brainlife.io export used /docs/docs/<slug>. Keep bookmarks
// working on the static host without changing the GitHub Pages export.
if (process.env.NEXT_PUBLIC_BASE_PATH === '/docs') {
    const redirects = new Map([
        ['tutorial/introduction', 'tutorial/introduction-to-brainlife'],
        ['user/pipelines', 'user/pipeline'],
    ]);
    for (const file of readdirSync('content', { recursive: true })) {
        if (!file.endsWith('.md')) continue;
        const route = file.split(sep).join('/').replace(/(^|\/)index\.md$/, '').replace(/\.md$/, '');
        redirects.set(route ? 'docs/' + route : 'docs', route);
    }
    redirects.set('docs/tutorial/introduction', 'tutorial/introduction-to-brainlife');
    for (const [alias, route] of redirects) {
        const target = route ? '/docs/' + route.split('/').map(encodeURIComponent).join('/') + '/' : '/docs/';
        const directory = join('out', alias);
        if (!existsSync(join('out', route, 'index.html'))) throw new Error('Missing destination ' + target);
        mkdirSync(directory, { recursive: true });
        writeFileSync(join(directory, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>brainlife documentation</title>
<link rel="canonical" href="${target}">
<script>location.replace("${target}" + location.search + location.hash)</script>
<noscript><meta http-equiv="refresh" content="0;url=${target}"></noscript>
</head><body><a href="${target}">Continue to brainlife documentation</a></body></html>
`, { flag: 'wx' });
    }
}
