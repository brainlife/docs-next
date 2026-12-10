// Media for content/tutorial/diffusion-tractography.md, captured as the tutorial account.
//   npm run capture -- tractography --phase copy      (step 1: copying the inputs from earlier tutorials' projects)
//   npm run capture -- tractography --phase launch    (steps 2-6: each App's wizard, once its inputs exist)
//   npm run capture -- tractography --phase examples  (expected outputs from public projects, until our run finishes:
//                                                      copied into the project, captured, removed again)
//   npm run capture -- tractography --phase results   (finished runs, tracts in WMC NiiVue, profiles, statistics)
// One subject (test001). Inputs come from the account's earlier tutorial projects; nothing is changed there.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import * as shared from './shared.mjs';
import { settle } from './shared.mjs';
import { readToken } from './token.mjs';
import { toWebp } from './media.mjs';

const PROJECT_ID = '6b18c01b0931a8a2422e9fc6'; // "Tractography tutorial" (tutorial account)
const PROJECT_TITLE = 'Tractography tutorial';
const ANAT_PROJECT = '6b1866260931a8a242272edf'; // "My first brainlife project": AC-PC T1 and FreeSurfer
const DWI_PROJECT = '6b18827f0931a8a2422abde0'; // "Diffusion preprocessing tutorial": preprocessed DWI
const PROCESS_NAME = 'Tractography';

const ACT = '5e9dced9f1745d6994f692c0';
const WMA = '5cc73ef44ed9df00317f6288';
const OUTLIERS = '5cc9eca04b5e4502275edba6';
const PROFILES = '5ed02b780a8ed88a57482c92';
const QC = '5cc9c6b44b5e4502275edb4b';
export const APPS = { ACT, WMA, OUTLIERS, PROFILES, QC };

const SUBJECT = { 'meta.subject': 'test001' };

// A size as the Data table shows it: three significant digits, in kB, MB or GB of 1000 (shared.datasetRow assumes
// one decimal in MB, which only holds between 1 and 100 MB).
export function shownSize(bytes) {
    const [value, unit] = bytes >= 1e9 ? [bytes / 1e9, 'GB'] : bytes >= 1e6 ? [bytes / 1e6, 'MB'] : [bytes / 1e3, 'kB'];
    return `${Number(value.toPrecision(3))} ${unit}`;
}

// A dataset's row in a project's Data table, found by its size (see shared.datasetRow).
async function datasetRow(page, projectId, find, sort = 'create_date') {
    const query = encodeURIComponent(JSON.stringify({ project: projectId, removed: false, ...SUBJECT, ...find }));
    const { datasets } = await shared.api(`warehouse/dataset?find=${query}&select=size&sort=${sort}`);
    if (!datasets.length) throw new Error(`no dataset matching ${JSON.stringify(find)} in ${projectId} yet`);
    return page.getByRole('row').filter({ hasText: shownSize(datasets[0].size) }).first();
}

// Tick a dataset's row in a project's Data table.
async function tick(page, projectId, find) {
    const row = await datasetRow(page, projectId, find);
    await row.getByRole('checkbox').click();
    await settle(page, 500);
    return row;
}

// Step 1: copying from the learner's earlier projects into this one (the dialog is closed, not submitted: the
// datasets were copied once already)
async function copy({ openSession, shot }) {
    const s = await openSession();
    const { page, baseUrl } = s;

    await page.goto(`${baseUrl}/projects/${ANAT_PROJECT}/data`);
    await settle(page, 8000);
    await tick(page, ANAT_PROJECT, { datatype_tags: 'acpc_aligned', datatype: '58c33bcee13a50849b25879a' });
    await tick(page, ANAT_PROJECT, { datatype: '58cb22c8e13a50849b25882e' });
    const copyButton = page.getByRole('button', { name: 'Copy data to project' });
    await shot(page, 'copy-anat-select', { highlight: copyButton });
    await copyButton.click();
    await settle(page, 1500);
    await shot(page, 'copy-choose-project', { highlight: page.getByText(PROJECT_TITLE, { exact: true }).first() });
    await page.keyboard.press('Escape');

    await page.goto(`${baseUrl}/projects/${DWI_PROJECT}/data`);
    await settle(page, 8000);
    await tick(page, DWI_PROJECT, { datatype_tags: 'preprocessed', datatype: DATATYPES.dwi });
    await shot(page, 'copy-dwi-select', { highlight: page.getByRole('button', { name: 'Copy data to project' }) });
    await s.close();
}

