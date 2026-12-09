# Self-paced tutorial: Pipeline Automation — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `content/tutorial/anat-t1-pipeline-tutorial.md` (slug `pipeline`) as a self-paced course on the
components, capture tools and style of the Introduction: one automation (a pipeline rule) runs FSL Anat on every
subject's T1 in a project, then picks up a subject added later.

**Architecture:** No new page components and no shared-code changes. A capture module `scripts/capture/pipeline.mjs`
(phases `setup`, `activate`, `running`, `results`, `newdata`) reuses `run.mjs`, `session.mjs` and `shared.mjs`.

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Everything in the Introduction plan's Global Constraints still holds (interface at connects.brainlife.io,
  tutorial account only, no faces, no other people's names, media budgets, nothing pushed).
- The tutorial sits near the end of the Tutorials menu: it assumes the Introduction (projects, copying data, running
  one App by hand) and that the learner has seen Anatomy. It does not teach FreeSurfer or chain long Apps.
- Compute (exception agreed in the task): the tutorial account's project **Pipeline automation tutorial**
  (`6b1886f30931a8a2422b9f05`) holds the T1s of test001, test002 (run-01) and test003; one rule runs **FSL Anat (T1)**
  (`5e3c87ae9362b7166cf9c7f4`, v1.1; reorient, crop, bias on; the App's default archived outputs) on them. test004's
  T1 is copied in afterwards to show the rule picking up new data: four FSL Anat runs in all. Nothing longer.
- The old text's three-automation chain (FSL Anat → FreeSurfer → MaTT) becomes a short "chaining" section with no
  runs: how a second automation's input filter (annotations, datatype tags) picks up the first one's outputs.

## Review Focus

1. **Labels**: every label checked on the live Pipeline screens (2026-12-08): **+ Automation**, *Add New Automation
   to Pipeline*, the four wizard stages, *Global Subject & session filters*, *N matching datasets*, *Archive this
   output*, **Complete**, the automation's window (**All automations**, the Active/Inactive switch, **Processes**,
   the summary tabs).
2. **New rules start Inactive**: the text says so and has its own step; otherwise a learner waits for runs that never
   come.
3. **Archive this output is also the "is this subject done?" test**: the text explains that a rule runs for a
   subject when an archived output is missing.
4. **test002 has two T1s** in the Tutorial project: the learner copies run-01 only; *If it failed* explains the
   "Requires attention" case when two inputs match.

## Tasks

- [x] Recon: the old text, the Pipeline screens, the App (id, version, settings, outputs), the data.
- [x] Project, data (3 T1s), capture `setup` (wizard shots, clip that creates the rule) and `activate` (the switch:
  starts three runs).
- [x] Background and diagram (`public/tutorials/pipeline/flow.svg`): rule = App + version + settings + input
  matching + outputs; runs per subject; provenance. References: Hayashi 2024 (brainlife), Botvinik-Nezer 2020
  (NARPS), Kennedy 2019 (everything matters), Jenkinson 2012 (FSL).
- [x] Capture `running` (graph and the automation's summary tabs while runs are under way; Processes), `results`
  (Complete tab, outputs in 2. Data with the annotation, one output's provenance), `newdata` (test004 copied in; the
  rule's new run).
- [x] Rewrite the tutorial; `tests/pipeline.test.mjs` fails first, then passes; `npm test`, eslint clean.
- [x] Build, serve on port 8775, report.

## Found while building (2026-12-08)

- Data **copied** into a project keeps its source's `update_date`, and the legacy rule handler
  (`warehouse-next/bin/rule_handler.js`) only re-examines a rule when a dataset's `update_date` is newer than the
  rule's `handle_date`. So a copied subject is not picked up until the rule changes. Step 6 tells the learner to
  switch the automation off and on; the `newdata` capture does the same. Worth a warehouse-next issue.
