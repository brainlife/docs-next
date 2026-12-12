---
title: Diffusion MRI preprocessing
summary: Turn a raw diffusion MRI scan into clean, undistorted data aligned to the brain's anatomy, ready for tractography. You will see each artefact in the raw data, correct them all with one App, and check the result.
time: about 2 hours of work, plus about a day of waiting for the preprocessing App (20 hours in our run)
level: Intermediate
captured: 2026-12-08
before:
- The Introduction to brainlife.io tutorial (projects, copying data, running an App, the viewers)
- A brainlife.io account
goals:
- Explain what a diffusion-weighted image measures and why the raw images are not ready for analysis
- Name the five main artefacts in diffusion MRI (noise, Gibbs ringing, susceptibility distortion, eddy currents and motion, bias field) and the correction for each
- Explain why a second scan with the opposite phase encoding lets the distortion be undone
- Chain several Apps in one process so each starts when its input is ready
- Check preprocessed diffusion data, its brain mask and its quality-control report, and tell a good result from a bad one
---
# Diffusion MRI preprocessing

## Background: what diffusion MRI measures, and what gets in the way

Water molecules in the brain are always moving, a random walk driven by heat. In fluid-filled spaces they wander
equally in every direction; inside white matter, the walls of long, tightly packed axons let water move much farther
along the fibres than across them. **Diffusion-weighted MRI** measures that motion. The scanner applies two strong
magnetic field gradients, one to label where each water molecule is and one to check whether it has moved: water
that moved along the gradient's direction during the gap loses signal[^stejskal]. Each image is therefore weighted by
how freely water moves along one direction.

Two numbers describe each image:

- the **b-value** (in s/mm²), how strongly the image is weighted by diffusion. A **b=0** image has no diffusion
  weighting and looks like an ordinary T2-weighted scan, with bright fluid; at b=1000 and above, regions where water
  moves freely along that direction go dark;
- the **gradient direction** (a *b-vector*), the direction along which motion was measured.

A diffusion scan is a series of 3D volumes, a few at b=0 and many more at different b-values and directions. The
files that go with it, `dwi.bvals` and `dwi.bvecs`, list each volume's b-value and direction. Comparing how the
signal drops across directions is what lets later models estimate the orientation of fibres in each voxel (the
diffusion tensor[^basser] and its successors) and, from there, follow fibres from voxel to voxel: tractography.

The practice scan you will use has 199 volumes per acquisition: 19 at b=0 and the rest on three shells, b = 1000,
1750 and 2500 s/mm².

### Why raw diffusion data can't be used as it is

To collect so many volumes in reasonable time, diffusion scans use **echo-planar imaging (EPI)**, which reads a
whole slice after a single excitation. EPI is fast but fragile, and the diffusion gradients add their own problems.
Each of the following distorts every later measure, and each needs its own correction[^jones][^tax]:

| Artefact | What causes it | What it does to the data | Correction in this tutorial |
|---|---|---|---|
| **Thermal noise** | Random electrical noise in the receiver; diffusion weighting makes the signal small | Grainy images; noisy fibre directions; FA biased upwards | MP-PCA denoising[^veraart] |
| **Gibbs ringing** | The image is reconstructed from a limited range of spatial frequencies | Ripples parallel to sharp edges (brain–fluid borders) that look like tissue | Sub-voxel shift removal[^kellner] |
| **Susceptibility distortion** | Air in the sinuses and ear canals bends the magnetic field; EPI turns field errors into position errors along the phase-encoding direction | The front of the brain and the temporal lobes are stretched or squashed; signal piles up into bright bands or vanishes | FSL topup, with the reverse phase-encoded scan[^topup] |
| **Eddy currents and head motion** | Each diffusion gradient induces currents in the scanner that leave a residual field; the head moves during the 20-minute scan | Each volume is sheared, scaled or shifted differently; some slices drop out | FSL eddy[^eddy][^repol] |
| **Bias field** | The receiver coils are more sensitive near the head's surface | Smooth shading: the same tissue is brighter in some places | ANTs N4[^n4] |