// The App wizard, from Add App to Configure Outputs (Archive Output ticked). `app` is { search, name, settings,
// inputs }: settings are { label: value } to type, inputs are { position of the input: text of the option to choose }
// for inputs with several candidates. With `prefix`, the stages in app.shots are captured as <prefix>-search/-settings/-inputs/
// -outputs.
async function wizard(page, app, shotAll, prefix) {
    const shot = (p, name, opts) => (app.shots.includes(name.split('-').pop()) ? shotAll(p, name, opts) : null);
    await shared.openWizard(page, app.search);
    const card = page.getByText(app.name, { exact: true }).last(); // the wizard's card, not the editor's own nodes
    if (prefix) await shot(page, `${prefix}-search`, { highlight: card });
    await card.click();
    await settle(page, 800);
    await page.getByRole('button', { name: /^Continue with/ }).first().click();
    await settle(page, 2500);
    for (const [label, value] of Object.entries(app.settings || {})) {
        const field = page.getByText(new RegExp(`^${label}\\s*\\*?$`)).first()
            .locator('xpath=ancestor::*[.//input][1]').locator('input').first();
        await field.fill(String(value));
    }
    if (prefix) await shot(page, `${prefix}-settings`, { highlight: page.getByText('App Settings', { exact: true }).locator('xpath=..') });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 3000);
    for (const [position, option] of Object.entries(app.inputs || {})) {
        // the dataset lists, in the order of the App's inputs
        await page.getByPlaceholder('select one dataset...').nth(Number(position)).click();
        await settle(page, 1000);
        await page.getByRole('option').filter({ hasText: option }).first().click();
        await settle(page, 1000);
    }
    if (prefix) await shot(page, `${prefix}-inputs`, { highlight: page.getByText('Select Inputs', { exact: true }).last().locator('xpath=..') });
    await page.getByRole('button', { name: 'Next' }).click();
    await settle(page, 2500);
    await page.getByRole('checkbox').first().check();
    if (prefix) {
        await shot(page, `${prefix}-outputs`, {
            highlight: page.getByText('Archive Output', { exact: true }).locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]'),
        });
    }
}

export const PIPELINE = [
    { key: 'act', search: 'Anatomically Constrained Tractography', name: 'mrtrix3 - WMC Anatomically Constrained Tractography (ACT)',
        shots: ['search', 'settings', 'inputs', 'outputs'] },
    { key: 'wma', search: 'White Matter Anatomy Segmentation', name: 'White Matter Anatomy Segmentation', shots: ['search', 'inputs'] },
    { key: 'outliers', search: 'Remove Tract Outliers', name: 'Remove Tract Outliers', shots: ['settings'] },
    { key: 'dtifit', search: 'FSL DTIFIT', name: 'FSL DTIFIT', shots: ['search', 'settings', 'inputs'] },
    { key: 'profiles', search: 'Tract Analysis Profiles', name: 'Tract Analysis Profiles', settings: { numnodes: 100 },
        inputs: { 0: 'fsl', 1: 'cleaned' }, shots: ['settings', 'inputs'] },
    { key: 'qc', search: 'Tractography quality check', name: 'Tractography quality check', inputs: { 1: 'cleaned' },
        shots: ['inputs'] },
];

