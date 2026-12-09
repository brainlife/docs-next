// Media for content/tutorial/fmri-preprocessing-tutorial.md, captured as the tutorial account.
//   npm run capture -- fmri-preprocessing --phase data      (project, copying the data, the scans' metadata)
//   npm run capture -- fmri-preprocessing --phase launch    (once FreeSurfer of test002 is in the project: fMRIPrep's wizard and the run)
//   npm run capture -- fmri-preprocessing --phase results   (after fMRIPrep finishes: the run, its report, its outputs)
// The tutorial account's project "fMRI preprocessing tutorial" holds test002's data, an aligned T1 and FreeSurfer
// (FSL Anat and FreeSurfer 7.3.2 runs) and the process "fMRI preprocessing" where fMRIPrep runs.

import * as shared from './shared.mjs';
import { settle } from './shared.mjs';

const TUTORIAL_PROJECT = '5e7638f6de643b02832a8246'; // public "Tutorial" project with the practice data
// public "brainlife tutorials: reference results" (made for the Anatomy tutorial): test002's aligned T1 and FreeSurfer
const REFERENCE_PROJECT = '6b18d40b0931a8a24230e49d';
const PROJECT_TITLE = 'fMRI preprocessing tutorial';
const PROJECT_DESCRIPTION = 'Learning brainlife.io: resting-state fMRI of one subject, preprocessed with fMRIPrep.';
const APP_NAME = 'fMRIPrep - Volume Output';
const PROCESS_NAME = 'fMRI preprocessing';

// test002's rows (the Midnight Scan Club scans, OpenNeuro ds000224): the first T1, the resting-state BOLD, the fieldmap
const MSC = 'ds000224';
const rows = {
    t1: (page) => page.getByRole('row').filter({ hasText: MSC }).filter({ hasText: 'anat/t1w' }).filter({ hasText: 'run-01' }).first(),
    bold: (page) => page.getByRole('row').filter({ hasText: MSC }).filter({ hasText: 'func/task' }).first(),
    fmap: (page) => page.getByRole('row').filter({ hasText: MSC }).filter({ hasText: 'fmap' }).first(),
};
const COPIED = ['t1', 'bold', 'fmap'];

const findProject = (page, baseUrl) => shared.findProject(page, baseUrl, PROJECT_TITLE);
const findProcess = (baseUrl, projectId) => shared.findProcess(baseUrl, projectId, PROCESS_NAME);

// The dataset dialog's Metadata/Sidecar tab, scrolled so that `line` (a JSON key) is near the top.
async function sidecar(page, row, key) {
    await row.locator('td').nth(2).click(); // opens the dataset
    await settle(page, 3000);
    await page.getByText('Metadata/Sidecar', { exact: true }).click();
    await settle(page, 2000);
    const line = page.getByRole('dialog').getByText(`"${key}"`).first();
    await line.scrollIntoViewIfNeeded();
    await settle(page, 500);
    return line;
}

