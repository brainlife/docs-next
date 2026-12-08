// A tutorial's front matter: `key: value` lines and `- item` lists between `---` lines at the top of the file.

export interface TutorialMeta {
    title: string;
    summary: string;
    time: string;
    level: string;
    before: string[];
    goals: string[];
    captured: string;
    overviewYoutube?: string;
}

const LISTS = new Set(['before', 'goals']);

export function parseTutorialMeta(raw: string): { meta: TutorialMeta | null; body: string } {
    const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!match) return { meta: null, body: raw };

    const values: Record<string, string> = {};
    const lists: Record<string, string[]> = { before: [], goals: [] };
    let currentList: string | null = null;
    for (const line of match[1].split(/\r?\n/)) {
        const item = line.match(/^\s*-\s+(.*)$/);
        if (item && currentList) {
            lists[currentList].push(item[1].trim());
            continue;
        }
        const pair = line.match(/^(\w+):\s*(.*)$/);
        if (!pair) continue;
        currentList = LISTS.has(pair[1]) ? pair[1] : null;
        if (!currentList) values[pair[1]] = pair[2].trim();
    }

    const meta: TutorialMeta = {
        title: values.title || '',
        summary: values.summary || '',
        time: values.time || '',
        level: values.level || '',
        before: lists.before,
        goals: lists.goals,
        captured: values.captured || '',
        ...(values.overviewYoutube ? { overviewYoutube: values.overviewYoutube } : {}),
    };
    return { meta, body: raw.slice(match[0].length) };
}

// `Step 2: Copy the data {time=5 min}` -> { step: '2', time: '5 min', text: 'Step 2: Copy the data' }
export function parseStepHeading(text: string): { step: string; time: string; text: string } | null {
    const m = text.match(/^Step\s+(\d+)\s*:\s*(.*?)\s*(?:\{time=([^}]+)\})?\s*$/);
    if (!m) return null;
    return { step: m[1], time: (m[3] || '').trim(), text: `Step ${m[1]}: ${m[2]}` };
}
