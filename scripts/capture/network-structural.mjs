// Media for content/tutorial/networkneuroscience-structural.md, captured as the tutorial account.
//   npm run capture -- network-structural --phase copy      (bring the parcellation and the tractogram together)
//   npm run capture -- network-structural --phase launch    (stage them, the SCMRT wizard; the clip starts the run)
//   npm run capture -- network-structural --phase graph     (after SCMRT: the graph Apps' wizards and runs)
//   npm run capture -- network-structural --phase results   (after all runs: outputs, viewers, provenance)
// The tutorial account's project "Network neuroscience tutorial" receives copies of test001's parcellation (made by
// the Multi-Atlas Transfer Tool in "My first brainlife project") and tractogram (from "Tractography tutorial").

import * as shared from './shared.mjs';
import { settle, api } from './shared.mjs';

const PROJECT_TITLE = 'Network neuroscience tutorial';
const PARC_PROJECT_TITLE = 'My first brainlife project';
const TRACK_PROJECT_TITLE = 'Tractography tutorial';
const PROCESS_NAME = 'Structural network';
const SUBJECT = 'test001';
const PARC_TAG = 'hcp-mmp-b';

const DT = { parc: '5c1a7489f9109beac4a88a1f', track: '5907d922436ee50ffde9c549', conmat: '5d34d9f744947d8aea0e0d2f', network: '5ed0352de3f453b13b267dae', pdf: '5ed53b69da664506f88e6df9' };
const findParam = (query) => encodeURIComponent(JSON.stringify(query));
const datasets = async (projectId, find) =>
    (await api(`warehouse/dataset?find=${findParam({ project: projectId, removed: false, ...find })}&select=size%20datatype_tags%20tags%20meta&sort=create_date`)).datasets;

// A dataset's Data-table row, by its size as the table shows it.
const rowFor = (page, dataset) => page.getByRole('row').filter({ hasText: shared.sizeText(dataset.size) }).first();

const parcIn = (projectId) => datasets(projectId, { datatype: DT.parc, tags: PARC_TAG, 'meta.subject': SUBJECT });
const trackIn = (projectId) => datasets(projectId, { datatype: DT.track, 'meta.subject': SUBJECT });

// Ticks a dataset in its project's Data table, opens Copy and picks the learner's project.
async function copyFlow(page, baseUrl, fromProject, dataset) {
    await page.goto(`${baseUrl}/projects/${fromProject}/data`);
    await settle(page, 6000);
    await rowFor(page, dataset).getByRole('checkbox').click();
    await settle(page, 800);
}

async function copy({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await shared.findProject(page, baseUrl, PROJECT_TITLE);
    const parcProject = await shared.findProject(page, baseUrl, PARC_PROJECT_TITLE);
    const trackProject = await shared.findProject(page, baseUrl, TRACK_PROJECT_TITLE);
    if (!projectId) throw new Error(`make the project "${PROJECT_TITLE}" first`);
    console.log(`project: ${baseUrl}/projects/${projectId}`);

    const [parc] = await parcIn(parcProject);
    if (!parc) throw new Error(`no ${PARC_TAG} parcellation for ${SUBJECT} in "${PARC_PROJECT_TITLE}" yet`);
    const hadParc = (await parcIn(projectId)).length > 0;

    // the parcellation ticked in its own project, and the Copy dialog with the learner's project
    await copyFlow(page, baseUrl, parcProject, parc);
    await shot(page, 'copy-parc-select', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });
    await page.getByRole('button', { name: 'Copy data to project' }).click();
    await settle(page, 1500);
    await shot(page, 'copy-choose-project', { highlight: page.getByText(PROJECT_TITLE, { exact: true }).first() });
    await page.keyboard.press('Escape');
    await s.close();

    if (!hadParc) {
        await clip('copy-parc-clip', async (p) => {
            await copyFlow(p, baseUrl, parcProject, parc);
            await p.getByRole('button', { name: 'Copy data to project' }).click();
            await settle(p, 1200);
            await p.getByText(PROJECT_TITLE, { exact: true }).first().click();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Submit' }).click();
            await settle(p, 4000);
        });
    }

    // the tractogram, once the Tractography tutorial has made it
    const [track] = trackProject ? await trackIn(trackProject) : [];
    if (!track) {
        console.log(`no tractogram in "${TRACK_PROJECT_TITLE}" yet: run this phase again later`);
        return;
    }
    const s2 = await openSession();
    await copyFlow(s2.page, baseUrl, trackProject, track);
    await shot(s2.page, 'copy-track-select', { highlight: s2.page.getByRole('button', { name: 'Copy data to project' }) });
    if (!(await trackIn(projectId)).length) {
        await s2.page.getByRole('button', { name: 'Copy data to project' }).click();
        await settle(s2.page, 1200);
        await s2.page.getByText(PROJECT_TITLE, { exact: true }).first().click();
        await settle(s2.page, 800);
        await s2.page.getByRole('button', { name: 'Submit' }).click();
        await settle(s2.page, 4000);
    }
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 6000);
    await shot(s2.page, 'data-inputs');
    await s2.close();
}

