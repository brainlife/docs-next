// Media for content/tutorial/anat-t1-pipeline-tutorial.md (Pipeline Automation), captured as the tutorial account.
//   npm run capture -- pipeline --phase setup    (project, data, the automation wizard; the clip creates the rule)
//   npm run capture -- pipeline --phase running  (the rule at work: the pipeline graph, its runs, statuses)
//   npm run capture -- pipeline --phase results  (after the runs finish: outputs in 2. Data, provenance)
//   npm run capture -- pipeline --phase newdata  (test004 copied in later; the rule picks it up)
// The tutorial account's project "Pipeline automation tutorial" holds the T1s of test001-test003 first; test004 is
// copied in later by the newdata phase to show the rule handling new data.

import * as shared from './shared.mjs';
import { settle, setting, api } from './shared.mjs';

const TUTORIAL_PROJECT = '5e7638f6de643b02832a8246'; // public "Tutorial" project with the practice data
const PROJECT_TITLE = 'Pipeline automation tutorial';
const PROJECT_DESCRIPTION = "Learning brainlife.io automations: one rule runs FSL Anat on every subject's T1.";
const APP_NAME = 'FSL Anat (T1)';
const SETTINGS_ON = ['reorient', 'crop', 'bias']; // as in the Introduction
const FIRST_SUBJECTS = ['test001', 'test002', 'test003'];
const NEW_SUBJECT = 'test004';

const findParam = (query) => encodeURIComponent(JSON.stringify(query));
const findProject = (page, baseUrl) => shared.findProject(page, baseUrl, PROJECT_TITLE);

// A subject's T1 row in a Data table (test002 has two T1 runs in the Tutorial project: the tutorial uses run-01).
function t1Row(page, subject) {
    const rows = page.getByRole('row').filter({ hasText: 'anat/t1w' });
    if (subject === 'test002') return rows.filter({ hasText: 'run-01' }).first();
    return rows.filter({ hasText: subject }).first();
}

const rules = async (projectId) => (await api(`warehouse/rule?find=${findParam({ project: projectId, removed: false })}`)).rules;

const dialog = (page) => page.getByRole('dialog').last();

// The automation wizard, from the Pipeline tab up to the chosen App's settings.
async function openRuleWizard(page, baseUrl, projectId) {
    await page.goto(`${baseUrl}/projects/${projectId}/processing/pipeline`);
    await settle(page, 6000);
    await page.getByRole('button', { name: 'Automation', exact: true }).click();
    await settle(page, 3000);
    await dialog(page).getByRole('textbox').first().fill('FSL Anat');
    await settle(page, 3000);
}

