# Self-paced tutorials: Structural and Functional Network Neuroscience — Plan

**Goal:** Rebuild `content/tutorial/networkneuroscience-structural.md` (slug `network-structural`) and
`content/tutorial/networkneuroscience-functional.md` (slug `network-functional`) as self-paced courses in the
Introduction's shape. Each starts from the outputs of earlier tutorials (a parcellation, a tractogram or preprocessed
BOLD), builds one subject's connectome and measures it as a graph.

**Architecture:** No new page components and no shared-code changes. Capture modules
`scripts/capture/network-structural.mjs` and `scripts/capture/network-functional.mjs`, media in
`public/tutorials/network-structural/` and `public/tutorials/network-functional/` (one pipeline diagram SVG each),
page tests `tests/network-structural.test.mjs` and `tests/network-functional.test.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Everything in the Introduction plan's constraints holds (connects.brainlife.io, tutorial account only, no faces,
  no other people's names, media budgets, nothing pushed).
- These tutorials come late in the menu. They do not repeat FSL Anat, FreeSurfer, diffusion preprocessing,
  tractography or fMRIPrep: they start from those tutorials' outputs, copied into the project
  **Network neuroscience tutorial** (`6b18c01f0931a8a2422e9fe9`) of the tutorial account.
- **Two subjects.** The Tutorial project's test001 has diffusion data but no fMRI; test002 has resting-state fMRI
  (and a fieldmap) but no diffusion data. Structural uses test001 (as the Tractography tutorial), functional uses
  test002 (as the fMRI preprocessing tutorial). Both tutorials say so, and say that comparing the two connectomes
  directly would need one subject with both (test004 has both).
- Same space, checked: the ACPC-aligned T1 behind the MaTT parcellation (Introduction/Anatomy project) and the one
  behind the diffusion data (Diffusion preprocessing project) are byte-identical (FSL Anat is deterministic): md5
  checked 2026-12-08 for test001, and likewise for test002 between the Anatomy and fMRI projects.

## Apps (checked against the API 2026-12-08)

| Step | App | id | Notes |
|---|---|---|---|
| Parcellation | Multi-Atlas Transfer Tool 0.0.10 | `6016dcdc321a4aafce6decd5` | atlas `hcp-mmp-b` (Glasser 2016, 360 cortical parcels); 30 % success overall, ~19 min |
| Structural connectome | Structural Connectome MRTrix3 (SCMRT) | `644170e4d391caf6efc7e038` | v1.1, the current one; the old text's `626840bb…` is **deprecated** by it. Inputs track/tck + parcellation/volume (tensor optional). Outputs neuro/conmat count, density, length, denlen. 79 %, ~13 min |
| Matrix → network | Conmat to network 0.2.1 | `6b0cea4f3f1eed74866a9243` | 0.2.1 published 2026-11-30 by its author with input checks; the old 0.2 (`5f1fa182…`) is not marked deprecated |
| Time series | fMRI Timeseries Extraction 0.1.6 | `5ed05fe8e3f4538080268585` | inputs func/task (preprocessed), parcellation, regressors, mask (func); strategy 36P default; 41 % success |
| Correlation | Time series to network 0.2.1 | `6b0cea503f1eed74866a924e` | method correlation |
| Threshold | Network Preprocess 0.2.1 | `6b0ce98d3f1eed74866a7f22` | 0.2.1 fixes strict top-percentile filtering |
| Modules | Network Communities 0.3.1 | `6b0cea503f1eed74866a9257` | Louvain, modularity; Network Measurements computes modularity and participation only if this ran first |
| Measures | Network Measurements 0.2.1 | `6b0cea503f1eed74866a9267` | degree, strength, clustering, coreness, betweenness, assortativity, rich club; weights read as distances for betweenness/diameter |
| Picture | Network Visualization 0.2.1 | `6b0cea503f1eed74866a9262` | force-directed layout, report/pdf |

The interface has no viewer for `neuro/conmat` or `generic/network` (File Viewer only). The "you should see"
adjacency plots are drawn from the run's own output files (labelled as such), and the text gives the few lines of
Python a learner can run in **4. Analysis** to draw the same plot.

## Steps

**Structural:** 1. Bring the tractogram and the parcellation into one project. 2. Build the connectome (SCMRT).
3. Read the matrices. 4. Make it a network (Conmat to network). 5. Find its modules (Network Communities).
6. Measure it (Network Measurements). 7. Draw it (Network Visualization).

**Functional:** 1. Bring the preprocessed BOLD (with its mask and confounds) and the FreeSurfer output into one
project. 2. Parcellate the cortex (MaTT, hcp-mmp-b). 3. Extract one time series per parcel, denoised.
4. Correlate them (Time series to network). 5. Threshold (Network Preprocess). 6. Modules and measures.
7. Draw it, and compare with the structural network.

## Tasks

- [x] Recon: old texts, Apps, data, which subject each upstream tutorial used.
- [x] Project created; inputs polled.
- [x] Background, theory and diagrams (`public/tutorials/<slug>/flow.svg`).
- [x] Runs as inputs appear (one subject each); capture wizard screens, launches, results.
- [x] Rewrite both pages; tests fail first then pass; `npm test`, eslint.
- [x] Build, serve on port 8779, report.

## Found while building (2026-12-09/10)

- Network Communities 0.3.1 and Network Visualization 0.2.1 are enabled on no public compute resource
  (amaretti-next#32): their runs stay Requested. Both pages say so (If it failed) and show modules computed with
  networkx's Louvain from the Apps' own networks, labelled as such; the Visualization drawing stays a public example.
- Network Measurements 0.2.1 runs only on slurm147; Conmat to network and the other graph Apps on quartz.