// Steps 2-6: staging the inputs, then each App's wizard. With --phase launch the Apps named on the command line
// (CAPTURE_APPS=act,wma,...) are launched for real; their wizard screens are captured either way.
async function launch({ openSession, shot }) {
    const only = (process.env.CAPTURE_APPS || '').split(',').filter(Boolean);
    const s = await openSession();
    const { page, baseUrl } = s;
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`, { waitUntil: 'domcontentloaded', timeout: 120000 });
    await settle(page, 8000);
    for (const find of [
        { datatype: DATATYPES.dwi, datatype_tags: 'preprocessed' },
        { datatype: DATATYPES.t1w, datatype_tags: 'acpc_aligned' },
        { datatype: DATATYPES.freesurfer },
        { datatype: DATATYPES.mask },
    ]) await tick(page, PROJECT_ID, find);
    await shot(page, 'stage-inputs', { highlight: page.getByRole('button').filter({ hasText: /^Stage to process/ }).first() });

    let processUrl = await shared.findProcess(baseUrl, PROJECT_ID, PROCESS_NAME);
    if (!processUrl) {
        await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
        await settle(page, 1500);
        const d = page.getByRole('dialog');
        await d.getByText('Create a new process').click();
        await d.getByPlaceholder('Process name').fill(PROCESS_NAME);
        await d.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(page, 8000);
        processUrl = page.url();
    }
    console.log(`process: ${processUrl}`);
    // datasets copied or made after the process was created, staged into the same process: CAPTURE_STAGE=mask,tensor:fsl
    for (const item of (process.env.CAPTURE_STAGE || '').split(',').filter(Boolean)) {
        const [datatype, tag] = item.split(':');
        await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await settle(page, 8000);
        await tick(page, PROJECT_ID, { datatype: DATATYPES[datatype], ...(tag ? { datatype_tags: tag } : {}) });
        await page.getByRole('button').filter({ hasText: /^Stage to process/ }).first().click();
        await settle(page, 1500);
        const d = page.getByRole('dialog');
        await d.getByText('Add to an existing process').click();
        await d.getByPlaceholder('Search processes').click();
        await settle(page, 1000);
        await page.getByRole('option', { name: PROCESS_NAME, exact: true }).first().click();
        await d.getByRole('button', { name: 'Add and open editor' }).click();
        await settle(page, 15000);
    }
    for (const app of PIPELINE.filter((a) => !only.length || only.includes(a.key))) {
        await page.goto(processUrl, { timeout: 120000 });
        await settle(page, 8000);
        await wizard(page, app, shot, `wizard-${app.key}`);
        if (process.env.CAPTURE_LAUNCH === '1') {
            await page.getByRole('button', { name: 'Add App' }).click();
            await settle(page, 8000);
        }
    }
    await s.close();
}

// Expected outputs shown until the tutorial's own run has made them: datasets of public projects that ran the same
// Apps, copied into the tutorial project (viewers stage data through the project they are opened from) and removed
// again after capture. "Sample Datasets" (5d786647281b9525d8821011), subject 9002: tensor, csd, profiles, macro.
// Bertò et al. 2024's project (63b2ecb0daffe2c2407ee3c5), subject 2417: a cleaned white matter classification.
const EXAMPLE_SUBJECTS = { sample: '9002', study: '2417' };
const EXAMPLE_TRACTOGRAM = '5d7c0635f59daff0888c380c'; // 9002 track/tck, 675,000 streamlines (read directly, not copied)
const EXAMPLE_SOURCES = [
    '5d7c0635f59daf4ee88c3817', // 9002 tensor
    '5d7c0635f59daffc868c3818', // 9002 csd
    '60b68c5e205cf877af5d8f4a', // 9002 tract profile plots
    '60a56af522b42a7c7d6fb01b', // 9002 macro
    '63b2ef4cdaffe2c2407f0519', // 2417 cleaned wmc
];

// POST or DELETE on the brainlife API as the tutorial account.
async function send(method, apiPath, body) {
    const { token } = readToken();
    const res = await fetch(`https://brainlife.io/api/${apiPath}`, {
        method,
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`${method} ${apiPath}: ${res.status}`);
    return res.json();
}

// The viewer window (title bar to bottom edge, without the page behind it).
const VIEWER = { x: 36, y: 23, width: 1368, height: 855 };

// Opens a viewer from a Data-table row and returns the viewer's own frame once `ready` is visible in it.
async function openViewer(page, row, viewer, ready, timeout = 300) {
    await row.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await page.getByText(viewer, { exact: true }).click();
    for (let i = 0; i < timeout / 5; i++) {
        await settle(page, 5000);
        for (const frame of page.frames()) {
            // NiiVue's direct viewers (csd) draw in the page's own dialog; the others are framed pages
            const shown = (text) => frame.getByText(text).filter({ visible: true }).count();
            if ((await shown(ready)) && !(await shown(/^Loading/))) return frame;
        }
    }
    throw new Error(`${viewer} did not finish loading`);
}

export const DATATYPES = {
    'track/tck': '5907d922436ee50ffde9c549',
    dwi: '58c33c5fe13a50849b25879b',
    mask: '5a281aee2c214c9ba83ce620',
    t1w: '58c33bcee13a50849b25879a',
    freesurfer: '58cb22c8e13a50849b25882e',
    csd: '5c536bf0f9109beac46adb45',
    wmc: '5cc1d64c44947d8aea6b2d8b',
    images: '5967b799b09297d8d831709e',
    tractmeasures: '599f305ad1f46fec1759f363',
    tensor: '5a79df48d071a1753f1d661b',
};
const exampleRow = (page, subject, datatype, tag) =>
    datasetRow(page, PROJECT_ID, { 'meta.subject': subject, datatype: DATATYPES[datatype], ...(tag ? { datatype_tags: tag } : {}) });

// A tract view in WMC NiiVue: 3D only, all groups or only `groups`.
async function showTracts(frame, groups) {
    await frame.locator('select').first().selectOption({ label: '3D only' });
    if (groups) {
        await frame.getByText('Hide all', { exact: true }).click();
        for (const name of groups) await frame.getByText(name, { exact: true }).click();
    }
    await frame.page().waitForTimeout(5000);
}

export const SHOWN_TRACTS = ['leftArc', 'leftCST', 'leftILF', 'leftUncinate', 'forcepsMajor', 'forcepsMinor'];

