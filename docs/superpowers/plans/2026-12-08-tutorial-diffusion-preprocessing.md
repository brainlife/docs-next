# Self-paced tutorial 3: Diffusion MRI preprocessing — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `content/tutorial/diffusion-preprocessing.md` as a self-paced course on the components, capture tools
and style of the Introduction (#17, #18): from a raw diffusion scan acquired twice (AP and PA) to a denoised,
undistorted, motion-corrected DWI aligned to the T1, its brain mask and the eddy QC report, ready for the
Tractography tutorial.

**Architecture:** No new page components and no shared-code changes. Real runs for one subject (test001) in the
tutorial account's own project give the screenshots and the outputs the Tractography tutorial starts from. A capture
module `scripts/capture/diffusion-preprocessing.mjs` reuses `run.mjs`, `session.mjs` and `shared.mjs`.

**Tech Stack:** as the Introduction; FSL Anat (T1), mrtrix3 preprocess and FSL BET on DWI on brainlife's public compute.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Everything in the Introduction plan's Global Constraints still holds: interface at `https://connects.brainlife.io`, tutorial account only, no faces (coronal and axial above the eyes only), no other people's names, media budgets, nothing pushed.
- Project: **Diffusion preprocessing tutorial** (`6b18827f0931a8a2422abde0`, private), process **Diffusion preprocessing**. Not the Introduction's project.
- Data (checked 2026-12-08): Tutorial project `5e7638f6de643b02832a8246`, test001: `anat/t1w` (1 mm), `dwi` tagged PA and `dwi` tagged AP (each 152×136×92 at 1.5 mm, 199 volumes: 19 b=0, about 36 at b=1000, 60 at b=1750, 90 at b=2500; bvecs and bvals present). Both directions are full acquisitions, so the App runs topup and eddy on all 398 volumes (`-rpe_all`).
- Apps (checked 2026-12-08 against the API):
  - FSL Anat (T1) `5e3c87ae9362b7166cf9c7f4` (as in the Introduction: reorient, crop, bias).
  - **mrtrix3 preprocess `5a813e52dc4031003b8b36f9`** (brainlife/app-mrtrix3-preproc 1.8; 76k runs, 61 % success, 165 users): dwidenoise (MP-PCA), mrdegibbs, dwifslpreproc (topup + eddy), dwibiascorrect (ANTs N4), Rician bias removal, epi_reg to the T1. Inputs anat, dwi, reverse (optional); outputs `neuro/dwi` (preprocessed) and `raw` (eddyqc: QUAD report). Settings: acqd = Posterior -> Anterior (the main scan is the PA one), everything else default.
  - **FSL Brain Extraction (BET) on DWI `5c63a9c3f2362b00318046c2`**: BET on the mean b=0 image; outputs a `mask` (tags dwi, brain) and the masked DWI. Defaults (f 0.4, robust). The preprocessing App computes a mask internally but doesn't save it.
  - Not used: QSIPrep `5dc1c2e57f55b85a93bd3021` (31 % success, hours longer; named in the background as the alternative), FSL Top-up & Eddy Apps (fewer steps), FSL DTIFIT `5e7f90e9dd840e81aae91906` (belongs to the microstructure/tractography tutorials; the old text linked the deprecated `5c1d67383e9c170177733d3f`).
- Runs are chained in one process as soon as they are added (mrtrix3 preprocess waits on FSL Anat, BET waits on preprocessing): the tutorial shows this as how to queue a pipeline without waiting.

## Review Focus

1. **The phase-encoding direction**: the dataset tagged PA goes to `dwi` with acqd Posterior -> Anterior, the one tagged AP to `reverse`. The text explains how to tell, and what goes wrong when swapped.
2. **Run time**: topup + eddy on two full acquisitions takes hours; the text says so and the learner is told to leave it running.
3. **Viewer images without a face**: b=0 and diffusion-weighted volumes in coronal and axial views above the eyes only.
4. **The outputs the Tractography tutorial needs** stay in the project: preprocessed DWI, brain mask, aligned T1.

---

### Task 1: Runs
- [x] Project, copy of test001's T1 + DWI PA + DWI AP, process with FSL Anat, mrtrix3 preprocess (launched by the capture clip) and BET on DWI chained.
- [x] Runs finished 2026-12-09: FSL Anat 63 min, mrtrix3 preprocess 1212 min (20 h, rpe:all), BET 2 min. eddy QC: abs 0.87 mm, rel 0.17 mm, 0.10 % outliers.

### Task 2: Capture
**Files:** Create `scripts/capture/diffusion-preprocessing.mjs`.
Phases: `launch` (copy, data table, the wizard filled in for mrtrix3 preprocess, the launch clip, the chained process), `results` (finished runs, logs, outputs in the Data table, the preprocessed DWI's b=0 and a b=1000 volume in the Volume Viewer, the raw DWI for comparison, the brain mask, the eddy QC report, provenance).

### Task 3: Background, diagram and text
**Files:** Create `public/tutorials/diffusion-preprocessing/pipeline.svg`; Modify `content/tutorial/diffusion-preprocessing.md`.
- Background: what diffusion MRI measures (b-value, gradient directions, b=0), why EPI makes it fragile; each artefact and its correction; the reverse phase-encoding pair. References: Le Bihan & Breton 1985 / Basser 1994; Jones, Knösche & Turner 2013; Veraart et al. 2016 (MP-PCA); Kellner et al. 2016 (Gibbs); Andersson, Skare & Ashburner 2003 (topup); Andersson & Sotiropoulos 2016 (eddy); Andersson et al. 2016 (outlier replacement); Tustison et al. 2010 (N4); Koay & Basser 2006 (Rician); Greve & Fischl 2009 (BBR); Tournier et al. 2019 (MRtrix3); Bastiani et al. 2019 (eddy QC); Cieslak et al. 2021 (QSIPrep); Ades-Aron et al. 2018 (DESIGNER); Smith 2002 (BET).
- Steps: copy data; align the T1 (recap or reuse); set up and launch preprocessing; follow the chained runs; look at the preprocessed DWI; make and check the brain mask; read the eddy QC report.

### Task 4: Page test
**Files:** Create `tests/diffusion-preprocessing.test.mjs` (the Introduction's checks for this page). Fails before the page exists, passes after.

### Task 5: Build and preview on port 8771; report.
