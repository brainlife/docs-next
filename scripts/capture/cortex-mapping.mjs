// Media for content/tutorial/cortex-tissue-mapping.md (Cortex Tissue Mapping), captured as the tutorial account.
//   npm run capture -- cortex-mapping --phase setup    (inputs copied in, staged into the process "Cortex mapping")
//   npm run capture -- cortex-mapping --phase fit      (FSL DTIFIT and Noddi Amico: wizard shots; the clips launch them)
//   npm run capture -- cortex-mapping --phase map      (Cortex Tissue Mapping: wizard shots; the clip launches it)
//   npm run capture -- cortex-mapping --phase results  (after the fits and the mapping: maps in the viewer; images and
//                                                       statistics Apps launched)
//   npm run capture -- cortex-mapping --phase final    (surface images in Image Tile, the regional table)
// The tutorial account's project "Cortex mapping tutorial" gets test001's FreeSurfer output (from the Anatomy
// tutorial's project) and preprocessed diffusion data (from the Diffusion preprocessing tutorial's project); the
// source projects are only read.

import * as shared from './shared.mjs';
import { settle, setting, api, openWizard } from './shared.mjs';

const PROJECT_TITLE = 'Cortex mapping tutorial';
const ANATOMY_PROJECT = '6b1866260931a8a242272edf'; // "My first brainlife project": FreeSurfer of test001
const DIFFUSION_PROJECT = '6b18827f0931a8a2422abde0'; // "Diffusion preprocessing tutorial": preprocessed DWI
const PROCESS_NAME = 'Cortex mapping';
const SUBJECT = 'test001';
const DT = {
    freesurfer: '58cb22c8e13a50849b25882e',
    dwi: '58c33c5fe13a50849b25879b',
    tensor: '5a79df48d071a1753f1d661b',
    cortexmap: '5c58aa5ef9109beac4b52f61',
};
const APPS = {
    dtifit: { name: 'FSL DTIFIT', search: 'DTIFIT' },
    noddi: { name: 'Noddi Amico', search: 'NODDI' },
    map: { name: 'Cortex Tissue Mapping (Native Space)', search: 'Cortex Tissue Mapping' },
    images: { name: 'Generate images of data mapped to cortical surface', search: 'Generate images of data mapped' },
    stats: {
        name: 'Compute summary statistics of diffusion measures mapped to cortical surface - Freesurfer computations',
        search: 'summary statistics of diffusion measures mapped',
    },
};

const findParam = (query) => encodeURIComponent(JSON.stringify(query));
const findProject = (page, baseUrl) => shared.findProject(page, baseUrl, PROJECT_TITLE);
const datasets = async (project, find = {}) =>
    (await api(`warehouse/dataset?find=${findParam({ project, removed: false, ...find })}&select=size%20datatype%20datatype_tags%20prov.task.name&sort=create_date`)).datasets;

// A row of a Data table, by the dataset's size (shared.datasetRow) in a project other than the learner's.
async function rowOf(page, project, find) {
    return shared.datasetRow(page, project, find);
}

// The preprocessed DWI in the Diffusion preprocessing project: a dwi without the raw scans' PA/AP tags.
const preprocessedDwi = { datatype: DT.dwi, datatype_tags: { $nin: ['PA', 'AP'] }, 'meta.subject': SUBJECT };

// Ticks a Data-table row and copies it into the learner's project.
async function copyRow(page, row) {
    await row.getByRole('checkbox').click();
    await settle(page, 600);
    await page.getByRole('button', { name: 'Copy data to project' }).click();
    await settle(page, 1200);
    await page.getByText(PROJECT_TITLE, { exact: true }).first().click();
    await settle(page, 800);
    await page.getByRole('button', { name: 'Submit' }).click();
    await settle(page, 5000);
}

// The App wizard opened from the process editor, the App's card selected and continued to its settings.
async function chooseApp(page, key) {
    const app = APPS[key];
    await openWizard(page, app.search);
    const card = page.getByText(app.name, { exact: true }).first();
    await card.click();
    await settle(page, 800);
    return page.getByRole('button', { name: `Continue with ${app.name}` });
}

async function processUrl(baseUrl, projectId) {
    const url = await shared.findProcess(baseUrl, projectId, PROCESS_NAME);
    if (!url) throw new Error(`no process "${PROCESS_NAME}" yet: run the setup phase`);
    return url;
}

async function setup({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    if (!projectId) throw new Error(`make the project "${PROJECT_TITLE}" first (the tutorial account's My Projects)`);
    console.log(`project: ${baseUrl}/projects/${projectId}`);

    // Step 1: the FreeSurfer output ticked in the Anatomy project (copied already, through the API)
    await page.goto(`${baseUrl}/projects/${ANATOMY_PROJECT}/data`);
    await settle(page, 7000);
    const fsRow = await rowOf(page, ANATOMY_PROJECT, { datatype: DT.freesurfer, 'meta.subject': SUBJECT });
    await fsRow.getByRole('checkbox').click();
    await settle(page, 600);
    await shot(page, 'copy-freesurfer', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });
    await page.reload();

    // Step 1: the preprocessed DWI in the Diffusion preprocessing project
    await page.goto(`${baseUrl}/projects/${DIFFUSION_PROJECT}/data`);
    await settle(page, 7000);
    const dwiRow = await rowOf(page, DIFFUSION_PROJECT, preprocessedDwi);
    await dwiRow.getByRole('checkbox').click();
    await settle(page, 600);
    await shot(page, 'copy-dwi', { highlight: dwiRow });
    await s.close();

    const hasDwi = (await datasets(projectId, { datatype: DT.dwi })).length > 0;
    if (!hasDwi) {
        await clip('copy-dwi-clip', async (p) => {
            await p.goto(`${baseUrl}/projects/${DIFFUSION_PROJECT}/data`);
            await settle(p, 7000);
            await copyRow(p, await rowOf(p, DIFFUSION_PROJECT, preprocessedDwi));
            await p.goto(`${baseUrl}/projects/${projectId}/data`);
            await settle(p, 6000);
        });
    }

    const s2 = await openSession();
    const p2 = s2.page;
    await p2.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(p2, 7000);
    await shot(p2, 'data-two');

    // Step 2: both staged into a new process (made once)
    for (const cb of await p2.getByRole('row').getByRole('checkbox').all()) await cb.click();
    await settle(p2, 600);
    const stageButton = p2.getByRole('button').filter({ hasText: /^Stage to process/ }).first();
    await stageButton.click();
    await settle(p2, 1500);
    const stage = p2.getByRole('dialog');
    await stage.getByText('Create a new process').click();
    await stage.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await settle(p2, 1200);
    await shot(p2, 'stage-to-process', { highlight: stage.getByRole('button', { name: 'Add and open editor' }) });
    if (!(await shared.findProcess(baseUrl, projectId, PROCESS_NAME))) {
        await stage.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(p2, 7000);
        console.log(`process: ${p2.url()}`);
    }
    await s2.close();
}

export default async function capture(tools) {
    if (tools.phase === 'setup') return setup(tools);
    throw new Error(`unknown phase ${tools.phase}`);
}

export { chooseApp, processUrl, setting };