// FA in coronal and axial slices (no sagittal: no face), drawn from the tensor's fa.nii.gz with numpy and Pillow.
const FA_SLICES = String.raw`
import sys, gzip, struct, numpy as np
from PIL import Image, ImageDraw
src, out, z_mm, y_mm = sys.argv[1], sys.argv[2], float(sys.argv[3]), float(sys.argv[4])
raw = gzip.open(src).read()
dim = struct.unpack('<8h', raw[40:56]); code = struct.unpack('<h', raw[70:72])[0]
offset = int(struct.unpack('<f', raw[108:112])[0])
srow = np.array(struct.unpack('<12f', raw[280:328])).reshape(3, 4)
kind = {2: np.uint8, 4: np.int16, 8: np.int32, 16: np.float32, 64: np.float64}[code]
nx, ny, nz = dim[1:4]
vol = np.frombuffer(raw[offset:offset + nx * ny * nz * np.dtype(kind).itemsize], dtype=kind)
vol = vol.reshape((nz, ny, nx)).transpose(2, 1, 0).astype(float)
inv = np.linalg.inv(np.vstack([srow, [0, 0, 0, 1]]))
# planes cut in world space (0.5 mm grid), so oblique or rotated headers give true coronal and axial slices,
# placed relative to the brain's centre (z_mm above it, y_mm in front of it)
centre = srow @ np.r_[np.argwhere(vol > 0.05).mean(axis=0), 1]
def plane(fixed_axis, value, h_range, v_range):
    hs = np.arange(*h_range, 0.5); vs = np.arange(*v_range, 0.5)
    H, V = np.meshgrid(hs, vs[::-1])
    world = np.zeros((4, H.size)); world[3] = 1
    free = [a for a in range(3) if a != fixed_axis]
    world[free[0]] = H.ravel(); world[free[1]] = V.ravel(); world[fixed_axis] = value
    ijk = np.rint(inv @ world)[:3].astype(int)
    ok = np.all((ijk >= 0) & (ijk < np.array([[nx], [ny], [nz]])), axis=0)
    out = np.zeros(H.size); out[ok] = vol[ijk[0, ok], ijk[1, ok], ijk[2, ok]]
    return out.reshape(H.shape)
def picture(img):
    return Image.fromarray((np.clip(img / 0.9, 0, 1) * 255).astype(np.uint8))
cx, cy, cz = centre
views = [('coronal', picture(plane(1, cy + y_mm, (cx - 80, cx + 80), (cz - 75, cz + 80)))),
         ('axial', picture(plane(2, cz + z_mm, (cx - 80, cx + 80), (cy - 105, cy + 95))))]
scale = 2
views = [(n, v.resize((v.width * scale, v.height * scale), Image.BICUBIC)) for n, v in views]
height = max(v.height for _, v in views)
canvas = Image.new('RGB', (sum(v.width for _, v in views) + 20, height + 40), 'black')
x = 0
for name, view in views:
    canvas.paste(view, (x, 40 + height - view.height))
    ImageDraw.Draw(canvas).text((x + 10, 10), 'FA, ' + name, fill='white', font_size=22)
    x += view.width + 20
canvas.save(out)
`;

// Downloads one file of a dataset (its archive is a tar) into its own folder and returns that folder (a file
// downloaded before is reused: datasets don't change).
function downloadFile(datasetId, file) {
    const dir = path.join('scripts/capture/.raw/tractography', `${file.replace(/\W/g, '-')}-${datasetId}`);
    if (existsSync(path.join(dir, file))) return dir;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const tar = path.join(dir, 'dataset.tar');
    const { token } = readToken();
    execFileSync('curl', ['-sfL', '-H', `Authorization: Bearer ${token}`, '-o', tar,
        `https://brainlife.io/api/warehouse/dataset/download/${datasetId}`]);
    execFileSync('tar', ['-xf', tar, '-C', dir, file]);
    rmSync(tar);
    return dir;
}

// Runs one of the drawing scripts above on a downloaded file and saves the picture as WebP.
function draw(script, dir, input, name, outDir, args) {
    const png = path.join(dir, `${name}.png`);
    writeFileSync(path.join(dir, 'draw.py'), script);
    execFileSync('python3', ['-I', path.join(dir, 'draw.py'), path.join(dir, input), png, ...args.map(String)], { stdio: 'inherit' });
    toWebp(png, path.join(outDir, `${name}.webp`));
}

// FA of a tensor dataset (z_mm, y_mm: where the axial and coronal slices cut, in mm above and in front of the
// brain's centre).
export function faPicture(datasetId, name, { outDir, zMm = 10, yMm = 0 }) {
    const dir = downloadFile(datasetId, 'fa.nii.gz');
    draw(FA_SLICES, dir, 'fa.nii.gz', name, outDir, [zMm, yMm]);
}

