# Self-paced tutorials 11a and 11b: ezBIDS and Mobile — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `content/tutorial/ezBIDS.md` (slug `ezbids`) and `content/tutorial/mobile.md` (slug `mobile`) as
self-paced tool tutorials in the Introduction's shape, with "Why" written as "What this tool is for".

**Architecture:** No new page components. Two capture modules, `scripts/capture/ezbids.mjs` (desktop, 1440×900, at
brainlife.io/ezbids) and `scripts/capture/mobile.mjs` (phone, 390×844, at connects.brainlife.io). Both reuse
`run.mjs` and `session.mjs`; the phone needs touch/mobile emulation in `openSession` (a small option, test first).

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Everything in the Introduction plan's Global Constraints still holds: tutorial account only, no faces, no other
  people's names, media budgets, nothing pushed.
- Tutorial-account project for both: **Tools tutorial (ezBIDS and mobile)** `6b188d230931a8a2422c74f3` (private).
- No App runs except what a step teaches: ezBIDS's own conversion (on the ezBIDS server) and, if the "Send to
  brainlife.io" step is captured, the import that it starts.

## Recon (2026-12-08)

### ezBIDS

- Live at https://brainlife.io/ezbids/ (new landing page; **Get started** → `/ezbids/dashboard`, "Start a new
  conversion", **Choose folder…**). Pages: 1 Upload Imaging Data, 2 Dataset Description, 3 Subjects/Sessions,
  4 Series Mapping, 5 Events, 6 Dataset Review, 7 Deface (Optional), 8 Participants Info (Optional), 9 Finalize,
  10 Feedback. Signing in uses the brainlife.io token in localStorage (the capture session sets it).
- Data: the ezBIDS team's public sample, "ezBIDS_tutorial_data" (Google Drive folder linked from the old tutorial,
  two subjects, NIfTI/JSON from dcm2niix plus `logs/` CSVs for the `bart` task; 238 MB). Downloadable without an
  account; verified complete (56 imaging files, 4 CSVs). No DICOMs in it: ezBIDS accepts dcm2niix output too. A
  public DICOM set exists (neurolabusc/dcm_qa_xa30, used by aimport's examples) but has no events and a single
  subject, so it teaches less; mentioned as "try with DICOMs".
- Upload through Playwright works (`setInputFiles(<folder>)` on the hidden `webkitdirectory` input); analysis takes
  about 2 minutes.
- Live behaviour that differs from the old text (the tutorial follows what is live):
  - Dataset name starts as *Untitled*; Authors is a tag input.
  - Series Mapping: field-map groups #2/#3 show "1 warning" until IntendedFor is set to the two `func/bold` groups.
  - **Dataset Review blocks Next** ("Please correct all issues."): sub-02's two field maps get `#3 fmap/epi` added
    to their IntendedFor when the series-level IntendedFor is set (sub-01's are correct). Removing that entry in
    Dataset Review fixes it. Looks like an ezBIDS bug; the tutorial shows the fix and it is reported to the user.
  - **Deface: "No defacing tool is available on this server."** Run Deface is disabled. The tutorial says so and
    points to defacing before sharing (aimport/ezBIDS desktop, or pydeface/quickshear).
  - **Finalize's bids-validator output shows `QUICK_VALIDATION_FAILED`** pointing at a hidden folder named after
    the session, although the tree is BIDS. Checked by validating the downloaded dataset with bids-validator
    1.14.8 locally. Reported to the user; the tutorial says how to validate the download yourself.
  - Re-opening a session by its link starts again at page 1 (edits are not restored), so a learner should finish in
    one sitting; the capture does too.
  - **Send to Brainlife.io** opens brainlife.io's older project page (`brainlife.io/projects#ezbids=<session>`) in a
    dialog. Explored during capture; captured only if it imports into the project.
- Guide page `/using_ezBIDS` (`EzBidsGuide.tsx`, content `content/using_ezBIDS.md`, YouTube `mY3_bmt_e80`): a
  reference manual (primer, every page's fields, local install, FAQ, citation). **Decision: the tutorial links to it
  for depth and does not absorb it**; the guide stays as it is.

### Mobile

- The old text describes the native **brainlife.io app** (private repo brainlife/mobile, Expo/React Native). It is
  on Google Play (`com.brainlife.mobile`, updated 2026-12-01); it is **not** on Apple's App Store (lookup empty);
  brainlife.io/mobile's store buttons link to `#`. The app's screens cannot be captured here (no simulator or
  emulator, and the screens in `public/img/mobile/` predate the app's 2026 dark theme).
- connects.brainlife.io at 390×844: the left menu takes 60 % of the screen until collapsed with its ☰ button; with
  it collapsed, Dashboard, projects, Data and Processing are usable. This is what every learner has on any phone.
- **Decision:** the tutorial teaches following your work from a phone through the web interface (captured live at
  phone size), with one step on the Android app (what it does today, from its source, linked to Google Play, no
  screenshots). The old app-only steps that can't be verified (playgrounds, validator screen, automations wizard)
  are dropped.

## Tasks

### Task 1: ezBIDS capture
- [ ] `scripts/capture/ezbids.mjs`, phase `convert`: landing (signed out and in), dashboard, upload (progress and
      "Analysis complete!", with the Metadata tab selected: the NIfTI viewer shows a face), each page with a ring on
      the control used, Series Mapping edits (acquisition `mprage`, IntendedFor), Events upload and column mapping,
      Dataset Review fix, Deface (unavailable), Participants Info, Finalize result, Download BIDS. Clips: upload, and
      IntendedFor. Data folder from `EZBIDS_DATA` (not committed).
- [ ] Phase `send`: Send to brainlife.io into the project, if it works.
- [ ] Open every image; no face anywhere (the NIfTI viewer and NiiVue panels are never shown with an anatomical image).

### Task 2: ezBIDS page
- [ ] Background: what BIDS is and why (Gorgolewski 2016), what ezBIDS does (Levitas 2024), dcm2niix (Li 2016),
      diagram `public/tutorials/ezbids/flow.svg` (DICOM/NIfTI → ezBIDS pages → BIDS → brainlife/OpenNeuro).
- [ ] Steps: get the data; upload; describe the dataset; subjects; series mapping; events; review; deface and
      participants; finalize and check; use the result (download, template, brainlife.io, OpenNeuro).
- [ ] `tests/ezbids.test.mjs` fails first, then passes.

### Task 3: Mobile capture and page
- [ ] `openSession({ device })` option (test first), phone shots at 390×844 with touch.
- [ ] `scripts/capture/mobile.mjs`: dashboard with the menu open and collapsed, My Projects, the project's Data,
      Processing and a run's status and log, a dataset's details; every claim checked at that size.
- [ ] Page and `tests/mobile.test.mjs`.

### Task 4: Hand-off
- [ ] Build, serve on port 8773, report.
