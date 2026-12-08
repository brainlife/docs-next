// Which steps of a tutorial the learner ticked, kept in the browser. Never throws: blocked or missing storage
// simply means nothing is kept.

type StepStorage = Pick<Storage, 'getItem' | 'setItem'>;

export function progressStore(storage: StepStorage | null, key: string) {
    return {
        // `steps`: the step numbers on the page now; ticks for steps since removed or renumbered are dropped
        load(steps?: string[]): string[] {
            try {
                const parsed = JSON.parse(storage?.getItem(key) || '[]');
                const ticked = Array.isArray(parsed) ? parsed.map(String) : [];
                return steps ? ticked.filter((step) => steps.includes(step)) : ticked;
            } catch {
                return [];
            }
        },
        save(done: string[]): void {
            try {
                storage?.setItem(key, JSON.stringify(done));
            } catch {
                // storage blocked: progress is not kept
            }
        },
    };
}
