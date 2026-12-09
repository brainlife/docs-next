# Self-paced tutorial: Clairvoy — Plan

**Goal:** Rebuild `content/tutorial/using-clairvoy.md` as a self-paced tool tutorial: what Clairvoy predicts and the
science behind it (Bertò et al. 2024), the data it needs (FA tract profiles of 16 tracts), how to make that data
(ezBIDS → DWI pipeline), running the App and reading its message. Keeps the YouTube walkthrough.

**Architecture:** No new page components. Capture module `scripts/capture/clairvoy.mjs`, media in
`public/tutorials/clairvoy/` (pipeline diagram SVG), page test `tests/clairvoy.test.mjs`.

## Findings (checked 2026-12-08)

- App: Clairvoy `64d62738e4d2e9108d7ab094` (brainlife/app-predict-ppcs@main), 83 % success, under 2 min. Input:
  `neuro/tractmeasures` tagged `profiles`; **no output datasets**: the result is a message (product.json),
  "This injury is at low/high risk of developing PPCS". The old text's "Visualize the output dataset" was wrong.
- Features: mean FA over nodes 10–89 of 100-node profiles for 16 tracts (`significant_tracts.txt`), pretrained
  scikit-learn logistic regression `clf_LR_16`.
- Upstream pipeline (ezBIDS "Send to brainlife and run DWI Pipeline", warehouse `SUPPORTED_PIPELINES.DWI`): QSIPrep
  `5dc1c2e57f55b85a93bd3021`, MRtrix3 ACT `5e9dced9f1745d6994f692c0`, FreeSurfer 7.1.1 `5fe1056057aacd480f2f8e48`,
  White Matter Anatomy Segmentation `5cc73ef44ed9df00317f6288`, Remove Tract Outliers `5cc9eca04b5e4502275edba6`,
  Tract Analysis Profiles `5ed02b780a8ed88a57482c92` (same Apps as the paper's Table 1).
- **Data:** the public tutorial projects hold no tract profiles. Per the task brief, Clairvoy is not run; the
  pipeline (about 15 h of chained Apps with 28–83 % success rates) is not run either. The paper's derivatives
  (public project `63b2ecb0daffe2c2407ee3c5`, 73 tract-profile datasets, linked from the paper's abstract) would let
  a learner run Clairvoy in minutes: a decision for the user.

## Steps

1. Meet the App (its page, input, no outputs).
2. Turn scans into BIDS with ezBIDS and send them with the DWI pipeline.
3. Follow the pipeline to tract profiles (3. Processing → Pipeline).
4. Run Clairvoy on the tract profiles.
5. Read the prediction and its limits.

## Tasks

- [ ] Capture what does not need tract profiles; open every image.
- [ ] Diagram SVG; rewrite the page; `tests/clairvoy.test.mjs` fails first then passes.
- [ ] Build, serve on port 8774, report what is missing.