Two more corrections follow. At very low signal, the noise in magnitude images no longer averages to zero but adds a
positive floor (**Rician bias**[^rician]), which the App removes using the noise level measured during denoising.
And the corrected data are **aligned to the subject's T1** with boundary-based registration[^bbr], so diffusion
measures line up with the anatomy and with the tissue maps tractography uses. When the volumes are moved, their
gradient directions must be rotated with them, or the fibre directions would be wrong[^leemans]. The App also checks
that the gradient table's axes are not flipped before it starts[^gradcheck].

### Why the scan was acquired twice: the reverse phase-encoding pair

EPI distorts along one axis only, the **phase-encoding direction**. Our practice subject was scanned twice with the
same protocol: once encoding from posterior to anterior (**PA**) and once from anterior to posterior (**AP**). The
field errors are the same in both scans, but the shifts they cause go in opposite directions: where the PA scan is
stretched, the AP scan is compressed by the same amount. FSL **topup** compares the two b=0 images, finds the field
map that would make them match, and unwarps both[^topup]. Without a reverse phase-encoded scan (or a separate field
map), susceptibility distortion can only be corrected roughly, by registration to the T1.

The order of the steps matters. Denoising needs the original noise, so it goes first; Gibbs removal next; then the
geometric corrections, which interpolate the data; then intensity corrections. This order follows the DESIGNER
pipeline[^designer], and the App you will use, **mrtrix3 preprocess**, runs it with MRtrix3[^mrtrix], FSL and
ANTs. A widely used alternative, QSIPrep[^qsiprep], runs a similar sequence with more automatic choices and is also on
brainlife.io; this tutorial uses mrtrix3 preprocess because each step is a setting you can see and switch.

![The pipeline: the T1 is aligned by FSL Anat; mrtrix3 preprocess corrects both diffusion scans in seven steps and aligns them to the T1; FSL BET makes a brain mask from the result](/tutorials/diffusion-preprocessing/pipeline.svg)

## Step 1: Copy the practice data {time=10 min}

!!! why
    Preprocessing needs three scans of the same person: the diffusion scan, the same scan with the opposite phase
    encoding, and a T1-weighted image to align it to. Subject **test001** in the public **Tutorial** project has all
    three. A separate project for this tutorial keeps its runs and outputs together, and the Tractography tutorial
    starts from them.

1. Create a project for this tutorial (**My Projects** → **+ Project**), for example *Diffusion preprocessing
   tutorial*, as you did in the Introduction.
