# Self-paced tutorial: Functional MRI preprocessing — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `content/tutorial/fmri-preprocessing-tutorial.md` as a self-paced course on the Introduction's
components, capture tools and style: one resting-state BOLD run with its fieldmap, preprocessed with fMRIPrep, and
checked through fMRIPrep's report, the preprocessed BOLD and its motion and confound traces.

**Architecture:** No new page components. Real runs in the tutorial account's own project *fMRI preprocessing
tutorial* give the screenshots and the reference results. A capture module `scripts/capture/fmri-preprocessing.mjs`
reuses `run.mjs`, `session.mjs` and `shared.mjs`. Media in `public/tutorials/fmri-preprocessing/`.

**Tech Stack:** as the Introduction; FSL Anat (T1), FreeSurfer 7.3.2 and fMRIPrep - Volume Output on brainlife's
public compute.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Everything in the Introduction plan's Global Constraints still holds (interface at `https://connects.brainlife.io`, tutorial account only, no faces, no other people's names, media budgets: WebP ≤ 400 KB, clips ≤ 5 MB).
- Apps (checked 2026-12-08 against the API):
  - **fMRIPrep - Volume Output `5c61c69f14027a01b14adcb3`**, branch `20.2.3-2` (fMRIPrep 20.2.3). Inputs: `t1w` (required), `fmri` (`neuro/func/task`, not `preprocessed`; required), `freesurfer` (required), `t2w` and `fmap` (optional). Settings: `space` (T1w, MNI152NLin2009cAsym, MNI152NLin6Asym), `resolution` (original, 2 mm, 3 mm), `skipbidsvalidation`, `aroma`. Outputs: preprocessed BOLD, BOLD mask, confounds (`neuro/regressors`), preprocessed T1 and mask, the HTML report, transforms, the FreeSurfer parcellation volume. 351 users; success rate 37 % over all runs (many failures are missing metadata or FreeSurfer mismatches; the text's *If it failed* names them).
  - FreeSurfer is a **required** input, so the run needs an upstream FreeSurfer: FSL Anat (T1) `5e3c87ae9362b7166cf9c7f4` (v1.1) then FreeSurfer 7.3.2 `62fa925519b13f0a0edd5c7c` on the aligned T1, as in the Anatomy tutorial.
  - fMRIPrep - Surface Output `5dfceebd32bff0640ce27bbd` (same code, fsaverage/fsnative outputs) is named in the text as the surface alternative, not run.
- Data (checked): subject **test002** is the only one in "Tutorial" `5e7638f6de643b02832a8246` with a T1, a resting-state BOLD (`neuro/func/task`, tag `rest`, 818 volumes, TR 2.2 s, 36 slices with slice timing; Siemens Trio, Midnight Scan Club protocol) **and** a fieldmap (`neuro/fmap`, phasediff with both echo times). test004 has rest but no fieldmap. No public FreeSurfer of test002 exists (the one in "Brainlife User Tutorial" is subject *tutorial3*, which has no fieldmap), so FreeSurfer is run here.
- fMRIPrep settings used: `space` T1w (what the Functional network neuroscience tutorial expects), `resolution` original, AROMA off, BIDS validation on.

## Review Focus

1. **Where a learner gets test002's FreeSurfer.** Running it takes hours; the text offers their own Anatomy project or a public reference copy, with one link that is easy to change.
2. **fMRIPrep fails for a learner.** *If it failed* names the usual causes (missing slice timing or echo times, FreeSurfer from a different T1, memory) and what to check in the log.
3. **Images with faces.** BOLD and T1 views are coronal and axial above the eyes only; the report's sagittal panels and the validator's preview are not shown.
4. **The report is the main check.** Screenshots of its sections (fieldmap correction, coregistration, carpet plot, confounds) each come with what a good and a bad one look like.
5. **Motion numbers given without context.** Framewise displacement thresholds are quoted with their source (Power et al. 2012/2014) and as conventions, not rules.

---

### Task 1: Runs for test002

- [ ] Create the private project *fMRI preprocessing tutorial*; copy test002's T1 (run-01), rest BOLD and fieldmap.
- [ ] FSL Anat (T1) → FreeSurfer 7.3.2 → fMRIPrep - Volume Output, chained by a background launcher; record each run's time and outcome.

### Task 2: Background and diagram

- [ ] Background: what BOLD measures (Ogawa 1990; Logothetis 2001, 2008), why EPI is fast and fragile, what preprocessing must undo, fMRIPrep's idea (Esteban et al. 2019, 2020). Diagram `public/tutorials/fmri-preprocessing/pipeline.svg`: T1 + FreeSurfer, BOLD, fieldmap → fMRIPrep stages → preprocessed BOLD, mask, confounds, report.
- [ ] Per-step why with references: slice timing (Sladky 2011), head motion (Friston 1996; Power 2012), fieldmap correction (Jezzard & Balaban 1995; Hutton 2002), boundary-based registration (Greve & Fischl 2009), normalisation (Avants 2008; Fonov 2011), surfaces (Glasser 2013), confounds (Behzadi 2007; Power 2014; Ciric 2017), data (Gordon et al. 2017).

### Task 3: Capture

**Files:** Create `scripts/capture/fmri-preprocessing.mjs`.

Phases: `data` (project, copy from Tutorial, the BOLD's metadata in its details), `launch` (staging, fMRIPrep's settings, inputs and outputs, run requested), `results` (finished run and log, the report's sections, the preprocessed BOLD's mean image, the confounds).

- [ ] Explore each screen as the tutorial account before writing selectors.
- [ ] Every shot ringed where an action happens; no faces; open every image before committing.

### Task 4: Rewrite the tutorial

**Files:** Modify `content/tutorial/fmri-preprocessing-tutorial.md`; Create `tests/fmri-preprocessing.test.mjs`.

- [ ] Front matter (Intermediate; before: Introduction and Anatomy; about 60 min of work plus several hours of waiting; captured date; goals).
- [ ] Steps with why / do / see / check / failed; wrap-up pointing to Functional network neuroscience.
- [ ] Page test fails before the content exists, then passes; `npm test` and lint clean.

### Task 5: Preview and hand-off

- [ ] Build, serve on port 8772, look at the page; report to the user. No push, no PR.

---

## Outcome (2026-12-09)

- Runs (tutorial account, project *fMRI preprocessing tutorial* `6b1882950931a8a2422abe83`, test002): FSL Anat (T1) finished in 60 min; Freesurfer 7.3.2 in 322 min; fMRIPrep - Volume Output **with the fieldmap failed** at BIDS validation within 3 min; **without the fieldmap finished in 92 min** (slurm147).
- Why the fieldmap fails: the abcd-spec `bl2bids` hook links an `fmap` dataset's NIfTI files but writes `phasediff.json` only from a `phasediff.json` file in the dataset; test002's fieldmap (OpenNeuro ds000224 via datalad) has its echo times only in the dataset's metadata, so the BIDS validator rejects the phasediff. Fix options (not done here): make `bl2bids` write the fmap sidecars from `meta` when the file is absent, or add the sidecar to the Tutorial project's fieldmap. Until then the tutorial runs fieldmap-less (SyN-SDC; the App always passes `--use-syn-sdc`) and says so.
- fMRIPrep 20.2.3 prints a "FLAGGED" warning (BOLD–anat coregistration can be misreported with precomputed FreeSurfer); the tutorial tells learners to check the alignment panel by eye.
- Shortcut for learners: test002's aligned T1 and FreeSurfer from the public project *brainlife tutorials: reference results* `6b18d40b0931a8a24230e49d` (made by the Anatomy tutorial's runs).
- Figures from fMRIPrep's outputs are made by `scripts/capture/fmri-figures/` (report reportlets rendered offline, cropped face-safe; mean BOLD and motion plots from the downloaded outputs).
