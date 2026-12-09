// Media for content/tutorial/ezBIDS.md, captured as the tutorial account at brainlife.io/ezbids.
//   EZBIDS_DATA=<folder> npm run capture -- ezbids --phase convert
// EZBIDS_DATA is the ezBIDS team's sample, "ezBIDS_tutorial_data" (with data/ and logs/), downloaded from the Google
// Drive folder the tutorial links (DATA_URL). It is not committed.
//
// ezBIDS keeps a session's edits in the browser until Finalize (re-opening a session starts at page 1 again), so the
// whole conversion is one recorded session: the clip of setting IntendedFor is cut from its recording.
// Faces: the upload page's NIfTI viewer opens on a head localizer, and Dataset Review's NiiVue panel shows a selected
// image, so shots are taken with the Metadata tab selected and anatomical objects are never selected.

import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { settle, findProject } from './shared.mjs';

const EZBIDS = 'https://brainlife.io/ezbids';
export const DATA_URL = 'https://drive.google.com/drive/folders/18Y0SuSAevh2pu7Wuv3BFnbrLZNlVMeJr';
const DATASET_NAME = 'ezBIDS tutorial';
const AUTHOR = 'Tutorial Learner';
const PROJECT_TITLE = 'Tools tutorial (ezBIDS and mobile)'; // the tutorial account's project for this tutorial
const PARTICIPANTS = { 'sub-01': ['M', '30'], 'sub-02': ['F', '26'] };

function dataFolder() {
    const dir = process.env.EZBIDS_DATA;
    if (!dir || !existsSync(path.join(dir, 'data')) || !existsSync(path.join(dir, 'logs'))) {
        throw new Error(`set EZBIDS_DATA to the downloaded ezBIDS_tutorial_data folder (from ${DATA_URL})`);
    }
    return dir;
}

const next = async (page) => {
    await page.getByRole('button', { name: /Next/ }).last().click();
    await settle(page, 3000);
};
const nextButton = (page) => page.getByRole('button', { name: /Next/ }).last();
const field = (page, label) => page.locator('.el-form-item').filter({ hasText: label }).first();
const boxOf = async (locator, pad = 12) => {
    const b = await locator.boundingBox();
    return { x: Math.max(0, b.x - pad), y: Math.max(0, b.y - pad), width: b.width + 2 * pad, height: b.height + 2 * pad };
};
const pickOption = async (page, text) => {
    await page.locator('.el-select-dropdown:visible').last().locator('.el-select-dropdown__item', { hasText: text }).first().click();
    await settle(page, 600);
};

async function landing({ openSession, shot }) {
    const out = await openSession({ baseUrl: 'https://brainlife.io', signedIn: false });
    await out.page.goto(`${EZBIDS}/`);
    await settle(out.page, 5000);
    await shot(out.page, 'landing', { highlight: out.page.getByText('Get started', { exact: true }).first() });
    await out.close();
}

