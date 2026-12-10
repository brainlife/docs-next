// Media for content/tutorial/cortex-tissue-mapping.md (Cortex Tissue Mapping), captured as the tutorial account.
//   npm run capture -- cortex-mapping --phase setup    (inputs copied in, staged into the process "Cortex mapping")
//   npm run capture -- cortex-mapping --phase fit      (FSL DTIFIT and Noddi Amico: wizard shots; the clips launch them)
//   npm run capture -- cortex-mapping --phase map      (Cortex Tissue Mapping: wizard shots; the clip launches it)
//   npm run capture -- cortex-mapping --phase results  (images and statistics Apps: wizard shots; the clips launch them)
//   npm run capture -- cortex-mapping --phase final    (their outputs: the pictures and the regional table)
// The brain figures (volume slices, surface-picture grids, the per-region plot) are made from the runs' files with
// scripts/capture/cortex-mapping-figures/.
// The tutorial account's project "Cortex mapping tutorial" gets test001's FreeSurfer output (from the Anatomy
// tutorial's project) and preprocessed diffusion data (from the Diffusion preprocessing tutorial's project); the
// source projects are only read.

import * as shared from './shared.mjs';
import { settle, api, openWizard } from './shared.mjs';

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

// A row of a project's Data table, for the oldest dataset matching `find` (shared.datasetRow: by the size shown).
const rowOf = (page, project, find) => shared.datasetRow(page, project, find);

// The preprocessed DWI in the Diffusion preprocessing project (mrtrix3 preprocess's output, tagged preprocessed).
const preprocessedDwi = { datatype: DT.dwi, datatype_tags: 'preprocessed', 'meta.subject': SUBJECT };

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
    // the wizard's card (the process editor behind it may show the same App's name once it has been added)
    const card = page.getByRole('dialog').last().getByText(app.name, { exact: true }).first();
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

// A text or number setting's box in the wizard, found by the setting's name ("shell", "dPar", ...).
function settingBox(page, name) {
    return page
        .getByText(new RegExp(`^${name}\\s*\\*?$`))
        .first()
        .locator('xpath=ancestor::*[.//input[not(@type="checkbox")]][1]')
        .locator('input:not([type="checkbox"])')
        .first();
}

// Whether the process already has a run of this App (the clips launch each App only once).
async function hasRun(projectId, key) {
    const { projects } = await api(`warehouse/project?find=${findParam({ _id: projectId })}&select=group_id`);
    const { tasks } = await api(
        `amaretti/task?find=${findParam({ _group_id: projects[0].group_id, name: APPS[key].name, status: { $ne: 'removed' } })}&select=_id`
    );
    return tasks.length > 0;
}

// Walks one App through the wizard: settings (`configure`), inputs (`inputs`), Archive Output ticked. With `shots`,
// takes a picture of each stage; with `launch`, selects Add App at the end.
async function wizard(page, key, { configure = async () => {}, inputs = async () => {}, shots, launch = false }) {
    const shot = shots?.shot;
    const prefix = shots?.prefix;
    const proceed = await chooseApp(page, key);
    if (shot) await shot(page, `${prefix}-select`, { highlight: proceed });
    await proceed.click();
    await settle(page, 3000);
    const highlight = await configure(page);
    if (shot) await shot(page, `${prefix}-settings`, highlight ? { highlight } : {});
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 3000);
    const inputHighlight = await inputs(page);
    if (shot) await shot(page, `${prefix}-inputs`, inputHighlight ? { highlight: inputHighlight } : {});
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await page.getByRole('checkbox').first().check();
    await settle(page, 600);
    if (shot) {
        await shot(page, `${prefix}-outputs`, {
            highlight: page.getByText('Archive Output', { exact: true }).locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]'),
        });
    }
    if (launch) {
        await page.getByRole('button', { name: 'Add App' }).last().click();
        await settle(page, 8000);
    }
}

const dtifit = {
    configure: async (page) => settingBox(page, 'shell').locator('xpath=ancestor::*[contains(., "gradient")][1]'),
};
const noddi = {
    configure: async (page) => {
        await settingBox(page, 'dPar').fill('0.0011');
        await settle(page, 500);
        return settingBox(page, 'dPar').locator('xpath=ancestor::*[contains(., "parallel diffusivity")][1]');
    },
};

