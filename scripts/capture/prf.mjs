// Media for content/tutorial/prf-mapping.md (pRF mapping), captured as the tutorial account.
//   npm run capture -- prf --phase launch    (copy, stage, the App wizard; the clip starts the run once)
//   npm run capture -- prf --phase results   (the finished run, its outputs and the PRF viewer, about 10 min later)
// Practice data: the FreeSurfer reconstruction of subject tutorial3 in the public "Brainlife User Tutorial" project.
// The measured-map figure (measured-maps.webp) is not a capture: see prf-measured-maps.py.

import { settle, findProcess, openWizard, api } from './shared.mjs';

const USER_TUTORIAL = '5ae916e7f446980028b15eb3'; // public "Brainlife User Tutorial": FreeSurfer of tutorial3
const PROJECT_ID = '6b18c06e0931a8a2422ea200'; // "pRF mapping tutorial" (tutorial account)
const PROJECT_TITLE = 'pRF mapping tutorial';
const PROCESS_NAME = 'pRF mapping';
const APP_NAME = 'pRFs / Benson14-Retinotopy - Deprecated'; // the one that runs on public compute (see the page)

const freesurferRow = (page) => page.getByRole('row').filter({ hasText: 'tutorial3' }).filter({ hasText: 'freesurfer' }).first();
const appCard = (page) => page.getByRole('button').filter({ hasText: APP_NAME }).first();
const TOP = { x: 0, y: 0, width: 1440, height: 330 }; // the Data table's top: one row is all there is
const findParam = (query) => encodeURIComponent(JSON.stringify(query));

// The editor's App wizard, searched for Benson with deprecated Apps shown.
async function bensonWizard(page) {
    await openWizard(page, 'Benson');
    await page.getByText('Show deprecated apps').click();
    await settle(page, 2500);
}

