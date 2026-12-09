// Media for content/tutorial/networkneuroscience-functional.md, captured as the tutorial account.
//   npm run capture -- network-functional --phase matt      (stage test002's FreeSurfer, the MaTT wizard; the clip starts MaTT)
//   npm run capture -- network-functional --phase matt-done (MaTT's outputs in 2. Data)
//   npm run capture -- network-functional --phase copy      (after fMRIPrep: copy its outputs into the network project)
//   npm run capture -- network-functional --phase extract   (the time-series and graph Apps' wizards and launches)
//   npm run capture -- network-functional --phase results   (after all runs: outputs and provenance)
// The tutorial account's project "Network neuroscience tutorial" receives copies of test002's FreeSurfer and fMRIPrep
// outputs from "fMRI preprocessing tutorial".

import * as shared from './shared.mjs';
import { settle, api } from './shared.mjs';

const PROJECT_TITLE = 'Network neuroscience tutorial';
const FMRI_PROJECT_TITLE = 'fMRI preprocessing tutorial';
const PROCESS_NAME = 'Functional network';
const SUBJECT = 'test002';

const DT = {
    freesurfer: '58cb22c8e13a50849b25882e',
    parc: '5c1a7489f9109beac4a88a1f',
    func: '59b685a08e5d38b0b331ddc5',
    mask: '5a281aee2c214c9ba83ce620',
    regressors: '5c4f6a8af9109beac4b3dae0',
};
const findParam = (query) => encodeURIComponent(JSON.stringify(query));
const datasets = async (projectId, find) =>
    (
        await api(
            `warehouse/dataset?find=${findParam({ project: projectId, removed: false, 'meta.subject': SUBJECT, ...find })}&select=size%20datatype_tags%20tags&sort=create_date`
        )
    ).datasets;

// A dataset's Data-table row, by its size as the table shows it (10^3 units).
function sizeText(bytes) {
    // three significant digits, trailing zeros dropped (13.1 MB, 99 MB, 394 kB, 1.6 kB)
    const [value, unit] = bytes < 1e6 ? [bytes / 1e3, 'kB'] : bytes < 1e9 ? [bytes / 1e6, 'MB'] : [bytes / 1e9, 'GB'];
    return `${Number(value.toPrecision(3))} ${unit}`;
}
const rowFor = (page, dataset) => page.getByRole('row').filter({ hasText: sizeText(dataset.size) }).first();

// The editor's App wizard, from Add App to the chosen App's settings page. `settings` sets them (a function of the page).
async function wizardToSettings(page, search, name) {
    await page.getByRole('button', { name: 'Add App' }).click();
    await settle(page, 2500);
    await page.getByPlaceholder('Search by name or description...').fill(search);
    await settle(page, 3500);
    const card = page.getByText(name, { exact: true }).first();
    return card;
}

// Picks an option in a wizard select (MUI), by the setting's label.
async function selectSetting(page, label, value) {
    const field = page.getByText(new RegExp(`^${label}\\s*\\*?$`)).first().locator('xpath=ancestor::*[.//*[@role="combobox"]][1]');
    await field.getByRole('combobox').click();
    await settle(page, 800);
    await page.getByRole('option').filter({ hasText: value }).first().click();
    await settle(page, 800);
    return field;
}

// A text or number setting, by its label.
async function fillSetting(page, label, value) {
    const field = page.getByText(new RegExp(`^${label}\\s*\\*?$`)).first().locator('xpath=ancestor::*[.//input][1]');
    await field.locator('input').first().fill(String(value));
    await settle(page, 400);
    return field;
}

// A checkbox setting, by its label.
async function checkSetting(page, label) {
    const field = page.getByText(new RegExp(`^${label}\\s*\\*?$`)).first().locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]');
    await field.getByRole('checkbox').check();
    await settle(page, 400);
    return field;
}