// A whole-brain tractogram as a browser can't show it: a random sample of streamlines (fixed seed), the segments
// inside a coronal and an axial slab through the middle, coloured by direction (red left-right, green front-back,
// blue up-down). Streamlines only, so no face. Read straight from the .tck file (MRtrix3 format) with numpy.
const TCK_SLABS = String.raw`
import sys, numpy as np
from PIL import Image, ImageDraw
src, out, n_keep, slab = sys.argv[1], sys.argv[2], int(sys.argv[3]), float(sys.argv[4])
with open(src, 'rb') as f:
    head = b''
    while not head.endswith(b'END\n'):
        head += f.readline()
    meta = dict(l.split(': ', 1) for l in head.decode().splitlines()[1:-1] if ': ' in l)
    offset = int(meta['file'].split()[1]); dtype = '<f4' if 'LE' in meta['datatype'] else '>f4'
pts = np.fromfile(src, dtype=dtype, offset=offset).reshape(-1, 3)
ends = np.flatnonzero(np.isnan(pts[:, 0]))
starts = np.r_[0, ends[:-1] + 1]
rng = np.random.default_rng(0)
pick = rng.choice(len(ends), size=min(n_keep, len(ends)), replace=False)
lines = [pts[starts[i]:ends[i]] for i in pick]
allp = np.concatenate(lines); lo, hi = allp.min(axis=0) - 2, allp.max(axis=0) + 2; mid = (lo + hi) / 2
scale = 4
def view(ax_h, ax_v, ax_depth, flip_v=True):
    w = int((hi[ax_h] - lo[ax_h]) * scale) + 20; h = int((hi[ax_v] - lo[ax_v]) * scale) + 20
    acc = np.zeros((h, w, 3)); cnt = np.zeros((h, w))
    img = Image.new('RGB', (w, h), 'black'); layer = Image.new('RGBA', (w, h), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    for L in lines:
        if len(L) < 2: continue
        seg_in = np.abs(L[:, ax_depth] - mid[ax_depth]) < slab / 2
        for k in np.flatnonzero(seg_in[:-1] & seg_in[1:]):
            a, b = L[k], L[k + 1]; v = np.abs(b - a); v = v / (np.linalg.norm(v) + 1e-9)
            col = tuple(int(c) for c in 255 * v) + (150,)
            pa = ((a[ax_h] - lo[ax_h]) * scale + 10, (hi[ax_v] - a[ax_v]) * scale + 10)
            pb = ((b[ax_h] - lo[ax_h]) * scale + 10, (hi[ax_v] - b[ax_v]) * scale + 10)
            d.line([pa, pb], fill=col, width=2)
    img.paste(layer, (0, 0), layer)
    return img
views = [('coronal', view(0, 2, 1)), ('axial', view(0, 1, 2))]
H = max(v.height for _, v in views)
canvas = Image.new('RGB', (sum(v.width for _, v in views) + 30, H + 90), 'black')
x = 0
for name, v in views:
    canvas.paste(v, (x, 50 + H - v.height)); ImageDraw.Draw(canvas).text((x + 10, 12), f'{name}, a {slab:g} mm slab', fill='white', font_size=22); x += v.width + 30
dr = ImageDraw.Draw(canvas); y = H + 58; x = 10
for label, col in [('left-right', (255, 60, 60)), ('front-back', (60, 230, 60)), ('up-down', (90, 110, 255))]:
    dr.rectangle([x, y + 4, x + 18, y + 22], fill=col); dr.text((x + 26, y), label, fill='white', font_size=20); x += 170
canvas.save(out)
print(len(ends), 'streamlines; drew', len(lines), 'bounds', lo.round(), hi.round())
`;

export function tractogramPicture(datasetId, name, { outDir, sample = 40000, slabMm = 12 }) {
    const dir = downloadFile(datasetId, 'track.tck');
    draw(TCK_SLABS, dir, 'track.tck', name, outDir, [sample, slabMm]);
}

async function examples(ctx) {
    const copies = await send('POST', 'warehouse/dataset/copy', { project: PROJECT_ID, dataset_ids: EXAMPLE_SOURCES });
    try {
        await captureExamples(ctx);
    } finally {
        for (const { _id } of copies) await send('DELETE', `warehouse/dataset/${_id}`);
    }
}

