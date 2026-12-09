// Media for content/tutorial/diffusion-preprocessing.md, captured as the tutorial account.
//   npm run capture -- diffusion-preprocessing --phase launch    (copying, staging, launching mrtrix3 preprocess)
//   npm run capture -- diffusion-preprocessing --phase results   (after preprocessing, brain mask and DTIFIT finish)
// The project "Diffusion preprocessing tutorial" holds subject test001's T1 and its two diffusion scans (AP and PA),
// copied from the Tutorial project; its process "Diffusion preprocessing" holds FSL Anat (T1), mrtrix3 preprocess,
// FSL BET on the DWI and FSL DTIFIT. The launch clip starts the real preprocessing run only when the process has none.

import { execFileSync } from 'node:child_process';
import path from 'node:path';
import * as shared from './shared.mjs';
import { settle } from './shared.mjs';
import { toWebp } from './media.mjs';

const TUTORIAL_PROJECT = '5e7638f6de643b02832a8246'; // public "Tutorial" project with the practice data
const PROJECT_TITLE = 'Diffusion preprocessing tutorial';
const PROCESS_NAME = 'Diffusion preprocessing';
const PREPROC = 'mrtrix3 preprocess';
const ACQD = /^Posterior -> Anterior/; // the main scan (tagged PA) was acquired posterior to anterior

// test001's rows in a Data table: the T1 and the two diffusion scans (tagged PA and AP). Their source is the scanner
// test they came from (only test001's scans have it; the subject's name shows on its first row only).
const testRows = (page) => page.getByRole('row').filter({ hasText: 'Siemens Patch Testing' });
const subjectRows = (page) => testRows(page).filter({ hasText: /anat\/t1w|dwi/ });

const findProject = (page, baseUrl) => shared.findProject(page, baseUrl, PROJECT_TITLE);
const findProcess = (baseUrl, projectId) => shared.findProcess(baseUrl, projectId, PROCESS_NAME);

// The wizard's search result card for an App, by the start of its name.
const appCard = (page, name) => page.getByRole('button').filter({ hasText: new RegExp(`^${name.replace(/[()]/g, '\\$&')}`, 'i') }).first();

// A setting's dropdown in the wizard (enum settings), found by the setting's name.
const settingSelect = (page, name) =>
    page.getByText(new RegExp(`^${name}\\s*\\*?$`)).first().locator('xpath=ancestor::*[.//*[@role="combobox"]][1]').getByRole('combobox');

// The n-th "select one dataset..." box on the inputs page, set to the visible option matching `match`.
async function pickInput(page, n, match) {
    await page.getByPlaceholder(/select one dataset/).nth(n).click();
    await settle(page, 1200);
    await page.getByRole('option').filter({ hasText: match }).locator('visible=true').first().click();
    await settle(page, 1000);
}

// Opens the wizard on mrtrix3 preprocess and fills it in: settings (acqd), inputs, outputs. `pause` paces a clip.
export async function fillPreproc(page, { shot, pause = 0 } = {}) {
    await shared.openWizard(page, PREPROC);
    if (shot) await shot(page, 'app-search', { highlight: appCard(page, PREPROC) });
    await appCard(page, PREPROC).click();
    await settle(page, 800 + pause);
    await page.getByRole('button', { name: `Continue with ${PREPROC}` }).click();
    await settle(page, 2500 + pause);
    await settingSelect(page, 'acqd').click();
    await settle(page, 800 + pause);
    if (shot) await shot(page, 'acqd-options', { highlight: page.getByRole('option', { name: ACQD }) });
    await page.getByRole('option', { name: ACQD }).click();
    await settle(page, 800 + pause);
    if (shot) await shot(page, 'app-settings', { highlight: settingSelect(page, 'acqd').locator('xpath=ancestor::*[contains(., "acqd")][1]') });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500 + pause);
    await pickInput(page, 0, 'acpc_aligned');
    await pickInput(page, 1, /dwi\s*PA/);
    await pickInput(page, 2, /dwi\s*AP/);
    if (shot) await shot(page, 'app-inputs', { fullPage: true });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500 + pause);
    await page.getByRole('checkbox').first().check();
    await settle(page, 600 + pause);
    if (shot) {
        await shot(page, 'app-outputs', {
            highlight: page.getByText('Archive Output', { exact: true }).locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]'),
        });
    }
}