async function convert({ openSession, shot, clip, outDir }) {
    const data = dataFolder();
    await landing({ openSession, shot });

    await clip('intendedfor-clip', async (page) => {
        const t0 = Date.now();
        const at = () => (Date.now() - t0) / 1000;
        let cut = {};

        // Step 2: the dashboard and the upload
        await page.goto(`${EZBIDS}/dashboard`);
        await settle(page, 5000);
        const startCard = page.locator('section.dashboard-card').filter({ hasText: 'Start a new conversion' }).first();
        await shot(page, 'dashboard', { highlight: page.getByRole('button', { name: /Choose folder/ }), clip: await boxOf(startCard, 0) });
        await page.locator('input[type=file]').first().setInputFiles(path.join(data, 'data'));
        await settle(page, 8000);
        await shot(page, 'uploading', { clip: await boxOf(startCard, 0) });
        for (let i = 0; i < 120 && !(await page.getByText('Analysis complete!').count()); i++) await settle(page, 5000);
        if (!(await page.getByText('Analysis complete!').count())) throw new Error('ezBIDS analysis did not finish in 10 minutes');
        await settle(page, 3000);
        await page.getByText('Metadata', { exact: true }).first().click(); // the NIfTI viewer would show the localizer's face
        await settle(page, 1500);
        await shot(page, 'analysis-complete', { highlight: nextButton(page) });
        console.log(`session: ${page.url()}`);

        // Step 3: Dataset Description
        await next(page);
        await field(page, 'Dataset name').locator('input').first().fill(DATASET_NAME);
        const authors = field(page, /^\s*Authors/).locator('input').first();
        await authors.click();
        await authors.fill(AUTHOR);
        await authors.press('Enter');
        await settle(page, 1000);
        await page.getByText('Dataset description', { exact: true }).first().click();
        await shot(page, 'description', { highlight: field(page, 'Dataset name') });

        // Step 4: Subjects/Sessions
        await next(page);
        await shot(page, 'subjects', { highlight: page.locator('tr').filter({ hasText: 'data/sub-01' }).first() });

        // Step 5: Series Mapping
        await next(page);
        await shot(page, 'series-list');
        await page.getByText('anat-T1w', { exact: true }).first().click();
        await settle(page, 1500);
        await field(page, /^\s*acquisition-/).locator('input').first().fill('mprage');
        await settle(page, 1000);
        await shot(page, 'series-t1', { highlight: field(page, /^\s*acquisition-/) });

        cut.trimStart = at();
        for (const fmap of ['fmap-SE-AP', 'fmap-SE-PA']) {
            await page.getByText(fmap, { exact: true }).first().click();
            await settle(page, 2000);
            const intended = field(page, /^\s*IntendedFor/).locator('.el-select').first();
            if (fmap === 'fmap-SE-AP') await shot(page, 'series-fmap-warning', { highlight: intended });
            await intended.click();
            await settle(page, 1200);
            if (fmap === 'fmap-SE-AP') await shot(page, 'intendedfor-menu', { highlight: page.locator('.el-select-dropdown:visible').last() });
            await pickOption(page, '(#5) func/bold');
            await pickOption(page, '(#7) func/bold');
            await page.getByText('Series Mapping', { exact: true }).first().click(); // closes the menu
            await settle(page, 1500);
        }
        await shot(page, 'series-fmap-done', { highlight: field(page, /^\s*IntendedFor/) });
        cut.trimEnd = at();

        // Step 6: Events
        await next(page);
        await shot(page, 'events-upload', { highlight: page.locator('input[type=file]').first() });
        await page.locator('input[type=file]').first().setInputFiles(path.join(data, 'logs'));
        await settle(page, 6000);
        const column = (label) => page.locator('tr').filter({ hasText: label }).first().getByPlaceholder('Select column');
        await column('Onset*').click();
        await settle(page, 800);
        await shot(page, 'events-columns-menu', { highlight: page.locator('.el-select-dropdown:visible').last() });
        await pickOption(page, 'tstart');
        await column('Duration*').click();
        await settle(page, 800);
        await pickOption(page, 'dur');
        await page.getByText('Column Mapping', { exact: true }).first().click();
        await shot(page, 'events-mapped', { highlight: page.locator('tr').filter({ hasText: 'Onset*' }).first() });

        // Step 7: Dataset Review
        await next(page);
        await shot(page, 'review');
        await nextButton(page).click(); // ezBIDS refuses while an object has an error
        await settle(page, 1500);
        const blocked = await page.getByText('Please correct all issues.').count();
        if (blocked) await shot(page, 'review-blocked');
        for (const fmap of ['fmap-SE-AP', 'fmap-SE-PA']) {
            const sub02 = page.getByText(fmap, { exact: true }).nth(1);
            await sub02.click();
            await settle(page, 2000);
            const wrong = page.locator('.el-tag').filter({ hasText: '#3 fmap/epi' }).first();
            if (await wrong.count()) {
                for (const close of await page.locator('.el-notification__closeBtn:visible').all()) await close.click();
                await settle(page, 800);
                if (fmap === 'fmap-SE-AP') await shot(page, 'review-fix', { highlight: wrong });
                await wrong.locator('.el-tag__close').click();
                await settle(page, 1500);
            }
        }
        console.log(`Dataset Review blocked by the field-map IntendedFor error: ${blocked ? 'yes' : 'no'}`);

        // Step 8: Deface and Participants Info
        await next(page);
        await shot(page, 'deface');
        await next(page);
        for (const [subject, [sex, age]] of Object.entries(PARTICIPANTS)) {
            const cells = page.locator('tr').filter({ hasText: subject }).locator('input');
            await cells.nth(0).fill(sex);
            await cells.nth(1).fill(age);
        }
        await settle(page, 800);
        await shot(page, 'participants', { highlight: page.locator('table').filter({ hasText: 'participant_id' }).last() });

        // Step 9: Finalize
        await next(page);
        await shot(page, 'finalize', { highlight: page.getByRole('button', { name: 'Finalize' }) });
        await page.getByRole('button', { name: 'Finalize' }).click();
        for (let i = 0; i < 60 && !(await page.getByRole('button', { name: 'Download BIDS' }).count()); i++) await settle(page, 5000);
        await settle(page, 3000);
        await shot(page, 'finalize-done', { highlight: page.getByRole('button', { name: 'Download BIDS' }) });
        const tree = page.locator('div').filter({ has: page.getByText('BIDS Structure', { exact: true }) }).last();
        await tree.scrollIntoViewIfNeeded();
        await settle(page, 800);
        const results = page.locator('div').filter({ has: page.getByText('BIDS Structure', { exact: true }) }).filter({ has: page.getByText('bids-validator output', { exact: true }) }).last();
        await shot(page, 'finalize-results', { clip: await boxOf(results, 0) });

        // Step 10: what to do with it
        const downloads = path.join('scripts/capture/.raw/ezbids/download');
        mkdirSync(downloads, { recursive: true });
        await page.getByRole('button', { name: 'Download BIDS' }).scrollIntoViewIfNeeded();
        const [file] = await Promise.all([page.waitForEvent('download', { timeout: 180000 }), page.getByRole('button', { name: 'Download BIDS' }).click()]);
        await file.saveAs(path.join(downloads, file.suggestedFilename()));
        console.log(`downloaded ${path.join(downloads, file.suggestedFilename())}`);
        await page.getByRole('button', { name: /Send to Brainlife/ }).click();
        await settle(page, 1500);
        await shot(page, 'send-menu', { highlight: page.locator('.el-dropdown-menu:visible').last() });
        await page.locator('.el-dropdown-menu:visible').last().getByText('Send to brainlife', { exact: true }).click();
        await settle(page, 10000);
        const old = page.frames().find((f) => f.url().includes('/projects#ezbids='));
        // brainlife.io's older interface may also open a notice about its storage migration, under this dialog
        const modal = old.locator('.modal-content:visible').filter({ hasText: 'Import ezBIDS Dataset' }).first();
        await modal.getByText('Import to an existing Project').click();
        await settle(page, 1500);
        await modal.locator('.vs__search').click();
        await modal.locator('.vs__search').fill(PROJECT_TITLE);
        await settle(page, 1500);
        await page.keyboard.press('Enter');
        await settle(page, 1000);
        const chosen = await modal.locator('.v-select').innerText();
        if (!chosen.includes(PROJECT_TITLE)) throw new Error(`the import dialog chose "${chosen}"`);
        await modal.getByText('Dataset Description', { exact: true }).click();
        await shot(page, 'send-existing', { highlight: modal.locator('.v-select') });
        await shot(page, 'send-submit', { highlight: modal.getByRole('button', { name: 'Submit' }) });
        if (process.env.EZBIDS_SUBMIT === '1') {
            await modal.getByRole('button', { name: 'Submit' }).click();
            await settle(page, 10000);
            await shot(page, 'send-submitted');
            console.log('import submitted');
        }
        return cut;
    });
    return outDir;
}

// After the import has finished: the datasets in the project on connects.brainlife.io
async function imported({ openSession, shot }) {
    const s = await openSession();
    const projectId = await findProject(s.page, s.baseUrl, PROJECT_TITLE);
    if (!projectId) throw new Error(`no project "${PROJECT_TITLE}"`);
    await s.page.goto(`${s.baseUrl}/projects/${projectId}/data`);
    await settle(s.page, 6000);
    await shot(s.page, 'brainlife-data', { highlight: s.page.getByRole('row').filter({ hasText: 'func/task' }).first() });
    await s.close();
}

export default async function capture(ctx) {
    if (ctx.phase === 'imported') return imported(ctx);
    if (ctx.phase === 'convert' || ctx.phase === 'launch') return convert(ctx);
    if (ctx.phase === 'landing') return landing(ctx);
    throw new Error(`unknown phase ${ctx.phase}`);
}