const dialog = (page) => page.getByRole('dialog').last();
const escapeRe = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The tasks of a process with this App name (through the API: two runs of one App look alike on the canvas).
async function tasksNamed(processUrl, name) {
    const instance = processUrl.split('/processes/')[1].split('/')[0];
    const { tasks } = await api(`amaretti/task?find=${findParam({ instance_id: instance, name })}&select=status`);
    return tasks;
}

// Walks the App wizard and either takes the screenshots (shot, prefix) or launches the App (launch: true).
// `input` = { source, tag }: when the process holds several datasets of the input's datatype, the one made by
// `source` (an App name) whose tags include `tag`.
async function runWizard(page, { search, name, settings, input, prefix, shot, launch = false }) {
    await page.getByRole('button', { name: 'Add App' }).click();
    await settle(page, 2500);
    await page.getByPlaceholder('Search by name or description...').fill(search);
    await settle(page, 3500);
    const card = dialog(page).getByText(name, { exact: true }).first();
    if (shot) await shot(page, `${prefix}-search`, { highlight: card });
    await card.click();
    await settle(page, 1000);
    await page.getByRole('button', { name: `Continue with ${name}` }).click();
    await settle(page, 3000);
    const ring = settings ? await settings(page) : null;
    if (shot) await shot(page, `${prefix}-settings`, ring ? { highlight: ring } : {});
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 3000);
    if (input) {
        const chosen = page.getByText(/^Source:/).first();
        const ok = (await chosen.count()) && (await chosen.innerText()).includes(input.source) && !input.tag;
        if (!ok) {
            if (await chosen.count()) {
                // a dataset is preselected: clear it (its red cross) before choosing
                await chosen.locator('xpath=ancestor::*[.//button][1]').getByRole('button').last().click();
                await settle(page, 800);
            }
            await page.getByPlaceholder('select one dataset...').first().click();
            await settle(page, 1200);
            let option = page.getByRole('option').filter({ hasText: new RegExp(`Source: ${escapeRe(input.source)}`) });
            if (input.tag) option = option.filter({ hasText: input.tag });
            if (shot) await shot(page, `${prefix}-choose`, { highlight: option.last() });
            await option.last().click();
            await settle(page, 1000);
        }
        if (!(await page.getByText(`Source: ${input.source}`).count())) throw new Error(`${name}: could not choose the output of ${input.source}`);
    }
    if (shot) await shot(page, `${prefix}-inputs`);
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await page.getByRole('checkbox').first().check();
    await settle(page, 600);
    if (shot) await shot(page, `${prefix}-outputs`, { highlight: page.getByText('Archive Output', { exact: true }).locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]') });
    if (launch) {
        await page.getByRole('button', { name: 'Add App' }).click();
        await settle(page, 7000);
    }
}

const SCMRT = 'Structural Connectome MRTrix3 (SCMRT)';
// The Apps of Steps 2-7, in order; `count` is how many runs of that App the process holds once this one is added.
const CHAIN = [
    { prefix: 'app', search: 'Structural Connectome', name: SCMRT, count: 1 },
    { prefix: 'conmat2network', search: 'Conmat to network', name: 'Conmat to network 0.2.1', input: { source: SCMRT, tag: 'density' }, count: 1 },
    { prefix: 'communities', search: 'Network Communities', name: 'Network Communities 0.3.1', input: { source: 'Conmat to network 0.2.1' }, count: 1 },
    { prefix: 'measurements', search: 'Network Measurements', name: 'Network Measurements 0.2.1', input: { source: 'Network Communities 0.3.1' }, count: 1 },
    { prefix: 'visualization', search: 'Network Visualization', name: 'Network Visualization 0.2.1', input: { source: 'Network Measurements 0.2.1' }, count: 1 },
    // the workaround in Step 5's If it failed: measures straight from the Step 4 network
    { prefix: 'measurements-direct', search: 'Network Measurements', name: 'Network Measurements 0.2.1', input: { source: 'Conmat to network 0.2.1' }, count: 2 },
];

