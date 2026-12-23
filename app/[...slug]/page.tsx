import React from 'react';
import fs from 'fs';
import path from 'path';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { Pencil } from 'lucide-react';
import DocLayout from '@/components/DocLayout';
import EzBidsGuide from '@/components/EzBidsGuide';
import TutorialHeader from '@/components/TutorialHeader';
import TutorialProgress from '@/components/TutorialProgress';
import { processMarkdown } from '@/lib/markdown';
import { getGithubEditUrl } from '@/lib/docsNavigation';
import { DOCS_AT_BASE, getAssetPath } from '@/lib/basePath';

interface PageProps {
    params: Promise<{
        slug: string[];
    }>;
}

function resolveDocFile(slug: string[]) {
    if (!DOCS_AT_BASE && slug[0] !== 'docs') return null;
    const slugPath = (DOCS_AT_BASE ? slug : slug.slice(1)).join('/');
    const contentDir = path.join(process.cwd(), 'content');

    const candidates = [
        { file: path.join(contentDir, `${slugPath}.md`), rel: `${slugPath}.md` },
        { file: path.join(contentDir, slugPath, 'index.md'), rel: `${slugPath}/index.md` },
    ];

    for (const candidate of candidates) {
        if (fs.existsSync(/*turbopackIgnore: true*/ candidate.file)) {
            return { filePath: candidate.file, relativePath: candidate.rel, slugPath };
        }
    }

    return null;
}

// The page's HTML split just after its first <h1> (the title), or ['', html] when there is none.
function splitAfterTitle(html: string): [string, string] {
    const end = html.indexOf('</h1>');
    return end === -1 ? ['', html] : [html.slice(0, end + 5), html.slice(end + 5)];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const doc = resolveDocFile(slug);

    if (!doc) {
        return {
            title: 'Page Not Found - brainlife Documentation',
        };
    }

    const raw = fs.readFileSync(/*turbopackIgnore: true*/ doc.filePath, 'utf8');
    const processed = processMarkdown(raw, doc.relativePath);

    return {
        title: `${processed.title} - brainlife Documentation`,
        description: `Documentation for ${processed.title} on brainlife.io`,
    };
}

export async function generateStaticParams() {
    const contentDir = path.join(process.cwd(), 'content');
    const params: { slug: string[] }[] = [];

    function scanDir(dir: string, base: string[] = []) {
        if (!fs.existsSync(dir)) return;
        const entries = fs.readdirSync(dir, { withFileTypes: true });

        for (const entry of entries) {
            if (entry.isDirectory()) {
                scanDir(path.join(dir, entry.name), [...base, entry.name]);
            } else if (entry.name.endsWith('.md')) {
                const nameWithoutExt = entry.name.replace(/\.md$/, '');
                if (nameWithoutExt === 'index' && base.length === 0) {
                    // Root index.md is handled by app/page.tsx
                    continue;
                }
                const slug = nameWithoutExt === 'index' ? base : [...base, nameWithoutExt];
                // The dedicated guide already owns /using_ezBIDS.
                if (DOCS_AT_BASE && slug.join('/') === 'using_ezBIDS') continue;
                params.push({ slug: DOCS_AT_BASE ? slug : ['docs', ...slug] });
            }
        }
    }

    scanDir(contentDir);
    return params;
}

export default async function DocPage({ params }: PageProps) {
    const { slug } = await params;
    const doc = resolveDocFile(slug);

    if (!doc) {
        notFound();
    }

    const raw = fs.readFileSync(/*turbopackIgnore: true*/ doc.filePath, 'utf8');
    const { html, headings, tutorial } = processMarkdown(raw, doc.relativePath);
    const githubEditUrl = getGithubEditUrl(doc.relativePath);
    const [titleHtml, bodyHtml] = splitAfterTitle(html);

    if (doc.relativePath === 'using_ezBIDS.md') {
        const step1Marker = '### 1. Upload Imaging Data';
        const step1Index = raw.indexOf(step1Marker);
        const bodyMarkdown = step1Index !== -1 ? raw.slice(step1Index) : raw;
        const { html: markdownHtml } = processMarkdown(bodyMarkdown, 'using_ezBIDS.md');

        return (
            <EzBidsGuide
                markdownHtml={markdownHtml}
                headings={headings}
                githubEditUrl={githubEditUrl}
            />
        );
    }

    return (
        <DocLayout headings={headings} githubEditUrl={githubEditUrl}>
            <article className="min-w-0 relative">
                {/* Top Action Bar with GitHub Edit button */}
                <div className="absolute top-1 right-0 z-10">
                    <a
                        href={githubEditUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-bl-muted hover:text-bl-accent transition-colors py-1 px-2 rounded-md hover:bg-bl-band"
                        title="Edit this page on GitHub"
                    >
                        <Pencil size={14} />
                        <span className="hidden sm:inline">Edit on GitHub</span>
                    </a>
                </div>

                {/* Optional ezBIDS branding banner */}
                {doc.relativePath.toLowerCase().includes('ezbids') && (
                    <div className="mb-6 flex items-center gap-3 pb-4 border-b border-bl-line">
                        <img
                            src={getAssetPath('/ezbids-logo.svg')}
                            alt="ezBIDS Logo"
                            className="h-11 w-auto object-contain"
                        />
                    </div>
                )}

                {/* Rendered Markdown Body; a tutorial's header and checklist go right after its title */}
                {tutorial ? (
                    <>
                        <div className="prose-docs" dangerouslySetInnerHTML={{ __html: titleHtml }} />
                        <TutorialHeader meta={tutorial} />
                        <TutorialProgress slug={doc.slugPath} />
                        <div className="prose-docs" dangerouslySetInnerHTML={{ __html: bodyHtml }} />
                    </>
                ) : (
                    <div
                        className="prose-docs"
                        dangerouslySetInnerHTML={{ __html: html }}
                    />
                )}
            </article>
        </DocLayout>
    );
}