async function captureExamples({ openSession, shot, outDir }) {
    const { sample, study } = EXAMPLE_SUBJECTS;
    const s = await openSession({ gpu: true });
    const { page, baseUrl } = s;
    const data = async () => {
        await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await settle(page, 8000);
    };

    // Step 2: CSD glyphs on an axial slice
    await data();
    let frame = await openViewer(page, await exampleRow(page, sample, 'csd'), 'Niivue', 'CSD glyphs');
    await frame.locator('select').first().selectOption({ label: 'Axial' });
    await settle(page, 4000);
    await shot(page, 'example-csd', { clip: VIEWER });

    // Step 3: segmented tracts in WMC NiiVue, all and a few
    await data();
    frame = await openViewer(page, await exampleRow(page, study, 'wmc'), 'WMC NiiVue', 'Hide all');
    await showTracts(frame);
    await shot(page, 'example-tracts-all', { clip: VIEWER });
    await showTracts(frame, SHOWN_TRACTS);
    await shot(page, 'example-tracts-some', { clip: VIEWER });

    // Step 5: the profile plots (Image Tile)
    await data();
    await openViewer(page, await exampleRow(page, sample, 'images', 'tract_profiles'), 'Image Tile', 'forcepsMinor');
    await shot(page, 'example-profiles', { clip: VIEWER });

    // Step 6: the macrostructure table (File Viewer, the CSV opened)
    await data();
    frame = await openViewer(page, await exampleRow(page, sample, 'tractmeasures', 'macro'), 'File Viewer', /FiberStats/);
    await frame.getByText(/FiberStats/).first().click();
    await settle(page, 5000);
    await shot(page, 'example-macro', { clip: VIEWER });
    await s.close();

    // Step 2: FA (no browser viewer reads neuro/tensor)
    const query = encodeURIComponent(JSON.stringify({ project: PROJECT_ID, removed: false, 'meta.subject': sample, datatype: DATATYPES.tensor }));
    const { datasets } = await shared.api(`warehouse/dataset?find=${query}&select=_id`);
    faPicture(datasets[0]._id, 'example-fa', { outDir });
    tractogramPicture(EXAMPLE_TRACTOGRAM, 'example-tractogram', { outDir });
}

