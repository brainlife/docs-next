# Self-paced tutorial: AWS and cloud storage — Plan

**Goal:** Rebuild `content/tutorial/aws-brainlife.md` as a self-paced tool tutorial on the components and capture tools
of the Introduction: where brainlife.io runs jobs, how a project chooses compute, bringing your own compute (AWS
Batch), data already in the cloud, projects stored on S3, and taking data to your own AWS account.

**Architecture:** No new page components. Capture module `scripts/capture/aws.mjs` (one phase, `screens`), media in
`public/tutorials/aws/`, page test `tests/aws.test.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md` ("Tool tutorials": "Why" becomes "What
this is for").

## Constraints and findings (checked 2026-12-08)

- Project: "Cloud and Clairvoy tutorial" `6b18829d0931a8a2422abec9` (tutorial account), holding test001's T1 copied
  from "Tutorial" for the download step.
- No credentials, keys, bucket names or account ids on screen or in text; placeholders only (`<your-bucket>`).
  No cloud resources created.
- The tutorial account cannot register resources (no `resource` scope): **My Resources** shows no **+ Resource**
  button. The **Create New Resource** form (SSH or AWS Batch) is described from brainlife-lite
  (`NewResourceModal.tsx`), not captured. AWS settings (region, job queue, compute environment, job definition,
  memory, timeout) are not editable in the interface; they are shown on the resource's page.
- The old text's `s3://brainlife/` bucket listing is not something learners can do; removed.
- S3-backed project used for browsing: public "Axonal Connectomics" `69cedeb363098641be65ffb2` (Files and Project
  Data views, OME-Zarr datasets). `bl data query --project … --s3` verified with the tutorial account.

## Steps

1. Where your Apps run (Public Resources).
2. Which resources your project may use (Overview → Resources; Settings → Resources).
3. Your own compute: My Resources and AWS Batch (form described; resource page fields).
4. Data already in the cloud (Public Datasets: DANDI, EMBER, BossDB, OpenNeuro).
5. A project stored on S3 (Files and Project Data views; OME-Zarr layout).
6. Taking data to your own AWS account (Download, `bl` on EC2/SageMaker, `aws s3 cp` to your own bucket).

## Tasks

- [ ] Capture `screens`; open every image.
- [ ] Rewrite the page; `tests/aws.test.mjs` fails first, then passes; `npm test`, eslint clean.
- [ ] Build, serve on port 8774, report.
