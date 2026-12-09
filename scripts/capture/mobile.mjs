// Media for content/tutorial/mobile.md: connects.brainlife.io on a phone (390 x 844, touch), as the tutorial account.
//   npm run capture -- mobile --phase launch     (sign-in, menu, dashboard, project, data; the run while it is going)
//   npm run capture -- mobile --phase results    (the same run after it has finished)
// The run is FSL Anat (T1) on test001 in the project "Tools tutorial (ezBIDS and mobile)", started from a computer;
// the tutorial teaches following it from a phone.

import { settle, findProject, api } from './shared.mjs';

const PROJECT_TITLE = 'Tools tutorial (ezBIDS and mobile)';
const PROCESS_DESC = 'FSL Anat (T1) on test001'; // the process's name as the Processes list shows it

// The left menu's state is kept in the browser; each session starts with it as given.
async function phone(openSession, { menuOpen = false, signedIn = true } = {}) {
    const s = await openSession({ phone: true, signedIn });
    await s.context.addInitScript((open) => window.localStorage.setItem('sidenav-expanded-state', String(open)), menuOpen);
    return s;
}

async function projectId(openSession) {
    const s = await phone(openSession);
    const id = await findProject(s.page, s.baseUrl, PROJECT_TITLE);
    await s.close();
    if (!id) throw new Error(`no project "${PROJECT_TITLE}"`);
    return id;
}

async function processPanel(page, baseUrl, id) {
    await page.goto(`${baseUrl}/projects/${id}/processing/processes`);
    await settle(page, 6000);
    const row = page.getByText(PROCESS_DESC, { exact: true }).first();
    return row;
}

// The run's line in the editor's list (on a phone the editor shows its Apps as a list): name, status and message
const runStatus = (page) =>
    page.getByText(/^(requested|running|finished|failed)$/i).locator('xpath=..').filter({ hasText: 'FSL Anat (T1)' }).first();

async function launch({ openSession, shot }) {
    // Step 1: sign in on the phone
    const out = await phone(openSession, { signedIn: false });
    await out.page.goto('https://brainlife.io/auth/');
    await settle(out.page, 4000);
    await shot(out.page, 'signin');
    await out.close();

    // Step 2: the menu, open and then collapsed
    const open = await phone(openSession, { menuOpen: true });
    await open.page.goto(`${open.baseUrl}/dashboard`);
    await settle(open.page, 7000);
    const toggle = open.page.getByRole('button').first();
    await shot(open.page, 'menu-open', { highlight: toggle });
    await toggle.tap();
    await settle(open.page, 1500);
    await shot(open.page, 'dashboard');
    await open.close();

    const id = await projectId(openSession);
    const s = await phone(openSession);
    const { page, baseUrl } = s;

    // Step 3: dashboard, scrolled to the run counts
    await page.goto(`${baseUrl}/dashboard`);
    await settle(page, 7000);
    const runs = page.getByText('Runs, last 30 days').first();
    await runs.scrollIntoViewIfNeeded();
    await settle(page, 800);
    await shot(page, 'dashboard-runs', { highlight: runs.locator('xpath=ancestor::*[contains(@class,"MuiPaper") or contains(@class,"MuiCard")][1]') });

    // Step 4: the project and its data
    await page.goto(`${baseUrl}/projects?scope=mine`);
    await settle(page, 6000);
    await shot(page, 'projects', { highlight: page.getByRole('link', { name: PROJECT_TITLE }).first() });
    await page.goto(`${baseUrl}/projects/${id}/data`);
    await settle(page, 6000);
    await shot(page, 'project-data', { highlight: page.getByRole('button', { name: '2. Data' }) });
    await page.getByRole('row').filter({ hasText: 'anat/t1w' }).filter({ hasText: 'Uploaded Data' }).first().locator('td').nth(3).tap();
    await settle(page, 4000);
    await shot(page, 'dataset-details');

    // Step 5: the run, while it is going
    const row = await processPanel(page, baseUrl, id);
    await shot(page, 'processes', { highlight: row });
    await row.tap();
    await settle(page, 5000);
    await shot(page, 'process-panel', { highlight: page.getByRole('button', { name: 'Editor' }) });
    await page.getByRole('button', { name: 'Editor' }).tap();
    await settle(page, 8000);
    await shot(page, 'run-running', { highlight: runStatus(page) });
    await s.close();
}

async function results({ openSession, shot }) {
    const id = await projectId(openSession);
    const { tasks } = await api(
        `amaretti/task?find=${encodeURIComponent(JSON.stringify({ name: 'FSL Anat (T1)', status: { $ne: 'removed' } }))}&select=status instance_id&sort=-create_date&limit=20`
    );
    console.log(`FSL Anat runs seen: ${tasks.map((t) => t.status).join(', ')}`);
    const s = await phone(openSession);
    const { page, baseUrl } = s;
    const row = await processPanel(page, baseUrl, id);
    await row.tap();
    await settle(page, 5000);
    await page.getByRole('button', { name: 'Editor' }).tap();
    await settle(page, 8000);
    await shot(page, 'run-finished', { highlight: runStatus(page) });
    await runStatus(page).tap();
    await settle(page, 4000);
    await shot(page, 'run-details');
    await page.goto(`${baseUrl}/projects/${id}/data`);
    await settle(page, 6000);
    await shot(page, 'data-after-run', { highlight: page.getByRole('row').filter({ hasText: 'FSL Anat' }).first() });
    await s.close();
}

export default async function capture(ctx) {
    if (ctx.phase === 'launch') return launch(ctx);
    if (ctx.phase === 'results') return results(ctx);
    throw new Error(`unknown phase ${ctx.phase}`);
}