// Step results for test001, part by part as each App finishes: CAPTURE_PARTS=act,wma,outliers,profiles,qc,final
async function results({ openSession, shot, outDir }) {
    const parts = (process.env.CAPTURE_PARTS || 'act,wma,outliers,profiles,qc,final').split(',');
    const s = await openSession({ gpu: true });
    const { page, baseUrl } = s;
    const data = async () => {
        await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`, { waitUntil: 'domcontentloaded', timeout: 120000 });
        await page.getByRole('row').filter({ hasText: 'track/tck' }).first().waitFor({ timeout: 60000 });
        await settle(page, 3000);
    };
    // the newest dataset of each kind: the profiles made from the ACT tensor (cut off above slice 50) stay in the
    // project as a record, but the tutorial shows the ones made from FSL DTIFIT's tensor
    const row = (datatype, tags) =>
        datasetRow(page, PROJECT_ID, { datatype: DATATYPES[datatype], ...(tags ? { datatype_tags: tags } : {}) }, '-create_date');
    const uncleaned = { $ne: 'cleaned' };
    let frame;

    if (parts.includes('act')) {
        await data();
        await openViewer(page, await row('csd'), 'Niivue', 'CSD glyphs');
        await settle(page, 4000); // 3D only: the glyphs over a rendering of the (brain-masked) diffusion volume
        await shot(page, 'csd', { clip: VIEWER });
    }
    if (parts.includes('final')) {
        await data();
        await shot(page, 'data-final');
    }
    if (parts.includes('wma')) {
        await data();
        frame = await openViewer(page, await row('wmc', uncleaned), 'WMC NiiVue', 'Hide all');
        await showTracts(frame);
        await shot(page, 'tracts-all', { clip: VIEWER });
        await showTracts(frame, SHOWN_TRACTS);
        await shot(page, 'tracts-some', { clip: VIEWER });
    }
    if (parts.includes('profiles')) {
        await data();
        frame = await openViewer(page, await row('images', 'tract_profiles'), 'Image Tile', 'forcepsMinor');
        // the plots load one by one: wait until the first rows have drawn
        for (let i = 0; i < 60; i++) {
            const drawn = await frame.locator('img').evaluateAll((imgs) => imgs.slice(0, 12).every((img) => img.complete && img.naturalWidth > 0));
            if (drawn && (await frame.locator('img').count()) >= 12) break;
            await settle(page, 2000);
        }
        await page.mouse.move(5, 5); // no tooltip over the plots
        await settle(page, 3000);
        await shot(page, 'profiles', { clip: VIEWER });
    }
    if (parts.includes('qc')) {
        await data();
        frame = await openViewer(page, await row('tractmeasures', 'macro'), 'File Viewer', /\.csv/);
        await frame.getByText(/\.csv/).first().click();
        await settle(page, 5000);
        await shot(page, 'macro', { clip: VIEWER });
    }
    await s.close();
    const newest = async (datatype, tags) => {
        const find = { project: PROJECT_ID, removed: false, ...SUBJECT, datatype: DATATYPES[datatype], ...(tags ? { datatype_tags: tags } : {}) };
        const { datasets } = await shared.api(`warehouse/dataset?find=${encodeURIComponent(JSON.stringify(find))}&select=_id&sort=-create_date`);
        return datasets[0]._id;
    };
    if (parts.includes('outliers')) {
        tractBeforeAfter({
            tck: await newest('track/tck'), before: await newest('wmc', { $ne: 'cleaned' }), after: await newest('wmc', 'cleaned'),
            tract: 'leftArc', name: 'arcuate-before-after', outDir,
        });
    }
    if (parts.includes('profiles')) {
        profileFigure({ tractmeasures: await newest('tractmeasures', 'profiles'), name: 'profile-leftarc-fa', outDir });
    }
    if (parts.includes('act')) {
        const query = encodeURIComponent(JSON.stringify({ project: PROJECT_ID, removed: false, ...SUBJECT, datatype: DATATYPES.tensor, datatype_tags: 'fsl' }));
        const { datasets } = await shared.api(`warehouse/dataset?find=${query}&select=_id`);
        faPicture(datasets[0]._id, 'fa', { outDir });
        const tck = await shared.api(`warehouse/dataset?find=${encodeURIComponent(JSON.stringify({ project: PROJECT_ID, removed: false, ...SUBJECT, datatype: DATATYPES['track/tck'] }))}&select=_id`);
        tractogramPicture(tck.datasets[0]._id, 'tractogram', { outDir });
    }
}

// One tract before and after Remove Tract Outliers, seen from the left: every streamline the classifications assign to
// it (not the viewer's sample of 1000), read from the .tck with the two classification.mat files (scipy): on the left
// the streamlines the cleaning removed (orange), on the right those it kept (coloured by direction).
const TRACT_BEFORE_AFTER = String.raw`
import sys, numpy as np, scipy.io
from PIL import Image, ImageDraw
tck, mat0, mat1, tract, out = sys.argv[1:6]
with open(tck, 'rb') as f:
    head = b''
    while not head.endswith(b'END\n'):
        head += f.readline()
meta = dict(l.split(': ', 1) for l in head.decode().splitlines()[1:-1] if ': ' in l)
pts = np.fromfile(tck, dtype='<f4' if 'LE' in meta['datatype'] else '>f4', offset=int(meta['file'].split()[1])).reshape(-1, 3)
ends = np.flatnonzero(np.isnan(pts[:, 0])); starts = np.r_[0, ends[:-1] + 1]
def members(path):
    c = scipy.io.loadmat(path, squeeze_me=True)['classification']
    names = list(c['names'].item()); index = c['index'].item()
    return set(np.flatnonzero(index == names.index(tract) + 1))
before, after = members(mat0), members(mat1)
removed = before - after
lines = {i: pts[starts[i]:ends[i]] for i in before}
allp = np.concatenate(list(lines.values())); lo, hi = allp.min(axis=0) - 5, allp.max(axis=0) + 5
scale = 5
w, h = int((hi[1] - lo[1]) * scale), int((hi[2] - lo[2]) * scale)
def xy(p):  # seen from the left: front on the left, top up
    return ((hi[1] - p[1]) * scale, (hi[2] - p[2]) * scale)
def panel(ids, highlight=()):
    layer = Image.new('RGB', (w, h), 'black'); d = ImageDraw.Draw(layer, 'RGBA')  # RGBA drawing on RGB blends
    for i in ids:
        L = lines[i]
        if highlight:  # the kept streamlines in grey, so the outliers stand out
            d.line([xy(p) for p in L], fill=(170, 170, 170, 45), width=1)
            continue
        for a, b in zip(L[:-1], L[1:]):
            v = np.abs(b - a); v = v / (np.linalg.norm(v) + 1e-9)
            d.line([xy(a), xy(b)], fill=tuple(int(c) for c in 255 * v) + (90,), width=1)
    for i in highlight:
        d.line([xy(p) for p in lines[i]], fill=(255, 140, 30, 110), width=1)
    return layer.convert('RGB')
views = [(f'{tract}: the {len(removed):,} streamlines removed', panel([], removed)),
         (f'{tract}: the {len(after):,} kept (of {len(before):,})', panel(after))]
canvas = Image.new('RGB', (2 * w + 30, h + 50), 'black'); x = 0
for title, v in views:
    canvas.paste(v, (x, 50)); ImageDraw.Draw(canvas).text((x + 10, 14), title, fill='white', font_size=20); x += w + 30
canvas.save(out)
print(tract, len(before), len(after), len(removed))
`;

export function tractBeforeAfter({ tck, before, after, tract, name, outDir }) {
    const dir = downloadFile(tck, 'track.tck');
    const mats = [before, after].map((id) => path.join(downloadFile(id, 'classification.mat'), 'classification.mat'));
    const png = path.join(dir, `${name}.png`);
    writeFileSync(path.join(dir, 'draw.py'), TRACT_BEFORE_AFTER);
    execFileSync('python3', ['-I', path.join(dir, 'draw.py'), path.join(dir, 'track.tck'), ...mats.map((m) => path.resolve(m)), tract, png], { stdio: 'inherit' });
    toWebp(png, path.join(outDir, `${name}.webp`));
}

// One tract's FA profile from the tract profiles table (tractmeasures.csv), with ±1 SD across streamlines and the
// whole-tract mean as a dashed line: what a single average hides. Static figure (matplotlib), white surface.
const PROFILE_VS_MEAN = String.raw`
import sys, csv
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
src, out, tract, measure = sys.argv[1:5]
rows = [r for r in csv.DictReader(open(src)) if r['structureID'] == tract]
node = [int(r['nodeID']) for r in rows]; v = [float(r[measure]) for r in rows]; sd = [float(r[measure + '_sd']) for r in rows]
mean = sum(v) / len(v)
ink, muted, series = '#0b0b0b', '#52514e', '#2a78d6'
fig, ax = plt.subplots(figsize=(8.5, 3.6), dpi=150)
fig.patch.set_facecolor('#fcfcfb'); ax.set_facecolor('#fcfcfb')
ax.fill_between(node, [a - b for a, b in zip(v, sd)], [a + b for a, b in zip(v, sd)], color=series, alpha=0.15, linewidth=0)
ax.plot(node, v, color=series, linewidth=2)
ax.axhline(mean, color=muted, linewidth=1.5, linestyle=(0, (5, 4)))
ax.text(node[-1] + 1, mean, f'whole-tract mean {mean:.2f}', color=ink, va='center', fontsize=9)
peak = max(range(len(v)), key=v.__getitem__)
ax.text(node[peak], v[peak] + sd[peak] + 0.02, f'profile (node {node[peak]}: {v[peak]:.2f})', color=ink, ha='center', fontsize=9)
ax.set_xlim(node[0], node[-1]); ax.set_ylim(0, max(a + b for a, b in zip(v, sd)) + 0.1)
ax.set_xlabel('node along the tract (1 = one end, 100 = the other)', color=muted, fontsize=9)
ax.set_ylabel(measure.upper(), color=muted, fontsize=9)
ax.set_title(f'{tract}: {measure.upper()} along the tract, ±1 SD across streamlines', color=ink, fontsize=10, loc='left')
for side in ('top', 'right'): ax.spines[side].set_visible(False)
for side in ('left', 'bottom'): ax.spines[side].set_color('#c8c7c2')
ax.tick_params(colors=muted, labelsize=8); ax.grid(axis='y', color='#e6e5e0', linewidth=0.8); ax.set_axisbelow(True)
fig.tight_layout(); fig.subplots_adjust(right=0.78)
fig.savefig(out)
print(tract, measure, 'mean', round(mean, 3), 'range', round(min(v), 3), round(max(v), 3))
`;

export function profileFigure({ tractmeasures, tract = 'leftArc', measure = 'fa', name, outDir }) {
    const dir = downloadFile(tractmeasures, 'tractmeasures.csv');
    draw(PROFILE_VS_MEAN, dir, 'tractmeasures.csv', name, outDir, [tract, measure]);
}

// The process with its five Apps, and the Process panel listing their status (`name` says when it was taken)
async function status({ openSession, shot }, name = process.env.CAPTURE_NAME || 'process-queued') {
    const s = await openSession();
    const { page, baseUrl } = s;
    await page.goto(await shared.findProcess(baseUrl, PROJECT_ID, PROCESS_NAME));
    await settle(page, 10000);
    await shot(page, name, { highlight: page.getByText('Process', { exact: true }).first().locator('xpath=ancestor::*[.//input][1]') });
    await s.close();
}

export default async function capture(ctx) {
    if (ctx.phase === 'status') return status(ctx);
    if (ctx.phase === 'results') return results(ctx);
    if (ctx.phase === 'copy') return copy(ctx);
    if (ctx.phase === 'examples') return examples(ctx);
    if (ctx.phase === 'launch') return launch(ctx);
    throw new Error(`unknown phase ${ctx.phase}`);
}
