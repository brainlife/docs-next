---
title: Population receptive field (pRF) mapping
summary: Learn what a population receptive field is and how visual field maps are measured, then predict one person's polar angle, eccentricity and visual areas V1–V3 from the shape of their cortex, read the maps on the cortical surface, and compare them with a measured pRF fit and its variance explained.
time: about 75 minutes (about 10 of them waiting for the App); the optional measured fit in Step 7 runs for about a day
level: Intermediate
captured: 2026-12-08
before:
- The Introduction to brainlife.io tutorial (projects, copying data, running an App)
- Helpful, not required: the Anatomy tutorial, which makes the kind of FreeSurfer reconstruction this one starts from
- A brainlife.io account
- For Steps 6 and 7: the public [pRF mapping example data](https://connects.brainlife.io/projects/6b1d5a0242aac8c923ab2234) project (one subject of OpenNeuro ds004698)
goals:
- Explain what a population receptive field is and what its position (polar angle, eccentricity) and size mean
- Describe how a pRF experiment and model fit measure those, and what variance explained tells you
- Predict a person's retinotopic maps and visual areas from their FreeSurfer reconstruction with the Benson14 App
- Read polar angle and eccentricity maps on the cortical surface and find the borders of V1, V2 and V3
- Tell predicted maps from measured ones, and know what data a measured pRF map needs
- Read a measured pRF fit and use its variance explained to decide where to trust it
- Optionally, run a measured pRF fit yourself with the pRFLife with mrTools App
---
# Population receptive field (pRF) mapping

## Background: maps of the visual field in the brain

Each neuron in visual cortex responds to light in one small part of the visual field, its **receptive field**.
Neighbouring neurons look at neighbouring parts of the field, so the visual field is laid out across the cortex as
a map: **retinotopy**. The primary visual cortex (V1), along the calcarine sulcus at the back of the brain, holds one
complete map of the opposite half of the visual field; V2 and V3 wrap around it with two more, and a dozen smaller
maps lie beyond them[^wandell2007]. These maps are how we define visual areas in a living person, and how we
relate a spot in the visual field (a blind spot after a stroke, a lesion of the retina, where attention is directed)
to a place on the cortex.

A voxel of fMRI holds hundreds of thousands of neurons, so what we measure is the receptive field of the whole
population in the voxel: the **population receptive field (pRF)**. Dumoulin and Wandell modelled it as a round
Gaussian in the visual field, described by three numbers[^dumoulin2008]:

- its **position**, given as **polar angle** (in which direction from the centre of gaze: up, down, left, right)
  and **eccentricity** (how far from the centre of gaze, in degrees of visual angle);
- its **size**, σ (how much of the visual field it covers).

To measure them, a participant lies in the scanner looking at a central dot while a flickering pattern moves across
the screen: bars sweeping in several directions, rotating wedges, expanding rings. For any candidate pRF, the model
predicts when the voxel should respond: whenever the stimulus overlaps the Gaussian, delayed and smoothed by the
haemodynamic response. The fit tries many positions and sizes and keeps the one whose prediction best matches the
voxel's measured signal. For this the model must know what was on the screen at the moment each fMRI volume
was taken, so the stimulus is stored as a black-and-white **aperture** image (where the pattern was) with exactly one
frame per volume. The **variance explained** (R²) says how well that best prediction matches: high in V1–V3
where the model holds, near zero outside visual cortex or where the data are noisy.

![The pRF model: a bar stimulus, one voxel's Gaussian pRF and the predicted and measured BOLD time series](/tutorials/prf/prf-model.svg)

Measuring maps this way needs a special scan session, a calibrated display and a stimulus record. Benson and
colleagues showed that the maps of V1–V3 follow the folding of the cortex so closely that they can be **predicted
from anatomy alone**: a template of retinotopy, built from many people's measured maps, is fitted to one person's
cortical surface[^benson2012][^benson2014]. That is what you run here. It needs only a FreeSurfer reconstruction,
which you already have if you did the Anatomy tutorial, and it gives the same kinds of maps a pRF experiment gives,
without the variance explained, because nothing was measured.

![The two routes to retinotopic maps on brainlife.io: predicted from anatomy (this tutorial) and measured with a pRF model fit](/tutorials/prf/pipeline.svg)

By the end you will be reading maps like this one: the predicted polar angle on the inside face of the left
hemisphere of the practice subject, in brainlife.io's PRF viewer.

![The result of this tutorial: predicted polar angle on the inflated left occipital cortex of subject tutorial3](/tutorials/prf/angle-medial.webp)

## Step 1: Copy a FreeSurfer reconstruction into your project {time=10 min}

!!! why
    Retinotopic maps live on the cortical surface, so every method starts from one: FreeSurfer[^fischl2012] finds
    the boundaries between white matter, grey matter and the fluid around the brain, and builds the folded surfaces
    and their inflated and spherical versions. The Benson14 App aligns those surfaces to its template, so the
    reconstruction must be of the same person whose maps you want.

    Making one from a T1 image takes FreeSurfer 4–8 hours, so here you copy one already made: subject `tutorial3`
    in the public **Brainlife User Tutorial** project.

1. Make a project for this tutorial (**My Projects** → **+ Project**), for example *pRF mapping tutorial*.
2. Open the [Brainlife User Tutorial project's data](https://connects.brainlife.io/projects/5ae916e7f446980028b15eb3/data).
   Under subject **tutorial3**, tick the row with datatype **freesurfer** (source *Freesurfer 7.1.1*, 310 MB).
   Select **Copy (1)** above the table.

    ![The tutorial3 FreeSurfer row ticked in the Brainlife User Tutorial project](/tutorials/prf/copy-select.webp)

3. Choose your project and select **Submit**.

    ![Choosing your project as the destination](/tutorials/prf/copy-choose-project.webp)

!!! see
    In your project's **2. Data**, one row: subject `tutorial3`, datatype `freesurfer`, source *Freesurfer 7.1.1*.

    ![The copied FreeSurfer reconstruction in your project](/tutorials/prf/data-freesurfer.webp)

!!! check "You made a FreeSurfer reconstruction of test001 in the Anatomy tutorial. Could you use it here instead?"
    Yes. Copy it into this project (or work in that project) and use it in Step 2. The maps you get will be
    test001's, not tutorial3's, so they won't match the pictures below line by line, but the same patterns should
    be there.

!!! failed
    - **You don't see a Copy button.** Tick a row first; the buttons appear above the table.
    - **You copied the wrong row** (for example `anat/t1w`). In your project, tick it, select **Delete (1)** and copy
      again.

## Step 2: Add the Benson14 Retinotopy App {time=10 min}

!!! why
    The App runs neuropythy's `benson14_retinotopy`[^benson2014]. It maps the subject's cortical surface onto a
    common sphere, warps it to line up with a template of V1–V3 retinotopy built from measured maps, and reads
    off, for every point of cortex, the polar angle, eccentricity and pRF size the template predicts there, plus a
    label for the visual area. Because the template follows the folds (V1 sits in the calcarine sulcus in almost
    everyone), the prediction for V1–V3 is about as accurate as a short measured scan[^benson2014].

1. In **2. Data**, tick the `freesurfer` row and select **Stage to process (1)**.

    ![Staging the FreeSurfer dataset](/tutorials/prf/stage-button.webp)

2. In **Add to process**, choose **Create a new process**, name it *pRF mapping*, and select
   **Add and open editor**.

    ![Creating the process](/tutorials/prf/stage-to-process.webp)

3. In the editor, select **Add App** and search for *Benson*. Tick **Show deprecated apps**.

    ![Searching for Benson; Show deprecated apps is still off](/tutorials/prf/app-search.webp)

4. Select the card **pRFs / Benson14-Retinotopy - Deprecated** (marked **Deprecated**, by
   *davhunt/app-benson14-retinotopy*), then **Continue with pRFs / Benson14-Retinotopy - Deprecated**.

    ![The deprecated Benson14 App, the one that runs on brainlife.io's public computers](/tutorials/prf/app-search-deprecated.webp)

    !!! note "Why the deprecated one?"
        The newer card, **pRFs / Benson14-Retinotopy** (*gamorosino/app-benson14-retinotopy*), is meant to replace
        it, but no public computer offers it yet: a run would wait as *Requested* and not start. The two run the
        same neuropythy method on a FreeSurfer input. When the newer App runs on public resources this tutorial
        will switch to it.

5. **Configure App Settings**: this App has none. Select **Next**.
6. **Select Inputs**: your `tutorial3` freesurfer is already chosen for **freesurfer**. Select **Next**.

    ![The FreeSurfer input, already chosen](/tutorials/prf/app-inputs.webp)

7. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

    ![Archive Output ticked](/tutorials/prf/app-outputs.webp)

!!! video "From Add App to a requested run"
    src: /tutorials/prf/launch-clip.mp4
    poster: /tutorials/prf/launch-clip.webp

!!! see
    The App on the canvas, linked to your FreeSurfer dataset and to three outputs it will make (`prf`,
    `parcellation/volume`, `parcellation/surface-deprecated`). In the **Process** panel on the right, its status:
    **Requested**, then **Running**.

    ![The run under way](/tutorials/prf/run-requested.webp)

!!! check "The App needs no fMRI at all. Where does its information about this person's visual field come from?"
    From the shape of their cortex. The template holds what many people's measured maps look like relative to
    the folds; the App lines up this person's folds with the template and carries the maps across. Nothing about
    this person's own responses to light goes in.

## Step 3: Follow the run and find its outputs {time=15 min}

!!! why
    The run copies the FreeSurfer folder to a shared computer, fits the template to both hemispheres and writes
    the maps twice: on the cortical surface (where they are defined) and in the T1 volume (so volume-based Apps,
    such as tractography between visual areas, can use them).

1. Open **3. Processing** → **Processes** → *pRF mapping*. The **Process** panel shows the run's status.
2. Wait about 10 minutes. When it says **Finished**, open **2. Data**.

!!! see
    **Finished** in the Process panel (about 10 minutes of computing). In **2. Data**, two new datasets for
    `tutorial3`, both with source *pRFs / Benson14-Retinotopy - Deprecated*:

    - `prf` (about 107 MB): polar angle, eccentricity, pRF size (`rfWidth`) and visual area, as NIfTI volumes and as
      maps on the cortical surface, with the surfaces to draw them on;
    - `parcellation/volume` tagged `benson14_retinotopy` (109 kB): the 12 visual areas as a labelled volume, for
      Apps that work in the volume.

    The third output on the canvas, `parcellation/surface-deprecated`, stays in the process and is not filed in
    **2. Data**; you don't need it here.

    ![The finished run in the Process panel](/tutorials/prf/run-finished.webp)

    ![The two saved outputs, above the FreeSurfer input](/tutorials/prf/data-outputs.webp)

!!! failed
    - **Requested for more than half an hour.** Check that you picked the card marked **Deprecated** (Step 2,
      item 4). The other Benson14 card has no public computer to run on yet. Remove it from the process and add the
      deprecated one.
    - **Failed.** Open **Run config and logs** → **Logs** and read the last lines. The usual cause is an incomplete
      FreeSurfer input (no `surf/` folder): check that you copied the `freesurfer` dataset, not the T1.
    - **Finished, but no new datasets.** **Archive Output** was left off. Add the App again with it ticked.

## Step 4: Read the polar angle and eccentricity maps {time=20 min}

!!! why
    The two maps together say where in the visual field each point of cortex looks. Reading them is how you check
    that a retinotopic map is plausible before using it, for example to pick V1 voxels or to bin a measure by
    eccentricity: the maps must change smoothly across the cortex, in the directions decades of measurements
    predict[^wandell2007].

1. On **2. Data**, select the **Visualize** (eye) icon on the `prf` row and choose **PRF**.

    ![The Visualize menu of the prf dataset](/tutorials/prf/visualize-menu.webp)

2. The viewer opens in a panel and loads the surfaces (up to a minute), then turns the brain slowly. The controls
   are on the right; drag with the left mouse button to rotate, scroll to zoom, drag with the right button to pan.

    ![The PRF viewer as it opens](/tutorials/prf/viewer-opened.webp)

3. Set the controls as in the picture: untick **autoRotate**; set **overlay_type** to *surface* (the maps as the
   App computed them on the surface); untick **symmetric_pang** (one colour code for both hemispheres, the one
   explained below); set **inflate** to 1 (the inflated surface, so the maps inside the sulci show), **split** to
   30 and **open** to 0.8 (the hemispheres pulled apart). Then drag the brain until you look at it from behind and
   below.

    ![The viewer's controls set for this tutorial, polar angle from behind and below](/tutorials/prf/viewer-settings.webp)

4. **overlay** *r2\*polar_angle* shows the polar angle. Switch to *r2\*eccentricity* for eccentricity.

!!! video "The maps one after the other: polar angle, eccentricity, pRF size and visual areas"
    src: /tutorials/prf/maps-clip.mp4
    poster: /tutorials/prf/maps-clip.webp

!!! see
    **Polar angle.** The App gives polar angle in degrees from the upper vertical meridian (0°) through the
    horizontal meridian (90°) to the lower vertical meridian (180°); each hemisphere maps the opposite half of the
    visual field. With **symmetric_pang** off, read the colour bar from 0 to 180: **green** is the upper vertical
    meridian, **blue** the horizontal, **magenta** the lower vertical. (The colour wheel next to the bar is drawn for
    another convention; use the bar.)

    ![Predicted polar angle, both hemispheres, from behind and below](/tutorials/prf/angle-back.webp)

    On the inside face of the left hemisphere (pictured with the right hemisphere hidden), the colours run in bands
    along the calcarine sulcus: magenta above it (the cuneus sees the **lower** field), green below it (the lingual
    gyrus sees the **upper** field). The bands repeat as you move away from the calcarine: each repeat is the border
    of a new visual area.

    ![Predicted polar angle on the inside face of the left hemisphere](/tutorials/prf/angle-medial.webp)

    **Eccentricity.** Red at the occipital pole (the centre of gaze), through yellow and green to blue as you move
    forward along the calcarine sulcus (towards the periphery). The scale stops at about 9.5°, so farther
    eccentricities show as magenta and then black. The fovea takes a large share of the cortex: the first few
    degrees fill the whole pole.

    ![Predicted eccentricity on the inside face of the left hemisphere](/tutorials/prf/eccen-medial.webp)

!!! check "In the left hemisphere, the cortex above the calcarine sulcus is magenta and below it green. Which part of the visual field does a stroke above the left calcarine sulcus affect?"
    The lower right quarter. The left hemisphere sees the right half of the field, and the cortex above the
    calcarine sulcus (magenta, near 180°) sees the lower part of it: a lower right quadrantanopia.

!!! check "Why does the region for the central 2° look as big as the region for 2–10°?"
    Cortical magnification: the cortex gives far more surface to the centre of gaze, where vision is sharpest, than
    to the periphery[^horton1991]. Equal steps on the cortex are small steps in eccentricity near the fovea and large
    ones in the periphery.

!!! failed
    - **The viewer stays on "Loading…".** It downloads six surface files first. Wait a minute; if it does not
      move, close the panel and open it again.
    - **Everything is one colour or black.** Check **overlay_type** (*surface*) and that **threshold_r2** is off.
    - **The colours differ from the pictures.** **symmetric_pang** is still on: with it on, the two hemispheres use
      different colours for the same angle.

## Step 5: Find V1, V2 and V3 {time=10 min}

!!! why
    Visual areas are defined by their maps: each area holds one map of the visual field, and neighbouring areas
    meet where the polar angle map turns back on itself, at a vertical or horizontal meridian[^sereno1995]. V1's
    border with V2 runs along the vertical meridians, so V2 and V3 are split into a part above the calcarine
    (seeing the lower field) and a part below it (seeing the upper field). The App labels 12 areas this way.

1. In the viewer's controls (**Open Controls** if you closed them), set **overlay** to *r2\*varea*.
2. Look at the inside face of a hemisphere, then from behind.
3. Switch back and forth with *r2\*polar_angle* and compare the borders.

!!! see
    The colour key under the brain: **V1** orange around the calcarine sulcus, **V2** yellow on both sides of it,
    **V3** yellow-green beyond V2, and higher areas (hV4, VO1/2, LO1/2, TO1/2, V3a/b) in greens, blues and pinks
    farther out. V1's edges fall where the polar angle map reaches green (upper vertical meridian, below) and magenta
    (lower vertical meridian, above).

    ![Predicted visual areas on the inside face of the left hemisphere](/tutorials/prf/varea-medial.webp)

    ![Predicted visual areas, both hemispheres, from behind and below](/tutorials/prf/varea-back.webp)

    **pRF size** (*r2\*rf_width*) grows with eccentricity and from V1 to V2 to V3: small (red) near the pole in V1,
    larger (yellow to blue) in the periphery and in the higher areas.

    ![Predicted pRF size on the inside face of the left hemisphere](/tutorials/prf/size-medial.webp)

!!! check "The overlays are all called r2 × something. Does the r2 here tell you how well the model fits?"
    No. This App measures nothing, so it has no variance explained. It writes an `r2` file that is 1 inside the 12
    visual areas and 0 elsewhere, only so the viewer knows where to draw; overlay *r2* alone shows that mask. A
    measured pRF map (next step) has a real variance explained.

    ![The r2 overlay of the Benson14 output: a mask of the visual areas, not a goodness of fit](/tutorials/prf/mask-back.webp)

!!! failed
    - **V1 looks shifted from the calcarine sulcus.** The template fit depends on the FreeSurfer surfaces. Check
      the reconstruction (white and pial surfaces) around the occipital pole; a bad surface gives a bad prediction.

## Step 6: Compare with a measured pRF map {time=10 min}

!!! why
    A prediction from anatomy is a strong starting point, but people differ: the template captures V1–V3 well and
    the higher areas less so, and it cannot show anything about this person's vision (a scotoma, amblyopia, a
    reorganised map). Measured maps answer those questions, and come with a variance explained that tells you
    where to trust them[^benson2018].

    The public **pRF mapping example data** project holds one person from an open retinotopy dataset (CHN
    Retinotopic Mapping, OpenNeuro ds004698[^chang2023]): their T1, twelve fMRI runs while they watched moving bars,
    the bar stimulus as apertures, the authors' FreeSurfer reconstruction, and a finished pRF fit made on
    brainlife.io with the **pRFLife with mrTools** App.

1. Open the [pRF mapping example data](https://connects.brainlife.io/projects/6b1d5a0242aac8c923ab2234) project
   and go to **2. Data**. Subject **01** has `anat/t1w`, twelve `func/task` runs, six `stimulus` datasets, a
   `freesurfer` and the fit's output, `prf`.
2. On the `prf` row, select the **Visualize** (eye) icon and choose **PRF**, as in Step 4.
3. Set the controls as in Step 4, then turn on **threshold_r2** so only vertices the model fits well are coloured.
4. Look at **overlay** *r2\*polar_angle*, *r2\*eccentricity* and *r2* on the inside face of the left hemisphere, and
   compare each with your predicted map.

!!! note "Figure coming: the measured fit in the PRF viewer"
    Polar angle, eccentricity and variance explained of the measured fit, inside face of the left hemisphere, in the
    same viewer settings as Step 4. Added when the fit on the example project finishes.

!!! see
    ![Measured pRF maps from OpenNeuro ds004698, subject 01, left hemisphere: polar angle, eccentricity and variance explained](/tutorials/prf/measured-maps.webp)

    The same layout as the prediction: upper field below the calcarine, lower field above it, eccentricity rising
    from the pole forward. Unlike the prediction, the measured maps are patchy, they cover only the part of the field
    the stimulus covered (here up to 8° from the centre), and **r2** is now a real variance explained: high in
    V1–V3, falling off in higher areas and outside visual cortex. (The figure above is the dataset authors' own fit,
    drawn with its own colours: for polar angle, red upper, green horizontal, blue lower.)

!!! check "A voxel in V3 has a variance explained of 0.05. Should you trust its eccentricity?"
    No. The model's best prediction explains only 5 % of that voxel's signal, so its fitted position is mostly
    noise. Analyses keep voxels above a threshold, typically 0.1–0.2, or combine the measured maps with an
    anatomical prior such as Benson14 to fill in and regularise them[^benson2018].

!!! check "Where does the measured map stop, and why there?"
    At the edge of the stimulus. A voxel whose receptive field lies outside the 8° the bars covered was never
    driven by them, so its fit explains little and it is not coloured above the threshold. The prediction has no
    such limit, because it measures nothing.

## Step 7: Optional: run the measured fit yourself {time=15 min + about a day}

!!! why
    Running the fit shows what a measured pRF map needs, and it is the same recipe for your own retinotopy data:
    the fMRI runs (`neuro/func/task`), one `neuro/stimulus` dataset per run with the aperture at every volume, and
    the subject's FreeSurfer reconstruction. The App fits the pRF model to every voxel of occipital cortex, which
    takes hours to a day.

    In ds004698 the screen changed once per second but a volume was taken every 1.2 s, so the example project's
    stimuli were made from the authors' own apertures by averaging the frames that fall inside each volume. That
    gives 305 frames for 305 volumes, the match the App requires.

1. Make a project (or use this tutorial's) and copy from the example project, for subject **01**: the three
   `func/task` runs tagged *fixedbar* from session 1, the three `stimulus` datasets for the same runs, and the
   `freesurfer`.
2. Tick them and select **Stage to process**, into a new process *measured pRF*.
3. **Add App**, search for *pRFLife* and choose **pRFLife with mrTools**.
4. **Configure App Settings**: the TR is 1.2 s and the stimulus covers 16° × 16°; use an occipital mask, keep motion
   and slice-timing correction on, global signal regression off, and the full fit (not the quick fit).
5. **Select Inputs**: give the three runs and the three stimuli **in the same order** (run 1 with stimulus 1, and so
   on), and the FreeSurfer.
6. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

!!! note "Figure coming: the pRFLife settings and inputs"
    The App's settings and input pages filled in as above. Added when the example fit finishes.

!!! see
    **Requested**, then **Running** for about a day. When it finishes, a `prf` dataset in **2. Data** that opens in
    the PRF viewer like the one in Step 6. This App does not always finish: on brainlife.io about one run in three
    has succeeded, so check the logs if it stops.

!!! failed
    - **Failed early, with a message about lengths or sizes.** A run and its stimulus don't match: they are in a
      different order, or a stimulus has a different number of frames than its run has volumes.
    - **Requested for more than an hour.** The public computers are busy; it starts when one is free.
    - **Failed after hours.** Open **Run config and logs** → **Logs** and read the last lines, then try again; the
      fit is long and can be stopped by the computer it runs on.

## What you did, and where to go next

You copied a cortical reconstruction, predicted its polar angle, eccentricity, pRF size and visual areas with the
Benson14 template, read the maps in the PRF viewer, and compared them with a measured pRF fit and its variance
explained in the public example project (and, if you did Step 7, ran that fit yourself). The `prf` and `parcellation/volume` datasets you made are inputs to many visual-system Apps: regions of
interest binned by eccentricity, tracking the optic radiation, or summarising tissue measures per visual area.

- [Cortex tissue mapping](/docs/tutorial/cortex-tissue-mapping): sample diffusion and anatomical measures in the
  cortex, which can be grouped by visual area or eccentricity.
- [Diffusion tractography](/docs/tutorial/diffusion-tractography): the white matter that connects the visual
  areas.
- Further reading: Wandell, Dumoulin & Brewer (2007)[^wandell2007] for visual field maps; Dumoulin & Wandell
  (2008)[^dumoulin2008] for the pRF method; Benson et al. (2018)[^benson2018] for the HCP 7T retinotopy dataset and
  its pRF analysis.

[^wandell2007]: Wandell BA, Dumoulin SO, Brewer AA. Visual field maps in human cortex. *Neuron* 56:366–383 (2007). [doi:10.1016/j.neuron.2007.10.012](https://doi.org/10.1016/j.neuron.2007.10.012)
[^dumoulin2008]: Dumoulin SO, Wandell BA. Population receptive field estimates in human visual cortex. *NeuroImage* 39:647–660 (2008). [doi:10.1016/j.neuroimage.2007.09.034](https://doi.org/10.1016/j.neuroimage.2007.09.034)
[^benson2012]: Benson NC, Butt OH, Datta R, Radoeva PD, Brainard DH, Aguirre GK. The retinotopic organization of striate cortex is well predicted by surface topology. *Current Biology* 22:2081–2085 (2012). [doi:10.1016/j.cub.2012.09.014](https://doi.org/10.1016/j.cub.2012.09.014)
[^benson2014]: Benson NC, Butt OH, Brainard DH, Aguirre GK. Correction of distortion in flattened representations of the cortical surface allows prediction of V1–V3 functional organization from anatomy. *PLoS Computational Biology* 10:e1003538 (2014). [doi:10.1371/journal.pcbi.1003538](https://doi.org/10.1371/journal.pcbi.1003538)
[^fischl2012]: Fischl B. FreeSurfer. *NeuroImage* 62:774–781 (2012). [doi:10.1016/j.neuroimage.2012.01.021](https://doi.org/10.1016/j.neuroimage.2012.01.021)
[^sereno1995]: Sereno MI, Dale AM, Reppas JB, et al. Borders of multiple visual areas in humans revealed by functional magnetic resonance imaging. *Science* 268:889–893 (1995). [doi:10.1126/science.7754376](https://doi.org/10.1126/science.7754376)
[^horton1991]: Horton JC, Hoyt WF. The representation of the visual field in human striate cortex: a revision of the classic Holmes map. *Archives of Ophthalmology* 109:816–824 (1991). [doi:10.1001/archopht.1991.01080060080030](https://doi.org/10.1001/archopht.1991.01080060080030)
[^benson2018]: Benson NC, Jamison KW, Arcaro MJ, et al. The Human Connectome Project 7 Tesla retinotopy dataset: description and population receptive field analysis. *Journal of Vision* 18(13):23 (2018). [doi:10.1167/18.13.23](https://doi.org/10.1167/18.13.23)
[^chang2023]: Chang K, Fine I, Boynton GM. CHN Retinotopic Mapping Dataset. OpenNeuro ds004698, version 1.0.0, CC0. [doi:10.18112/openneuro.ds004698.v1.0.0](https://doi.org/10.18112/openneuro.ds004698.v1.0.0)