async function launch({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;

    // Step 1: the FreeSurfer row ticked in the Brainlife User Tutorial project, the destination, the result
    await page.goto(`${baseUrl}/projects/${USER_TUTORIAL}/data`);
    await settle(page, 9000);
    await freesurferRow(page).getByRole('checkbox').click();
    await settle(page, 800);
    await shot(page, 'copy-select', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });
    await page.getByRole('button', { name: 'Copy data to project' }).click();
    await settle(page, 1500);
    await shot(page, 'copy-choose-project', { highlight: page.getByText(PROJECT_TITLE, { exact: true }).first() });
    await page.keyboard.press('Escape');
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`);
    await settle(page, 7000);
    await shot(page, 'data-freesurfer', { highlight: freesurferRow(page), clip: TOP });

    // Step 2: stage it into a new process
    await freesurferRow(page).getByRole('checkbox').click();
    await settle(page, 600);
    const stageButton = page.getByRole('button').filter({ hasText: /^Stage to process/ }).first();
    await shot(page, 'stage-button', { highlight: stageButton, clip: TOP });
    await stageButton.click();
    await settle(page, 1500);
    const stage = page.getByRole('dialog');
    await stage.getByText('Create a new process').click();
    await stage.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await settle(page, 1200);
    await shot(page, 'stage-to-process', { highlight: stage.getByRole('button', { name: 'Add and open editor' }) });
    await stage.getByRole('button', { name: 'Cancel' }).click();
    await s.close();

    const processUrl = await findProcess(baseUrl, PROJECT_ID, PROCESS_NAME);
    if (!processUrl) throw new Error(`make the process "${PROCESS_NAME}" first (stage the FreeSurfer dataset)`);
    console.log(`process: ${processUrl}`);

    // Step 2: the wizard, one shot per stage (closed without adding)
    const s2 = await openSession();
    const p2 = s2.page;
    await p2.goto(processUrl);
    await settle(p2, 7000);
    await openWizard(p2, 'Benson');
    await shot(p2, 'app-search', { highlight: p2.getByText('Show deprecated apps').locator('xpath=ancestor::label[1]') });
    await p2.getByText('Show deprecated apps').click();
    await settle(p2, 2500);
    await shot(p2, 'app-search-deprecated', { highlight: appCard(p2) });
    await appCard(p2).click();
    await settle(p2, 800);
    await p2.getByRole('button', { name: `Continue with ${APP_NAME}` }).click();
    await settle(p2, 2500);
    await p2.getByRole('button', { name: 'Next' }).click(); // no settings
    await settle(p2, 2500);
    await shot(p2, 'app-inputs', {
        highlight: p2.getByText(/^Source:/).first().locator('xpath=ancestor::*[contains(., "tutorial3")][1]'),
    });
    await p2.getByRole('button', { name: 'Next' }).click();
    await settle(p2, 2500);
    await p2.getByRole('checkbox').first().check();
    await shot(p2, 'app-outputs', {
        highlight: p2.getByText('Archive Output', { exact: true }).locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]'),
    });
    await s2.close();

    // The clip launches the real run (only once: a process with the App in it already is left alone)
    const instance = processUrl.split('/').at(-2);
    const { tasks } = await api(`amaretti/task?find=${findParam({ instance_id: instance, name: APP_NAME })}&select=status`);
    if (!tasks.length) {
        await clip('launch-clip', async (p) => {
            await p.goto(processUrl);
            await settle(p, 6000);
            await bensonWizard(p);
            await appCard(p).click();
            await settle(p, 800);
            await p.getByRole('button', { name: `Continue with ${APP_NAME}` }).click();
            await settle(p, 2000);
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 2000);
            await p.getByRole('button', { name: 'Next' }).click();
            await settle(p, 1500);
            await p.getByRole('checkbox').first().check();
            await settle(p, 800);
            await p.getByRole('button', { name: 'Add App' }).click();
            await settle(p, 8000);
        });
    }
    const s3 = await openSession();
    await s3.page.goto(processUrl);
    await settle(s3.page, 8000);
    await shot(s3.page, 'run-requested');
    await s3.close();
}

export default async function capture(context) {
    if (context.phase === 'launch') return launch(context);
    if (context.phase === 'results') return results(context);
    throw new Error(`unknown phase ${context.phase}`);
}

// The PRF viewer (brainlife.io/ui/prfview) on the run's neuro/prf output, opened from the Data table, and loaded.
async function openPrfViewer(page, baseUrl) {
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`);
    await settle(page, 8000);
    const row = page.getByRole('row').filter({ has: page.getByText('prf', { exact: true }) }).first();
    await row.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 2000);
    return row;
}

async function viewerFrame(page) {
    let frame;
    for (let i = 0; i < 90 && !frame; i++) {
        await settle(page, 1000);
        const f = page.frames().find((x) => x.url().includes('/ui/prfview'));
        if (f && (await f.locator('select').count())) frame = f;
    }
    if (!frame) throw new Error('the PRF viewer did not open');
    for (let i = 0; i < 120; i++) {
        // it downloads six surfaces and the maps first
        if (!(await frame.getByText(/Loading/).count())) break;
        await settle(page, 1000);
    }
    await settle(page, 3000);
    return frame;
}

// The viewer's controls (dat.GUI rows, by name), and the settings used for every picture on the page.
const control = (frame, name) => frame.locator('li.cr').filter({ has: frame.getByText(name, { exact: true }) }).first();
async function setNumber(page, frame, name, value) {
    const input = control(frame, name).locator('input[type=text]');
    await input.fill(String(value));
    await input.press('Enter');
    await settle(page, 1500);
}
async function overlay(page, frame, name) {
    await frame.locator('select').nth(0).selectOption(name);
    await settle(page, 4000);
}
async function tutorialSettings(page, frame) {
    await control(frame, 'autoRotate').locator('input[type=checkbox]').uncheck();
    await frame.locator('select').nth(1).selectOption('surface'); // overlay_type: the maps as computed on the surface
    await settle(page, 3000);
    await control(frame, 'symmetric_pang').locator('input[type=checkbox]').uncheck(); // one colour code for both hemispheres
    await settle(page, 3000);
    await setNumber(page, frame, 'inflate', 1);
    await setNumber(page, frame, 'split', 30);
    await setNumber(page, frame, 'open', 0.8);
}