// Walks the wizard for an App and either takes the screenshots (prefix) or launches it (launch: true).
async function runWizard(page, { search, name, settings, input, prefix, shot, launch = false }) {
    const card = await wizardToSettings(page, search, name);
    if (shot) await shot(page, `${prefix}-search`, { highlight: card });
    await card.click();
    await settle(page, 1000);
    await page.getByRole('button', { name: `Continue with ${name}` }).click();
    await settle(page, 3000);
    const ring = settings ? await settings(page) : null;
    if (shot) await shot(page, `${prefix}-settings`, ring ? { highlight: ring } : {});
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 3000);
    if (input && !(await page.getByText(/^Source:/).count())) {
        // several networks in the process, none chosen yet: pick the output of `input` (an App name)
        await page.getByPlaceholder('select one dataset...').first().click();
        await settle(page, 1200);
        const option = page.getByRole('option').filter({ hasText: `Source: ${input}` }).last();
        if (shot) await shot(page, `${prefix}-choose`, { highlight: option });
        await option.click();
        await settle(page, 1000);
    }
    if (input && !(await page.getByText(`Source: ${input}`).count())) throw new Error(`${name}: could not choose the output of ${input}`);
    if (shot) await shot(page, `${prefix}-inputs`);
    if (shot && prefix === 'ts') {
        // four inputs: the rest of the page
        await page.getByText(/^Source:/).last().scrollIntoViewIfNeeded();
        await settle(page, 600);
        await shot(page, `${prefix}-inputs-2`);
    }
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

// Stages test002's FreeSurfer into a new process and returns the editor URL (or the existing process's).
async function ensureProcess(page, baseUrl, projectId, fs) {
    const existing = await shared.findProcess(baseUrl, projectId, PROCESS_NAME);
    if (existing) return existing;
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    await rowFor(page, fs).getByRole('checkbox').click();
    await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
    await settle(page, 1500);
    const d = page.getByRole('dialog');
    await d.getByText('Create a new process').click();
    await d.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await d.getByRole('button', { name: 'Add and open editor' }).click();
    await settle(page, 6000);
    return page.url();
}

async function matt({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await shared.findProject(page, baseUrl, PROJECT_TITLE);
    const [fs] = await datasets(projectId, { datatype: DT.freesurfer });
    if (!fs) throw new Error(`copy ${SUBJECT}'s freesurfer into "${PROJECT_TITLE}" first`);

    // the FreeSurfer row ticked, and the Stage dialog
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    await rowFor(page, fs).getByRole('checkbox').click();
    await settle(page, 600);
    await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
    await settle(page, 1500);
    const d = page.getByRole('dialog');
    await d.getByText('Create a new process').click();
    await d.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await settle(page, 1200);
    await shot(page, 'stage-fs', { highlight: d.getByRole('button', { name: 'Add and open editor' }) });
    await d.getByRole('button', { name: 'Cancel' }).click();
    await s.close();

    const s2 = await openSession();
    const processUrl = await ensureProcess(s2.page, baseUrl, projectId, fs);
    console.log(`process: ${processUrl}`);
    await s2.page.goto(processUrl);
    await settle(s2.page, 6000);
    const hasMatt = (await s2.page.getByText('Multi-Atlas Transfer Tool').count()) > 0;
    const matt = { search: 'Multi-Atlas', name: 'Multi-Atlas Transfer Tool', settings: (p) => selectSetting(p, 'atlas', 'hcp-mmp-b') };
    await runWizard(s2.page, { ...matt, prefix: 'matt', shot });
    await s2.close();
    if (!hasMatt) {
        await clip('matt-launch-clip', async (p) => {
            await p.goto(processUrl);
            await settle(p, 6000);
            await runWizard(p, { ...matt, launch: true });
        });
    }
    const s3 = await openSession();
    await s3.page.goto(processUrl);
    await settle(s3.page, 7000);
    await shot(s3.page, 'matt-requested');
    await s3.close();
}

// After MaTT: its outputs in the project's Data table.
async function mattDone({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await shared.findProject(page, baseUrl, PROJECT_TITLE);
    const [parc] = await datasets(projectId, { datatype: DT.parc });
    if (!parc) throw new Error('no parcellation for test002 yet');
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 7000);
    await shot(page, 'data-parc', { highlight: rowFor(page, parc) });
    await s.close();
}

// fMRIPrep's three outputs this tutorial needs, in a project (the BOLD in T1 space, its mask, its confounds).
async function fmriprepOutputs(projectId) {
    const [bold] = await datasets(projectId, { datatype: DT.func, datatype_tags: 'preprocessed' });
    const [mask] = await datasets(projectId, { datatype: DT.mask, datatype_tags: 'bold' });
    const [regressors] = await datasets(projectId, { datatype: DT.regressors });
    return bold && mask && regressors ? [bold, mask, regressors] : null;
}

// Copies fMRIPrep's outputs from the fMRI preprocessing project (FreeSurfer was copied before MaTT, the same way).
async function copy({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await shared.findProject(page, baseUrl, PROJECT_TITLE);
    const fmriProject = await shared.findProject(page, baseUrl, FMRI_PROJECT_TITLE);
    const outputs = await fmriprepOutputs(fmriProject);
    if (!outputs) throw new Error(`fMRIPrep's outputs are not in "${FMRI_PROJECT_TITLE}" yet`);
    const [fs] = await datasets(fmriProject, { datatype: DT.freesurfer });
    const already = await fmriprepOutputs(projectId);

    // all four ticked (the screenshot of Step 1), not submitted
    await page.goto(`${baseUrl}/projects/${fmriProject}/data`);
    await settle(page, 7000);
    for (const d of [...outputs, fs]) {
        await rowFor(page, d).getByRole('checkbox').click();
        await settle(page, 400);
    }
    await shot(page, 'copy-select', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });
    await s.close();

    if (!already) {
        await clip('copy-clip', async (p) => {
            await p.goto(`${baseUrl}/projects/${fmriProject}/data`);
            await settle(p, 7000);
            for (const d of outputs) {
                await rowFor(p, d).getByRole('checkbox').click();
                await settle(p, 600);
            }
            await p.getByRole('button', { name: 'Copy data to project' }).click();
            await settle(p, 1200);
            await p.getByText(PROJECT_TITLE, { exact: true }).first().click();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Submit' }).click();
            await settle(p, 4000);
        });
    }
    const s2 = await openSession();
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 7000);
    await shot(s2.page, 'data-inputs');
    await s2.close();
}