async function setup({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    if (!projectId) throw new Error(`make the project "${PROJECT_TITLE}" first (the tutorial account's My Projects)`);
    console.log(`project: ${baseUrl}/projects/${projectId}`);

    // Step 1: a project for the study (the dialog, filled in; the project itself exists already)
    await page.getByRole('button', { name: 'Project' }).click();
    const d = page.getByRole('dialog');
    await d.getByLabel('Title *').fill(PROJECT_TITLE);
    await d.getByPlaceholder('Describe the research question and planned analyses').fill(PROJECT_DESCRIPTION);
    await settle(page, 1200);
    await shot(page, 'create-project', { highlight: d.getByRole('button', { name: 'Create project' }) });
    await d.getByRole('button', { name: 'Cancel' }).click();

    // Step 1: three subjects' T1s ticked in the Tutorial project, and the result in the learner's project
    await page.goto(`${baseUrl}/projects/${TUTORIAL_PROJECT}/data`);
    await settle(page, 6000);
    for (const subject of FIRST_SUBJECTS) {
        await t1Row(page, subject).getByRole('checkbox').click();
        await settle(page, 400);
    }
    await shot(page, 'copy-select', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    await shot(page, 'data-three');

    // Step 2: the empty Pipeline tab
    await page.goto(`${baseUrl}/projects/${projectId}/processing/pipeline`);
    await settle(page, 6000);
    const hasRule = (await rules(projectId)).length > 0;
    if (!hasRule) await shot(page, 'pipeline-empty', { highlight: page.getByRole('button', { name: 'Automation', exact: true }) });

    // Step 2: the wizard, one shot per stage (closed without saving)
    await openRuleWizard(page, baseUrl, projectId);
    await dialog(page).getByText(APP_NAME, { exact: true }).first().click();
    await settle(page, 1000);
    await shot(page, 'rule-select', { highlight: dialog(page).getByRole('button', { name: `Continue with ${APP_NAME}` }) });
    await dialog(page).getByRole('button', { name: `Continue with ${APP_NAME}` }).click();
    await settle(page, 3000);
    for (const name of SETTINGS_ON) await setting(page, name).check();
    await settle(page, 500);
    await shot(page, 'rule-settings', { highlight: setting(page, 'bias').locator('xpath=ancestor::*[contains(., "Debias")][1]') });
    await dialog(page).getByRole('button', { name: 'Next' }).click();
    await settle(page, 4000);
    await shot(page, 'rule-inputs', { highlight: dialog(page).getByText(/matching datasets?$/) });
    await dialog(page).getByRole('button', { name: 'Next' }).click();
    await settle(page, 3000);
    await shot(page, 'rule-outputs', {
        highlight: dialog(page).getByText('Archive this output', { exact: true }).first().locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]'),
    });
    await s.close();

    // The clip makes the rule for real (only once)
    if (!hasRule) {
        await clip('create-rule-clip', async (p) => {
            await openRuleWizard(p, baseUrl, projectId);
            await dialog(p).getByText(APP_NAME, { exact: true }).first().click();
            await settle(p, 800);
            await dialog(p).getByRole('button', { name: `Continue with ${APP_NAME}` }).click();
            await settle(p, 2000);
            for (const name of SETTINGS_ON) {
                await setting(p, name).check();
                await settle(p, 500);
            }
            await dialog(p).getByRole('button', { name: 'Next' }).click();
            await settle(p, 3000);
            await dialog(p).getByRole('button', { name: 'Next' }).click();
            await settle(p, 2500);
            await dialog(p).getByRole('button', { name: 'Complete' }).click();
            await settle(p, 6000);
        });
    }
}

// The automation's window, from its entry in the Automations list on the right of the Pipeline tab.
async function openRule(page, baseUrl, projectId) {
    await page.goto(`${baseUrl}/projects/${projectId}/processing/pipeline`);
    await settle(page, 7000);
    await page.getByRole('button', { name: new RegExp(`^${APP_NAME.replace(/[()]/g, '\\$&')}\\s+Not grouped`) }).click();
    await settle(page, 3000);
}

const ruleSwitch = (page) => dialog(page).getByRole('switch').first().locator('xpath=ancestor::label[1]');

// Step 3: switching the automation on (the first time this runs, it starts the runs for real)
async function activate({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    await openRule(page, baseUrl, projectId);
    await shot(page, 'rule-inactive', { highlight: dialog(page).getByText('All automations') });
    await dialog(page).getByText('All automations').click();
    await settle(page, 2500);
    const [rule] = await rules(projectId);
    if (!rule.active) {
        await shot(page, 'rule-switch', { highlight: ruleSwitch(page) });
        await dialog(page).getByRole('switch').first().click(); // a spinner takes its place while it saves
        await settle(page, 4000);
    }
    await shot(page, 'rule-active', { highlight: ruleSwitch(page) });
    await s.close();
}

// The process the automation made for one subject (named after the subject), through the API.
async function subjectProcess(baseUrl, projectId, subject) {
    const { projects } = await api(`warehouse/project?find=${findParam({ _id: projectId })}&select=group_id`);
    const { instances = [] } = await api(
        `amaretti/instance?find=${findParam({ group_id: projects[0].group_id, 'config.rule_subject': subject })}&sort=create_date`
    );
    if (!instances.length) throw new Error(`no process for ${subject} yet`);
    return `${baseUrl}/projects/${projectId}/processing/processes/${instances[0]._id}/editor`;
}

// The automation's tab (Waiting for data, Requires attention, Processing in progress, Complete) whose name starts so.
const summaryTab = (page, start) => dialog(page).getByRole('tab', { name: new RegExp(`^${start}`) });

// Steps 3-4: the rule at work. `prefix` names the files, so the same screens can be taken again later (newdata).
// `short` takes only the automation's tab and the Processes list (what step 6 shows).
async function progress({ openSession, shot }, { prefix = '', tab = 'Processing in progress', subject = 'test001', short = false } = {}) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    await openRule(page, baseUrl, projectId);
    await summaryTab(page, tab).click();
    await settle(page, 3000);
    await shot(page, `${prefix}rule-${tab === 'Complete' ? 'complete' : 'progress'}`, { highlight: summaryTab(page, tab) });

    if (!short) {
        await page.goto(`${baseUrl}/projects/${projectId}/processing`);
        await settle(page, 7000);
        await shot(page, `${prefix}processing-summary`, { highlight: page.getByText(/^Active automations/).locator('xpath=ancestor::*[contains(., "Needs action")][1]') });
    }

    await page.goto(`${baseUrl}/projects/${projectId}/processing/processes`);
    await settle(page, 7000);
    await shot(page, `${prefix}processes-list`, { highlight: page.getByRole('row').filter({ hasText: subject }).first() });

    if (!short) {
        await page.goto(await subjectProcess(baseUrl, projectId, subject));
        await settle(page, 8000);
        const runEntry = page.getByText(APP_NAME, { exact: true }).last();
        await shot(page, `${prefix}process-run`, { highlight: runEntry.locator('xpath=ancestor::*[3]') });
    }
    await s.close();
}

// Step 5: every subject done; the outputs in 2. Data and one output's provenance
async function results({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    await openRule(page, baseUrl, projectId);
    await summaryTab(page, 'Complete').click();
    await settle(page, 3000);
    await shot(page, 'rule-complete', { highlight: summaryTab(page, 'Complete') });

    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    const output = await shared.datasetRow(page, projectId, { datatype_tags: 'acpc_aligned', 'meta.subject': 'test002' });
    await shot(page, 'data-outputs', { highlight: output });
    await output.locator('td').nth(2).click(); // opens the dataset
    await settle(page, 3000);
    // the validator's preview includes a midline sagittal slice (the face's profile): collapsed
    await page.getByText('Validation Result', { exact: true }).click();
    await settle(page, 800);
    await page.getByText('Provenance (history)', { exact: true }).click();
    await settle(page, 4000);
    // the graph names the person who first uploaded the practice scan: blurred (the learner's own name is masked)
    await shot(page, 'output-provenance', { blur: [page.locator('.react-flow__node').filter({ hasText: 'USER' })] });
    await s.close();
}

// Step 6: test004's T1 copied in (once), then the automation's own run for it
async function newdata(tools) {
    const { openSession, shot } = tools;
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    const has004 = async () =>
        (await api(`warehouse/dataset?find=${findParam({ project: projectId, removed: false, 'meta.subject': NEW_SUBJECT })}&select=_id`)).datasets.length > 0;
    if (!(await has004())) {
        // copied data keeps its source's update date, which the automation doesn't notice (2026-12-08): after the
        // copy, the automation is switched off and on (step 6 tells the learner to do the same)
        await page.goto(`${baseUrl}/projects/${TUTORIAL_PROJECT}/data`);
        await settle(page, 6000);
        await t1Row(page, NEW_SUBJECT).getByRole('checkbox').click();
        await settle(page, 600);
        await page.getByRole('button', { name: 'Copy data to project' }).click();
        await settle(page, 1000);
        await page.getByText(PROJECT_TITLE, { exact: true }).first().click();
        await settle(page, 800);
        await page.getByRole('button', { name: 'Submit' }).click();
        await settle(page, 5000);
        if (!(await has004())) throw new Error(`${NEW_SUBJECT} was not copied`);
        await openRule(page, baseUrl, projectId);
        await dialog(page).getByText('All automations').click();
        await settle(page, 2500);
        for (let i = 0; i < 2; i++) {
            await dialog(page).getByRole('switch').first().click(); // off, then on
            await settle(page, 5000);
        }
    }
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    await shot(page, 'data-new', { highlight: t1Row(page, NEW_SUBJECT) });
    await s.close();
    // the automation checks the project every few minutes: wait for its process for test004
    for (let i = 0; i < 30; i++) {
        try {
            await subjectProcess(baseUrl, projectId, NEW_SUBJECT);
            break;
        } catch {
            await new Promise((r) => setTimeout(r, 20000));
        }
    }
    await progress(tools, { prefix: 'newdata-', subject: NEW_SUBJECT, short: true });
}

export default async function capture(tools) {
    if (tools.phase === 'results') return results(tools);
    if (tools.phase === 'newdata') return newdata(tools);
    if (tools.phase === 'running') return progress(tools);
    if (tools.phase === 'setup') return setup(tools);
    if (tools.phase === 'activate') return activate(tools);
    throw new Error(`unknown phase ${tools.phase}`);
}