// Stages the two inputs into a new process, then adds the chain (screens of each; a clip of SCMRT's launch).
async function launch({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await shared.findProject(page, baseUrl, PROJECT_TITLE);
    const [parc] = await parcIn(projectId);
    const [track] = await trackIn(projectId);
    if (!parc || !track) throw new Error('copy the parcellation and the tractogram first (--phase copy)');
    let processUrl = await shared.findProcess(baseUrl, projectId, PROCESS_NAME);

    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 7000);
    for (const d of [track, parc]) {
        await rowFor(page, d).getByRole('checkbox').click();
        await settle(page, 400);
    }
    await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
    await settle(page, 1500);
    const d = page.getByRole('dialog');
    await d.getByText('Create a new process').click();
    await d.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await settle(page, 1200);
    await shot(page, 'stage', { highlight: d.getByRole('button', { name: 'Add and open editor' }) });
    if (processUrl) {
        await d.getByRole('button', { name: 'Cancel' }).click();
    } else {
        await d.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(page, 7000);
        processUrl = page.url();
    }
    await s.close();
    console.log(`process: ${processUrl}`);

    for (const app of CHAIN) {
        if ((await tasksNamed(processUrl, app.name)).length >= app.count) continue;
        const s2 = await openSession();
        await s2.page.goto(processUrl);
        await settle(s2.page, 7000);
        await runWizard(s2.page, { ...app, shot });
        await s2.close();
        if (app.prefix === 'app') {
            await clip('launch-clip', async (p) => {
                await p.goto(processUrl);
                await settle(p, 6000);
                await runWizard(p, { ...app, launch: true });
            });
        } else {
            const s3 = await openSession();
            await s3.page.goto(processUrl);
            await settle(s3.page, 7000);
            await runWizard(s3.page, { ...app, launch: true });
            await s3.close();
        }
    }
    const s4 = await openSession();
    await s4.page.goto(processUrl);
    await settle(s4.page, 8000);
    await shot(s4.page, 'chain-requested');
    await s4.close();
}

// After the runs: SCMRT's outputs in 2. Data, the density matrix's files, the network, and a result's provenance.
async function results({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await shared.findProject(page, baseUrl, PROJECT_TITLE);
    const one = async (find) => (await datasets(projectId, { 'meta.subject': SUBJECT, ...find }))[0];
    const density = await one({ datatype: DT.conmat, datatype_tags: 'density' });
    const network = await one({ datatype: DT.network, datatype_tags: { $all: ['density'], $nin: ['measurements'] } });
    const measured = await one({ datatype: DT.network, datatype_tags: { $all: ['density', 'measurements'] } });
    if (!density || !network || !measured) throw new Error('the runs have not archived their outputs yet');

    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 7000);
    await shot(page, 'data-conmat', { highlight: rowFor(page, density) });
    await shot(page, 'data-network', { highlight: rowFor(page, network) });

    await rowFor(page, density).getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await page.getByText('File Viewer', { exact: true }).click();
    // the viewer stages the dataset first: wait for its file list
    let files;
    for (let i = 0; i < 90 && !files; i++) {
        await settle(page, 1000);
        const f = page.frames().find((x) => x.url().includes('brainlife.io/view/'));
        if (f && (await f.getByText(/files\/dirs/).count())) files = f;
    }
    await files.locator('text=csv').first().click();
    await settle(page, 3000);
    await files.locator('text=correlation.csv').first().click();
    await settle(page, 4000);
    await shot(page, 'file-viewer');
    await s.close();

    const s2 = await openSession();
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 7000);
    await rowFor(s2.page, measured).locator('td').nth(2).click(); // opens the dataset
    await settle(s2.page, 3000);
    await s2.page.getByText('Provenance (history)', { exact: true }).click();
    await settle(s2.page, 5000);
    // the whole history is too small to read at this size: zoom on its last steps (SCMRT, Conmat to network,
    // Network Measurements), at the right of the graph
    const graph = s2.page.locator('.react-flow__pane').first();
    const box = await graph.boundingBox();
    await s2.page.mouse.move(box.x + box.width * 0.78, box.y + box.height * 0.38);
    for (let i = 0; i < 5; i++) {
        await s2.page.mouse.wheel(0, -200);
        await settle(s2.page, 400);
    }
    await settle(s2.page, 1500);
    // the person who first uploaded the practice data is named in the graph: blurred (the learner's own name is masked)
    await shot(s2.page, 'provenance', { blur: [s2.page.locator('.react-flow__node').filter({ hasText: 'USER' })] });
    await s2.close();
}

export default async function capture(ctx) {
    if (ctx.phase === 'copy') return copy(ctx);
    if (ctx.phase === 'launch') return launch(ctx);
    if (ctx.phase === 'results') return results(ctx);
    throw new Error(`unknown phase ${ctx.phase}`);
}
