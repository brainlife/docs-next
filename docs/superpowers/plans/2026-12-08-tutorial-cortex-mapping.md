# Self-paced tutorial: Cortex Tissue Mapping — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `content/tutorial/cortex-tissue-mapping.md` (slug `cortex-mapping`) as a self-paced course on the
components, capture tools and style of the Introduction: diffusion measures (DTI and NODDI) of one subject sampled
on the cortical midthickness surface, looked at on the surface, and summarised per cortical region.

**Architecture:** No new page components and no shared-code changes. A capture module
`scripts/capture/cortex-mapping.mjs` (phases `setup`, `fit`, `map`, `results`, `final`) reuses `run.mjs`,
`session.mjs` and `shared.mjs`. Media in `public/tutorials/cortex-mapping/`.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Everything in the Introduction plan's Global Constraints still holds (interface at connects.brainlife.io,
  tutorial account only, no faces, no other people's names, media budgets, nothing pushed).
- The tutorial starts where Anatomy (FreeSurfer) and Diffusion preprocessing (a preprocessed, AC–PC aligned DWI)
  end. It does not repeat FSL Anat, FreeSurfer or MRtrix3 preprocessing (the old text did all of them again).
- Project: the tutorial account's **Cortex mapping tutorial** (`6b18c0c90931a8a2422eac9d`, private), one subject
  (test001). Inputs copied in, sources untouched: FreeSurfer 7.3.2 of test001 (`6b18b75165edb9ca1d01b730`, from
  "My first brainlife project") and the preprocessed DWI from "Diffusion preprocessing tutorial"
  (`6b18827f0931a8a2422abde0`). Both rest on the same FSL Anat AC–PC T1 (identical file size, same settings), so
  the surfaces and the diffusion maps share one space.
- test001's DWI: 199 volumes per phase-encoding direction, 1.5 mm, b = 0 (19), 1000 (30), ~1700–1800 (60), 2500
  (90): multi-shell, so NODDI can be fitted; DTI uses the b = 1000 shell.

## Apps (checked against the API 2026-12-08)

| Step | App | id | branch | notes |
|---|---|---|---|---|
| tensor | FSL DTIFIT | `5e7f90e9dd840e81aae91906` | v1.1 | shell 1000; ~6 min |
| NODDI | Noddi Amico | `5ed02c520a8ed8e7bb483031` | 1.3 | dPar 0.0011 (the App's own advice for cortex); input excludes single-shell; ~50 min |
| mapping | Cortex Tissue Mapping (Native Space) | `5eea88a5d39cebf15aa0948c` | v1.3-snr-input | dwi + freesurfer + tensor (+ optional noddi); fsurfparc aparc.a2009s; snr masking on |
| images | Generate images of data mapped to cortical surface | `5fe00ea457aacde3b62f7704` | v1.0 | generic/images, opens in **Image Tile** |
| stats | Compute summary statistics of diffusion measures mapped to cortical surface - Freesurfer computations | `62c20d12f3194eded6fb203c` | updated-surface-dtype-v1.2 | cortexmap + freesurfer → neuro/parc-stats (non-deprecated successor of the old text's App) |

The old text linked the mapping App id `5eea8548…` (Native & Template Space, needs a warp) and the same id again for
the statistics App (wrong). The Native Space App needs no warp; the template-space variant is mentioned for group
work. Viewers: `neuro/cortexmap` has only File Viewer and the Connectome Workbench desktop viewer; surface pictures
come from the images App.

## Review Focus

1. **Alignment**: the text says why FreeSurfer and the DWI must come from the same AC–PC T1, and what a misaligned
   map looks like.
2. **Grey-matter caveats**: partial volume at 1.5 mm in a 2–3 mm cortex, why the midthickness surface and the
   ribbon-constrained sampling, why DTI FA is low and hard to read in cortex while NODDI separates density from
   dispersion; dPar 0.0011 for cortex (Fukutomi 2018) vs 0.0017 for white matter.
3. **Labels**: every App name, setting and tab as the live interface shows them.
4. **One subject**: values are a check that the pipeline works, not a finding.

## Tasks

- [x] Recon: old text, Apps (ids, branches, inputs, settings, stats), data (shells), viewers.
- [x] Project made; FreeSurfer copied in. Waiting on the DWI (background poll).
- [x] Background and diagram (`public/tutorials/cortex-mapping/flow.svg`). References: Fukutomi 2018, Zhang 2012
  (NODDI), Daducci 2015 (AMICO), Basser 1994 (DTI), Glasser & Van Essen 2011 / Glasser 2013 (HCP pipelines,
  ribbon mapping), Dale/Fischl 1999, Destrieux 2010, Hayashi 2024.
- [x] DWI copied in; process *Cortex mapping*; DTIFIT and NODDI launched from capture clips (`fit`).
- [x] Cortex Tissue Mapping launched (`map`); images and statistics launched (`results`); viewers, CSV and
  provenance (`final`).
- [x] Rewrite the tutorial; `tests/cortex-mapping.test.mjs` fails first, then passes; `npm test`, eslint clean.
- [x] Build, serve on port 8777, report.

## Found while building (2026-12-09/10)

- **Generate images of data mapped to cortical surface** (v1.0) writes JPEGs without the `images.json` the
  `generic/images` datatype now requires: its output fails validation, can't be saved to 2. Data, and Image Tile
  shows nothing. The pictures are only viewable in the process (Visualize → File Viewer). App or datatype fix needed.
- Both the images App and the statistics App fail (*cannot create symbolic link './cortexmap/'*) when given the
  mapping's output straight from the process; they work on the archived `cortexmap`. Steps 5-6 stage the saved
  cortexmap into a new process.
- A mapping run whose inputs came from tasks on two different computers (slurm147, quartz) stuck on
  "Synchronizing dependent task directory" and then failed (ssh timeout to the slurm147 node); it was rerun from the
  archived tensor/NODDI/mask datasets (14 min).
- The Node `bl app run --branch` check reads only the first page of a repository's branches, so it rejects valid
  branches of repos with many (app-cortex-tissue-mapping); omitting `--branch` uses the App's own branch.
- Runs on test001: FSL DTIFIT 22 min, Noddi Amico 36 min, mapping 14 min (rerun), images 18 min, statistics 5 min.