2. Open the [Tutorial project's data](https://connects.brainlife.io/projects/5e7638f6de643b02832a8246/data). Under
   **test001**, tick three rows: **anat/t1w**, **dwi PA** and **dwi AP** (not anat/t2w). Select **Copy (3)** above the
   table.

    ![test001's T1 and both diffusion scans ticked](/tutorials/diffusion-preprocessing/copy-select.webp)

3. Choose your new project and select **Submit**.

    ![Choosing your project as the destination](/tutorials/diffusion-preprocessing/copy-choose-project.webp)

!!! see
    In your project's **2. Data**, three rows for test001: `anat/t1w` (13.1 MB) and two `dwi` datasets of about
    520 MB each, tagged **PA** and **AP**.

    ![The three datasets in your project](/tutorials/diffusion-preprocessing/data-table.webp)

!!! check "Both diffusion datasets have the same datatype, `neuro/dwi`. What tells them apart, and why does it matter?"
    Their tags, **PA** and **AP**: the phase-encoding direction each was acquired with. The preprocessing App needs to
    know which scan is which, because topup unwarps them in opposite directions.

!!! failed
    - **Only one row was copied.** The subject's name shows only on its first row; tick the boxes on the next two rows
      too, then copy the missing ones.
    - **A `dwi` row has no tag.** You probably copied test004's scans, which are tagged differently. Delete them and
      copy test001's.

## Step 2: Look at the raw diffusion data {time=15 min}

!!! why
    Before correcting artefacts, see them. Two comparisons show most of what preprocessing has to fix: a b=0 volume
    next to a diffusion-weighted one (how much signal, and how much noise, is left after diffusion weighting), and
    the PA scan's b=0 next to the AP scan's (susceptibility distortion, in opposite directions).

1. On **2. Data**, select the **Visualize** (eye) icon on the **dwi PA** row and choose **FSLeyes**. Diffusion data
   opens in desktop viewers that brainlife.io runs for you and shows in a panel: FSLeyes takes one to four minutes to
   start the first time.

    ![The viewers for diffusion data](/tutorials/diffusion-preprocessing/visualize-menu.webp)

2. FSLeyes opens on the first volume, a b=0, with a display range made for the brightest voxel, so the brain looks
   dark. Type **25000** into the **Max.** box at the top and press Enter.
3. Look at the coronal (middle) and axial (right) views. Then type **4** into **Volume** in the **Location** panel at
   the bottom and press Enter: volume 4 is a b=1000 image. Set **Max.** to **6000**. (If the panel is cut off below
   **Voxel location**, select **Open in new window** at the top right of the panel for a larger view.)

    ![The Volume box in FSLeyes' Location panel](/tutorials/diffusion-preprocessing/fsleyes-volume.webp)

4. Close the panel, open the **dwi AP** row in FSLeyes the same way and look at its volume 0 with **Max.** 25000.

!!! see
    **The b=0 volume of the PA scan** (coronal and axial): fluid is bright (the ventricles), as in a T2-weighted
    image.

    ![Raw PA scan, b=0](/tutorials/diffusion-preprocessing/raw-b0-pa.webp)

    **The same scan at b=1000** (volume 4): the ventricles are now dark, white matter and grey matter differ by
    direction, and the image is much noisier. The bright bands at the front of the brain and under the temporal
    lobes are susceptibility distortion: signal shifted and piled up.

    ![Raw PA scan, b=1000](/tutorials/diffusion-preprocessing/raw-dw-pa.webp)

    **The AP scan's b=0, same position**: the shape of the frontal lobes and the temporal poles differs from the PA
    image, because the distortion runs the other way. The crosshair is at the same position in both.

    ![Raw AP scan, b=0](/tutorials/diffusion-preprocessing/raw-b0-ap.webp)

!!! check "Why is the b=1000 image so much noisier than the b=0?"
    The noise is the same in both; the signal is not. Diffusion weighting removes most of the signal (more where
    water moves freely along the gradient), so the signal-to-noise ratio drops. That is why diffusion data needs
    denoising more than most MRI.

!!! failed
    - **FSLeyes stays grey for minutes.** It starts a session on a brainlife.io computer first; wait up to five
      minutes, or close the panel and open it again.
    - **The image is black.** The display range is still set for the brightest voxel; set **Max.** as in step 2.

## Step 3: Align the T1 {time=10 min, plus about an hour running}

!!! why
    The App aligns the diffusion data to the T1 you give it, so that T1 decides the space every later result lives
    in. Giving it a T1 aligned to the AC–PC line, as FSL Anat does, puts the diffusion data upright and in the same
    orientation as other subjects, which tractography and atlas-based steps rely on.

1. On **2. Data**, tick all three rows and select **Stage to process (3)**.
2. Choose **Create a new process**, name it *Diffusion preprocessing* and select **Add and open editor**.

    ![Staging the three scans into a new process](/tutorials/diffusion-preprocessing/stage-to-process.webp)

3. Select **Add App**, find [FSL Anat (T1)](https://connects.brainlife.io/apps/5e3c87ae9362b7166cf9c7f4) and run it
   on the T1 exactly as in the [Introduction's step 4](/docs/tutorial/introduction-to-brainlife): tick **reorient**,
   **crop** and **bias**; under **Configure Outputs**, tick **Archive Output**; select **Add App**.

You don't need to wait for it to finish: the next two steps add the other Apps to the same process now.

!!! see
    FSL Anat on the process canvas, **Requested** and then **Running** in the **Process** panel, with its future
    outputs (greyed, **NOT SAVED** until the run finishes) beside it.

!!! failed
    - **You did the Introduction and already have an aligned T1 of test001.** You can copy it from that project
      instead (the `anat/t1w` row tagged `acpc_aligned`) and skip FSL Anat. Stage it with the two diffusion scans.

## Step 4: Add mrtrix3 preprocess {time=15 min}

!!! why
    One App runs the whole chain of corrections in the background. You tell it three things: which scan is the
    main one and which the reverse, which way the main one was encoded, and which T1 to align to. Getting the
    direction wrong makes topup "correct" the distortion the wrong way, doubling it.

1. In the process editor select **Add App**, search for *mrtrix3 preprocess* and select its card
   ([mrtrix3 preprocess](https://connects.brainlife.io/apps/5a813e52dc4031003b8b36f9), version 1.8), then
   **Continue with mrtrix3 preprocess**.

    ![Finding mrtrix3 preprocess](/tutorials/diffusion-preprocessing/app-search.webp)

2. **Configure App Settings**: open **acqd** (the acquisition direction of the main scan) and choose
   **Posterior -> Anterior (+y)**: the main scan will be the one tagged PA.

    ![The acqd options](/tutorials/diffusion-preprocessing/acqd-options.webp)

    Leave the others at their defaults: **denoise**, **degibbs**, **eddy**, **bias** and **ricn** (Rician noise
    removal) on, each one of the corrections in the background; **acpc** on (align to the T1); **norm** (intensity
    normalisation) off; **reslice** empty (keep the scan's 1.5 mm voxels). Select **Next**.

    ![acqd set to Posterior -> Anterior](/tutorials/diffusion-preprocessing/app-settings.webp)

3. **Select Inputs**:
    - **anat**: the T1 tagged **preprocessed acpc_aligned**, *Source: FSL Anat (T1)*. It doesn't exist yet; choosing it
      makes this App wait for FSL Anat.
    - **dwi**: the scan tagged **PA**.
    - **reverse**: the scan tagged **AP**.

    ![The three inputs](/tutorials/diffusion-preprocessing/app-inputs.webp)

4. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

    ![Archive Output ticked](/tutorials/diffusion-preprocessing/app-outputs.webp)

!!! video "Adding mrtrix3 preprocess to the process, from Add App to the requested run"
    src: /tutorials/diffusion-preprocessing/launch-preprocess-clip.mp4
    poster: /tutorials/diffusion-preprocessing/launch-preprocess-clip.webp

!!! see
    mrtrix3 preprocess's run opens with the status **REQUESTED** · *Waiting on dependencies* (the end of the clip
    above). Close it: on the canvas the App is linked to FSL Anat's aligned T1 and to both scans, and it will start by
    itself when FSL Anat finishes.

!!! check "You put the AP scan in dwi and the PA scan in reverse, but left acqd at Posterior -> Anterior. What happens?"
    The App treats the AP scan as if it had been encoded posterior to anterior, so topup's estimate of the field has
    the wrong sign: the unwarped images come out more distorted, not less, and the two scans don't line up. Either
    swap the inputs or set acqd to *anterior -> posterior (-y)*.

!!! failed
    - **The acpc_aligned T1 isn't offered.** FSL Anat isn't in this process yet (step 3), or you added it to another
      process. Apps can only use data in their own process.
    - **The App card can't be selected.** Only Apps whose inputs match the data in the process can be selected:
      check that both `dwi` datasets were staged.

## Step 5: Add the brain mask {time=5 min}

!!! why
    Later steps (tensor fitting, tractography seeding, statistics) should only look inside the brain. A **brain mask**
    marks which voxels are brain. mrtrix3 preprocess makes one for its own use but doesn't save it, so a second App,
    FSL BET[^bet], makes one from the preprocessed data: it averages the b=0 volumes and finds the brain's surface.

1. Select **Add App**, search for *BET* and choose
   [FSL Brain Extraction (BET) on DWI](https://connects.brainlife.io/apps/5c63a9c3f2362b00318046c2) (not *Apply
   mask to extract brain data - DWI*, which needs a mask already). Keep its settings: **fthreshold** 0.4 (smaller
   values give a larger mask) and **gthreshold** 0.

    ![Finding FSL BET on DWI](/tutorials/diffusion-preprocessing/bet-search.webp)

2. **Select Inputs**: the App has one input (named **0**, datatype dwi). Choose the dataset tagged
   **preprocessed PA**, *Source: mrtrix3 preprocess*: the output mrtrix3 preprocess will make.

    ![The input: mrtrix3 preprocess's future output](/tutorials/diffusion-preprocessing/bet-inputs.webp)

3. Tick **Archive Output** and select **Add App**.

!!! see
    Three Apps in the **Process** panel: FSL Anat **Running**, mrtrix3 preprocess and FSL BET **Requested** ·
    *Waiting on dependencies*. The process holds the whole pipeline; each App starts when the one before it has
    finished. The greyed boxes on the canvas are the datasets the Apps will make.

    ![The whole chain in one process](/tutorials/diffusion-preprocessing/process-chain.webp)

!!! check "Why make the mask from the preprocessed data rather than the raw scan?"
    The raw scan is distorted and in a different position. A mask from it would not line up with the corrected,
    T1-aligned data it is meant for.

## Step 6: Follow the runs {time=about 20 hours, mostly waiting}

!!! why
    topup and eddy are the slow part: they model every one of the 398 volumes (199 from each scan), and topup
    compares 38 b=0 volumes. On brainlife.io's public computers our run of this scan took 20 hours (FSL Anat took one
    hour, BET two minutes). You can close the browser; the runs continue.

1. Open **3. Processing** → **Processes** → *Diffusion preprocessing*. The **Process** panel shows each App's status
   and what it is doing (for example *Performing Eddy correction*).
2. When **mrtrix3 preprocess** says **Finished**, select it, open **Run config and logs**, and expand **Logs**.

    ![All three Apps finished, in the Process panel](/tutorials/diffusion-preprocessing/run-finished.webp)

    ![The end of the preprocessing log](/tutorials/diffusion-preprocessing/run-logs.webp)

!!! see
    All three Apps **Finished**. Scroll up through the log to see each step as it ran: *RPE assigned as: all* (both
    scans used in full), denoising, Gibbs removal, *Performing Eddy correction (dwifslpreproc)... rpe:all*, bias
    correction, Rician noise removal and *Aligning dwi data with AC-PC anatomy (epi_reg)*; it ends by cleaning up its
    working files. In **2. Data**, new datasets: the preprocessed `dwi` (1.37 GB, tagged `preprocessed`), a `raw`
    dataset tagged `eddyqc`, and BET's `mask` (tagged `dwi`, `brain`) and brain-extracted `dwi`. Rows with a spinning
    icon are still being saved; they can be opened already.

    ![The new datasets, with the preprocessed DWI highlighted](/tutorials/diffusion-preprocessing/data-after-run.webp)

!!! failed
    - **mrtrix3 preprocess failed.** Read the end of its log. *Unable to determine matching reversed phase-encode
      direction*: turn on **round_bvals** and retry. Errors in *dwigradcheck* on low-quality data: open
      **ADVANCED SETTINGS** and switch **dwigradcheck** off. Anything else: retry once (the circular arrows), then ask
      on the [brainlife.io Slack](https://brainlife.slack.com) with the run's link.
    - **BET says *Waiting on dependencies* for ever.** It waits for mrtrix3 preprocess; if that failed and you rerun
      it, remove BET and add it again on the new output.
    - **It stopped after many hours with a time-limit message.** Retry once; if it stops again, ask on Slack.

## Step 7: Look at the preprocessed data {time=15 min}

!!! why
    The proof of preprocessing is in the images. Put the same views you looked at in step 2 next to the corrected data:
    each problem you saw there should be gone. Comparing before and after is also how you catch the failures automatic
    checks miss.

1. On **2. Data**, open the `dwi` row tagged **preprocessed** in FSLeyes (**Visualize** → **FSLeyes**).
2. Set **Volume** to 0 and **Max.** to 25000 (the b=0, with the same display range as in step 2); then set **Volume**
   to 4 and **Max.** to 6000 (b=1000).
3. Compare each with the raw scans from step 2. FSLeyes opens at the same place in the brain: the App keeps the
   scan's voxel grid and records the alignment to the T1 in the image's header.

!!! see
    **Susceptibility distortion, before and after.** The two raw b=0 images (PA and AP) disagree about the shape of
    the frontal lobes and the temporal poles, because their distortions run in opposite directions. After topup the
    two are combined into one image whose frontal lobes and temporal poles have their anatomical shape, upright and
    centred like the aligned T1.

    **Noise and signal pile-up, before and after.** At b=1000 the raw image is grainy, with bright bands at the front
    of the brain and under the temporal lobes. After denoising and distortion correction the image is smoother and
    the bands are gone; the white matter's differences by direction remain, because they are signal, not noise.

    Before and after from this tutorial's run of test001, same viewer, planes, cursor and display range:

    ![Susceptibility distortion: raw PA and AP b=0 of test001, and the preprocessed b=0](/tutorials/diffusion-preprocessing/own-susceptibility.webp)

    ![Noise and signal pile-up: raw b=1000 of test001, and the preprocessed b=1000](/tutorials/diffusion-preprocessing/own-noise.webp)

    In the preprocessed b=0 the frontal lobes have a shape between the two raw scans' (the true one), and at b=1000
    the bright rim at the front of the brain and under the temporal lobes is gone and the grain is much reduced.

    A bad result shows the brain still stretched or squashed at the front (wrong **acqd**), sudden jumps between
    neighbouring slices (motion not corrected), or the diffusion data shifted against the T1 (failed alignment).

!!! see "Each correction on its own"
    The App runs all the corrections in one go, so its output only shows their sum. To see what each one does, we ran
    the same steps one at a time on test001 (MRtrix3, FSL and ANTs, the tools inside the App) and kept every
    intermediate. Each figure shows the same slice before and after one step, in the same display range.

    ![Thermal noise: a b=2500 slice of test001 (Tutorial project) before and after MP-PCA denoising, same window. The grain is gone and the white matter keeps its contrast; what was removed (right) is structureless noise](/tutorials/diffusion-preprocessing/compare-noise.webp)

    ![Gibbs ringing: the ventricles in test001's b=0 (Tutorial project) before and after ringing removal, same window. On this scan the ringing is faint; the difference map shows the ripples that were removed at the brain–fluid borders](/tutorials/diffusion-preprocessing/compare-gibbs.webp)

    ![Susceptibility distortion: test001's b=0 (Tutorial project) with PA and with AP phase encoding, and after topup, with the T1's brain edge in yellow. The PA scan piles signal into a bright rim at the front, the AP scan stretches the frontal lobes; after topup the brain fills the T1's outline](/tutorials/diffusion-preprocessing/compare-susceptibility.webp)

    ![Eddy currents and motion: one b=1000 volume of test001 (Tutorial project) before and after eddy. Two slices of this volume lost signal (arrows); eddy flagged them as outliers and replaced them, which the change map shows as two lines. test001 kept still, so the shifts eddy corrected elsewhere are under a voxel](/tutorials/diffusion-preprocessing/compare-eddy.webp)

    ![Bias field: test001's mean b=0 (Tutorial project) before and after N4, same window. Before, the white matter is brighter at the back and left, near the coils; after, it is even. Right: the smooth field N4 divided out](/tutorials/diffusion-preprocessing/compare-bias.webp)

    ![Alignment to the T1: test001's T1 (Tutorial project) with the fluid of the preprocessed b=0 outlined in cyan. Placed by the scanner header alone, the diffusion data are offset and tilted and its ventricles miss this slice; after rigid alignment they sit on the T1's ventricles](/tutorials/diffusion-preprocessing/compare-t1-alignment.webp)

!!! check "The App aligned the data to the T1, yet it opens on the same voxels as the raw scan. Where did the alignment go?"
    Into the image header: the App computed the rigid transform to the AC–PC aligned T1 (**acpc** on) and stored it in
    the file's orientation matrix instead of resampling the data again. Viewers and later Apps read that matrix, so the
    data lines up with the T1. The gradient directions in `dwi.bvecs` were rotated by the same transform, so they still
    point the right way.

## Step 8: Check the brain mask {time=5 min}

!!! why
    A mask that cuts off cortex removes data every later step will miss; one that includes the skull or eyes lets
    noise in. A quick look at the edges is enough.

1. On **2. Data**, select **Visualize** on the `mask` row (tags `dwi`, `brain`) and choose **Volume Viewer**: masks
   open in the browser.

!!! see
    A white brain-shaped region on black, covering the whole brain including the cerebellum and the temporal poles,
    with a smooth edge and nothing outside the head.

    ![test001's brain mask, coronal and axial](/tutorials/diffusion-preprocessing/mask.webp)

!!! failed
    - **The mask cuts into the brain.** Run BET again with a lower **fthreshold** (0.3 or 0.2).
    - **The mask includes tissue outside the brain.** Run it again with a higher **fthreshold** (0.5).

## Step 9: Read the quality-control report {time=15 min}

!!! why
    eddy measures how much the head moved and which slices it had to replace, for every volume. Those numbers are the
    objective record of data quality[^eddyqc]: a subject who moved a lot can look fine after correction but give
    biased results, and many studies exclude subjects above a motion threshold. mrtrix3 preprocess saves eddy's
    report as the `raw` dataset tagged `eddyqc`.

1. On **2. Data**, open the `raw` row tagged **eddyqc** with **Visualize** → **File Viewer**.
2. Open the `quad` folder and select `qc.pdf`, the summary eddy's QC tool (EDDY QUAD) writes, to download it. The
   same numbers are in `qc.json` next to it.

    ![The eddy QC files, with the report highlighted](/tutorials/diffusion-preprocessing/eddyqc-files.webp)

!!! see
    The report's first page summarises the scan: the b-values and number of volumes, the mean **absolute** and
    **relative** motion (in mm), and the percentage of **outlier slices** eddy replaced. Later pages plot motion over
    time and outliers per volume. For test001: 360 diffusion-weighted and 38 b=0 volumes on three shells (1000, 1747
    and 2500 s/mm²) in two phase-encoding directions; mean absolute motion 0.87 mm, mean relative (volume-to-volume)
    motion 0.17 mm, and 0.10 % of slices replaced as outliers. For a cooperative adult, relative motion well under
    0.5 mm and fewer than 1–2 % outlier slices are typical, so this scan is good.

!!! check "Subject A has a mean relative motion of 0.2 mm, subject B 1.5 mm. Both preprocessed images look clean. Should you treat them the same?"
    No. eddy corrects the images, but large motion also mixes signal between neighbouring voxels and is related to
    real differences between groups (patients often move more). Record each subject's motion and either exclude
    subjects above a threshold set in advance or include motion as a covariate.

## What you did, and where to go next

You copied a diffusion scan acquired twice with opposite phase encoding, saw its noise and distortions, and chained
three Apps in one process to align the T1, correct the diffusion data and make a brain mask. You checked the result
in a viewer and read its motion report. Your project now holds what tractography needs: the preprocessed `dwi`, its
`mask` and the aligned T1.

- [Diffusion tractography and tractometry](/docs/tutorial/diffusion-tractography): reconstruct white matter tracts
  from the data you preprocessed.
- [Structural network neuroscience](/docs/tutorial/networkneuroscience-structural): connectivity matrices between
  brain regions.
- Further reading: Tax et al. (2022) for a review of current preprocessing[^tax]; Jones et al. (2013) for what
  diffusion measures can and cannot tell you[^jones].

[^stejskal]: Stejskal EO, Tanner JE. Spin diffusion measurements: spin echoes in the presence of a time-dependent field gradient. *J Chem Phys* 42:288–292 (1965). [doi:10.1063/1.1695690](https://doi.org/10.1063/1.1695690)
[^basser]: Basser PJ, Mattiello J, LeBihan D. MR diffusion tensor spectroscopy and imaging. *Biophys J* 66:259–267 (1994). [doi:10.1016/S0006-3495(94)80775-1](https://doi.org/10.1016/S0006-3495(94)80775-1)
[^jones]: Jones DK, Knösche TR, Turner R. White matter integrity, fiber count, and other fallacies: the do's and don'ts of diffusion MRI. *NeuroImage* 73:239–254 (2013). [doi:10.1016/j.neuroimage.2012.06.081](https://doi.org/10.1016/j.neuroimage.2012.06.081)
[^tax]: Tax CMW, Bastiani M, Veraart J, Garyfallidis E, Irfanoglu MO. What's new and what's next in diffusion MRI preprocessing. *NeuroImage* 249:118830 (2022). [doi:10.1016/j.neuroimage.2021.118830](https://doi.org/10.1016/j.neuroimage.2021.118830)
[^veraart]: Veraart J, Novikov DS, Christiaens D, Ades-Aron B, Sijbers J, Fieremans E. Denoising of diffusion MRI using random matrix theory. *NeuroImage* 142:394–406 (2016). [doi:10.1016/j.neuroimage.2016.08.016](https://doi.org/10.1016/j.neuroimage.2016.08.016)
[^kellner]: Kellner E, Dhital B, Kiselev VG, Reisert M. Gibbs-ringing artifact removal based on local subvoxel-shifts. *Magn Reson Med* 76:1574–1581 (2016). [doi:10.1002/mrm.26054](https://doi.org/10.1002/mrm.26054)
[^topup]: Andersson JLR, Skare S, Ashburner J. How to correct susceptibility distortions in spin-echo echo-planar images: application to diffusion tensor imaging. *NeuroImage* 20:870–888 (2003). [doi:10.1016/S1053-8119(03)00336-7](https://doi.org/10.1016/S1053-8119(03)00336-7)
[^eddy]: Andersson JLR, Sotiropoulos SN. An integrated approach to correction for off-resonance effects and subject movement in diffusion MR imaging. *NeuroImage* 125:1063–1078 (2016). [doi:10.1016/j.neuroimage.2015.10.019](https://doi.org/10.1016/j.neuroimage.2015.10.019)
[^repol]: Andersson JLR, Graham MS, Zsoldos E, Sotiropoulos SN. Incorporating outlier detection and replacement into a non-parametric framework for movement and distortion correction of diffusion MR images. *NeuroImage* 141:556–572 (2016). [doi:10.1016/j.neuroimage.2016.06.058](https://doi.org/10.1016/j.neuroimage.2016.06.058)
[^n4]: Tustison NJ, Avants BB, Cook PA, et al. N4ITK: improved N3 bias correction. *IEEE Trans Med Imaging* 29:1310–1320 (2010). [doi:10.1109/TMI.2010.2046908](https://doi.org/10.1109/TMI.2010.2046908)
[^rician]: Gudbjartsson H, Patz S. The Rician distribution of noisy MRI data. *Magn Reson Med* 34:910–914 (1995). [doi:10.1002/mrm.1910340618](https://doi.org/10.1002/mrm.1910340618)
[^bbr]: Greve DN, Fischl B. Accurate and robust brain image alignment using boundary-based registration. *NeuroImage* 48:63–72 (2009). [doi:10.1016/j.neuroimage.2009.06.060](https://doi.org/10.1016/j.neuroimage.2009.06.060)
[^leemans]: Leemans A, Jones DK. The B-matrix must be rotated when correcting for subject motion in DTI data. *Magn Reson Med* 61:1336–1349 (2009). [doi:10.1002/mrm.21890](https://doi.org/10.1002/mrm.21890)
[^gradcheck]: Jeurissen B, Leemans A, Sijbers J. Automated correction of improperly rotated diffusion gradient orientations in diffusion weighted MRI. *Med Image Anal* 18:953–962 (2014). [doi:10.1016/j.media.2014.05.012](https://doi.org/10.1016/j.media.2014.05.012)
[^designer]: Ades-Aron B, Veraart J, Kochunov P, et al. Evaluation of the accuracy and precision of the diffusion parameter EStImation with Gibbs and NoisE removal pipeline. *NeuroImage* 183:532–543 (2018). [doi:10.1016/j.neuroimage.2018.07.066](https://doi.org/10.1016/j.neuroimage.2018.07.066)
[^mrtrix]: Tournier J-D, Smith R, Raffelt D, et al. MRtrix3: a fast, flexible and open software framework for medical image processing and visualisation. *NeuroImage* 202:116137 (2019). [doi:10.1016/j.neuroimage.2019.116137](https://doi.org/10.1016/j.neuroimage.2019.116137)
[^qsiprep]: Cieslak M, Cook PA, He X, et al. QSIPrep: an integrative platform for preprocessing and reconstructing diffusion MRI data. *Nature Methods* 18:775–778 (2021). [doi:10.1038/s41592-021-01185-5](https://doi.org/10.1038/s41592-021-01185-5)
[^bet]: Smith SM. Fast robust automated brain extraction. *Hum Brain Mapp* 17:143–155 (2002). [doi:10.1002/hbm.10062](https://doi.org/10.1002/hbm.10062)
[^eddyqc]: Bastiani M, Cottaar M, Fitzgibbon SP, et al. Automated quality control for within and between studies diffusion MRI data using a non-parametric framework for movement and distortion correction. *NeuroImage* 184:801–812 (2019). [doi:10.1016/j.neuroimage.2018.09.073](https://doi.org/10.1016/j.neuroimage.2018.09.073)
