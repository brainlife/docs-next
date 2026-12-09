# Self-paced tutorial: pRF mapping — Plan

**Goal:** Rebuild `content/tutorial/prf-mapping.md` as a self-paced course: what a population receptive field is,
how it is measured and fitted (Dumoulin & Wandell 2008), the maps it gives (polar angle, eccentricity, size,
variance explained) and the visual field maps V1–V3; then, on real data in the current interface, predict a
subject's retinotopic maps from the shape of their cortex (Benson et al. 2014) and read them.

**Architecture:** No new page components. Capture module `scripts/capture/prf.mjs`, media in
`public/tutorials/prf/` (pipeline diagram SVG, pRF model SVG, measured-map figure), page test `tests/prf.test.mjs`.
Project in the tutorial account: "pRF mapping tutorial" (`6b18c06e0931a8a2422ea200`). Preview on port 8778.

## Findings (checked 2026-12-08)

- **The old text's App does not run.** "pRFs / Benson14-Retinotopy" `6115c829a5a04c2a80f9e7f7`
  (gamorosino/app-benson14-retinotopy v1.3) has no public resource that offers it: 2.5 % success over 217 requests.
  The App it replaced, "pRFs / Benson14-Retinotopy - Deprecated" `5cc4cd3f4ed9df00317f621d`
  (davhunt/app-benson14-retinotopy), runs on quartz @ IU: 89 % success over 4 424 requests, about 8 min. The
  tutorial uses it and says why. (A decision for the user: re-enable the new App on a public resource, or un-deprecate.)
- Old text's "FreeSurfer 7.3.2" link is FreeSurfer 7.1.1 `5fe1056057aacd480f2f8e48`.
- Benson14 outputs: `neuro/prf` (polarAngle, eccentricity, rfWidth, varea NIfTI + surfaces + prf_surfaces), `neuro/parcellation/volume`
  `varea` (12 visual areas), `neuro/parcellation/surface` `varea_surf`. No variance explained: it is a prediction.
- **Data.** The practice projects hold no retinotopy scans. Searched brainlife.io as the tutorial account:
  - "HCP 7T / Retinotopy (pRF)" `5afc7d24322997002773ed19`: private, HCP data-use terms; not usable.
  - 30 `neuro/stimulus` datasets exist, none visible to the tutorial account.
  - Public `neuro/prf` datasets (UCLA ds000030 project) are Benson14 outputs, not measured.
  - CC0 retinotopy datasets indexed for OpenNeuro import: ds004698 (CHN, log-bar; with fMRIPrep, FreeSurfer,
    stimuli and measured pRF fits incl. variance explained), ds004440 (Stanford checkerboard), ds004091, ds001768.
    None comes with a brainlife `neuro/stimulus` dataset.
- Data-driven pRF Apps on public compute: only "pRFLife with mrTools" `5e9613ce6365e976b7471d50` (davhunt/app-prfv2),
  32 % success, about 24 h mean. "AnalyzepRF on volume" `5cae3ef776cdaa0030b9232b` and "pRFLife mrTools"
  `5afc9831322997002773ed1c` have no public resource. Not run (no stimulus dataset, one-subject budget, low success).
- **Practice data:** FreeSurfer 7.1.1 of subject `tutorial3` in "Brainlife User Tutorial" (`68dcaed42fecddc8fa6f9095`),
  copied into the project. Learners who did the Anatomy tutorial can use their own FreeSurfer instead.
- **Measured maps shown, not run:** a figure rendered from CHN ds004698 sub-01's published fits (CC0; polar angle,
  eccentricity, variance explained on the inflated surface), so learners see what a measured pRF map and its
  variance explained look like.

## Steps

1. Copy a FreeSurfer reconstruction into your project.
2. Add Benson14 Retinotopy (Stage to process → Add App, deprecated Apps shown).
3. Follow the run and find its outputs.
4. Read the polar angle and eccentricity maps (PRF viewer).
5. Find V1, V2 and V3 (visual areas, pRF size; the r2 mask).
6. Compare with a measured pRF map: variance explained, and what a real pRF experiment needs.

## Tasks

- [x] Project, copy, launch Benson14 on tutorial3.
- [x] Explore screens with throwaway scripts; capture module; open every image.
- [x] Diagram SVGs and measured-map figure; rewrite the page; `tests/prf.test.mjs` fails first then passes.
- [x] Build, serve on port 8778, report.

## Found while capturing

- The Benson14 run makes three outputs but only `prf` and `parcellation/volume` are archived to 2. Data;
  `parcellation/surface-deprecated` passes validation and is not filed.
- The PRF viewer (brainlife.io/ui/prfview) colours polar angle for a 0–360° convention. Benson14 writes 0–180° from
  the upper vertical meridian, so with `symmetric_pang` on the two hemispheres get different colours for the same
  angle and the colour wheels are wrong for this data. The page has learners turn it off and read the bar 0–180
  (green upper, blue horizontal, magenta lower). Eccentricity above the bar's top (90th percentile) wraps to magenta
  and then black.
- The App's `r2.nii.gz` is a mask of the visual areas, not a goodness of fit (its own run.sh says so); the page says so.
- The medial pictures hide the right hemisphere (set on the viewer's three.js scene); learners get the overview
  from the controls and by dragging.
