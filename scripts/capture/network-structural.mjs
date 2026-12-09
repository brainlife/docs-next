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

// A dataset's Data-table row, by its size as the table shows it (10^3 units).
function sizeText(bytes) {
    // three significant digits, trailing zeros dropped (13.1 MB, 99 MB, 394 kB, 1.6 kB)
    const [value, unit] = bytes < 1e6 ? [bytes / 1e3, 'kB'] : bytes < 1e9 ? [bytes / 1e6, 'MB'] : [bytes / 1e9, 'GB'];
    return `${Number(value.toPrecision(3))} ${unit}`;
}
const rowFor = (page, dataset) => page.getByRole('row').filter({ hasText: sizeText(dataset.size) }).first();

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

export default async function capture(ctx) {
    if (ctx.phase === 'copy') return copy(ctx);
    throw new Error(`unknown phase ${ctx.phase}`);
}
