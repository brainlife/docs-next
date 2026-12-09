// Media for content/tutorial/using-clairvoy.md, captured as the tutorial account.
//   npm run capture -- clairvoy --phase launch    (screens; copies the practice dataset and starts one run if needed)
//   npm run capture -- clairvoy --phase results   (the finished run and its message, minutes later)
// Practice data: one tract-profiles dataset from the published study's public project (Bertò et al. 2024).

import * as shared from './shared.mjs';
import { settle } from './shared.mjs';

const STUDY_PROJECT = '63b2ecb0daffe2c2407ee3c5'; // public: the study's data derivatives, 73 injuries
const PRACTICE_SUBJECT = '1062 / 1'; // subject / session of the dataset learners copy
const PROJECT_TITLE = 'Cloud and Clairvoy tutorial';
const PROCESS_NAME = 'Clairvoy prediction';
const profilesRow = (page) =>
    page.getByRole('row').filter({ hasText: PRACTICE_SUBJECT }).filter({ hasText: 'tractmeasures' }).first();
const appCard = (page) => page.getByRole('button', { name: /^Clairvoy Predicts/ });

const CLAIRVOY_APP = '64d62738e4d2e9108d7ab094';
const PROJECT_ID = '6b18829d0931a8a2422abec9'; // "Cloud and Clairvoy tutorial" (tutorial account)

async function screens({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;

    // Step 1: the App's page: its one input and no outputs
    await page.goto(`${baseUrl}/apps/${CLAIRVOY_APP}`);
    await settle(page, 6000);
    // cropped above the App's About and People (maintainers' and contributors' names)
    await shot(page, 'app-page', {
        clip: { x: 0, y: 0, width: 1440, height: 365 },
        highlight: page.getByText('Tract Profiles', { exact: true }).locator('xpath=ancestor::*[.//text()[.="tractmeasures"]][1]'),
    });

    // Step 3: where the pipeline's automations appear in a project
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/processing/pipeline`);
    await settle(page, 6000);
    await shot(page, 'pipeline-tab', { highlight: page.getByText('Pipeline', { exact: true }).first() });
    await s.close();

    // Step 2: ezBIDS (public page, signed out)
    const out = await openSession({ signedIn: false });
    await out.page.goto('https://brainlife.io/ezbids/');
    await settle(out.page, 6000);
    await shot(out.page, 'ezbids', { highlight: out.page.getByText('Get started', { exact: true }).last() });
    await out.close();
}

// Step 4: copy the practice dataset, stage it, the App wizard, and the run started (once)
async function launch({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    await page.goto(`${baseUrl}/projects/${STUDY_PROJECT}/data`);
    await settle(page, 9000);
    await profilesRow(page).getByRole('checkbox').click();
    await settle(page, 800);
    await shot(page, 'study-data', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });
    await page.getByRole('button', { name: 'Copy data to project' }).click();
    await settle(page, 1500);
    await shot(page, 'copy-choose-project', { highlight: page.getByText(PROJECT_TITLE, { exact: true }).first() });
    await page.keyboard.press('Escape');

    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`);
    await settle(page, 7000);
    if (!(await profilesRow(page).count())) {
        // first capture only: the copy itself (later captures find it there)
        await page.goto(`${baseUrl}/projects/${STUDY_PROJECT}/data`);
        await settle(page, 9000);
        await profilesRow(page).getByRole('checkbox').click();
        await page.getByRole('button', { name: 'Copy data to project' }).click();
        await settle(page, 1500);
        await page.getByText(PROJECT_TITLE, { exact: true }).first().click();
        await page.getByRole('button', { name: 'Submit' }).click();
        await settle(page, 5000);
        await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`);
        await settle(page, 7000);
    }
    await profilesRow(page).getByRole('checkbox').click();
    await settle(page, 600);
    await shot(page, 'stage-button', { highlight: page.getByRole('button').filter({ hasText: /^Stage to process/ }).first() });

    let processUrl = await shared.findProcess(baseUrl, PROJECT_ID, PROCESS_NAME);
    if (!processUrl) {
        await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
        await settle(page, 1500);
        const d = page.getByRole('dialog');
        await d.getByText('Create a new process').click();
        await d.getByPlaceholder('Process name').fill(PROCESS_NAME);
        await d.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(page, 7000);
        processUrl = page.url();
    }
    await page.goto(processUrl);
    await settle(page, 7000);
    const hasRun = (await page.getByText('Clairvoy', { exact: true }).count()) > 0;
    await shared.openWizard(page, 'Clairvoy');
    await shot(page, 'app-search', { highlight: appCard(page) });
    await appCard(page).click();
    await settle(page, 800);
    await page.getByRole('button', { name: 'Continue with Clairvoy' }).click();
    await settle(page, 2500);
    await shot(page, 'app-settings', { highlight: page.getByText('App Settings', { exact: true }).locator('xpath=..') });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await shot(page, 'app-inputs', {
        highlight: page.getByText(/^Source:/).first().locator(`xpath=ancestor::*[contains(., "${PRACTICE_SUBJECT}")][1]`),
    });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await shot(page, 'app-outputs', { highlight: page.getByText('This app does not produce any outputs') });
    await s.close();

    if (!hasRun) {
        await clip('launch-clip', async (p) => {
            await p.goto(processUrl);
            await settle(p, 7000);
            await shared.openWizard(p, 'Clairvoy');
            await appCard(p).click();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Continue with Clairvoy' }).click();
            await settle(p, 1800);
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 1800);
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 1500);
            await p.getByRole('button', { name: 'Add App' }).click();
            await settle(p, 7000);
            return { trimStart: 8 };
        });
    }
    console.log(`process: ${processUrl}`);
}

// Step 5: the finished run and its Result message
async function results({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const processUrl = await shared.findProcess(baseUrl, PROJECT_ID, PROCESS_NAME);
    await page.goto(processUrl);
    await settle(page, 8000);
    const entry = page.getByText('Clairvoy', { exact: true }).last();
    await shot(page, 'run-finished', { highlight: entry.locator('xpath=ancestor::*[3]') });
    await entry.click();
    await settle(page, 4000);
    await shot(page, 'run-result', { highlight: page.getByText(/risk of developing PPCS/).first() });
    await s.close();
}

export default async function capture(ctx) {
    if (ctx.phase === 'results') return results(ctx);
    await screens(ctx);
    return launch(ctx);
}