// The Apps of Steps 3-7, in order. Each reads the previous one's output; the editor accepts them before that
// output exists, and each run starts when its input is ready.
const CHAIN = [
    { prefix: 'ts', search: 'Timeseries', name: 'fMRI Timeseries Extraction' },
    { prefix: 'ts2net', search: 'Time series to network', name: 'Time series to network 0.2.1' },
    {
        prefix: 'preprocess',
        search: 'Network Preprocess',
        name: 'Network Preprocess 0.2.1',
        input: 'Time series to network 0.2.1',
        settings: async (p) => {
            const transform = await selectSetting(p, 'transform', /^Positive - /);
            await checkSetting(p, 'retain-weights');
            await fillSetting(p, 'percentile', 0.1);
            return transform;
        },
    },
    { prefix: 'communities', search: 'Network Communities', name: 'Network Communities 0.3.1', input: 'Network Preprocess 0.2.1' },
    { prefix: 'measurements', search: 'Network Measurements', name: 'Network Measurements 0.2.1', input: 'Network Communities 0.3.1' },
    { prefix: 'visualization', search: 'Network Visualization', name: 'Network Visualization 0.2.1', input: 'Network Measurements 0.2.1' },
];

// Stages fMRIPrep's outputs into the Functional network process, then adds the chain (screens of each; a clip of
// the first launch).
async function extract({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await shared.findProject(page, baseUrl, PROJECT_TITLE);
    const processUrl = await shared.findProcess(baseUrl, projectId, PROCESS_NAME);
    const outputs = await fmriprepOutputs(projectId);

    // Staging into the existing process (the screenshot; the datasets are already in it)
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 7000);
    for (const d of outputs) {
        await rowFor(page, d).getByRole('checkbox').click();
        await settle(page, 400);
    }
    await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
    await settle(page, 1500);
    const d = page.getByRole('dialog');
    await d.getByText('Add to an existing process').click();
    await d.getByRole('combobox').click();
    await settle(page, 1200);
    await page.getByRole('option').filter({ hasText: PROCESS_NAME }).first().click();
    await settle(page, 1000);
    await shot(page, 'stage-existing', { highlight: d.getByRole('button', { name: 'Add and open editor' }) });
    await d.getByRole('button', { name: 'Cancel' }).click();
    await s.close();

    for (const [i, app] of CHAIN.entries()) {
        const s2 = await openSession();
        await s2.page.goto(processUrl);
        await settle(s2.page, 7000);
        const present = (await s2.page.getByText(app.name, { exact: true }).count()) > 0;
        if (!present) await runWizard(s2.page, { ...app, shot });
        await s2.close();
        if (present) continue;
        if (i === 0) {
            await clip(`${app.prefix}-launch-clip`, async (p) => {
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

export default async function capture(ctx) {
    if (ctx.phase === 'extract') return extract(ctx);
    if (ctx.phase === 'copy') return copy(ctx);
    if (ctx.phase === 'matt') return matt(ctx);
    if (ctx.phase === 'matt-done') return mattDone(ctx);
    throw new Error(`unknown phase ${ctx.phase}`);
}