// Camera views, set on the viewer's own three.js scene (the viewer's Vue instance holds it). World axes: x right,
// y up, z toward the back of the head. `back`: from behind and below, both hemispheres (what a learner gets by
// dragging). `medial`: the inside face of the left hemisphere, with the right one hidden.
async function cameraView(frame, name) {
    await frame.evaluate((which) => {
        const vm = [...document.querySelectorAll('*')].find((e) => e.__vue__).__vue__;
        const { camera, controls } = vm.t;
        camera.up.set(0, 1, 0);
        vm.update_position(); // split and open, as set in the controls
        if (which === 'back') {
            vm.mesh.lh.visible = true;
            vm.mesh.rh.visible = true;
            camera.position.set(0, -260, 320);
            controls.target.set(0, -10, 70);
        } else {
            vm.mesh.lh.visible = true;
            vm.mesh.rh.visible = false;
            vm.mesh.lh.position.x = -20; // the viewer's opening split and open, so the inside face looks at us
            vm.mesh.lh.rotation.z = -Math.PI / 8;
            camera.position.set(260, -10, 140);
            controls.target.set(-20, -10, 50);
        }
        controls.update();
    }, name);
}

async function results({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const processUrl = await findProcess(baseUrl, PROJECT_ID, PROCESS_NAME);

    // Step 3: the finished run and its outputs
    await page.goto(processUrl);
    await settle(page, 8000);
    await shot(page, 'run-finished', { highlight: page.getByText(/^Successfully completed/).first() });
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`);
    await settle(page, 8000);
    await shot(page, 'data-outputs', { clip: { x: 0, y: 0, width: 1440, height: 360 } });

    // Step 4: the Visualize menu and the viewer as it opens
    await openPrfViewer(page, baseUrl);
    await shot(page, 'visualize-menu', { highlight: page.getByText('PRF', { exact: true }).first().locator('xpath=ancestor::*[3]') });
    await page.getByText('PRF', { exact: true }).first().click();
    const frame = await viewerFrame(page);
    await shot(page, 'viewer-opened');

    // Step 4: the settings, then the maps
    await tutorialSettings(page, frame);
    await cameraView(frame, 'back');
    await settle(page, 1500);
    await shot(page, 'viewer-settings', { highlight: frame.locator('.dg.main') });
    await frame.getByText('Close Controls').click();
    await settle(page, 800);
    const canvas = await frame.locator('canvas').first().boundingBox();
    const view = async (name, map, camera) => {
        await overlay(page, frame, map);
        await cameraView(frame, camera);
        await settle(page, 1500);
        await shot(page, name, { clip: canvas });
    };
    await view('angle-back', 'r2*polar_angle', 'back');
    await view('angle-medial', 'r2*polar_angle', 'medial');
    await view('eccen-medial', 'r2*eccentricity', 'medial');
    await view('size-medial', 'r2*rf_width', 'medial');
    await view('varea-medial', 'r2*varea', 'medial');
    await view('varea-back', 'r2*varea', 'back');
    await view('mask-back', 'r2', 'back');
    await s.close();

    // A clip: the maps one after the other, from behind
    await clip('maps-clip', async (p, session) => {
        const t0 = Date.now(); // the recording starts with the page
        await openPrfViewer(p, session.baseUrl);
        await p.getByText('PRF', { exact: true }).first().click();
        const f = await viewerFrame(p);
        await tutorialSettings(p, f);
        await cameraView(f, 'back');
        await f.getByText('Close Controls').click();
        await settle(p, 1500);
        const start = Date.now();
        for (const map of ['r2*polar_angle', 'r2*eccentricity', 'r2*rf_width', 'r2*varea']) {
            await overlay(p, f, map);
            await settle(p, 1500);
        }
        const box = await f.locator('canvas').first().boundingBox();
        return { trimStart: Math.max(0, (start - t0) / 1000 - 1), crop: box };
    });
}
