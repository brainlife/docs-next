---
title: Functional MRI preprocessing
summary: Prepare a resting-state fMRI scan for analysis with fMRIPrep, and learn to tell from its report whether the result can be trusted. You correct head motion, slice timing and the scan's geometric distortion, and align it to the subject's anatomy.
time: about 75 minutes of work, plus about 2 hours waiting for fMRIPrep (and 6 to 8 more if you run FreeSurfer yourself)
level: Intermediate
captured: 2026-12-09
before:
- The Introduction to brainlife.io tutorial (projects, copying data, running an App)
- Useful but not required: the Anatomical preprocessing tutorial (FreeSurfer)
goals:
- Explain what the BOLD signal measures, and why a raw fMRI scan can't be analysed as it comes off the scanner
- Read the metadata fMRI preprocessing depends on (repetition time, slice timing, phase encoding, fieldmap echo times)
- Run fMRIPrep on a resting-state scan with the subject's T1 and FreeSurfer reconstruction
- Judge a run from fMRIPrep's report: distortion correction, alignment to the T1, motion and the carpet plot
- Find the preprocessed BOLD, its brain mask and its confounds, and say which confounds a later analysis needs
---
# Functional MRI preprocessing

## Background: what fMRI measures, and why it needs preparing

**What the signal is.** Functional MRI does not record neurons. When a brain region becomes more active, blood flow
to it rises more than its oxygen use, so the blood there carries relatively less deoxygenated haemoglobin.
Deoxygenated haemoglobin is paramagnetic: it disturbs the magnetic field around the vessels and darkens a
T2\*-weighted image. Less of it means a slightly brighter image. This is the **blood-oxygenation-level-dependent
(BOLD)** contrast[^ogawa]. It follows local neural activity, most closely the synaptic input to a region[^logothetis],
but slowly: the response peaks 4–6 seconds after the activity and is only a few percent of the image's intensity.

**What a scan is.** To follow that slow, small signal, an fMRI scan takes a whole-brain image every one to three
seconds for many minutes. The images are fast echo-planar images (EPI): each one is a stack of 2D slices, acquired one
after another. In this tutorial you use a **resting-state** scan: the participant lay still looking at a cross for 30
minutes (818 images, one every 2.2 s) while their brain's spontaneous activity was recorded. Regions that work
together fluctuate together at rest, and those correlations map the brain's networks[^biswal]. The scan comes from
the Midnight Scan Club, a study that scanned ten people for many hours each[^msc].

**Why it can't be analysed as it comes.** The few-percent BOLD changes are smaller than what the scan itself gets
wrong:

- **Head motion.** A head that moves by a millimetre shifts every voxel's content, and the intensity changes this
  causes are larger than the BOLD signal. Motion also produces correlations between regions that have nothing to do
  with the brain[^power2012].
- **Slice timing.** The slices of one image are taken at different moments, up to 2 s apart here, so the "same"
  time point is not the same time in every slice.
- **Distortion.** EPI is fast but very sensitive to small differences in the magnetic field. Near the air of the
  sinuses and ear canals, the field is uneven and the image is stretched or squashed along one direction, so the
  frontal and temporal lobes are out of place[^jezzard].
- **Position.** The BOLD images are low resolution (here 4 mm voxels) and have little anatomical contrast. To know
  which voxel is which part of the brain, they must be aligned to the subject's high-resolution T1 image.

**fMRIPrep** is the tool that undoes all of these[^fmriprep]. It chains well-tested methods from several software
packages (FSL, ANTs, FreeSurfer, AFNI) into one pipeline that adapts to the data it is given, and it writes a visual
report of every step so you can check each one. Its outputs are the corrected scan, a brain mask and a table of
**confounds**: signals that track motion and noise, which a later analysis removes. It deliberately stops there: no
smoothing, no filtering, no removing of confounds, because those choices depend on the analysis[^protocol].

![What fMRIPrep does to a BOLD run: the anatomy and the BOLD run (and a fieldmap, when one can be used) go through seven stages to four outputs](/tutorials/fmri-preprocessing/pipeline.svg)

The result is a scan you can trust to be in the right place: the BOLD image, corrected, lying exactly on the
subject's anatomy.

