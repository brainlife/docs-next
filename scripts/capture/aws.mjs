// Media for content/tutorial/aws-brainlife.md, captured as the tutorial account.
//   npm run capture -- aws            (one phase; a few minutes, nothing is run or created)
// No screen here shows a credential, key, bucket name or account id: the tutorial account has no private resources,
// the dataset's "Storage Configs" stay collapsed, and the S3 project is browsed through the interface only.

import { settle } from './shared.mjs';

const PROJECT_ID = '6b18829d0931a8a2422abec9'; // "Cloud and Clairvoy tutorial" (tutorial account), test001's T1 copied in
const S3_PROJECT = '69cedeb363098641be65ffb2'; // public, listed "Axonal Connectomics": a project stored on S3

export default async function capture({ openSession, shot, clip }) {
    const s = await openSession();
    const { page, baseUrl } = s;

    // Step 1: the public resources every project uses by default
    await page.goto(`${baseUrl}/resources?scope=public`);
    await settle(page, 6000);
    await shot(page, 'public-resources', { highlight: page.getByRole('link', { name: 'Public Resources' }) });

    // Step 2: which resources the project may use, on its overview and in its settings
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}`);
    await settle(page, 6000);
    await page.getByText('Using public resources').scrollIntoViewIfNeeded();
    await settle(page, 800);
    await shot(page, 'project-resources', {
        highlight: page.getByText('Using public resources').locator('xpath=ancestor::*[contains(@class,"MuiAlert-root")][1]'),
    });
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/settings?section=resources`);
    await settle(page, 5000);
    await shot(page, 'settings-resources', { highlight: page.getByText('Allow this project to use public resources') });

    // Step 3: My Resources (the tutorial account may not register resources, so it shows no "+ Resource" button)
    await page.goto(`${baseUrl}/resources?scope=mine`);
    await settle(page, 5000);
    await shot(page, 'my-resources', { highlight: page.getByRole('link', { name: 'Registering resources' }) });

    // Step 4: data already in the cloud
    await page.goto(`${baseUrl}/public-datasets`);
    await settle(page, 8000);
    await shot(page, 'public-datasets', {
        highlight: page.getByText(/^BossDB/).first(),
        blur: [page.getByText(/^(Contact|Authors):/)], // the datasets' authors' names
    });

    // Step 5: a project stored on S3, its two views and its viewers
    await page.goto(`${baseUrl}/projects/${S3_PROJECT}/data-s3`);
    await settle(page, 8000);
    await shot(page, 's3-files', { highlight: page.getByRole('button', { name: 'Files' }) });
    await page.goto(`${baseUrl}/projects/${S3_PROJECT}/data`);
    await settle(page, 8000);
    const row = page.getByRole('row').filter({ hasText: 'position 0' }).first();
    await shot(page, 's3-project-data', { highlight: row.getByRole('button', { name: 'Visualize' }) });
    await row.getByRole('button', { name: 'Visualize' }).click();
    await settle(page, 2500);
    await shot(page, 's3-viewers', { highlight: page.getByText('Neuroglancer', { exact: true }) });

    // Step 6: a dataset of the learner's project, open, with its id
    await page.goto(`${baseUrl}/projects/${PROJECT_ID}/data`);
    await settle(page, 7000);
    await page.getByRole('row').filter({ hasText: 'test001' }).first().click();
    await settle(page, 4000);
    // the dataset's id ends the breadcrumb (the window's Download menu doesn't download anything yet: the CLI does)
    await shot(page, 'dataset-id', { highlight: page.getByText(/^[0-9a-f]{24}$/).first() });
    await s.close();

    // A clip: opening a folder of the S3 project and the files in it
    await clip('s3-browse-clip', async (p) => {
        await p.goto(`${baseUrl}/projects/${S3_PROJECT}/data-s3`);
        await settle(p, 8000);
        await p.getByText('tiffs', { exact: true }).hover();
        await settle(p, 800);
        await p.getByText('tiffs', { exact: true }).click();
        await settle(p, 5000);
        await p.getByText('Visualize All (3)').hover();
        await settle(p, 2000);
        return { trimStart: 7 };
    });
}
