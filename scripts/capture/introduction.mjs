// Media for content/tutorial/introduction-to-brainlife.md, captured as the tutorial account.
//   npm run capture -- introduction --phase launch    (screens up to starting FSL Anat; minutes)
//   npm run capture -- introduction --phase results   (after the run finishes, 30-60 minutes later)
// The tutorial account's project "My first brainlife project" is made by the first capture and reused after.

import { readToken } from './token.mjs';

const TUTORIAL_PROJECT = '5e7638f6de643b02832a8246'; // public "Tutorial" project with the practice data
const PROJECT_TITLE = 'My first brainlife project';
const PROJECT_DESCRIPTION = 'Learning brainlife.io: one T1-weighted scan, preprocessed with FSL Anat.';
const PROCESS_NAME = 'Anatomical preprocessing';
const SETTINGS_ON = ['reorient', 'crop', 'bias']; // the corrections the tutorial explains; seg and subcortseg stay off
const OUTPUT_TAG = 'acpc_aligned'; // the tag on FSL Anat's AC-PC aligned T1
const AXIAL_UP = 5; // mm above where the viewer opens on the aligned T1: above the eyes, through the ventricles
const AXIAL_UP_ORIGINAL = 40; // the original scan opens lower, at the level of the eyes
const settle = (page, ms = 2500) => page.waitForTimeout(ms);
// Subject test001's original anat/t1w row, in the Tutorial project and in the learner's project (its source is the
// scanner test it came from; FSL Anat's outputs are T1s too, with "FSL Anat (T1)" as their source).
const t1Row = (page) => page.getByRole('row').filter({ hasText: 'anat/t1w' }).filter({ hasText: 'Siemens Patch Testing' }).first();

// The id of the tutorial account's project, read from My Projects (null if it doesn't exist yet).
async function findProject(page, baseUrl) {
    await page.goto(`${baseUrl}/projects?scope=mine`);
    await settle(page, 4000);
    const link = page.getByRole('link', { name: PROJECT_TITLE }).first();
    if (!(await link.count())) return null;
    return (await link.getAttribute('href')).split('/').filter(Boolean).pop();
}

