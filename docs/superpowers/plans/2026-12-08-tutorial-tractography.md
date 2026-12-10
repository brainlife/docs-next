# Self-paced tutorial: Diffusion tractography and tractometry — Plan

**Goal:** Rebuild `content/tutorial/diffusion-tractography.md` (slug `tractography`) as a self-paced course: one
subject (test001) from preprocessed diffusion MRI to a whole-brain tractogram, segmented tracts, cleaned tracts, tract
profiles and macrostructure statistics, with the theory behind each step.

**Architecture:** No new page components and no shared-code changes planned. Capture module
`scripts/capture/tractography.mjs` (phases `screens`, `results`), media in `public/tutorials/tractography/` (pipeline
diagram `pipeline.svg`), page test `tests/tractography.test.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Findings (checked 2026-12-08)

- **Apps** (the six-App DWI pipeline that ezBIDS launches, warehouse-next `SUPPORTED_PIPELINES.DWI`, minus QSIPrep and
  FreeSurfer, which earlier tutorials cover; plus the quality-check App). Stats are per GitHub repository.
  | Step | App | id | branch | success | users | inputs → outputs |
  |---|---|---|---|---|---|---|
  | Tractography | mrtrix3 - WMC Anatomically Constrained Tractography (ACT) | `5e9dced9f1745d6994f692c0` | 1.4 | 50 % | 107 | dwi (`preprocessed`) + anat/t1w → track/tck, tensor, csd |
  | Segmentation | White Matter Anatomy Segmentation | `5cc73ef44ed9df00317f6288` | 3.9 | 62 % | 123 | freesurfer + track/tck → wmc |
  | Outliers | Remove Tract Outliers | `5cc9eca04b5e4502275edba6` | 1.4 | 83 % | 76 | wmc + track/tck → wmc `cleaned` |
  | Profiles | Tract Analysis Profiles | `5ed02b780a8ed88a57482c92` | 1.13 | 65 % | 90 | tensor + wmc + tck → tractmeasures `profiles`, images `tract_profiles` |
  | Macrostructure | Tractography quality check | `5cc9c6b44b5e4502275edb4b` | 1.4 | 80 % | 73 | tck + wmc → tractmeasures `macro`, svg, raw |
- The old text was wrong in places: the ACT App takes **no FreeSurfer input** (it makes its 5-tissue-type image from
  the T1 with `5ttgen fsl`); it also outputs the tensor and CSD; profiles default to **200 nodes** (not 100); the
  "3D Tract Viewer" does not exist (track/tck offers **Niivue**; wmc offers **WMC NiiVue**); FreeSurfer 7.1.1 was
  labelled 7.3.2; the practice subject `10217` has no preprocessed DWI.
- **Viewers today:** wmc → WMC NiiVue (used for tracts, per the viewer rule); tck → Niivue; csd → Niivue;
  tensor → desktop viewers only; tractmeasures → File Viewer; generic/images → Image Tile (the profile plots). The
  NiiVue tract-profile viewer (ui-tractprofile-viewer#2) is not in the Visualize menu yet.
- **Data** (tutorial account, project **Tractography tutorial** `6b18c01b0931a8a2422e9fc6`): AC-PC T1 and FreeSurfer of
  test001 copied from "My first brainlife project"; preprocessed DWI copied from "Diffusion preprocessing tutorial"
  once stored. The DWI was aligned (`acpc: true`) to that project's FSL Anat T1, which is byte-identical to the
  Introduction's AC-PC T1 (checked by checksum), so T1, FreeSurfer and DWI share one space.
- Settings: App defaults everywhere (as the ezBIDS DWI pipeline runs them), except **numnodes = 100** in Tract Analysis
  Profiles, the convention of AFQ studies (Yeatman 2012) and the profile length Clairvoy reads.

## Steps

1. Bring the three inputs into one project (copy from your earlier tutorials' projects).
2. Model the diffusion signal and track the whole brain (ACT): tensor, CSD, tck; look at the tractogram (Niivue).
3. Segment the tractogram into major tracts (WMA Segmentation); look at them in WMC NiiVue.
4. Remove outlier streamlines; compare before/after in WMC NiiVue.
5. Tract profiles (Tract Analysis Profiles, 100 nodes); the profile plots (Image Tile), the CSV.
6. Macrostructure statistics (Tractography quality check).

## Tasks

- [x] Plan (this file); project and T1 + FreeSurfer copied.
- [x] Background and theory; diagram `public/tutorials/tractography/pipeline.svg`.
- [x] Capture screens that need no DWI (copy dialog), and expected outputs from public projects (phase `examples`:
  CSD and FA from "Sample Datasets" subject 9002, tracts from Bertò et al.'s project subject 2417, profile plots and
  macro table from 9002), shown as "Example from …" until our own run replaces them.
- [x] When the DWI is stored: copy, launch ACT, then the chain (WMA → outliers → profiles, QC) as each finishes.
- [x] Capture results: tractogram, tracts in WMC NiiVue (before/after cleaning), profiles, macro stats.
- [x] Rewrite the page; `tests/tractography.test.mjs` fails first, then passes; `npm test`, eslint clean.
- [x] Build, serve on port 8776, report.

## Found while building

- **Whole-brain tractograms are too big for the browser.** Niivue on a 828 MB track/tck was still loading after
  8 minutes; the tutorial tells learners to look at tracts (WMC NiiVue draws at most 1000 streamlines per tract).
- **NiiVue needs the GPU in captures.** Headless Chromium's software WebGL made screenshots time out; sessions now take
  `gpu: true` (Metal through ANGLE; macOS only).
- **Viewers can't open other projects' data** (creating the staging instance in their group returns 500), so example
  datasets are copied into our project, captured and removed again.
- **ACT App bug (not affecting outputs):** `mrtrix3_tracking.sh` (branch 1.4) copies `fa.nii.gz` into
  `tensor/md.nii.gz`, `ad`, `rd`… in a `tensor/` folder; the archived tensor uses the top-level files, to be
  confirmed on our run.
- **Tract Analysis Profiles' plots label units wrongly** (FA "msec/um²", MD "unitless").

## Runs (test001, project 6b18c01b0931a8a2422e9fc6)

- ACT 6b19b55a77be57504356a798 (167 min) → tck 6b19eb2265edb9ca1d063908, csd, tensor; WMA (187 min) → wmc;
  Remove Tract Outliers (17 min) → cleaned wmc 6b1a1f5265edb9ca1d2b12e7.
- **The ACT App's tensor is empty above axial slice 50 of 92** (mask covers all 92; max FA 1.22), so the tutorial fits
  the tensor with FSL DTIFIT (5e7f90e9dd840e81aae91906, shell 1000, with the DWI brain mask) instead. Profiles from
  the ACT tensor (6b1b1cd739ea4b6caf8a3411) are kept as evidence only.
- **numnodes typed in the wizard reaches the App as text** ("100"): Tract Analysis Profiles fails at
  `cell(numnodes, …)`. Fix pending in brainlife-lite#488; the page says to keep the default until it is live.
- DTIFIT, profiles (DTIFIT tensor, numnodes 100) and the quality check were relaunched from archived datasets with
  the CLI (`bl app run`, `--branch` set), after two quality-check runs failed on an ssh timeout to an upstream node.
- Figures drawn from the data: the tractogram (sampled slabs), FA (world-space slices; the DWI header is tilted
  ~17°), the left arcuate's removed/kept streamlines, and the FA profile against the whole-tract mean.
