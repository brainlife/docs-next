'use client';

import { useEffect, useState } from 'react';
import { progressStore } from '@/lib/progressStore';

function browserStorage(): Storage | null {
    try {
        return window.localStorage;
    } catch {
        return null;
    }
}

// Puts a "Done" checkbox and the step's time on every `[data-step]` heading and shows how many steps are done.
// Ticks are kept in this browser only.
export default function TutorialProgress({ slug }: { slug: string }) {
    const [total, setTotal] = useState(0);
    const [done, setDone] = useState<string[]>([]);

    useEffect(() => {
        const store = progressStore(browserStorage(), `bl-tutorial:${slug}`);
        const headings = Array.from(document.querySelectorAll<HTMLElement>('[data-step]'));
        let ticked = store.load(headings.map((heading) => heading.dataset.step as string));
        // after the headings are found: the bar shows once the page has its steps
        const frame = requestAnimationFrame(() => {
            setTotal(headings.length);
            setDone(ticked);
        });

        const added: HTMLElement[] = [];
        for (const heading of headings) {
            const step = heading.dataset.step as string;
            const controls = document.createElement('span');
            controls.className = 'inline-flex items-center gap-3 text-sm font-normal text-bl-muted ml-auto pl-3';
            if (heading.dataset.time) {
                const time = document.createElement('span');
                time.textContent = /^about\b/i.test(heading.dataset.time) ? heading.dataset.time : `~${heading.dataset.time}`;
                controls.appendChild(time);
            }
            const label = document.createElement('label');
            label.className = 'inline-flex items-center gap-1.5 cursor-pointer';
            const box = document.createElement('input');
            box.type = 'checkbox';
            box.checked = ticked.includes(step);
            box.className = 'h-4 w-4 accent-[var(--bl-accent)]';
            box.setAttribute('aria-label', `Step ${step} done`);
            box.addEventListener('change', () => {
                ticked = box.checked ? [...new Set([...ticked, step])] : ticked.filter((s) => s !== step);
                store.save(ticked);
                setDone(ticked);
            });
            label.append(box, document.createTextNode('Done'));
            controls.appendChild(label);
            heading.appendChild(controls);
            added.push(controls);
        }
        return () => {
            cancelAnimationFrame(frame);
            added.forEach((el) => el.remove());
        };
    }, [slug]);

    if (total === 0) return null;
    return (
        <div
            data-tutorial-progress
            className="sticky top-16 z-10 mb-6 rounded-lg border border-bl-line bg-bl-surface/95 px-4 py-2 text-sm text-bl-ink shadow-xs backdrop-blur"
        >
            <div className="flex items-center justify-between gap-4">
                <span>
                    {done.length} of {total} steps done
                </span>
                <div className="h-1.5 flex-1 max-w-xs rounded-full bg-bl-band overflow-hidden" aria-hidden>
                    <div className="h-full bg-bl-accent" style={{ width: `${(100 * done.length) / total}%` }} />
                </div>
            </div>
        </div>
    );
}