async function launch({ openSession, shot, clip }) {
    // Step 1: sign in (signed out) and the new account's dashboard
    const out = await openSession({ signedIn: false });
    await out.page.goto('https://brainlife.io/auth/');
    await settle(out.page, 4000);
    await shot(out.page, 'signin');
    await out.close();

    const s = await openSession();
    const { page, baseUrl } = s;
    await page.goto(`${baseUrl}/dashboard`);
    await settle(page, 6000);
    await shot(page, 'dashboard');

    // Step 2: create the project (the clip makes it when it doesn't exist yet)
    let projectId = await findProject(page, baseUrl);
    await page.getByRole('button', { name: 'Project' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByLabel('Title *').fill(PROJECT_TITLE);
    await dialog.getByPlaceholder('Describe the research question and planned analyses').fill(PROJECT_DESCRIPTION);
    await settle(page, 1200); // the dialog fades in
    await shot(page, 'create-project', { highlight: dialog.getByRole('button', { name: 'Create project' }) });
    await dialog.getByRole('button', { name: 'Cancel' }).click();
    await s.close();

    if (!projectId) {
        await clip('create-project-clip', async (p) => {
            await p.goto(`${baseUrl}/projects?scope=mine`);
            await settle(p, 3000);
            await p.getByRole('button', { name: 'Project' }).click();
            await settle(p, 800);
            const d = p.getByRole('dialog');
            await d.getByLabel('Title *').pressSequentially(PROJECT_TITLE, { delay: 40 });
            await d.getByPlaceholder('Describe the research question and planned analyses').pressSequentially(PROJECT_DESCRIPTION, { delay: 15 });
            await settle(p, 600);
            await d.getByRole('button', { name: 'Create project' }).click();
            await settle(p, 4000);
        });
    }

    const s2 = await openSession();
    projectId = projectId || (await findProject(s2.page, baseUrl));
    if (!projectId) throw new Error(`no project named "${PROJECT_TITLE}" after creating it`);
    console.log(`project: ${baseUrl}/projects/${projectId}`);
    await s2.page.goto(`${baseUrl}/projects/${projectId}`);
    await settle(s2.page, 5000);
    await shot(s2.page, 'project-tabs', { highlight: s2.page.getByRole('button', { name: '1. Overview' }).locator('..') });

    // Step 3: copy the practice T1 from the Tutorial project
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 4000);
    const hasData = (await s2.page.getByText('No datasets in this project yet.').count()) === 0;
    await s2.page.getByRole('button', { name: /Project Data/ }).click();
    await settle(s2.page, 800);
    await shot(s2.page, 'data-menu', { highlight: s2.page.getByText('Copy Data From another Project') });
    await s2.page.keyboard.press('Escape');
    await s2.close();

    if (!hasData) {
        await clip('copy-dataset-clip', async (p) => {
            await p.goto(`${baseUrl}/projects/${TUTORIAL_PROJECT}/data`);
            await settle(p, 5000);
            await t1Row(p).getByRole('checkbox').click();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Copy data to project' }).click();
            await settle(p, 1000);
            await p.getByText(PROJECT_TITLE, { exact: true }).first().click();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Submit' }).click();
            await settle(p, 4000);
            await p.goto(`${baseUrl}/projects/${projectId}/data`);
            await settle(p, 5000);
        });
    }

    const s3 = await openSession();
    await s3.page.goto(`${baseUrl}/projects/${TUTORIAL_PROJECT}/data`);
    await settle(s3.page, 5000);
    await t1Row(s3.page).getByRole('checkbox').click();
    await settle(s3.page, 600);
    await s3.page.getByRole('button', { name: 'Copy data to project' }).click();
    await settle(s3.page, 1000);
    await shot(s3.page, 'copy-choose-project', {
        highlight: s3.page.getByText(PROJECT_TITLE, { exact: true }).first(), // the option is itself a button
    });
    await s3.page.keyboard.press('Escape');
    await s3.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s3.page, 5000);
    await shot(s3.page, 'data-table-after-copy');

    // Step 4: stage the T1 into a process and add FSL Anat
    await t1Row(s3.page).getByRole('checkbox').click();
    await settle(s3.page, 600);
    await shot(s3.page, 'stage-button', { highlight: s3.page.getByRole('button').filter({ hasText: /^Stage to process/ }).first() });
    await s3.page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
    await settle(s3.page, 1500);
    const stage = s3.page.getByRole('dialog');
    await stage.getByText('Create a new process').click();
    await stage.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await settle(s3.page, 1200); // the dialog fades in
    await shot(s3.page, 'stage-to-process', { highlight: stage.getByRole('button', { name: 'Add and open editor' }) });
    await stage.getByRole('button', { name: 'Cancel' }).click();
    await s3.close();

    let processUrl = await findProcess(baseUrl, projectId);
    if (!processUrl) {
        const s4 = await openSession();
        await s4.page.goto(`${baseUrl}/projects/${projectId}/data`);
        await settle(s4.page, 5000);
        await t1Row(s4.page).getByRole('checkbox').click();
        await s4.page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
        await settle(s4.page, 1500);
        const d = s4.page.getByRole('dialog');
        await d.getByText('Create a new process').click();
        await d.getByPlaceholder('Process name').fill(PROCESS_NAME);
        await d.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(s4.page, 6000);
        processUrl = s4.page.url();
        // the editor before any App is added (later captures would show the run on the canvas)
        await shot(s4.page, 'editor', { highlight: s4.page.getByRole('button', { name: 'Add App' }) });
        await s4.close();
    }
    console.log(`process: ${processUrl}`);

    const s5 = await openSession();
    const page5 = s5.page;
    await page5.goto(processUrl);
    await settle(page5, 6000);
    await openWizard(page5);
    await shot(page5, 'app-search', { highlight: appCard(page5) });
    await appCard(page5).click();
    await settle(page5, 800);
    await page5.getByRole('button', { name: 'Continue with FSL Anat (T1)' }).click();
    await settle(page5, 2500);
    for (const name of SETTINGS_ON) await setting(page5, name).check();
    await shot(page5, 'app-settings', { highlight: setting(page5, 'bias').locator('xpath=ancestor::*[contains(., "Debias")][1]') });
    await page5.getByRole('button', { name: 'Next' }).click();
    await settle(page5, 2500);
    if (!(await page5.getByText(/^Source:/).count())) {
        // re-captures: the run's own outputs are T1s too, so the original scan is no longer picked by itself
        await page5.getByPlaceholder('select one dataset...').click();
        await settle(page5, 1000);
        await page5.getByRole('option').filter({ hasText: 'test001' }).filter({ hasNotText: 'preprocessed' }).first().click();
        await settle(page5, 1000);
    }
    await shot(page5, 'app-inputs', {
        highlight: page5.getByText(/^Source:/).first().locator('xpath=ancestor::*[contains(., "test001")][1]'), // the chosen dataset
    });
    await page5.getByRole('button', { name: 'Next' }).click();
    await settle(page5, 2500);
    await page5.getByRole('checkbox').first().check();
    await shot(page5, 'app-outputs', { highlight: page5.getByText('Archive Output', { exact: true }).locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]') });
    await s5.close();

    // The clip launches the real run (only once: a process with a run already is left alone)
    const s6 = await openSession();
    await s6.page.goto(processUrl);
    await settle(s6.page, 6000);
    const hasRun = (await s6.page.getByText('FSL Anat (T1)').count()) > 0;
    await s6.close();
    if (!hasRun) {
        await clip('launch-app-clip', async (p) => {
            await p.goto(processUrl);
            await settle(p, 6000);
            await openWizard(p);
            await appCard(p).click();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Continue with FSL Anat (T1)' }).click();
            await settle(p, 2000);
            for (const name of SETTINGS_ON) {
                await setting(p, name).check();
                await settle(p, 500);
            }
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 2000);
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 1500);
            await p.getByRole('checkbox').first().check();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Add App' }).click();
            await settle(p, 7000);
        });
    }
    const s7 = await openSession();
    await s7.page.goto(processUrl);
    await settle(s7.page, 7000);
    await shot(s7.page, 'run-requested');
    await s7.close();
    return projectId;
}