// Step 5: FSL BET on DWI in the wizard, its input set to the (future) preprocessed DWI; not launched (BET is chained
// once, by hand, in the process: see the plan).
const BET = 'FSL Brain Extraction (BET) on DWI';
async function bet({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    await page.goto(await findProcess(baseUrl, projectId));
    await settle(page, 7000);
    await shared.openWizard(page, 'BET');
    await shot(page, 'bet-search', { highlight: appCard(page, BET) });
    await appCard(page, BET).click();
    await settle(page, 800);
    await page.getByRole('button', { name: `Continue with ${BET}` }).click();
    await settle(page, 2500);
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await pickInput(page, 0, /preprocessed/);
    await shot(page, 'bet-inputs', { highlight: page.getByText(/^Source: mrtrix3 preprocess/).first().locator('xpath=ancestor::*[contains(., "test001")][1]') });
    await s.close();
}

async function launch({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    if (!projectId) throw new Error(`no project named "${PROJECT_TITLE}" in the tutorial account`);
    const processUrl = await findProcess(baseUrl, projectId);
    if (!processUrl) throw new Error(`no process named "${PROCESS_NAME}" in the project`);
    console.log(`project: ${baseUrl}/projects/${projectId}\nprocess: ${processUrl}`);

    // The run itself, recorded (only once: a process that already has mrtrix3 preprocess is left alone)
    await page.goto(processUrl);
    await settle(page, 7000);
    const hasRun = (await page.getByText(PREPROC, { exact: true }).count()) > 0;
    await s.close();
    if (!hasRun) {
        await clip('launch-preprocess-clip', async (p) => {
            await p.goto(processUrl);
            await settle(p, 7000);
            await fillPreproc(p, { pause: 400 });
            await p.getByRole('button', { name: 'Add App' }).click();
            await settle(p, 8000);
        });
    }

    // Step 1: copying test001's three scans from the Tutorial project (shown up to the destination; not submitted)
    const s2 = await openSession();
    const p2 = s2.page;
    await p2.goto(`${baseUrl}/projects/${TUTORIAL_PROJECT}/data`);
    await settle(p2, 6000);
    for (const row of await subjectRows(p2).all()) await row.getByRole('checkbox').click(); // all are test001's
    await settle(p2, 600);
    await shot(p2, 'copy-select', { highlight: p2.getByRole('button', { name: 'Copy data to project' }) });
    await p2.getByRole('button', { name: 'Copy data to project' }).click();
    await settle(p2, 1000);
    await shot(p2, 'copy-choose-project', { highlight: p2.getByText(PROJECT_TITLE, { exact: true }).first() });
    await p2.keyboard.press('Escape');
    await p2.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(p2, 6000);
    await shot(p2, 'data-table', { clip: { x: 300, y: 90, width: 1080, height: 240 } });

    // Step 3: staging the three scans into one process (shown, then cancelled: the process exists already)
    for (const row of await subjectRows(p2).all()) await row.getByRole('checkbox').click();
    await settle(p2, 600);
    await p2.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
    await settle(p2, 1500);
    const stage = p2.getByRole('dialog');
    await stage.getByText('Create a new process').click();
    await stage.getByPlaceholder('Process name').fill(PROCESS_NAME);
    await settle(p2, 1200);
    await shot(p2, 'stage-to-process', { highlight: stage.getByRole('button', { name: 'Add and open editor' }) });
    await stage.getByRole('button', { name: 'Cancel' }).click();
    await s2.close();

    // Step 4: the wizard, filled in, without launching
    const s3 = await openSession();
    await s3.page.goto(processUrl);
    await settle(s3.page, 7000);
    await fillPreproc(s3.page, { shot });
    await s3.close();

    const s4 = await openSession();
    await s4.page.goto(processUrl);
    await settle(s4.page, 8000);
    await shot(s4.page, 'process-chain'); // FSL Anat running, the two Apps after it waiting
    await s4.close();
    return projectId;
}

// --- FSLeyes, the desktop viewer brainlife.io runs for diffusion data (in the browser, through noVNC) ---
// Diffusion data has no in-browser Volume Viewer; FSLeyes runs on a brainlife.io computer and shows in a panel. It
// is driven through its window inside the noVNC canvas, by position: the layout below is FSLeyes' own at this
// window size (FSLEYES_WINDOW), so every position is relative to the canvas iframe.
export const FSLEYES_WINDOW = { width: 1600, height: 1000 };
const FSLEYES = {
    max: [696, 91], // the display range's Max box
    volume: [901, 763], // the Location panel's Volume box (shown at this window size)
    voxelX: [901, 673], // the Location panel's Voxel location boxes
    voxelY: [901, 703],
    voxelZ: [901, 733],
    views: { x: 403, y: 162, width: 817, height: 455 }, // the coronal and axial views (the sagittal shows the face)
    controls: { x: 403, y: 0, width: 839, height: 831 }, // the same with the toolbar and the Location panel
};

// A dataset's row in the project's Data table, found by size like shared.datasetRow, but with the table's own rounding
// (three significant digits: "13.1 MB", "519 MB"; shared.datasetRow always writes one decimal, which misses datasets
// of 100 MB or more, as every diffusion dataset is). `find` narrows the dataset, e.g. { datatype_tags: 'PA' }.
async function dwiRow(page, projectId, find) {
    const query = encodeURIComponent(JSON.stringify({ project: projectId, removed: false, 'meta.subject': 'test001', ...find }));
    const { datasets } = await shared.api(`warehouse/dataset?find=${query}&select=size&sort=create_date`);
    if (!datasets.length) throw new Error(`no dataset matching ${JSON.stringify(find)} in the project yet`);
    const [value, unit] = datasets[0].size >= 1e9 ? [datasets[0].size / 1e9, 'GB'] : [datasets[0].size / 1e6, 'MB'];
    const shown = String(Number(value.toPrecision(3))).replace('.', '\\.');
    // the cells' text runs together ("12/8/2026519 MB"), so the size is matched at the end of the date
    return page.getByRole('row').filter({ hasText: new RegExp(`\\d{4}${shown}\\s*${unit}`) }).first();
}

// Opens FSLeyes on a Data-table row and waits until it has drawn (it starts a session first: one to four minutes).
export async function openFsleyes(page, row) {
    await row.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await page.getByText('FSLeyes', { exact: true }).click();
    for (let i = 0; i < 60; i++) {
        await settle(page, 5000);
        const vnc = page.frames().find((f) => f.url().includes('vnc_lite'));
        if (vnc && /Connected/i.test(await vnc.locator('#status, #noVNC_status').first().innerText().catch(() => ''))) break;
    }
    await settle(page, 45000); // FSLeyes loads the image after the desktop connects
    const box = await page.locator('iframe').last().boundingBox();
    const at = ([x, y]) => [box.x + x, box.y + y];
    return {
        box,
        // Types a value into one of FSLeyes' boxes (Max, Volume) and applies it.
        async set(field, value) {
            const [x, y] = at(FSLEYES[field]);
            await page.mouse.click(x, y, { clickCount: 3 });
            await settle(page, 300);
            await page.keyboard.press('Control+a');
            await page.keyboard.type(String(value), { delay: 60 });
            await page.keyboard.press('Enter');
            await settle(page, 3000);
        },
        // Moves the cursor (and so the coronal and axial slices) to a voxel.
        async voxel([x, y, z]) {
            for (const [field, value] of [['voxelX', x], ['voxelY', y], ['voxelZ', z]]) await this.set(field, value);
        },
        views: { ...FSLEYES.views, x: box.x + FSLEYES.views.x, y: box.y + FSLEYES.views.y },
        controls: { ...FSLEYES.controls, x: box.x + FSLEYES.controls.x, y: box.y + FSLEYES.controls.y },
        // An orange ring around one of FSLeyes' boxes, for the next shot (shot() removes it).
        async ring(field, width = 112, height = 30) {
            const [x, y] = at(FSLEYES[field]);
            await page.evaluate(({ x, y, width, height }) => {
                const ring = document.createElement('div');
                ring.id = 'capture-ring';
                Object.assign(ring.style, {
                    position: 'fixed', left: `${x - width / 2}px`, top: `${y - height / 2}px`, width: `${width}px`, height: `${height}px`,
                    border: '3px solid #e57536', borderRadius: '8px', boxShadow: '0 0 0 4px rgba(229, 117, 54, 0.3)',
                    pointerEvents: 'none', zIndex: 2147483647,
                });
                document.body.appendChild(ring);
            }, { x, y, width, height });
        },
    };
}

// Display ranges: a b=0 image is several times brighter than a diffusion-weighted one.
const B0_MAX = 25000;
const DW_MAX = 6000;
const DW_VOLUME = 4; // the fifth volume: b = 1000 s/mm² (volume 0 is a b=0)

async function raw({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    // Step 2: the Visualize menu of a diffusion dataset
    await page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(page, 6000);
    await (await dwiRow(page, projectId, { datatype_tags: 'PA' })).getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await shot(page, 'visualize-menu', { highlight: page.getByText('FSLeyes', { exact: true }).locator('xpath=ancestor::*[.//img][1]') });
    await s.close();

    for (const pe of ['PA', 'AP']) {
        const v = await openSession(FSLEYES_WINDOW);
        await v.page.goto(`${baseUrl}/projects/${projectId}/data`);
        await settle(v.page, 6000);
        const fsl = await openFsleyes(v.page, await dwiRow(v.page, projectId, { datatype_tags: { $all: [pe], $nin: ['preprocessed'] } }));
        // the FSLeyes session of a dataset is kept and reopened with its last state: set the volume too
        await fsl.set('volume', 0);
        await fsl.set('volume', 0); // again: the first entry can land while FSLeyes is still drawing
        await fsl.set('max', B0_MAX);
        await shot(v.page, `raw-b0-${pe.toLowerCase()}`, { clip: fsl.views });
        if (pe === 'PA') {
            await fsl.set('volume', DW_VOLUME);
            await fsl.set('max', DW_MAX);
            await shot(v.page, 'raw-dw-pa', { clip: fsl.views });
            await fsl.ring('volume', 120, 34);
            await shot(v.page, 'fsleyes-volume', { clip: fsl.controls });
        }
        await v.close();
    }
}

const DWI = '58c33c5fe13a50849b25879b'; // the neuro/dwi datatype
const PREPROCESSED = { datatype: DWI, datatype_tags: { $all: ['preprocessed'], $nin: ['brain_extracted'] } };
// The cursor where FSLeyes opens test001's raw scans (the middle voxel). The preprocessed data keeps the raw voxel
// grid (the App moves it into the T1's space through the header, without reslicing), so the same voxel is the same
// place in the brain.
const VIEW_VOXEL = [75, 67, 45];
const MASK_AXIAL_UP = 0; // mm above the mask's centre for the Volume Viewer's axial slice (above the eyes)
// BET's mask and brain-extracted DWI have no size in the Data table: found by their datatype and source (the cells'
// text runs together, "test001maskdwi", so no word boundaries).
const maskRow = (page) => page.getByRole('row').filter({ hasText: /mask/ }).filter({ hasText: 'FSL Brain Extraction' }).first();

// Before/after figures: shots already taken (PNG in the raw folder) stacked top to bottom, each with a label.
const RAW_DIR = 'scripts/capture/.raw/diffusion-preprocessing';
export function stack(name, outDir, rows) {
    const code = `
import sys, json
from PIL import Image, ImageDraw, ImageFont
rows = json.loads(sys.argv[2])
images = [Image.open(r[0]).convert('RGB') for r in rows]
w = max(i.width for i in images)
out = Image.new('RGB', (w, sum(i.height for i in images) + 4 * (len(images) - 1)), 'white')
font = ImageFont.load_default(size=22)
y = 0
for image, (_, label) in zip(images, rows):
    out.paste(image, (0, y))
    d = ImageDraw.Draw(out)
    d.rectangle([0, y, d.textlength(label, font=font) + 24, y + 36], fill=(229, 117, 54))
    d.text((12, y + 6), label, fill='white', font=font)
    y += image.height + 4
out.save(sys.argv[1])
`;
    const png = path.join(RAW_DIR, `${name}.png`);
    execFileSync('python3', ['-c', code, png, JSON.stringify(rows.map(([shotName, label]) => [path.join(RAW_DIR, `${shotName}.png`), label]))]);
    toWebp(png, path.join(outDir, `${name}.webp`));
}

async function results({ openSession, shot, outDir }) {
    const s = await openSession();
    const { page, baseUrl } = s;
    const projectId = await findProject(page, baseUrl);
    const processUrl = await findProcess(baseUrl, projectId);
    // Step 6: the finished runs, and the preprocessing run's log
    await page.goto(processUrl);
    await settle(page, 8000);
    await shot(page, 'run-finished', { highlight: page.getByText(PREPROC, { exact: true }).last().locator('xpath=ancestor::*[3]') });
    await page.getByText(PREPROC, { exact: true }).last().click();
    await settle(page, 3000);
    await page.getByText('Logs', { exact: true }).click();
    await settle(page, 4000);
    // the log's end: the last steps (alignment to the T1, writing the outputs)
    await page.getByRole('dialog').getByText(/set -e/).first().evaluate((node) => {
        for (let el = node; el; el = el.parentElement) {
            if (el.scrollHeight > el.clientHeight + 20) {
                el.scrollTop = el.scrollHeight;
                return;
            }
        }
    });
    await settle(page, 1000);
    await shot(page, 'run-logs', { highlight: page.getByRole('dialog').getByText(/^finished$/i).locator('xpath=ancestor::*[2]') });
    await s.close();

    // The new datasets in the Data tab
    const s2 = await openSession();
    await s2.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(s2.page, 7000);
    await shot(s2.page, 'data-after-run', { highlight: await dwiRow(s2.page, projectId, PREPROCESSED) });
    await s2.close();

    // Step 7: the preprocessed DWI in FSLeyes, b=0 and b=1000
    const v = await openSession(FSLEYES_WINDOW);
    await v.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(v.page, 7000);
    const fsl = await openFsleyes(v.page, await dwiRow(v.page, projectId, PREPROCESSED));
    await fsl.set('volume', 0);
    await fsl.set('volume', 0);
    await fsl.voxel(VIEW_VOXEL);
    await fsl.set('max', B0_MAX);
    await shot(v.page, 'prep-b0', { clip: fsl.views });
    await fsl.set('volume', DW_VOLUME);
    await fsl.set('max', DW_MAX);
    await shot(v.page, 'prep-dw', { clip: fsl.views });
    await v.close();
    // Before/after from this run. Named own-*: the compare-*.webp figures are made separately (brainlife/docs-next#31)
    stack('own-susceptibility', outDir, [
        ['raw-b0-pa', 'Before: PA scan, b=0'],
        ['raw-b0-ap', 'Before: AP scan, b=0'],
        ['prep-b0', 'After: preprocessed, b=0'],
    ]);
    stack('own-noise', outDir, [
        ['raw-dw-pa', 'Before: PA scan, b=1000'],
        ['prep-dw', 'After: preprocessed, b=1000'],
    ]);

    // Step 8: the brain mask
    // (masks open in the browser's Volume Viewer, not FSLeyes)
    const m = await openSession();
    await m.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(m.page, 7000);
    await shared.openViewer(m.page, maskRow(m.page), MASK_AXIAL_UP);
    await shot(m.page, 'mask', { clip: await shared.brainPanels(m.page) });
    await m.close();

    // Step 9: the eddy QC files in the File Viewer, with the report ringed
    const q = await openSession();
    await q.page.goto(`${baseUrl}/projects/${projectId}/data`);
    await settle(q.page, 7000);
    await q.page.getByRole('row').filter({ hasText: 'eddyqc' }).first().getByRole('button', { name: 'Visualize' }).click();
    await settle(q.page, 1500);
    await q.page.getByText('File Viewer', { exact: true }).click();
    await settle(q.page, 15000);
    const files = q.page.frames().find((f) => f.url().includes('/view/'));
    await files.locator('text=quad').first().click();
    await settle(q.page, 4000);
    const pdf = files.getByText(/qc\.pdf/).first();
    const box = await pdf.boundingBox();
    await q.page.evaluate(({ x, y, width, height }) => {
        const ring = document.createElement('div');
        ring.id = 'capture-ring';
        Object.assign(ring.style, {
            position: 'fixed', left: `${x - 6}px`, top: `${y - 4}px`, width: `${width + 12}px`, height: `${height + 8}px`,
            border: '3px solid #e57536', borderRadius: '8px', pointerEvents: 'none', zIndex: 2147483647,
        });
        document.body.appendChild(ring);
    }, box); // a frame's element box is already in the page's coordinates
    await shot(q.page, 'eddyqc-files');
    await q.close();
}

export default async function capture(tools) {
    if (tools.phase === 'results') return results(tools);
    if (tools.phase === 'launch') return launch(tools);
    if (tools.phase === 'raw') return raw(tools);
    if (tools.phase === 'bet') return bet(tools);
    throw new Error(`unknown phase ${tools.phase}`);
}
