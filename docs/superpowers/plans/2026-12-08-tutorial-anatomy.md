# Self-paced tutorial 2: Anatomy (T1w) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `content/tutorial/t1w-preprocessing.md` as a self-paced course on the components, capture tools and
style of the Introduction (#17, #18), from aligned T1 to cortical surfaces, parcellations, regional measures and a
first comparison across four subjects.

**Architecture:** No new page components. Real runs for four subjects in the tutorial account give the screenshots
and the reference results; a public reference project lets learners skip FreeSurfer's hours-long wait. A new capture
module `scripts/capture/anatomy.mjs` reuses `run.mjs`, `session.mjs` and the Introduction's helpers (moved to a
shared module where both use them).

**Tech Stack:** as the Introduction; FreeSurfer 7.3.2, Multi-Atlas Transfer Tool and Compute Anatomical Statistics on
brainlife's public compute; the project's Jupyter notebooks (4. Analysis) for the group step.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Everything in the Introduction plan's Global Constraints (`docs/superpowers/plans/2026-12-08-tutorial-introduction.md`) still holds: interface at `https://connects.brainlife.io`, tutorial account only, no faces, no other people's names, media budgets, nothing pushed without the user seeing the page.
- Decided by the user (2026-12-08): run the pipeline on **four subjects** on public compute; give learners a **shortcut**: launch FreeSurfer to learn how, then copy a finished result from a public reference project and carry on.
- Apps (checked 2026-12-08): FSL Anat (T1) `5e3c87ae9362b7166cf9c7f4`; **FreeSurfer 7.3.2 `62fa925519b13f0a0edd5c7c`** (the old text linked `5fe1056057aacd480f2f8e48`, which is 7.1.1); Multi-Atlas Transfer Tool `6016dcdc321a4aafce6decd5`; Compute Anatomical Statistics `64a32d3a3a63cf17374f6e75`.
- Data: tutorial project `6b1866260931a8a242272edf` holds the T1s of test001–test004 (test002 = run-01) copied from "Tutorial" `5e7638f6de643b02832a8246`.
- The tutorial starts where the Introduction ends (an aligned T1 in the learner's project); it does not repeat FSL Anat beyond a short recap.

## Review Focus

1. **A FreeSurfer run that fails on a learner's own copy**: the tutorial still gets them to the end (the shortcut), and *If it failed* names FreeSurfer's common failures (Talairach, skull-strip) with the settings that address them.
2. **Surface and parcellation views that show a face**: surface renderings of the pial surface are fine; volume slices follow the Introduction's rule (coronal, axial above the eyes).
3. **The reference project changes or disappears**: every link to it is one constant in the capture script and one link in the text; the page test checks the link is present.
4. **Group results with four subjects**: the text is explicit that four subjects show the method, not a finding.
5. **Two tutorials' capture code drifting apart**: shared helpers live in one module with the Introduction's tests still passing.

---

### Task 1: Runs for four subjects and the reference project

- [ ] Wait for FSL Anat (test002–test004) and FreeSurfer (all four, chained by the background launcher). Record each run's time and outcome in the ledger.
- [ ] For each subject with a finished FreeSurfer: run Multi-Atlas Transfer Tool, then Compute Anatomical Statistics on its outputs (settings chosen after reading each App's config; record them).
- [ ] Create a **public** project in the tutorial account, *brainlife tutorials: reference results*, and copy into it, per subject: the aligned T1, the FreeSurfer output, the parcellation and the statistics. Its description says what it is for and links the tutorials.
- [ ] Rerun failed runs once; if a subject fails twice, drop it and say so in the text (three subjects still show the method).

### Task 2: Shared capture helpers

**Files:** Create `scripts/capture/shared.mjs`; modify `scripts/capture/introduction.mjs`.

- Move `settle`, `findProject`, `findProcess`, `viewerFrame`, `raiseAxial`, `moveTo`, `brainPanels`, `openViewer`, `setting` and the API helpers into `shared.mjs`, parameterised by project title and process name.
- [ ] `npm test` passes; `npm run capture -- introduction --phase results` still produces the same files (compare names and sizes within 20 %).

### Task 3: Capture the Anatomy tutorial

**Files:** Create `scripts/capture/anatomy.mjs`.

Phases: `launch` (staging the aligned T1 and adding FreeSurfer 7.3.2: its settings and what each is for, the run starting), `shortcut` (copying a finished FreeSurfer result from the reference project), `results` (FreeSurfer outputs: surfaces in the browser viewer, the parcellation on the surface, the run log's stages), `parcellation` (maTT launch and result), `stats` (statistics launch, the table it makes), `group` (opening a notebook in 4. Analysis, a plot of one measure across the four subjects), `automation` (a pipeline rule that runs FreeSurfer for every new T1: creating it and its list of runs).

- [ ] Explore each screen as the tutorial account before writing selectors (labels checked against brainlife-lite and the live site).
- [ ] Every shot: ring on the control to use; no faces (surface renders and above-the-eyes slices only); other people's names blurred.
- [ ] Run each phase as its runs become available; open every image before committing.

### Task 4: Rewrite the Anatomy tutorial

**Files:** Modify `content/tutorial/t1w-preprocessing.md`; Create `tests/anatomy.test.mjs` (the Introduction's page checks, made reusable for any tutorial in `tests/tutorialPage.mjs`).

Decisions (copy is the author's):
- Front matter: Beginner–Intermediate; before: the Introduction tutorial; about 60–90 min of work plus FreeSurfer's wait (or the shortcut); captured date.
- Background: what FreeSurfer reconstructs and why surfaces (cortex as a folded sheet; thickness and area), what a parcellation is and why several atlases exist (Desikan–Killiany, Destrieux, HCP-MMP via maTT), what regional statistics are for; one diagram of T1 → FreeSurfer → parcellation → statistics → group. References: Dale, Fischl & Sereno 1999; Fischl 2012; Desikan et al. 2006; Glasser et al. 2016; Hayashi et al. 2024.
- Steps: recap and stage the aligned T1; run FreeSurfer (settings explained); the wait and the shortcut; look at the surfaces and the parcellation; map more atlases (maTT); compute regional statistics; compare four subjects in a notebook; automate it for a whole study (pipeline rule).
- Each step: Why, actions with ringed screenshots or clips, You should see (expected images, including what a failed reconstruction looks like), Check yourself, If it failed.
- [ ] Page test fails first (built page missing the new structure), then passes; `npm test` and lint clean.

### Task 5: Review and hand-off

- [ ] Independent whole-branch review (most capable model); fix Critical and Important findings with a failing test first where code changes.
- [ ] Show the user the built page; open the PR only after they have looked; ask before merging.

---

## Findings and decisions while building (2026-12-09)

- **Runs (tutorial account, project `6b1866260931a8a242272edf`).** FSL Anat finished for all four subjects (46–75 min).
  FreeSurfer 7.3.2 with default settings (hippocampal, thalamicnuclei, localGI off): test001 238 min, test004 180 min;
  test002 and test003 still running at 04:30 UTC. Launched with the Node `bl`, so each run is its own "(CLI) …" process.
- **maTT does not archive `parc-surf-verts`.** maTT 0.0.10 writes `parc-surf-verts/lh.*.gii, rh.*.gii` flat; the
  datatype `neuro/surface/vertices` (catalog validator, `brainlife/validator-catalog` 8afac104) requires `left/` and
  `right/` folders, so validation reports `right: expected a directory`, `left: expected a directory` and no archive
  task is made. In the process editor the output stays usable (NOT SAVED): Compute Anatomical Statistics added in the
  **same process** picks it up, and that App only reads the FreeSurfer surfaces and the annotation (`left_surf` is
  read into a variable it never uses). The tutorial therefore keeps maTT and the statistics in one process.
- **Statistics launched through the interface** (the wizard picks the unsaved maTT outputs; the CLI can only pass
  archived datasets).
- **Reference project** `6b18d40b0931a8a24230e49d` "brainlife tutorials: reference results", public and listed, filled
  per subject as runs finish.
- **Steps (final):** 1 four subjects' aligned T1s; 2 launch FreeSurfer; 3 the wait and the shortcut; 4 surfaces and
  parcellations; 5 the HCP-MMP atlas with maTT; 6 regional statistics; 7 compare four subjects in a notebook. Automation
  is a link to the Pipeline Automation tutorial (user decision), not a step.

### Status at hand-off (2026-12-09, about 05:45 UTC)

- [x] Runs for four subjects: FSL Anat 46–75 min; FreeSurfer 7.3.2 test001 238 min, test002 322 min, test003 291 min,
  test004 180 min; maTT 7–9 min each; Compute Anatomical Statistics 2–3 min each (test001 and test004 first failed in
  5 min with `oom_kill` while apptainer built `brainlife/freesurfer:7.2.0` into a SIF on quartz; a rerun worked).
- [x] maTT `parc-surf-verts` (neuro/surface/vertices) is never archived, for all four subjects: the catalog validator
  reports `right: expected a directory`, `left: expected a directory` (maTT 0.0.10 writes `lh.*.gii`/`rh.*.gii` flat).
  Workaround taught: statistics in the same process. Reported for an issue.
- [x] Reference project `6b18d40b0931a8a24230e49d` (public, listed): per subject the aligned T1, FreeSurfer, its three
  parcellation volumes, maTT's surface/data and HCP-MMP volume, and the parc-stats.
- [x] Shared helpers unchanged. `shared.datasetRow` only matches sizes shown with one decimal in MB (10–100 MB); the
  Anatomy module has its own row finder (pretty-bytes format, same-size rows told apart by subject).
- [x] Capture phases setup, launch, running, shortcut, results, parcellation, stats, group; figures from
  `anatomy-figures/` (surfaces, atlases, thickness, per-region and group plots).
- [ ] **Notebooks in 4. Analysis do not start for the tutorial account**: the task stays "No resource currently
  available" (`/resource/best?service=brainlife/ga-launcher` → nomatch). Step 7 therefore downloads the tables and
  says any Jupyter notebook works; the 4. Analysis path is shown but not proven. Reported.
- [ ] Review and hand-off (Task 5).
