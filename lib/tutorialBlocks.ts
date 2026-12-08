import { getAssetPath } from './basePath.ts';

// HTML for the tutorial blocks (`!!! why`, `!!! see`, `!!! check`, `!!! failed`, `!!! video`).
// `body` is the block's Markdown with its indentation removed; it is left as Markdown for marked to render.

export function escapeHtml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

const TITLE = 'font-semibold text-sm tracking-wide uppercase mb-1.5';
const BODY = 'text-sm leading-relaxed text-bl-ink dark:text-slate-200 font-normal';

function box(kind: string, title: string, body: string, colors: string, badge: string): string {
    return `\n<div data-block="${kind}" class="my-6 p-4 rounded-r-lg border-l-4 shadow-xs ${colors}">
<div class="${TITLE} ${badge}">${escapeHtml(title)}</div>
<div class="${BODY}">

${body}

</div>
</div>\n`;
}

function disclosure(kind: string, summary: string, body: string, colors: string, badge: string): string {
    return `\n<details data-block="${kind}" class="my-4 p-4 rounded-r-lg border-l-4 ${colors}">
<summary class="cursor-pointer text-sm font-semibold ${badge}">${escapeHtml(summary)}</summary>
<div class="${BODY} mt-2">

${body}

</div>
</details>\n`;
}

export function whyBlock(title: string, body: string): string {
    return box(
        'why',
        title || 'Why',
        body,
        'border-bl-accent bg-bl-band/70 dark:bg-sky-950/40',
        'text-bl-accent dark:text-sky-300'
    );
}

export function seeBlock(title: string, body: string): string {
    return box(
        'see',
        title || 'You should see',
        body,
        'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/30',
        'text-emerald-700 dark:text-emerald-300'
    );
}

export function checkBlock(question: string, body: string): string {
    return disclosure(
        'check',
        `Check yourself: ${question}`,
        body,
        'border-violet-500 bg-violet-50 dark:bg-violet-950/30',
        'text-violet-700 dark:text-violet-300'
    );
}

export function failedBlock(title: string, body: string): string {
    return disclosure(
        'failed',
        title || 'If it failed',
        body,
        'border-amber-500 bg-amber-50 dark:bg-amber-950/30',
        'text-amber-700 dark:text-amber-300'
    );
}

// Body lines are `src: …`, `poster: …` (a local clip) or `youtube: <id>`.
export function videoBlock(caption: string, body: string): string {
    const fields: Record<string, string> = {};
    for (const line of body.split('\n')) {
        const m = line.match(/^\s*(src|poster|youtube)\s*:\s*(\S+)\s*$/);
        if (m) fields[m[1]] = m[2];
    }
    const figcaption = caption
        ? `<figcaption class="mt-2 text-center text-xs text-bl-muted italic">${escapeHtml(caption)}</figcaption>`
        : '';

    if (fields.youtube) {
        const id = encodeURIComponent(fields.youtube);
        return `\n<figure data-block="video" class="my-8">
<iframe class="aspect-video w-full rounded-xl border border-bl-line" src="https://www.youtube-nocookie.com/embed/${id}?rel=0" title="${escapeHtml(caption)}" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>
${figcaption}
</figure>\n`;
    }
    if (fields.src) {
        const poster = fields.poster ? ` poster="${escapeHtml(getAssetPath(fields.poster))}"` : '';
        return `\n<figure data-block="video" class="my-8">
<video class="w-full h-auto rounded-xl border border-bl-line bg-bl-surface" controls preload="none" playsinline muted${poster}>
<source src="${escapeHtml(getAssetPath(fields.src))}" type="video/mp4" />
</video>
${figcaption}
</figure>\n`;
    }
    console.warn(`tutorial video "${caption}" has neither src nor youtube; it is left out`);
    return '';
}

export const TUTORIAL_BLOCKS: Record<string, (title: string, body: string) => string> = {
    why: whyBlock,
    see: seeBlock,
    check: checkBlock,
    failed: failedBlock,
    video: videoBlock,
};