async function openWizard(page) {
    await page.getByRole('button', { name: 'Add App' }).click();
    await settle(page, 2500);
    await page.getByPlaceholder('Search by name or description...').fill('FSL Anat');
    await settle(page, 3000);
}

// FSL Anat's card in the App search results (its name also shows on the canvas once it is in the process).
const appCard = (page) => page.getByRole('button', { name: /^FSL Anat \(T1\) Preprocesses/ });

// An FSL Anat setting's checkbox, found by the setting's name ("reorient", "crop", "bias", ...).
function setting(page, name) {
    return page
        .getByText(new RegExp(`^${name}\\s*\\*?$`)) // the label is the name plus a required-field asterisk
        .first()
        .locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]')
        .getByRole('checkbox');
}

// The editor URL of the tutorial project's oldest "Anatomical preprocessing" process, or null (looked up through the
// API: the process list in the interface loads too unevenly to rely on).
async function findProcess(baseUrl, projectId) {
    const { token } = readToken();
    const headers = { Authorization: `Bearer ${token}` };
    const api = 'https://brainlife.io/api';
    const projectFind = encodeURIComponent(JSON.stringify({ _id: projectId }));
    const { projects } = await (await fetch(`${api}/warehouse/project?find=${projectFind}&select=group_id`, { headers })).json();
    const project = projects[0];
    const find = encodeURIComponent(JSON.stringify({ group_id: project.group_id, name: PROCESS_NAME, status: { $ne: 'removed' } }));
    const { instances = [] } = await (await fetch(`${api}/amaretti/instance?find=${find}&sort=create_date`, { headers })).json();
    return instances.length ? `${baseUrl}/projects/${projectId}/processing/processes/${instances[0]._id}/editor` : null;
}

// The Volume Viewer's own frame (brainlife.io/ui/volumeviewer), inside the viewer panel.
async function viewerFrame(page) {
    for (let i = 0; i < 90; i++) { // it stages the data first: up to 90 s
        const frame = page.frames().find((f) => f.url().includes('/ui/volumeviewer'));
        if (frame && (await frame.locator('canvas').count()) === 3) return frame;
        await settle(page, 1000);
    }
    throw new Error('the Volume Viewer did not load');
}

// Moves the viewer's axial slice `up` millimetres above where it opened (world Z: the same direction in every
// image, unlike the voxel axes, which follow how each scan was acquired).
async function raiseAxial(frame, up) {
    const boxes = frame.locator('input');
    const labels = await boxes.evaluateAll((els) => els.map((e) => (e.previousSibling?.textContent || '').trim()));
    const z = boxes.nth(labels.indexOf('Z:'));
    await z.fill(String(Number(await z.inputValue()) + up));
    await z.press('Enter');
}

// Moves the viewer to voxel (i, j, k) through its coordinate boxes.
async function moveTo(frame, { i, j, k }) {
    const boxes = frame.locator('input');
    const labels = await boxes.evaluateAll((els) => els.map((e) => (e.previousSibling?.textContent || '').trim()));
    for (const [label, value] of [['I:', i], ['J:', j], ['K:', k]]) {
        const index = labels.indexOf(label);
        if (index < 0 || value === undefined) continue;
        await boxes.nth(index).fill(String(value));
        await boxes.nth(index).press('Enter');
    }
}

// The coronal and axial panels only: the sagittal midline view shows the face's profile.
async function brainPanels(page) {
    const iframe = await page.locator('iframe').last().boundingBox();
    return { x: iframe.x + 363, y: iframe.y, width: 726, height: 363 };
}