async function data({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    if (!projectId) throw new Error(`no project named "${PROJECT_TITLE}": create it first`);
    console.log(`project: ${baseUrl}/projects/${projectId}`);

    // Step 1: the Create project dialog, filled in (the project itself already exists)
    await page.getByRole('button', { name: 'Project' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Title *').fill(PROJECT_TITLE);
    await dialog.getByPlaceholder('Describe the research question and planned analyses').fill(PROJECT_DESCRIPTION);
    await settle(page, 1200);
    await shot(page, 'create-project', { highlight: dialog.getByRole('button', { name: 'Create project' }) });
    await dialog.getByRole('button', { name: 'Cancel' }).click();

    // Step 1: the three test002 datasets ticked in the Tutorial project, and the destination
    await page.goto(`${baseUrl}/projects/${TUTORIAL_PROJECT}/data`);
    await settle(page, 6000);
    for (const name of COPIED) await rows[name](page).getByRole('checkbox').click();
    await settle(page, 800);
    const copyButton = page.getByRole('button', { name: 'Copy data to project' });
    await shot(page, 'copy-select', { highlight: copyButton });
    await copyButton.click();
    await settle(page, 1200);
    await shot(page, 'copy-choose-project', { highlight: page.getByText(PROJECT_TITLE, { exact: true }).first() });
    await page.keyboard.press('Escape');

    // Step 1: the copied data in the learner's project
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    await shot(page, 'data-after-copy');

    // Step 2: what the scanner recorded, in each dataset's sidecar
    await sidecar(page, rows.bold(page), 'RepetitionTime');
    await shot(page, 'bold-sidecar', { highlight: page.getByText('Metadata/Sidecar', { exact: true }) });
    await page.getByRole('dialog').getByText('Close', { exact: true }).click();
    await settle(page, 1000);
    await sidecar(page, rows.fmap(page), 'EchoTime1');
    await shot(page, 'fmap-sidecar', { highlight: page.locator('.view-line').filter({ hasText: '"EchoTime1"' }) });
    await s.close();

    // The copy, as a clip (it stops before Submit: the data is already in the project)
    await clip('copy-data-clip', async (p) => {
        await p.goto(`${baseUrl}/projects/${TUTORIAL_PROJECT}/data`);
        await settle(p, 6000);
        for (const name of COPIED) {
            await rows[name](p).getByRole('checkbox').click();
            await settle(p, 700);
        }
        await p.getByRole('button', { name: 'Copy data to project' }).click();
        await settle(p, 1200);
        await p.getByText(PROJECT_TITLE, { exact: true }).first().click();
        await settle(p, 2500);
    });
}

// fMRIPrep's card in Select App (the Surface Output and ICA-AROMA variants are listed too)
const appCard = (page) => page.getByRole('button', { name: new RegExp(`^${APP_NAME} Preprocesses`) });

async function openWizard(page) {
    await shared.openWizard(page, 'fMRIPrep');
    await appCard(page).click();
    await settle(page, 1000);
    await page.getByRole('button', { name: `Continue with ${APP_NAME}` }).click();
    await settle(page, 2500);
}

async function launch({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);

    // Step 3: the aligned T1 and FreeSurfer among the project's data
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    const preprocessed = (await page.getByRole('row').filter({ hasText: APP_NAME }).count()) > 0;
    if (!preprocessed) await shot(page, 'anat-ready', { highlight: page.getByRole('row').filter({ hasText: 'Freesurfer 7.3.2' }).filter({ hasText: 'freesurfer' }).first() });

    // Step 3, the shortcut: test002's aligned T1 and FreeSurfer ticked in the public reference project (not copied:
    // this project has its own, made by its own runs)
    await page.goto(`${baseUrl}/projects/${REFERENCE_PROJECT}/data`);
    await settle(page, 6000);
    const ref = (datatype, source) => page.getByRole('row').filter({ hasText: datatype }).filter({ hasText: source }).filter({ hasText: /20\.2 MB|354 MB/ }).first();
    await ref('anat/t1w', 'FSL Anat (T1)').getByRole('checkbox').click();
    await ref('freesurfer', 'Freesurfer 7.3.2').getByRole('checkbox').click();
    await settle(page, 800);
    await shot(page, 'shortcut-copy', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });

    // Step 4: the process, made as the learner makes it: the BOLD scan staged, then the aligned T1 and FreeSurfer added
    let processUrl = await findProcess(baseUrl, projectId);
    if (!processUrl) {
        await rows.bold(page).getByRole('checkbox').click();
        await settle(page, 600);
        await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
        await settle(page, 1500);
        const stage = page.getByRole('dialog');
        await stage.getByText('Create a new process').click();
        await stage.getByPlaceholder('Process name').fill(PROCESS_NAME);
        await stage.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(page, 7000);
        processUrl = page.url();
        await page.getByRole('button', { name: 'Add Data' }).click();
        await settle(page, 3000);
        const add = page.getByRole('dialog');
        await (await shared.datasetRow(add, projectId, { datatype_tags: 'acpc_aligned' })).getByRole('checkbox').click();
        await add.getByRole('row').filter({ hasText: 'Freesurfer 7.3.2' }).filter({ hasText: 'freesurfer' }).first().getByRole('checkbox').click();
        await settle(page, 800);
        const importButton = page.getByRole('button', { name: /^Import \d+ data objects/ });
        await shot(page, 'add-data', { highlight: importButton });
        await importButton.click();
        await settle(page, 6000);
    }
    console.log(`process: ${processUrl}`);

    // Step 4: the process with its four inputs, and the wizard
    await page.goto(processUrl);
    await settle(page, 7000);
    const hasRun = (await page.getByText(APP_NAME, { exact: true }).count()) > 0;
    if (hasRun) {
        // the rest shows the launch, which can only be captured before the run (its outputs change the data and the
        // wizard's choices); to recapture it, delete the process (its outputs stay) and run this phase again
        await s.close();
        return;
    }
    await shot(page, 'editor', { highlight: page.getByRole('button', { name: 'Add App' }) });
    await shared.openWizard(page, 'fMRIPrep');
    await shot(page, 'app-search', { highlight: appCard(page) });
    await appCard(page).click();
    await settle(page, 1000);
    await page.getByRole('button', { name: `Continue with ${APP_NAME}` }).click();
    await settle(page, 2500);
    await shot(page, 'app-settings', { highlight: page.getByText('output space of the preprocessed').locator('xpath=ancestor::*[.//*[contains(., "Input t1w space")]][1]') });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    // the fieldmap input stays empty (see the tutorial's step 4): the last inputs, with fmap's empty field marked
    const fmapField = page.getByPlaceholder('select one dataset...').last();
    await fmapField.scrollIntoViewIfNeeded();
    await settle(page, 600);
    await shot(page, 'app-inputs', { highlight: fmapField });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await page.getByRole('checkbox').first().check();
    await shot(page, 'app-outputs', { highlight: page.getByText('Archive Output', { exact: true }).locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]') });
    await s.close();

    // The launch, as a clip: it starts the real run
    await clip('launch-app-clip', async (p) => {
        await p.goto(processUrl);
        await settle(p, 6000);
        await openWizard(p);
        await p.getByRole('button', { name: 'Next' }).click();
        await settle(p, 2500);
        await p.mouse.wheel(0, 900);
        await settle(p, 1500);
        await p.getByRole('button', { name: 'Next' }).click();
        await settle(p, 1500);
        await p.getByRole('checkbox').first().check();
        await settle(p, 800);
        await p.getByRole('button', { name: 'Add App' }).click();
        await settle(p, 7000);
    });
    const s2 = await openSession();
    await s2.page.goto(processUrl);
    await settle(s2.page, 7000);
    await shot(s2.page, 'run-requested', { highlight: s2.page.getByText(APP_NAME, { exact: true }).last().locator('xpath=ancestor::*[3]') });
    await s2.close();
}

async function results({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    const processUrl = await findProcess(baseUrl, projectId);

    // Step 5: the finished run
    await page.goto(processUrl);
    await settle(page, 7000);
    await shot(page, 'run-finished', { highlight: page.getByText(APP_NAME, { exact: true }).last().locator('xpath=ancestor::*[3]') });

    // Step 5: the outputs on 2. Data, the preprocessed BOLD's row marked
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    const bold = page.getByRole('row').filter({ hasText: APP_NAME }).filter({ hasText: 'func/task' }).first();
    await shot(page, 'data-after-run', { highlight: bold });

    // Step 6: opening the report
    const report = page.getByRole('row').filter({ hasText: APP_NAME }).filter({ hasText: /html/ }).first();
    await report.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await shot(page, 'report-open', { highlight: page.getByText('HTML Viewer', { exact: true }).locator('xpath=ancestor::*[3]') });
    await page.keyboard.press('Escape');
    await s.close();
}

export default async function capture(tools) {
    if (tools.phase === 'data') return data(tools);
    if (tools.phase === 'launch') return launch(tools);
    if (tools.phase === 'results') return results(tools);
    throw new Error(`unknown phase ${tools.phase}`);
}

