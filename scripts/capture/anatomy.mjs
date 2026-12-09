// Media for content/tutorial/t1w-preprocessing.md (Anatomy), captured as the tutorial account.
//   npm run capture -- anatomy --phase setup         (aligned T1s copied and staged into the process "Anatomy")
//   npm run capture -- anatomy --phase launch        (FreeSurfer's wizard, up to but not including Add App)
//   npm run capture -- anatomy --phase running       (a FreeSurfer run under way: while test002 or test003 runs)
//   npm run capture -- anatomy --phase shortcut      (copying a finished FreeSurfer from the reference project)
//   npm run capture -- anatomy --phase results       (the finished run, its outputs, FreeView)
//   npm run capture -- anatomy --phase parcellation  (Multi-Atlas Transfer Tool: wizard and finished run)
//   npm run capture -- anatomy --phase stats         (Compute Anatomical Statistics: wizard, run, output)
//   npm run capture -- anatomy --phase group         (4. Analysis)
// Data: "My first brainlife project" (the Introduction's project, which holds the Anatomy runs too). FreeSurfer,
// maTT and the statistics ran from the command line, one process per subject ("FreeSurfer test001", "Atlas and
// statistics test001", ...); the wizard screens are taken in the process "Anatomy" and never launch a run.
// Surface pictures that need no interface come from anatomy-figures/ (see its README).

import * as shared from './shared.mjs';
import { settle, setting, api, openWizard } from './shared.mjs';

const PROJECT = '6b1866260931a8a242272edf'; // "My first brainlife project"
const PROJECT_TITLE = 'My first brainlife project';
export const REFERENCE = '6b18d40b0931a8a24230e49d'; // public "brainlife tutorials: reference results"
const PROCESS_NAME = 'Anatomy';
const SUBJECTS = ['test001', 'test002', 'test003', 'test004'];
const DT = {
    t1w: '58c33bcee13a50849b25879a',
    freesurfer: '58cb22c8e13a50849b25882e',
    parcStats: '5edd3b77c5972b8c47b3a2c3',
};
const FS = { name: 'Freesurfer 7.3.2', search: 'Freesurfer 7.3.2' };
const MATT = { name: 'Multi-Atlas Transfer Tool', search: 'Multi-Atlas Transfer Tool' };
const STATS = { name: 'Compute Anatomical Statistics', search: 'Compute Anatomical Statistics' };
// The runs the "you should see" screens show, by process (amaretti instance) id
const RUNS = {
    freesurfer: { test001: '6b187f7077be5750431fa10d', test002: '6b18900f77be575043227c74', test003: '6b18936077be575043231958' },
    atlas: { test001: '6b18be1377be575043278af4', test003: '6b18d8af77be5750432cb500' },
};

const findParam = (query) => encodeURIComponent(JSON.stringify(query));
const editorUrl = (baseUrl, instance) => `${baseUrl}/projects/${PROJECT}/processing/processes/${instance}/editor`;

// A dataset's row in a project's Data table (by the size it shows; same-size rows told apart by subject).
const rowOf = (page, project, find) => shared.datasetRow(page, project, find);
const alignedT1 = (subject) => ({ datatype: DT.t1w, datatype_tags: 'acpc_aligned', 'meta.subject': subject });
const freesurfer = (subject) => ({ datatype: DT.freesurfer, 'meta.subject': subject });

async function processUrl(baseUrl) {
    const url = await shared.findProcess(baseUrl, PROJECT, PROCESS_NAME);
    if (!url) throw new Error(`no process "${PROCESS_NAME}" yet: run the setup phase`);
    return url;
}

// An App's card in the wizard's search results (its name also shows on the canvas once it has run in the process).
const appCard = (page, app) => page.getByRole('button', { name: new RegExp(`^${app.name.replace(/[.()]/g, '\\$&')} `) }).first();

// Opens the wizard in the process editor and continues with an App.
async function chooseApp(page, app) {
    await openWizard(page, app.search);
    await appCard(page, app).click();
    await settle(page, 800);
    return page.getByRole('button', { name: `Continue with ${app.name}` });
}

