---
title: Functional MRI preprocessing
summary: Prepare a resting-state fMRI scan for analysis with fMRIPrep, and learn to tell from its report whether the result can be trusted. You correct head motion, slice timing and the distortion a fieldmap measures, and align the scan to the subject's anatomy.
time: about 75 minutes of work, plus 3 to 6 hours waiting for fMRIPrep
level: Intermediate
captured: 2026-12-08
before:
- The Introduction to brainlife.io tutorial (projects, copying data, running an App)
- Useful but not required: the Anatomical preprocessing tutorial (FreeSurfer)
goals:
- Explain what the BOLD signal measures, and why a raw fMRI scan can't be analysed as it comes off the scanner
- Read the metadata fMRI preprocessing depends on (repetition time, slice timing, phase encoding, fieldmap echo times)
- Run fMRIPrep on a resting-state scan with its fieldmap, a T1 and FreeSurfer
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

![What fMRIPrep does to a BOLD run: three inputs, seven stages, four outputs](/tutorials/fmri-preprocessing/pipeline.svg)

The result is a scan you can trust to be in the right place: the BOLD image, corrected, lying exactly on the
subject's anatomy.

![Example from FRMI PREPROCESSING: a preprocessed BOLD reference with the grey–white (blue) and pial (red) boundaries of the subject's T1 on top](/tutorials/fmri-preprocessing/example-coreg.webp)

In this tutorial you run fMRIPrep on one resting-state scan, with the fieldmap taken in the same session to correct
its distortion, and check each stage in its report.

## Step 1: Make a project and copy the data {time=10 min}

!!! why
    You keep this study in its own project so the data, the runs and their record stay together, as in the
    Introduction. fMRIPrep needs three kinds of data from the same session: the BOLD scan, the subject's T1 image
    (the anatomy everything is aligned to) and a **fieldmap** (a short scan that measures the magnetic field, used to
    undo the distortion). Of the four subjects in the Tutorial project, only **test002** has all three.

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

## Step 3: Bring in the anatomy: an aligned T1 and FreeSurfer {time=10 min, then hours of waiting or the shortcut}

!!! why
    fMRIPrep places the BOLD scan in the subject's anatomy, and on brainlife.io it takes that anatomy ready made:
    the T1 aligned by FSL Anat and the cortical surfaces FreeSurfer reconstructed from it. The surfaces matter: the
    alignment method fMRIPrep uses, **boundary-based registration**, lines up the BOLD image with the boundary
    between grey and white matter that FreeSurfer found[^bbr]. This is the same anatomy the
    [Introduction](/docs/tutorial/introduction-to-brainlife) and [Anatomical preprocessing](/docs/tutorial/t1w-preprocessing)
    tutorials make.

1. On **2. Data**, tick the `anat/t1w` row and select **Stage to process (1)**; create a process named
   *Anatomy for fMRI* and add **FSL Anat (T1)** to it with **reorient**, **crop** and **bias** switched on and
   **Archive Output** ticked, exactly as in the Introduction's step 4.
2. When it finishes (about 45 minutes), add **Freesurfer 7.3.2** to the same process, with the T1 tagged
   `acpc_aligned` as its **t1** input, its settings left as they are, and **Archive Output** ticked. FreeSurfer takes
   4 to 8 hours.

!!! see
    Two new rows among your project's data, both for test002, among FSL Anat's other outputs: an `anat/t1w` tagged
    `acpc_aligned` (source **FSL Anat (T1)**) and a `freesurfer` dataset (source **Freesurfer 7.3.2**).

    The aligned T1 looks like the one you made in the Introduction: upright, centred, evenly bright.

    ![Example from the Introduction tutorial (subject test001): a T1 aligned by FSL Anat, coronal and axial](/tutorials/introduction/viewer.webp)

    FreeSurfer's boundaries follow the cortex: the grey–white boundary (blue) along the edge of the white matter, the
    pial surface (red) along the outside of the grey matter. These are the boundaries fMRIPrep will align the BOLD
    scan to.

    ![Example from FRMI PREPROCESSING: FreeSurfer's grey–white (blue) and pial (red) boundaries on a T1, as fMRIPrep's report shows them](/tutorials/fmri-preprocessing/example-freesurfer.webp)

!!! note "Screenshot coming"
    This place will show the aligned T1 and the FreeSurfer output among your project's data. Needs the FreeSurfer run on test002 (running).

!!! failed
    - **FreeSurfer failed.** Read the end of its log. The most common cause is the Talairach check; add the App
      again with **notalcheck** switched on. The [Anatomical preprocessing](/docs/tutorial/t1w-preprocessing)
      tutorial explains FreeSurfer's settings and failures.

## Step 4: Run fMRIPrep {time=15 min}

!!! why
    One App run does all of fMRIPrep's stages (see the diagram above). The order matters: head motion is estimated
    first, on the raw images, because every later step needs to know where the head was in each image; slice timing
    is corrected next; the fieldmap gives the distortion; boundary-based registration finds the position in the T1;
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

1. Open **3. Processing** → **Processes** and create a process for fMRIPrep: on **2. Data**, tick the `func/task`
   and `fmap` rows, select **Stage to process (2)**, choose **Create a new process**, name it
   *fMRI preprocessing* and select **Add and open editor**.
2. In the editor, select **Add Data** and add the aligned T1 (`anat/t1w`, `acpc_aligned`) and the `freesurfer`
   dataset, so that all four inputs are on the canvas.

3. Select **Add App**. **Select App**: search for *fMRIPrep*, select the **fMRIPrep - Volume Output** card, then
   **Continue with fMRIPrep - Volume Output**.

4. **Configure App Settings**: set **space** to *T1w* and **resolution** to *original*. Leave
   **skipbidsvalidation** and **aroma** off. Select **Next**.

5. **Select Inputs**: check each input: **t1w** is the T1 tagged `acpc_aligned`, **fmri** the `func/task` scan,
   **freesurfer** your FreeSurfer output, and **fmap** the fieldmap (it is optional, so make sure it is chosen).
   Leave **t2w** empty. Select **Next**.

6. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

!!! note "Screenshot coming"
    This place will show the fMRI preprocessing process with its four inputs on the canvas. Needs the FreeSurfer output in the project.

!!! note "Screenshot coming"
    This place will show the fMRIPrep - Volume Output card in Select App. Needs all four inputs in the process.

!!! note "Screenshot coming"
    This place will show fMRIPrep's settings, with space T1w and resolution original. Needs all four inputs in the process.

!!! note "Screenshot coming"
    This place will show the four inputs chosen in Select Inputs. Needs the FreeSurfer output.

!!! note "Screenshot coming"
    This place will show Configure Outputs with Archive Output ticked. Needs the FreeSurfer output.

!!! note "Clip coming"
    This place will show a clip of the whole launch, from Add App to a requested run. Recorded when fMRIPrep is launched.

!!! see
    fMRIPrep on the canvas, linked to its four inputs and its outputs, and in the **Process** panel with the status
    **Requested**, then **Running**.

!!! note "Screenshot coming"
    This place will show fMRIPrep requested in the Process panel. Captured at launch.

!!! check "Why does fMRIPrep apply motion correction, distortion correction and the alignment to the T1 in one step instead of one after another?"
    Each resampling interpolates between voxels and blurs the image a little. Applying four corrections one after
    another would blur it four times. Combining the transforms and resampling once keeps the data as sharp as it
    can be.

!!! failed
    - **fMRIPrep can't be selected.** **Only show compatible apps** hides Apps whose required inputs aren't all in
      the process: check that the T1 and the FreeSurfer output are on the canvas.
    - **The fmap input is empty.** It is optional, so the wizard doesn't insist. Without it, fMRIPrep skips distortion
      correction. Choose the fieldmap before **Next**.

## Step 5: Follow the run {time=3 to 6 hours of waiting}

!!! why
    fMRIPrep runs many programs on 818 images, and takes hours. As in the Introduction, the run moves through
    **Requested**, **Running** and **Finished** or **Failed**, and its log is where to look when it fails. fMRIPrep's
    log names each stage as it starts (for example *bold_hmc_wf*, head motion; *sdc_estimate_wf*, distortion;
    *bold_reg_wf*, registration), so it also tells you how far the run has got.

1. Open **3. Processing** → **Processes** → *fMRI preprocessing*. The **Process** panel shows fMRIPrep's status.
2. When it says **Finished**, select **fMRIPrep - Volume Output** in the panel and open **Run config and logs**.

!!! note "Screenshot coming"
    This place will show the finished fMRIPrep run in the Process panel. Needs the fMRIPrep run to finish.

!!! see
    **Finished**, and on **2. Data** eight new datasets from **fMRIPrep - Volume Output**: the preprocessed BOLD
    (`func/task`, tagged `preprocessed`), two masks (`mask`, for the BOLD and for the T1), the confounds
    (`regressors`), the report (`report/html`), the preprocessed T1, a transform and FreeSurfer's parcellation as a
    volume.

!!! note "Screenshot coming"
    This place will show fMRIPrep's eight outputs on 2. Data. Needs the fMRIPrep run to finish.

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

1. On **2. Data**, find the `report/html` row and select its **Visualize** (eye) icon, then **HTML Viewer**.
2. The report opens with a **Summary** of the subject and the scan, then a section per step. Move down to the
   functional section (*task-rest*).

!!! note "Screenshot coming"
    This place will show opening the report/html dataset with the HTML Viewer. Needs the fMRIPrep run to finish.

!!! see
    The report opens with a **Summary** (subject, scans, output spaces, whether FreeSurfer was supplied), then an
    *Anatomical* and a *Functional* section, and at the end the **Methods**: a paragraph describing exactly what was
    done, with references, written for your paper.

    ![Example from FRMI PREPROCESSING: the top of an fMRIPrep report](/tutorials/fmri-preprocessing/example-report.webp)

    **Distortion correction.** The *Susceptibility distortion correction* panel switches between the scan before and
    after correction when you hover over it. After correction, the front of the brain and the bottom of the temporal
    lobes move back into place, and the brain's outline follows the blue contours from the T1.

    ![Example from FRMI PREPROCESSING: before (top) and after (bottom) distortion correction, coronal and axial slices](/tutorials/fmri-preprocessing/example-sdc.webp)

    **Alignment to the T1.** The *Alignment of functional and anatomical MRI data* panel overlays the T1's grey–white
    (blue) and pial (red) boundaries, found by FreeSurfer, on the BOLD reference. Good: the boundaries follow the
    edges of the BOLD image all round the brain, as here. Bad: the outline is shifted or rotated, or crosses the
    ventricles.

    ![Example from FRMI PREPROCESSING: the BOLD reference with the T1's boundaries](/tutorials/fmri-preprocessing/example-coreg.webp)

    **Motion and the carpet plot.** The *BOLD Summary* plot shows, over the run, the global signal (GS) and the mean
    signals of cerebrospinal fluid (GSCSF) and white matter (GSWM), **DVARS** (how much the whole image changed from
    one volume to the next) and **FD** (framewise displacement: how far the head moved), above a "carpet" of every
    voxel's signal, one row per voxel. Good: FD mostly below 0.2–0.3 mm and a carpet without vertical bands. A spike
    in FD that lines up with a spike in DVARS and a vertical stripe in the carpet is a movement that changed the
    signal everywhere at once; in this example, the FD spike just after 400 s is one.

    ![Example from FRMI PREPROCESSING: the carpet plot with its global signals, DVARS and FD](/tutorials/fmri-preprocessing/example-carpet.webp)

    These examples come from the public project [FRMI PREPROCESSING](https://connects.brainlife.io/projects/5e877e6d952fef18bd7a9f75), where fMRIPrep - Volume Output ran on a 10-minute resting-state
    scan (an older version of the same App, writing in MNI space). Your own report looks the same, for a 30-minute scan
    in the T1's space.

!!! check "The carpet plot shows a bright vertical stripe at minute 12, and FD has a spike at the same time. What happened, and what does it mean for a connectivity analysis?"
    The participant moved at minute 12, and the movement changed the signal in most voxels at once. Left in, such
    moments make every pair of regions look more correlated. Later analyses remove them, by regressing out the motion
    confounds or by dropping ("scrubbing") the high-FD volumes[^power2014].

!!! failed
    - **The report doesn't open.** The HTML Viewer starts a small viewer session: wait a minute and try again. You
      can also download the `report/html` dataset (download icon in its details) and open its `index.html`.
    - **No distortion correction section.** fMRIPrep didn't use the fieldmap: check that the **fmap** input was
      chosen in step 4.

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
    The mean of the preprocessed BOLD over time (coronal and axial slices, inside the brain mask). It looks like a
    blurry brain: grey matter brighter than white matter, the ventricles bright, and nothing outside the mask.

    ![Example from FRMI PREPROCESSING: the mean preprocessed BOLD image](/tutorials/fmri-preprocessing/example-bold-mean.webp)

    The motion confounds plotted over the run: translations in millimetres, rotations in degrees (the table stores
    them in radians), and FD. In this example the head drifted by less than half a millimetre over ten minutes, and FD
    stays below 0.2 mm except for a few short spikes: a run with little motion.

    ![Example from FRMI PREPROCESSING: head motion and FD over a 10-minute run](/tutorials/fmri-preprocessing/example-motion.webp)

!!! check "You want to correlate the signals of two brain regions at rest. Which columns of the confounds table would you use, and why not all of them?"
    A common choice is the six motion parameters (and their derivatives and squares), the white-matter and CSF signals
    or the first CompCor components, and FD to flag volumes to drop. Regressing out every column would also remove
    real signal and use up the data's degrees of freedom; benchmarks compare strategies on how well they remove
    motion effects while keeping the networks[^ciric].

!!! check "Why does fMRIPrep not smooth the data or remove the confounds itself?"
    Because those steps depend on the analysis. A network analysis, a task analysis and a surface analysis need
    different smoothing and different confound models; fMRIPrep stops at what every analysis needs[^fmriprep].

## What you did, and where to go next

You copied a resting-state scan with its fieldmap, read the metadata its corrections depend on, ran fMRIPrep with the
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
