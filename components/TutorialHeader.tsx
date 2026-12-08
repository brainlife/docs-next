import React from 'react';
import { Clock, GraduationCap, Camera } from 'lucide-react';
import type { TutorialMeta } from '@/lib/tutorialMeta';

// The top of a self-paced tutorial: what it is for, how long it takes, what you need first and what you will learn.
export default function TutorialHeader({ meta }: { meta: TutorialMeta }) {
    return (
        <section data-tutorial-header className="mb-10 rounded-xl border border-bl-line bg-bl-surface p-5 sm:p-6 shadow-sm">
            {meta.summary && <p className="text-base text-bl-ink mb-4">{meta.summary}</p>}
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-bl-muted mb-5">
                {meta.time && (
                    <span className="inline-flex items-center gap-1.5">
                        <Clock size={16} /> {meta.time}
                    </span>
                )}
                {meta.level && (
                    <span className="inline-flex items-center gap-1.5">
                        <GraduationCap size={16} /> {meta.level}
                    </span>
                )}
                {meta.captured && (
                    <span className="inline-flex items-center gap-1.5">
                        <Camera size={16} /> Screens captured on {meta.captured}
                    </span>
                )}
            </div>
            <div className="grid gap-6 sm:grid-cols-2">
                {meta.before.length > 0 && (
                    <div>
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-bl-accent mb-2">Before you start</h2>
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                            {meta.before.map((item) => (
                                <li key={item}>{item}</li>
                            ))}
                        </ul>
                    </div>
                )}
                {meta.goals.length > 0 && (
                    <div>
                        <h2 className="text-sm font-semibold uppercase tracking-wide text-bl-accent mb-2">By the end you can</h2>
                        <ul className="list-disc pl-5 space-y-1 text-sm">
                            {meta.goals.map((goal) => (
                                <li key={goal}>{goal}</li>
                            ))}
                        </ul>
                    </div>
                )}
            </div>
            {meta.overviewYoutube && (
                <iframe
                    className="mt-6 aspect-video w-full rounded-xl border border-bl-line"
                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(meta.overviewYoutube)}?rel=0`}
                    title={`${meta.title} overview`}
                    loading="lazy"
                    allow="encrypted-media; picture-in-picture; fullscreen"
                />
            )}
        </section>
    );
}