async function setup({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 1: the other subjects' aligned T1s ticked in the reference project (the learner's copy is already made)
    await page.goto(`${baseUrl}/projects/${REFERENCE}/data`);
    await settle(page, 7000);
    for (const subject of SUBJECTS.slice(1)) await (await rowOf(page, REFERENCE, alignedT1(subject))).getByRole('checkbox').click();
    await settle(page, 800);
    await shot(page, 'ref-copy-t1', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });

    // Step 1: the four aligned T1s staged into a new process
    await page.goto(`${baseUrl}/projects/${PROJECT}/data`);
    await settle(page, 7000);
    for (const subject of SUBJECTS) await (await rowOf(page, PROJECT, alignedT1(subject))).getByRole('checkbox').click();
    await settle(page, 600);
    const stageButton = page.getByRole('button').filter({ hasText: /^Stage to process/ }).first();
    await shot(page, 'stage-four', { highlight: stageButton });
    await stageButton.click();
    await settle(page, 1500);
    const stage = page.getByRole('dialog');
    await stage.getByText('Create a new process').click();
    await stage.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await settle(page, 1200);
    await shot(page, 'stage-new-process', { highlight: stage.getByRole('button', { name: 'Add and open editor' }) });
    if (!(await shared.findProcess(baseUrl, PROJECT, PROCESS_NAME))) {
        await stage.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(page, 8000);
    } else {
        await stage.getByRole('button', { name: 'Cancel' }).click();
        await page.goto(await processUrl(baseUrl));
        await settle(page, 8000);
    }
    console.log(`process: ${page.url()}`);
    await shot(page, 'editor-four', { highlight: page.getByRole('button', { name: 'Add App' }) });
    await s.close();
}