// The row of FSL Anat's AC-PC aligned T1 in the learner's Data table. Its tags are collapsed ("+2") there, so the row
// is found by its size, read from the API (shown as MB = 10^6 bytes, one decimal).
async function outputRow(page, projectId) {
    const { token } = readToken();
    const find = encodeURIComponent(JSON.stringify({ project: projectId, removed: false, datatype_tags: OUTPUT_TAG }));
    const { datasets } = await (
        await fetch(`https://brainlife.io/api/warehouse/dataset?find=${find}&select=size`, { headers: { Authorization: `Bearer ${token}` } })
    ).json();
    if (!datasets.length) throw new Error(`no ${OUTPUT_TAG} dataset in the project yet`);
    return page.getByRole('row').filter({ hasText: `${(datasets[0].size / 1e6).toFixed(1)} MB` }).first();
}

async function openViewer(page, row, up = AXIAL_UP) {
    await row.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await page.getByText('Volume Viewer', { exact: true }).click();
    const frame = await viewerFrame(page);
    await raiseAxial(frame, up);
    await settle(page, 2000);
    return frame;
}

async function results({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    const processUrl = await findProcess(baseUrl, projectId);
    await page.goto(processUrl);
    await settle(page, 7000);
    // Step 5: the finished run in the Process panel, then its dialog (logs, results)
    const runEntry = page.getByText('FSL Anat (T1)', { exact: true }).last();
    await runEntry.waitFor();
    await shot(page, 'run-finished', { highlight: runEntry.locator('xpath=ancestor::*[3]') }); // the App's entry: name, status, message
    await runEntry.click();
    await settle(page, 3000);
    await page.getByText('Logs', { exact: true }).click();
    await settle(page, 3000);
    await shot(page, 'run-logs', { highlight: page.getByRole('dialog').getByText(/^finished$/i).locator('xpath=ancestor::*[2]') });
    await s.close();

    // Step 6: the archived output in the Data tab, its tags, its Visualize menu and the viewer (before and after)
    const s2 = await openSession();
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 6000);
    const output = await outputRow(s2.page, projectId);
    await output.getByText('+2', { exact: true }).locator('visible=true').first().hover();
    await settle(s2.page, 1200);
    await shot(s2.page, 'data-after-run', { highlight: output });
    await output.getByRole('button', { name: 'Visualize' }).click();
    await settle(s2.page, 1500);
    await shot(s2.page, 'visualize-menu', { highlight: s2.page.getByText('Volume Viewer', { exact: true }).locator('xpath=ancestor::*[3]') });
    await s2.page.keyboard.press('Escape');
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 6000);
    await openViewer(s2.page, await outputRow(s2.page, projectId));
    await shot(s2.page, 'viewer', { clip: await brainPanels(s2.page) });
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 6000);
    await openViewer(s2.page, t1Row(s2.page), AXIAL_UP_ORIGINAL);
    await shot(s2.page, 'viewer-before', { clip: await brainPanels(s2.page) });
    await s2.close();

    await clip('viewer-clip', async (p) => {
        const started = Date.now();
        await p.goto(`${baseUrl}/projects/${projectId}/data`);
        await settle(p, 6000);
        const f = await openViewer(p, await outputRow(p, projectId), AXIAL_UP - 15);
        await settle(p, 1000);
        const shownFrom = (Date.now() - started) / 1000;
        for (let step = 0; step < 15; step++) {
            await raiseAxial(f, 2);
            await settle(p, 450);
        }
        // only the coronal and axial panels, from when the viewer is ready (no face, no loading)
        return { trimStart: shownFrom, crop: await brainPanels(p) };
    });

    // Step 7: the dataset's details and provenance
    const s3 = await openSession();
    await s3.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s3.page, 6000);
    await (await outputRow(s3.page, projectId)).locator('td').nth(2).click(); // opens the dataset
    await settle(s3.page, 3000);
    // the validator's preview includes a midline sagittal slice (the face's profile): collapsed for the shot
    await s3.page.getByText('Validation Result', { exact: true }).click();
    await settle(s3.page, 800);
    await shot(s3.page, 'dataset-details');
    await s3.page.getByText('Provenance (history)', { exact: true }).click();
    await settle(s3.page, 4000);
    // the graph names the person who first uploaded the practice scan: blurred (the learner's own name is masked)
    await shot(s3.page, 'dataset-provenance', { blur: [s3.page.locator('.react-flow__node').filter({ hasText: 'USER' })] });
    await s3.close();
}

export default async function capture(tools) {
    if (tools.phase === 'launch') return launch(tools);
    if (tools.phase === 'results') return results(tools);
    throw new Error(`unknown phase ${tools.phase}`);
}