// Steps 2-3: FSL DTIFIT and Noddi Amico. Wizard pictures first (closed without adding), then a clip that adds each
// App for real (once).
async function fit({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    const url = await processUrl(baseUrl, projectId);
    for (const [key, steps] of [['dtifit', dtifit], ['noddi', noddi]]) {
        await page.goto(url);
        await settle(page, 9000);
        await wizard(page, key, { ...steps, shots: { shot, prefix: key } });
    }
    await s.close();
    for (const [key, steps] of [['dtifit', dtifit], ['noddi', noddi]]) {
        if (await hasRun(projectId, key)) continue;
        await clip(`${key}-clip`, async (p) => {
            await p.goto(url);
            await settle(p, 9000);
            await wizard(p, key, { ...steps, launch: true });
        });
    }
}

const mapping = {
    configure: async (page) => {
        await page.getByText('ADVANCED SETTINGS').click();
        await settle(page, 1000);
        return page.getByText(/^fsurfparc/).first().locator('xpath=ancestor::*[contains(., "snr")][1]');
    },
    // the inputs are picked by themselves (the fits' outputs, even before they finish); the picture shows the
    // NODDI and tensor inputs
    inputs: async (page) => {
        const tensorSource = page.getByText('Source: FSL DTIFIT').first();
        await tensorSource.scrollIntoViewIfNeeded();
        await settle(page, 800);
        return tensorSource.locator('xpath=ancestor::*[contains(., "test001")][1]');
    },
};

// Step 4: Cortex Tissue Mapping, added while the fits still run (it waits for them), and the process canvas after.
async function map({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    const url = await processUrl(baseUrl, projectId);
    await page.goto(url);
    await settle(page, 9000);
    await wizard(page, 'map', { ...mapping, shots: { shot, prefix: 'map' } });
    await s.close();
    if (!(await hasRun(projectId, 'map'))) {
        await clip('map-clip', async (p) => {
            await p.goto(url);
            await settle(p, 9000);
            await wizard(p, 'map', { ...mapping, launch: true });
        });
    }
    const s2 = await openSession();
    await s2.page.goto(url);
    await settle(s2.page, 10000);
    await shot(s2.page, 'map-canvas');
    await s2.close();
}

// The process holding the cortexmap: the first mapping run got stuck (its inputs were on two computers that
// couldn't exchange them), so it was started again, from the archived tensor and NODDI, in "Cortex mapping (rerun)".
async function mappedProcessUrl(baseUrl, projectId) {
    return (await shared.findProcess(baseUrl, projectId, 'Cortex mapping (rerun)')) || processUrl(baseUrl, projectId);
}

const images = {
    configure: async (page) => {
        const field = page.getByText(/^surface\s*\*?$/).first().locator('xpath=ancestor::*[.//*[@role="combobox"]][1]');
        await field.getByRole('combobox').first().click();
        await settle(page, 800);
        await page.getByRole('option', { name: 'inflated - inflated' }).click();
        await settle(page, 800);
        return field;
    },
};

// Steps 5-6 on test001: the images App (inflated surface) and the statistics App, added to the process that holds
// the cortexmap; wizard pictures, then a clip that adds each for real (once).
async function results({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    const url = await mappedProcessUrl(baseUrl, projectId);
    for (const [key, steps] of [['images', images], ['stats', {}]]) {
        await page.goto(url);
        await settle(page, 9000);
        await wizard(page, key, { ...steps, shots: { shot, prefix: key } });
    }
    await s.close();
    for (const [key, steps] of [['images', images], ['stats', {}]]) {
        if (await hasRun(projectId, key)) continue;
        await clip(`${key}-clip`, async (p) => {
            await p.goto(url);
            await settle(p, 9000);
            await wizard(p, key, { ...steps, launch: true });
        });
    }
}

// The editor of the newest process in a project with a finished run of this App's code (`service`).
async function processWith(baseUrl, projectId, service) {
    const { projects } = await api(`warehouse/project?find=${findParam({ _id: projectId })}&select=group_id`);
    const { tasks } = await api(
        `amaretti/task?find=${findParam({ _group_id: projects[0].group_id, service, status: 'finished' })}&select=instance_id&sort=-create_date`
    );
    if (!tasks.length) throw new Error(`no finished run of ${service} in ${projectId} yet`);
    return `${baseUrl}/projects/${projectId}/processing/processes/${tasks[0].instance_id}/editor`;
}

// An output in the process editor's side panel, opened: its dialog with Save, Download, Visualize and Validation.
async function openOutput(page, name) {
    await page.getByText(name, { exact: true }).last().click();
    await settle(page, 3000);
    return page.getByRole('dialog').last();
}

// The File Viewer on an opened output, with one file selected (its preview, for images, opens under it). `path`
// lists what to click in turn: folders, then the file.
async function fileViewer(page, output, path) {
    await output.getByRole('button', { name: /Visualize/ }).click();
    await settle(page, 1500);
    await page.getByText('File Viewer', { exact: true }).click();
    await settle(page, 10000);
    const frame = page.frames().find((f) => f.url().includes('/view/'));
    for (const entry of path) {
        await frame.getByText(entry).first().click();
        await settle(page, 4000);
    }
    // a table opens as text under its name: wait for its header row
    if (String(path.at(-1)).includes('csv')) await frame.getByText(/subjectID/).first().waitFor({ timeout: 60000 });
    await settle(page, 1500);
}

// The images and statistics outputs, opened from their process; `prefix` names the files.
async function outputs({ openSession, shot }, projectId, prefix = '') {
    const s = await openSession();
    const { page, baseUrl } = s;
    // Step 5: the images App's output: validation errors, then its pictures
    await page.goto(await processWith(baseUrl, projectId, 'brainlife/app-cortex-mapping-images'));
    await settle(page, 9000);
    let output = await openOutput(page, 'images');
    await shot(page, `${prefix}images-output`, { highlight: output.getByRole('button', { name: /Visualize/ }) });
    await fileViewer(page, output, [/lh\.ndi\.func\.gii_+lat/]);
    await shot(page, `${prefix}images-fileviewer`);

    // Step 6: the statistics App's table for the Destrieux atlas
    await page.goto(await processWith(baseUrl, projectId, 'brainlife/app-cortex-tissue-mapping-stats'));
    await settle(page, 9000);
    output = await openOutput(page, 'parc-stats');
    await fileViewer(page, output, [/parc-stats/, /aparc\.a2009s\.csv/]);
    await shot(page, `${prefix}stats-table`);
    await s.close();
}

async function final(tools) {
    const s = await tools.openSession();
    const projectId = await findProject(s.page, s.baseUrl);
    await s.close();
    return outputs(tools, projectId, 'test001-');
}

export default async function capture(tools) {
    if (tools.phase === 'setup') return setup(tools);
    if (tools.phase === 'fit') return fit(tools);
    if (tools.phase === 'map') return map(tools);
    if (tools.phase === 'results') return results(tools);
    if (tools.phase === 'final') return final(tools);
    throw new Error(`unknown phase ${tools.phase}`);
}

