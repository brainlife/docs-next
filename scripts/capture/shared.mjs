// Helpers every tutorial's capture uses: waiting, the brainlife API as the tutorial account, finding a project, a
// process or a dataset's row, the App wizard's settings, and the Volume Viewer (face-safe views only).
import { readToken } from './token.mjs';

export const settle = (page, ms = 2500) => page.waitForTimeout(ms);

// GET from the brainlife API as the tutorial account. `path` starts after /api, e.g. 'warehouse/dataset?find=...'.
export async function api(path) {
    const { token } = readToken();
    const res = await fetch(`https://brainlife.io/api/${path}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) throw new Error(`GET ${path}: ${res.status}`);
    return res.json();
}

const findParam = (query) => encodeURIComponent(JSON.stringify(query));

// The id of the tutorial account's project with this title, read from My Projects (null if it doesn't exist yet).
export async function findProject(page, baseUrl, title) {
    await page.goto(`${baseUrl}/projects?scope=mine`);
    await settle(page, 4000);
    const link = page.getByRole('link', { name: title }).first();
    if (!(await link.count())) return null;
    return (await link.getAttribute('href')).split('/').filter(Boolean).pop();
}

// The editor URL of the project's oldest process with this name, or null (through the API: the process list in the
// interface loads too unevenly to rely on).
export async function findProcess(baseUrl, projectId, name) {
    const { projects } = await api(`warehouse/project?find=${findParam({ _id: projectId })}&select=group_id`);
    const { instances = [] } = await api(
        `amaretti/instance?find=${findParam({ group_id: projects[0].group_id, name, status: { $ne: 'removed' } })}&sort=create_date`
    );
    return instances.length ? `${baseUrl}/projects/${projectId}/processing/processes/${instances[0]._id}/editor` : null;
}

// A dataset's row in the project's Data table, found by size (tags are collapsed to "+2" there, so several outputs
// of one App look alike). `find` narrows the dataset, e.g. { datatype_tags: 'acpc_aligned', 'meta.subject': 'test001' }.
// Sizes show as MB = 10^6 bytes with one decimal.
export async function datasetRow(page, projectId, find) {
    const { datasets } = await api(
        `warehouse/dataset?find=${findParam({ project: projectId, removed: false, ...find })}&select=size&sort=create_date`
    );
    if (!datasets.length) throw new Error(`no dataset matching ${JSON.stringify(find)} in the project yet`);
    return page.getByRole('row').filter({ hasText: `${(datasets[0].size / 1e6).toFixed(1)} MB` }).first();
}

// An App setting's checkbox in the wizard, found by the setting's name ("reorient", "hires", ...).
export function setting(page, name) {
    return page
        .getByText(new RegExp(`^${name}\\s*\\*?$`)) // the label is the name plus a required-field asterisk
        .first()
        .locator('xpath=ancestor::*[.//input[@type="checkbox"]][1]')
        .getByRole('checkbox');
}

// Opens the editor's App wizard and searches for an App.
export async function openWizard(page, search) {
    await page.getByRole('button', { name: 'Add App' }).click();
    await settle(page, 2500);
    await page.getByPlaceholder('Search by name or description...').fill(search);
    await settle(page, 3000);
}

// The Volume Viewer's own frame (brainlife.io/ui/volumeviewer), inside the viewer panel.
export async function viewerFrame(page) {
    for (let i = 0; i < 90; i++) {
        // it stages the data first: up to 90 s
        const frame = page.frames().find((f) => f.url().includes('/ui/volumeviewer'));
        if (frame && (await frame.locator('canvas').count()) === 3) return frame;
        await settle(page, 1000);
    }
    throw new Error('the Volume Viewer did not load');
}

// Moves the viewer's axial slice `up` millimetres above where it opened (world Z: the same direction in every
// image, unlike the voxel axes, which follow how each scan was acquired).
export async function raiseAxial(frame, up) {
    const boxes = frame.locator('input');
    const labels = await boxes.evaluateAll((els) => els.map((e) => (e.previousSibling?.textContent || '').trim()));
    const z = boxes.nth(labels.indexOf('Z:'));
    await z.fill(String(Number(await z.inputValue()) + up));
    await z.press('Enter');
}

// The coronal and axial panels only: the sagittal midline view shows the face's profile.
export async function brainPanels(page) {
    const iframe = await page.locator('iframe').last().boundingBox();
    return { x: iframe.x + 363, y: iframe.y, width: 726, height: 363 };
}

// Opens the Volume Viewer on a Data-table row, with the axial slice `up` mm above the volume's centre.
export async function openViewer(page, row, up) {
    await row.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 1500);
    await page.getByText('Volume Viewer', { exact: true }).click();
    const frame = await viewerFrame(page);
    await raiseAxial(frame, up);
    await settle(page, 2000);
    return frame;
}
