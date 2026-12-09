// Media for content/tutorial/fmri-preprocessing-tutorial.md, captured as the tutorial account.
//   npm run capture -- fmri-preprocessing --phase data      (project, copying the data, the scans' metadata)
//   npm run capture -- fmri-preprocessing --phase launch    (once FreeSurfer of test002 is in the project: fMRIPrep's wizard and the run)
//   npm run capture -- fmri-preprocessing --phase results   (after fMRIPrep finishes: the run, its report, its outputs)
// The tutorial account's project "fMRI preprocessing tutorial" holds test002's data, an aligned T1 and FreeSurfer
// (FSL Anat and FreeSurfer 7.3.2 runs) and the process "fMRI preprocessing" where fMRIPrep runs.

import * as shared from './shared.mjs';
import { settle, setting } from './shared.mjs';

const TUTORIAL_PROJECT = '5e7638f6de643b02832a8246'; // public "Tutorial" project with the practice data
const PROJECT_TITLE = 'fMRI preprocessing tutorial';
const PROJECT_DESCRIPTION = 'Learning brainlife.io: resting-state fMRI of one subject, preprocessed with fMRIPrep.';
const PROCESS_NAME = 'fMRI preprocessing';
const APP_NAME = 'fMRIPrep - Volume Output';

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

export default async function capture(tools) {
    if (tools.phase === 'data') return data(tools);
    throw new Error(`unknown phase ${tools.phase}`);
}