![The result of this tutorial: test002's preprocessed BOLD reference, with the grey–white (blue) and pial (red) boundaries of their T1 on top (coronal and axial slices)](/tutorials/fmri-preprocessing/report-coreg.webp)

In this tutorial you run fMRIPrep on one resting-state scan and check each stage in its report.

## Step 1: Make a project and copy the data {time=10 min}

!!! why
    You keep this study in its own project so the data, the runs and their record stay together, as in the
    Introduction. fMRIPrep needs the BOLD scan and the subject's T1 image (the anatomy everything is aligned to).
    Many studies also record a **fieldmap**, a short scan that measures the magnetic field so the distortion can be
    undone. Of the four subjects in the Tutorial project, only **test002** has all three, so you use test002.

1. In **My Projects**, select **+ Project**, give it a title (for example *fMRI preprocessing tutorial*) and a
   description, and select **Create project**.

    ![Creating the project](/tutorials/fmri-preprocessing/create-project.webp)

2. Open the public **Tutorial** project's data with [this direct link](https://connects.brainlife.io/projects/5e7638f6de643b02832a8246/data).
   Under **test002** (source *Datalad OpenNeuro/ds000224*), tick three rows:
    - **anat/t1w** with annotation **run-01** (the first of test002's two T1s),
    - **func/task** with annotation **task-rest** (the resting-state BOLD scan),
    - **fmap** (the fieldmap).

3. Select **Copy (3)** above the table.

    ![test002's T1, BOLD scan and fieldmap ticked, and the Copy button](/tutorials/fmri-preprocessing/copy-select.webp)

4. Choose your project and select **Submit**.

    ![Choosing your project as the destination](/tutorials/fmri-preprocessing/copy-choose-project.webp)

!!! video "Ticking test002's three datasets and choosing where to copy them"
    src: /tutorials/fmri-preprocessing/copy-data-clip.mp4
    poster: /tutorials/fmri-preprocessing/copy-data-clip.webp

!!! see
    Your project's **2. Data** tab with three rows for **test002**: `anat/t1w` (run-01), `func/task` (task-rest)
    and `fmap`.

    ![The three copied datasets in your project](/tutorials/fmri-preprocessing/data-after-copy.webp)

!!! failed
    - **You copied test004's scan.** test004 also has a `func/task` row, but no fieldmap. Its source is *InterTVA*;
      test002's is *Datalad OpenNeuro/ds000224*. Delete the wrong row (tick it, **Delete**) and copy again.
    - **No size shows for the test002 rows.** That is expected: the files stay in the OpenNeuro dataset they came
      from (ds000224) and are fetched when an App needs them.

## Step 2: Read what the scanner recorded {time=10 min}

!!! why
    Every correction fMRIPrep makes depends on numbers the scanner wrote next to the images, the **sidecar**
    metadata of the BIDS standard[^bids]. If they are missing or wrong, fMRIPrep skips the correction or, worse,
    applies it wrongly:

    - **RepetitionTime** (2.2 s): the time between whole-brain images.
    - **SliceTiming**: when, within those 2.2 s, each slice was taken. Slice-timing correction uses it.
    - **PhaseEncodingDirection** (`j-`) and **EffectiveEchoSpacing**: the direction along which the image is
      distorted, and by how much per unit of field error. Distortion correction uses both.
    - **EchoTime1** and **EchoTime2** of the fieldmap: it measures the field from the phase difference between two
      images taken at these two echo times.

1. On **2. Data**, select the `func/task` row (not its icons) to open the dataset, and open the
   **Metadata/Sidecar** tab.

    ![The BOLD scan's sidecar: RepetitionTime, EffectiveEchoSpacing and the start of SliceTiming](/tutorials/fmri-preprocessing/bold-sidecar.webp)

2. Scroll through **SliceTiming** to the end, where **PhaseEncodingDirection** is. Then select **Close**.
3. Open the `fmap` row the same way, and its **Metadata/Sidecar** tab.

    ![The fieldmap's sidecar, with its two echo times at the end](/tutorials/fmri-preprocessing/fmap-sidecar.webp)

!!! see
    The BOLD scan: **RepetitionTime** 2.2, **EffectiveEchoSpacing** 0.00059, 36 values in **SliceTiming**
    (one per slice, between 0 and about 2.1 s), **PhaseEncodingDirection** `j-`. The fieldmap: **EchoTime1**
    0.00519 and **EchoTime2** 0.00765 seconds.

!!! check "SliceTiming starts 1.105, 0, 1.165, 0.06, … What does that tell you about the order in which the slices were taken?"
    That they were taken **interleaved**: slice 2 first (at 0 s), then slice 4 (0.06 s), and so on through the even
    slices, then the odd ones from 1.105 s. Neighbouring slices are about 1.1 s apart in time, which is why a
    correction is needed before comparing signals across slices.

!!! check "Why would fMRIPrep refuse to correct distortion if PhaseEncodingDirection were missing?"
    Distortion moves voxels along the phase-encoding direction only. Without knowing that direction (and whether it
    is `j` or `j-`) the fieldmap can't be turned into a displacement, so a correction could move voxels the wrong
    way.

## Step 3: Bring in the anatomy: an aligned T1 and FreeSurfer {time=5 min with the shortcut, or 6 to 8 hours}

!!! why
    fMRIPrep places the BOLD scan in the subject's anatomy, and on brainlife.io it takes that anatomy ready made:
    the T1 aligned by FSL Anat and the cortical surfaces FreeSurfer reconstructed from it. The surfaces matter: the
    alignment method fMRIPrep uses, **boundary-based registration**, lines up the BOLD image with the boundary
    between grey and white matter that FreeSurfer found[^bbr]. This is the same anatomy the
    [Introduction](/docs/tutorial/introduction-to-brainlife) and [Anatomical preprocessing](/docs/tutorial/t1w-preprocessing)
    tutorials make.

You can make this anatomy yourself, or copy it ready made. Both give the same datasets.

**Option A: the shortcut (5 minutes).** The public project *brainlife tutorials: reference results* holds test002's aligned T1
and FreeSurfer output, made exactly as in option B below.

1. Open its data with [this direct link](https://connects.brainlife.io/projects/6b18d40b0931a8a24230e49d/data).
2. Under **test002**, tick the `anat/t1w` row from **FSL Anat (T1)** (20.2 MB) and the `freesurfer` row
   (354 MB), select **Copy (2)**, choose your project and select **Submit**, as in step 1.

    ![test002's aligned T1 and FreeSurfer ticked in the reference project](/tutorials/fmri-preprocessing/shortcut-copy.webp)

**Option B: make it yourself (6 to 8 hours of waiting).**

1. On **2. Data**, tick your original `anat/t1w` row (run-01) and select **Stage to process (1)**; create a process named
   *Anatomy for fMRI* and add **FSL Anat (T1)** to it with **reorient**, **crop** and **bias** switched on and
   **Archive Output** ticked, exactly as in the Introduction's step 4. It takes about an hour.
2. When it finishes, add **Freesurfer 7.3.2** to the same process, with the T1 tagged `acpc_aligned` as its **t1**
   input, its settings left as they are, and **Archive Output** ticked. It took 5½ hours on test002.

!!! see
    New rows among your project's data, all for test002: the `anat/t1w` tagged `acpc_aligned` (20.2 MB) and the
    `freesurfer` dataset (354 MB). If you made them yourself you also have FSL Anat's other outputs and FreeSurfer's
    three parcellations, as here.

    ![The aligned T1 and the FreeSurfer output in your project](/tutorials/fmri-preprocessing/anat-ready.webp)

    FreeSurfer's boundaries follow test002's cortex: the grey–white boundary (blue) along the edge of the white
    matter, the pial surface (red) along the outside of the grey matter. These are the boundaries fMRIPrep aligns the
    BOLD scan to. (This picture comes from fMRIPrep's report, which you open in step 6.)

    ![test002's FreeSurfer boundaries on the aligned T1, coronal and axial](/tutorials/fmri-preprocessing/freesurfer.webp)

!!! failed
    - **FreeSurfer failed.** Read the end of its log. The most common cause is the Talairach check; add the App
      again with **notalcheck** switched on. The [Anatomical preprocessing](/docs/tutorial/t1w-preprocessing)
      tutorial explains FreeSurfer's settings and failures.

## Step 4: Run fMRIPrep {time=15 min}

!!! why
    One App run does all of fMRIPrep's stages (see the diagram above). The order matters: head motion is estimated
    first, on the raw images, because every later step needs to know where the head was in each image; slice timing
    is corrected next; then the distortion is estimated; boundary-based registration finds the position in the T1;
    then all these corrections are applied **in one resampling**, so the images are interpolated once instead of
    four times, and stay sharper.

    The settings choose where the output lives:

    - **space**: *T1w* keeps the scan in the subject's own anatomy, aligned to their T1. *MNI152NLin2009cAsym* or
      *MNI152NLin6Asym* warp it to a standard template brain[^mni], so many subjects can be compared voxel by voxel.
      The Functional network neuroscience tutorial works in each subject's own space, so you choose *T1w*.
    - **resolution**: *original* keeps the scan's own 4 mm voxels.
    - **aroma** adds ICA-AROMA, a second way of finding motion in the data[^aroma]. It adds to the run's time and
      is not needed here, so leave it off.
    - **skipbidsvalidation** skips the check that the data follows BIDS. Leave it off: the check catches missing
      metadata before hours of computing.

    **Distortion without a fieldmap.** fMRIPrep can't use this practice fieldmap yet: brainlife.io keeps its echo
    times in the dataset's metadata (you saw them in step 2), but fMRIPrep reads them from a `phasediff.json` file
    that this dataset doesn't have, and stops at its BIDS check. So you leave the **fmap** input empty. fMRIPrep
    then corrects the distortion without a fieldmap ("SyN-SDC"): it warps the BOLD reference, only along the
    phase-encoding direction, until its shape matches the T1, which has no such distortion[^synsdc]. It is less exact
    than a measured fieldmap, but much better than no correction.

1. Create a process for fMRIPrep: on **2. Data**, tick the `func/task` row, select **Stage to process (1)**,
   choose **Create a new process**, name it *fMRI preprocessing* and select **Add and open editor**.
2. In the editor, select **Add Data**, tick the aligned T1 (`anat/t1w` from **FSL Anat (T1)**, tagged
   `acpc_aligned`: hover over its **+2** to check; here it is the 20.2 MB one) and the `freesurfer` row, and select
   **Import 2 data objects**.

    ![Adding the aligned T1 and FreeSurfer to the process](/tutorials/fmri-preprocessing/add-data.webp)

    The three inputs are now on the canvas.

    ![The process with its three inputs](/tutorials/fmri-preprocessing/editor.webp)

3. Select **Add App**. **Select App**: search for *fMRIPrep*, select the **fMRIPrep - Volume Output** card, then
   **Continue with fMRIPrep - Volume Output**. (**Only show compatible apps** is on, so the App appears only once all
   its required inputs are in the process.)

    ![Finding fMRIPrep - Volume Output](/tutorials/fmri-preprocessing/app-search.webp)

4. **Configure App Settings**: **space** *T1w* and **resolution** *original* are already chosen; leave them, and
   leave **skipbidsvalidation** and **aroma** unticked. Select **Next**.

    ![fMRIPrep's settings](/tutorials/fmri-preprocessing/app-settings.webp)

5. **Select Inputs**: brainlife.io fills each input with the matching dataset in the process. Check them, scrolling
   down: **t1w** the T1 tagged `acpc_aligned`, **fmri** the `func/task` scan, **freesurfer** your FreeSurfer output.
   **t2w** and **fmap** stay empty (both are optional). Select **Next**.

    ![The last inputs: FreeSurfer chosen, t2w and fmap empty](/tutorials/fmri-preprocessing/app-inputs.webp)

6. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

    ![Archive Output ticked](/tutorials/fmri-preprocessing/app-outputs.webp)

!!! video "Adding fMRIPrep to the process, from Add App to a requested run"
    src: /tutorials/fmri-preprocessing/launch-app-clip.mp4
    poster: /tutorials/fmri-preprocessing/launch-app-clip.webp

!!! see
    fMRIPrep on the canvas, linked to its three inputs on the left and its eight outputs on the right, and in the
    **Process** panel with the status **Requested** (here *No resource currently available to run this task..
    waiting..*: the computers that run fMRIPrep are busy and the run waits its turn), then **Running**.

    ![fMRIPrep requested](/tutorials/fmri-preprocessing/run-requested.webp)

!!! check "Why does fMRIPrep apply motion correction, distortion correction and the alignment to the T1 in one step instead of one after another?"
    Each resampling interpolates between voxels and blurs the image a little. Applying four corrections one after
    another would blur it four times. Combining the transforms and resampling once keeps the data as sharp as it
    can be.

!!! failed
    - **fMRIPrep can't be selected.** **Only show compatible apps** hides Apps whose required inputs aren't all in
      the process: check that the T1 and the FreeSurfer output are on the canvas.
    - **Failed within minutes, at the BIDS check.** If you chose the practice fieldmap as **fmap**, that is the
      cause (see above): add the App again with **fmap** empty.

## Step 5: Follow the run {time=about 2 hours of waiting}

!!! why
    fMRIPrep runs many programs on 818 images: about an hour and a half on test002, longer when the computers are busy. As in the Introduction, the run moves through
    **Requested**, **Running** and **Finished** or **Failed**, and its log is where to look when it fails. fMRIPrep's
    log names each stage as it starts (for example *bold_hmc_wf*, head motion; *sdc_estimate_wf*, distortion;
    *bold_reg_wf*, registration), so it also tells you how far the run has got.

1. Open **3. Processing** → **Processes** → *fMRI preprocessing*. The **Process** panel shows fMRIPrep's status.
2. When it says **Finished**, select **fMRIPrep - Volume Output** in the panel and open **Run config and logs**.

    ![The finished run: about an hour and a half here](/tutorials/fmri-preprocessing/run-finished.webp)

!!! see
    **Finished**, and on **2. Data** eight new datasets from **fMRIPrep - Volume Output**: the preprocessed BOLD
    (`func/task`, tagged `preprocessed`), two masks (`mask`, for the BOLD and for the T1), the confounds
    (`regressors`), the report (`html`, tagged `fmriprep`), the preprocessed T1, a transform and FreeSurfer's
    parcellation as a volume. The preprocessed BOLD is annotated `space-T1w`: it lies in the T1's space.

    ![fMRIPrep's outputs on 2. Data, the preprocessed BOLD marked](/tutorials/fmri-preprocessing/data-after-run.webp)

!!! failed
    - **Failed early, with a BIDS validation error.** The log says which file or field is wrong. Missing metadata
      (step 2) is the usual cause.
    - **Failed at the FreeSurfer stage.** The FreeSurfer output must come from the same T1 you gave as **t1w**.
      Choose the `acpc_aligned` T1 FreeSurfer ran on.
    - **Failed, out of memory or time.** Retry once with the circular arrows next to the status; long scans
      sometimes land on a busy computer.

## Step 6: Read fMRIPrep's report {time=20 min}

!!! why
    fMRIPrep always produces output; whether the output is right is for you to check. Its report shows each stage on
    this subject's images, and is the fastest way to catch a failed distortion correction, a misaligned scan or a
    run with too much motion before they spoil every later analysis[^protocol].

1. On **2. Data**, find the `html` row (tagged `fmriprep`) and select its **Visualize** (eye) icon, then **HTML Viewer**.
2. The report opens with a **Summary** of the subject and the scan, then a section per step. Move down to the
   functional section (*task-rest*).

    ![The html dataset's Visualize menu, with the HTML Viewer](/tutorials/fmri-preprocessing/report-open.webp)

!!! see
    The report opens with a **Summary** (subject, scans, output spaces, and *FreeSurfer reconstruction:
    Pre-existing directory*, the one you supplied), then an *Anatomical* and a *Functional* section, and at the end
    the **Methods**: a paragraph describing exactly what was done, with references, written for your paper.

    ![The top of test002's report](/tutorials/fmri-preprocessing/report-summary.webp)

    The functional section starts with what was done to this run: slice timing **Applied**, distortion correction
    **fieldmap-less, SyN-based** (step 4), registration with **bbregister**, and two *non-steady-state volumes* at the
    start (the first images, before the signal settles, which an analysis should drop).

    ![The run's summary in the report](/tutorials/fmri-preprocessing/report-func-summary.webp)

    **Distortion correction.** The *Susceptibility distortion correction* panel switches between the scan before and
    after correction when you hover over it. After correction the brain's outline follows the T1's grey–white
    contour (blue) more closely, most visibly at the front of the brain and at the bottom of the temporal lobes. The
    change is small: a fieldmap-less correction is cautious.

    ![test002's BOLD before (top) and after (bottom) distortion correction, coronal and axial](/tutorials/fmri-preprocessing/report-sdc.webp)

    **Alignment to the T1.** The *Alignment of functional and anatomical MRI data* panel overlays the T1's grey–white
    (blue) and pial (red) boundaries, found by FreeSurfer, on the BOLD reference. Good: the boundaries follow the
    edges of the BOLD image all round the brain, as here. Bad: the outline is shifted or rotated, or crosses the
    ventricles.

    ![test002's BOLD reference with the T1's boundaries](/tutorials/fmri-preprocessing/report-coreg.webp)

    **Motion and the carpet plot.** The *BOLD Summary* plot shows, over the run, the global signal (GS) and the mean
    signals of cerebrospinal fluid (GSCSF) and white matter (GSWM), **DVARS** (how much the whole image changed from
    one volume to the next) and **FD** (framewise displacement: how far the head moved), above a "carpet" of every
    voxel's signal, one row per voxel. Good: FD mostly low and a carpet without vertical bands. In test002's run the
    first two thirds are calm; in the last third FD spikes, DVARS rises with it, and the carpet shows vertical bands:
    movements that changed the signal everywhere at once.

    ![test002's carpet plot with its global signals, DVARS and FD](/tutorials/fmri-preprocessing/report-carpet.webp)

!!! check "The carpet plot shows a bright vertical stripe at minute 12, and FD has a spike at the same time. What happened, and what does it mean for a connectivity analysis?"
    The participant moved at minute 12, and the movement changed the signal in most voxels at once. Left in, such
    moments make every pair of regions look more correlated. Later analyses remove them, by regressing out the motion
    confounds or by dropping ("scrubbing") the high-FD volumes[^power2014].

!!! failed
    - **The report doesn't open.** The HTML Viewer starts a small viewer session: wait a minute and try again. You
      can also download the `html` dataset (download icon in its details) and open its `index.html`.
    - **The distortion correction says "fieldmap-less".** That is expected here: without a usable fieldmap,
      fMRIPrep estimated the distortion from the T1 (step 4).
    - **The report warns that this fMRIPrep version is flagged.** fMRIPrep 20.2.3 can misreport the BOLD-to-T1
      alignment when the supplied FreeSurfer reconstruction doesn't exactly match the T1 fMRIPrep prepared. Check
      the alignment panel with your own eyes, as above.

## Step 7: Look at the outputs and their confounds {time=15 min}

!!! why
    The preprocessed BOLD is the input to every later fMRI analysis, but it still contains motion, breathing and
    heartbeat effects: fMRIPrep measures them and leaves the decision of what to remove to you. The **confounds**
    table holds those measurements, one row per volume[^fmriprep]: the six motion parameters (three translations,
    three rotations), FD and DVARS, the mean signals of white matter and cerebrospinal fluid, and CompCor components
    (the main patterns of variation in voxels that can't contain neural signal)[^compcor]. Which ones to regress out
    is one of the most studied choices in resting-state fMRI[^ciric].

1. On **2. Data**, open the `regressors` dataset and its **Visualize** → **File Viewer** to see `regressors.tsv`:
   one column per confound, one row per volume (818 rows).
2. Download the preprocessed BOLD (`func/task`, tagged `preprocessed`) or open it with **Visualize** → **FSLeyes**
   to page through it.

!!! see
    The mean of the preprocessed BOLD over time (coronal and axial slices, inside the brain mask, in the T1's space).
    It looks like a blurry brain at 4 mm: grey matter brighter than white matter, the ventricles bright, and nothing
    outside the mask.

    ![test002's mean preprocessed BOLD image](/tutorials/fmri-preprocessing/bold-mean.webp)

    The motion confounds plotted over the 30 minutes: translations in millimetres, rotations in degrees (the table
    stores them in radians), and FD. test002's head drifted slowly, by about 2 mm and 1° by the end, with more
    movement in the last ten minutes. FD averages 0.22 mm; 422 of the 818 volumes are above 0.2 mm and 25 above
    0.5 mm.

    ![test002's head motion and FD over the run](/tutorials/fmri-preprocessing/motion-traces.webp)

!!! check "Half of test002's volumes have FD above 0.2 mm, a common threshold for dropping volumes. Should you throw half the run away?"
    Not without looking closer. FD here rises and falls quickly all through the run, even in the calm first part:
    that pattern comes largely from breathing, which shifts the magnetic field and makes the head look as if it moved,
    not only from real head movement. Studies of this very dataset (the Midnight Scan Club) filter that rhythm out of
    the motion parameters before computing FD, and keep far more volumes without harming the results[^gratton]. The
    movements in the last ten minutes, with DVARS rising and bands in the carpet, are real, and those volumes are the
    ones to flag.

!!! check "You want to correlate the signals of two brain regions at rest. Which columns of the confounds table would you use, and why not all of them?"
    A common choice is the six motion parameters (and their derivatives and squares), the white-matter and CSF signals
    or the first CompCor components, and FD to flag volumes to drop. Regressing out every column would also remove
    real signal and use up the data's degrees of freedom; benchmarks compare strategies on how well they remove
    motion effects while keeping the networks[^ciric].

!!! check "Why does fMRIPrep not smooth the data or remove the confounds itself?"
    Because those steps depend on the analysis. A network analysis, a task analysis and a surface analysis need
    different smoothing and different confound models; fMRIPrep stops at what every analysis needs[^fmriprep].

## What you did, and where to go next

You copied a resting-state scan and its fieldmap, read the metadata the corrections depend on, ran fMRIPrep with the
subject's T1 and FreeSurfer, and checked its distortion correction, its alignment and the run's motion in the report.
The result, a scan in the subject's anatomy with a table of confounds, is the starting point of any fMRI analysis.

- [Functional network neuroscience](/docs/tutorial/networkneuroscience-functional): average the preprocessed scan
  within the regions of a parcellation, remove confounds, and build a functional connectivity matrix.
- [fMRIPrep - Surface Output](https://connects.brainlife.io/apps/5dfceebd32bff0640ce27bbd): the same pipeline,
  writing the signal on the cortical surface (fsaverage or the subject's own surface) instead of in volume space,
  as the Human Connectome Project does[^hcp].
- The [fMRIPrep documentation](https://fmriprep.org) describes every stage and every output.

[^ogawa]: Ogawa S, Lee TM, Kay AR, Tank DW. Brain magnetic resonance imaging with contrast dependent on blood oxygenation. *PNAS* 87:9868–9872 (1990). [doi:10.1073/pnas.87.24.9868](https://doi.org/10.1073/pnas.87.24.9868)
[^logothetis]: Logothetis NK, Pauls J, Augath M, Trinath T, Oeltermann A. Neurophysiological investigation of the basis of the fMRI signal. *Nature* 412:150–157 (2001). [doi:10.1038/35084005](https://doi.org/10.1038/35084005)
[^biswal]: Biswal B, Yetkin FZ, Haughton VM, Hyde JS. Functional connectivity in the motor cortex of resting human brain using echo-planar MRI. *Magnetic Resonance in Medicine* 34:537–541 (1995). [doi:10.1002/mrm.1910340409](https://doi.org/10.1002/mrm.1910340409)
[^msc]: Gordon EM, Laumann TO, Gilmore AW, et al. Precision functional mapping of individual human brains. *Neuron* 95:791–807 (2017). [doi:10.1016/j.neuron.2017.07.011](https://doi.org/10.1016/j.neuron.2017.07.011)
[^power2012]: Power JD, Barnes KA, Snyder AZ, Schlaggar BL, Petersen SE. Spurious but systematic correlations in functional connectivity MRI networks arise from subject motion. *NeuroImage* 59:2142–2154 (2012). [doi:10.1016/j.neuroimage.2011.10.018](https://doi.org/10.1016/j.neuroimage.2011.10.018)
[^jezzard]: Jezzard P, Balaban RS. Correction for geometric distortion in echo planar images from B0 field variations. *Magnetic Resonance in Medicine* 34:65–73 (1995). [doi:10.1002/mrm.1910340111](https://doi.org/10.1002/mrm.1910340111)
[^fmriprep]: Esteban O, Markiewicz CJ, Blair RW, et al. fMRIPrep: a robust preprocessing pipeline for functional MRI. *Nature Methods* 16:111–116 (2019). [doi:10.1038/s41592-018-0235-4](https://doi.org/10.1038/s41592-018-0235-4)
[^protocol]: Esteban O, Ciric R, Finc K, et al. Analysis of task-based functional MRI data preprocessed with fMRIPrep. *Nature Protocols* 15:2186–2202 (2020). [doi:10.1038/s41596-020-0327-3](https://doi.org/10.1038/s41596-020-0327-3)
[^bids]: Gorgolewski KJ, et al. The brain imaging data structure, a format for organizing and describing outputs of neuroimaging experiments. *Scientific Data* 3:160044 (2016). [doi:10.1038/sdata.2016.44](https://doi.org/10.1038/sdata.2016.44)
[^bbr]: Greve DN, Fischl B. Accurate and robust brain image alignment using boundary-based registration. *NeuroImage* 48:63–72 (2009). [doi:10.1016/j.neuroimage.2009.06.060](https://doi.org/10.1016/j.neuroimage.2009.06.060)
[^mni]: Fonov V, Evans AC, Botteron K, et al. Unbiased average age-appropriate atlases for pediatric studies. *NeuroImage* 54:313–327 (2011). [doi:10.1016/j.neuroimage.2010.07.033](https://doi.org/10.1016/j.neuroimage.2010.07.033)
[^aroma]: Pruim RHR, Mennes M, van Rooij D, et al. ICA-AROMA: a robust ICA-based strategy for removing motion artifacts from fMRI data. *NeuroImage* 112:267–277 (2015). [doi:10.1016/j.neuroimage.2015.02.064](https://doi.org/10.1016/j.neuroimage.2015.02.064)
[^power2014]: Power JD, Mitra A, Laumann TO, Snyder AZ, Schlaggar BL, Petersen SE. Methods to detect, characterize, and remove motion artifact in resting state fMRI. *NeuroImage* 84:320–341 (2014). [doi:10.1016/j.neuroimage.2013.08.048](https://doi.org/10.1016/j.neuroimage.2013.08.048)
[^compcor]: Behzadi Y, Restom K, Liau J, Liu TT. A component based noise correction method (CompCor) for BOLD and perfusion based fMRI. *NeuroImage* 37:90–101 (2007). [doi:10.1016/j.neuroimage.2007.04.042](https://doi.org/10.1016/j.neuroimage.2007.04.042)
[^ciric]: Ciric R, Wolf DH, Power JD, et al. Benchmarking of participant-level confound regression strategies for the control of motion artifact in studies of functional connectivity. *NeuroImage* 154:174–187 (2017). [doi:10.1016/j.neuroimage.2017.03.020](https://doi.org/10.1016/j.neuroimage.2017.03.020)
[^hcp]: Glasser MF, Sotiropoulos SN, Wilson JA, et al. The minimal preprocessing pipelines for the Human Connectome Project. *NeuroImage* 80:105–124 (2013). [doi:10.1016/j.neuroimage.2013.04.127](https://doi.org/10.1016/j.neuroimage.2013.04.127)
[^synsdc]: Treiber JM, White NS, Steed TC, et al. Characterization and correction of geometric distortions in 814 diffusion weighted images. *PLoS ONE* 11:e0152472 (2016). [doi:10.1371/journal.pone.0152472](https://doi.org/10.1371/journal.pone.0152472)
[^gratton]: Gratton C, Dworetsky A, Coalson RS, et al. Removal of high frequency contamination from motion estimates in single-band fMRI saves data without biasing functional connectivity. *NeuroImage* 217:116866 (2020). [doi:10.1016/j.neuroimage.2020.116866](https://doi.org/10.1016/j.neuroimage.2020.116866)