async function launch({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const url = await processUrl(baseUrl);
    await page.goto(url);
    await settle(page, 7000);
    // Step 2: FreeSurfer 7.3.2 in the wizard: search, settings (all left as they are), input, outputs
    const go = await chooseApp(page, FS);
    await shot(page, 'fs-search', { highlight: appCard(page, FS) });
    await go.click();
    await settle(page, 2500);
    await shot(page, 'fs-settings');
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await page.getByPlaceholder('select one dataset...').first().click();
    await settle(page, 1200);
    await shot(page, 'fs-inputs-choose', { highlight: page.getByRole('option').filter({ hasText: 'test001' }).first() });
    await page.getByRole('option').filter({ hasText: 'test001' }).first().click();
    await settle(page, 1200);
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await page.getByRole('checkbox').first().check();
    await shot(page, 'fs-outputs', { highlight: page.getByRole('button', { name: 'Add App' }) });
    await s.close();

    // the whole wizard, stopping before Add App (the runs already exist)
    await clip('fs-launch-clip', async (p) => {
        await p.goto(url);
        await settle(p, 7000);
        const next = await chooseApp(p, FS);
        await next.click();
        await settle(p, 2500);
        await p.getByRole('button', { name: 'Next' }).click();
        await settle(p, 2000);
        await p.getByPlaceholder('select one dataset...').first().click();
        await settle(p, 1200);
        await p.getByRole('option').filter({ hasText: 'test001' }).first().click();
        await settle(p, 1500);
        await p.getByRole('button', { name: 'Next' }).click();
        await settle(p, 2000);
        await p.getByRole('checkbox').first().check();
        await settle(p, 2500);
    });
}

async function running({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 3: a run under way (whichever of test002/test003 is still running)
    for (const subject of ['test002', 'test003']) {
        const { tasks } = await api(`amaretti/task?find=${findParam({ instance_id: RUNS.freesurfer[subject], service: 'brainlife/app-freesurfer' })}&select=status`);
        if (tasks[0]?.status !== 'running') continue;
        await page.goto(editorUrl(baseUrl, RUNS.freesurfer[subject]));
        await settle(page, 8000);
        const entry = page.getByText(FS.name, { exact: true }).last();
        await shot(page, 'fs-running', { highlight: entry.locator('xpath=ancestor::*[3]') });
        break;
    }
    await s.close();
}

// The ring on an App's entry in the editor's Process panel (name, status, message).
const panelEntry = (page, name) => page.getByText(name, { exact: true }).last().locator('xpath=ancestor::*[3]');

async function shortcut({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 3: the four FreeSurfer outputs ticked in the reference project, and the destination
    await page.goto(`${baseUrl}/projects/${REFERENCE}/data`);
    await settle(page, 7000);
    for (const subject of SUBJECTS) await (await rowOf(page, REFERENCE, freesurfer(subject))).getByRole('checkbox').click();
    await settle(page, 600);
    await page.getByRole('button', { name: 'Copy data to project' }).click();
    await settle(page, 1200);
    await shot(page, 'ref-copy-fs', { highlight: page.getByText(PROJECT_TITLE, { exact: true }).first() });
    await page.keyboard.press('Escape');

    // Step 3: test001's FreeSurfer added to the process Anatomy (done once; the wizard screens of steps 5-6 need it)
    await page.goto(`${baseUrl}/projects/${PROJECT}/data`);
    await settle(page, 7000);
    await (await rowOf(page, PROJECT, freesurfer('test001'))).getByRole('checkbox').click();
    await settle(page, 600);
    await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
    await settle(page, 1500);
    const stage = page.getByRole('dialog');
    await stage.getByText('Add to an existing process').click();
    await settle(page, 1000);
    const pick = stage.getByRole('combobox').first();
    await pick.click();
    await settle(page, 1000);
    await page.getByRole('option', { name: PROCESS_NAME, exact: true }).click();
    await settle(page, 1000);
    const add = stage.getByRole('button').filter({ hasText: /^Add/ }).last();
    await shot(page, 'stage-existing', { highlight: add });
    const url = await processUrl(baseUrl);
    const fsId = (await api(`warehouse/dataset?find=${findParam({ project: PROJECT, removed: false, ...freesurfer('test001') })}&select=_id&sort=create_date`)).datasets[0]._id;
    const staged = await api(`amaretti/task?find=${findParam({ instance_id: url.split('/').at(-2), service: 'brainlife/app-stage', status: { $ne: 'removed' } })}&select=config.datasets.id`);
    const hasFs = staged.tasks.some((t) => t.config.datasets.some((d) => d.id === fsId));
    if (!hasFs) {
        await add.click();
        await settle(page, 6000);
    }
    await s.close();
}

async function results({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 3/4: the finished run and its log
    await page.goto(editorUrl(baseUrl, RUNS.freesurfer.test001));
    await settle(page, 8000);
    await shot(page, 'fs-finished', { highlight: panelEntry(page, FS.name) });
    await page.getByText(FS.name, { exact: true }).last().click();
    await settle(page, 3000);
    await page.getByText('Run config and logs', { exact: true }).click().catch(() => {});
    await settle(page, 1500);
    await page.getByText('Logs', { exact: true }).click();
    await settle(page, 4000);
    // the log's first lines carry the email of the person who set up the compute account: the log is blurred
    const emailLines = page.getByRole('dialog').locator('*:not(:has(*))').filter({ hasText: /[\w.-]+@[\w-]+\.[a-z]{2,}/ });
    await shot(page, 'fs-logs', { highlight: page.getByRole('dialog').getByText(/^finished$/i).locator('xpath=ancestor::*[2]'), blur: [emailLines] });

    // Step 4: the outputs in 2. Data and the Visualize menu
    await page.goto(`${baseUrl}/projects/${PROJECT}/data`);
    await settle(page, 7000);
    const fsRow = await rowOf(page, PROJECT, freesurfer('test001'));
    await fsRow.getByText('+2', { exact: true }).locator('visible=true').first().hover();
    await settle(page, 1200);
    await shot(page, 'data-freesurfer', { highlight: fsRow });
    await fsRow.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await shot(page, 'fs-visualize', { highlight: page.getByText('FreeView', { exact: true }).locator('xpath=ancestor::*[3]') });

    // Step 4: FreeView, 3D view only (the slice views show the face), volumes hidden
    await page.getByText('FreeView', { exact: true }).click();
    const vnc = page.locator('iframe').last(); // the noVNC page (its address is set by script, not in src)
    const started = () => page.frames().some((f) => f.url().includes('/vnc/'));
    for (let i = 0; i < 60 && !started(); i++) await settle(page, 5000);
    if (!started()) {
        await page.screenshot({ path: 'scripts/capture/.raw/anatomy/freeview-failed.png' });
        throw new Error('FreeView did not start within 5 minutes');
    }
    await settle(page, 45000); // the viewer draws the surfaces after the session starts
    const box = await vnc.boundingBox();
    // FreeView's toolbar and layer list, relative to the viewer's frame (1440 x 900 window)
    const at = (x, y) => page.mouse.click(box.x + x, box.y + y);
    await at(318, 61); // layout 1 x 1
    await settle(page, 1500);
    await at(547, 61); // main view: 3D
    await settle(page, 1500);
    for (const y of [99, 109, 119, 129]) await at(45, y); // untick aparc+aseg, brainmask, wm, T1
    await settle(page, 4000);
    // the dataset's thumbnail in the panel's list shows slices: blurred
    await shot(page, 'freeview', { blur: [page.getByText('Compare related datasets').locator('xpath=ancestor::*[2]').locator('img')] });
    await s.close();
}

async function parcellation({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 5: maTT in the wizard (not launched: the runs exist)
    await page.goto(await processUrl(baseUrl));
    await settle(page, 7000);
    const go = await chooseApp(page, MATT);
    await shot(page, 'matt-search', { highlight: appCard(page, MATT) });
    await go.click();
    await settle(page, 2500);
    await page.getByRole('combobox').first().click();
    await settle(page, 1000);
    await page.getByRole('option', { name: 'hcp-mmp-b', exact: true }).click();
    await settle(page, 1000);
    await shot(page, 'matt-settings', { highlight: page.getByText('hcp-mmp-b', { exact: true }).first() });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    // with one FreeSurfer output in the process, the wizard has chosen it already
    await shot(page, 'matt-inputs', { highlight: page.getByText(/^Source:/).first().locator('xpath=ancestor::*[contains(., "test001")][1]') });
    await s.close();

    // Step 5: the finished run, its outputs on the canvas (one NOT SAVED)
    const s2 = await openSession();
    await s2.page.goto(editorUrl(baseUrl, RUNS.atlas.test001));
    await settle(s2.page, 8000);
    await shot(s2.page, 'matt-finished', { highlight: panelEntry(s2.page, MATT.name) });
    await s2.close();
}

async function stats({ openSession, shot, clip }) {
    // The launch, as a clip, for test003: it adds the real run (once; skipped when the process has one already)
    const launched = await api(`amaretti/task?find=${findParam({ instance_id: RUNS.atlas.test003, service: 'brainlife/app-cortex-tissue-mapping-stats' })}&select=status`);
    if (!launched.tasks.length) {
        await clip('stats-launch-clip', async (p) => {
            await p.goto(editorUrl('https://connects.brainlife.io', RUNS.atlas.test003));
            await settle(p, 8000);
            const next = await chooseApp(p, STATS);
            await next.click();
            await settle(p, 2500);
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 3000);
            const chosen = (await p.locator('body').innerText()).match(/test00\d/g) || [];
            if (chosen.some((x) => x !== 'test003')) throw new Error(`inputs of other subjects: ${chosen}`);
            await p.mouse.wheel(0, 600);
            await settle(p, 1500);
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 2000);
            await p.getByRole('checkbox').first().check();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Add App' }).click();
            await settle(p, 6000);
        });
    }

    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 6: the statistics App in the process where maTT ran: its inputs come from the process
    await page.goto(editorUrl(baseUrl, RUNS.atlas.test001));
    await settle(page, 8000);
    const go = await chooseApp(page, STATS);
    await shot(page, 'stats-search', { highlight: appCard(page, STATS) });
    await go.click();
    await settle(page, 2500);
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 3000);
    await shot(page, 'stats-inputs', { fullPage: true });

    // Step 6: the tables in 2. Data, and the File Viewer
    await page.goto(`${baseUrl}/projects/${PROJECT}/data`);
    await settle(page, 7000);
    const row = await rowOf(page, PROJECT, { datatype: DT.parcStats, 'meta.subject': 'test001' });
    await shot(page, 'data-stats', { highlight: row });
    await row.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await page.getByText('File Viewer', { exact: true }).click();
    await settle(page, 8000);
    const files = page.frames().find((f) => f.url().includes('brainlife.io/view/'));
    await files.getByText(/parc-stats/).first().click();
    await settle(page, 3000);
    await files.getByText(/^\s*aparc\.csv/).first().click();
    await settle(page, 4000);
    await shot(page, 'stats-files');
    await s.close();
}

async function group({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 7: one subject's tables open in the dataset window; its id (for bl data download) ends the breadcrumb.
    // (The window's Download menu does nothing yet: brainlife/brainlife-lite#476.)
    await page.goto(`${baseUrl}/projects/${PROJECT}/data`);
    await settle(page, 7000);
    await (await rowOf(page, PROJECT, { datatype: DT.parcStats, 'meta.subject': 'test001' })).locator('td').nth(2).click();
    await settle(page, 3000);
    const id = page.url().split('/').filter(Boolean).pop();
    await shot(page, 'stats-dataset-id', { highlight: page.getByText(id, { exact: true }).first() });
    await page.keyboard.press('Escape');

    // Step 7: 4. Analysis and the New analysis dialog (the notebook is not created here)
    await page.goto(`${baseUrl}/projects/${PROJECT}/analysis`);
    await settle(page, 6000);
    const button = page.getByRole('button', { name: 'New analysis' }).first();
    await button.click();
    await settle(page, 2500);
    const dialog = page.getByRole('dialog');
    const python = dialog.getByText('Python3', { exact: true }).first();
    await python.click();
    await settle(page, 1000);
    // published notebooks below the templates list their authors: blurred
    await shot(page, 'analysis-new', { highlight: python.locator('xpath=ancestor::*[3]'), blur: [dialog.locator('.MuiChip-root')] });
    await s.close();
}

export default async function capture(tools) {
    const phases = { setup, launch, running, shortcut, results, parcellation, stats, group };
    if (!phases[tools.phase]) throw new Error(`unknown phase ${tools.phase}`);
    return phases[tools.phase](tools);
}

export { setting };
