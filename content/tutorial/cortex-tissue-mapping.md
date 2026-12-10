---
title: Cortex Tissue Mapping
summary: Fit the diffusion tensor and NODDI to one subject's diffusion data, sample both on the subject's cortical surface, look at the maps and compute their values in every cortical region.
time: about 3½ hours (about 40 minutes of work; the rest is waiting for four runs)
level: Intermediate
captured: 2026-12-09
before:
- The Introduction to brainlife.io tutorial (projects, copying data, running an App)
- The Anatomy tutorial (a FreeSurfer output of test001) and the Diffusion MRI preprocessing tutorial (a preprocessed diffusion dataset of test001, aligned to the same T1)
- A brainlife.io account
goals:
- Explain what diffusion MRI can and cannot tell about cortical grey matter, and why its measures are mapped onto a cortical surface
- Fit the diffusion tensor (FA, MD) and NODDI (neurite density, orientation dispersion) with the settings cortex needs
- Map both onto the cortical midthickness surface with Cortex Tissue Mapping, and say what each setting does
- Check the maps on the surface and tell a plausible map from a broken one
- Compute each measure's value in every region of a cortical atlas and find them in the output table
---
# Cortex Tissue Mapping

## Background: diffusion measures in the cortex

The cerebral cortex is a folded sheet of grey matter, 2 to 4 mm thick. Its tissue is not the same everywhere: some
areas are packed with myelinated axons and densely branching dendrites, others are sparser, and these differences
are much of what makes one cortical area different from its neighbour. Histologists map them by staining post-mortem
tissue. MRI can map some of them in living people, and diffusion MRI is one way to do it.

Diffusion MRI measures how far water molecules move in each direction during a few tens of milliseconds. Cell
membranes and axons hinder that movement, so the pattern of movement says something about the tissue around the
water. Two models turn the signal into numbers you will map:

- **The diffusion tensor (DTI)**[^basser] fits an ellipsoid to the movement in each voxel. **Mean diffusivity (MD)**
  is how far water moves on average; **fractional anisotropy (FA)** is how elongated the ellipsoid is. In white
  matter, where axons run in parallel, FA is high. In cortex it is low (about 0.1 to 0.2): neurites point in many
  directions, and FA cannot tell whether it is low because there are few neurites or because they are spread in
  every direction.
- **NODDI**[^noddi] separates those two causes. It models each voxel as three water compartments: inside neurites
  (sticks), around them, and free water (cerebrospinal fluid). Its fit gives a **neurite density index (NDI)**, an
  **orientation dispersion index (ODI)** and an **isotropic volume fraction (ISOVF)**. It needs data at more than
  one b-value (shell); test001's data has four. brainlife.io fits it with AMICO, a fast reformulation of the
  model[^amico].

Fukutomi and colleagues mapped NODDI across the cortex of the Human Connectome Project's subjects[^fukutomi]. NDI
was highest in heavily myelinated areas (primary motor, somatosensory, auditory and visual cortex, and the motion
area MT+), the same pattern as cortical myelin maps[^glasser2011]. They also showed what it takes to get there, and
the Apps in this tutorial follow their method:

- **One fixed value for cortex.** NODDI fixes the speed of water along a neurite (the intrinsic parallel
  diffusivity). The usual value, 1.7 × 10⁻³ mm²/s, suits white matter; in cortex 1.1 × 10⁻³ mm²/s fits the data
  better[^fukutomi][^guerrero], and it changes NDI and ODI noticeably. You set it in step 3.
- **Sample inside the cortex only.** A diffusion voxel here is 1.5 mm wide; the cortex is about twice that. Many
  voxels near the cortex hold some white matter or some cerebrospinal fluid as well as grey matter (the
  **partial volume** problem), and those mix their values into the cortical ones. The mapping uses the cortical
  surfaces FreeSurfer reconstructed[^dale]: it builds the **midthickness surface** halfway between the white-matter
  surface and the pial surface, and gives each point (vertex) on it a weighted average of the voxels around it,
  counting only voxels inside the cortical ribbon (the method of the HCP pipelines[^hcp]). What partial volume is
  left shows up as low FA and high MD where the cortex is thin or where cerebrospinal fluid is close.
- **Drop the voxels you can't trust.** Near the sinuses and ear canals the signal is weak. The mapping computes the
  signal-to-noise ratio of the b = 0 images and leaves out vertices where it is below 10.

![From FreeSurfer and diffusion data to maps on the cortical surface and a table per region](/tutorials/cortex-mapping/flow.svg)

Why a surface rather than the volume? The cortex is a sheet folded into sulci. Two points on opposite banks of a
sulcus can be a millimetre apart in the volume and centimetres apart along the sheet. On the surface, neighbours
are neighbours in the tissue, and atlases of cortical areas (here the Destrieux atlas, 74 regions per
hemisphere[^destrieux]) are defined on it.

Two limits to keep in mind. These are models, not measurements of neurites: NDI is a volume fraction under the
model's assumptions, and diffusion MRI cannot resolve the cortex's six layers at this resolution[^assaf]. And the
surfaces and the diffusion maps must already be in the same space. The mapping does not register them: it reads
each image's coordinates and assumes they agree. That is why both inputs must come from the same AC–PC aligned T1.

This is where the tutorial ends up: every measure as a value at each point of the cortex, here NDI, ODI, FA, MD
and ISOVF on test001's left hemisphere, drawn on the inflated surface (the cortex unfolded so the sulci show) by
the App you run in step 5.

![NDI, ODI, FA, MD and ISOVF on the inflated cortical surface of test001's left hemisphere](/tutorials/cortex-mapping/surface-test001.webp)

In this tutorial you take test001's FreeSurfer output and preprocessed diffusion data, fit both models, map them on
the cortex, look at the maps and compute their values per region.

## Step 1: Bring the surfaces and the diffusion data into one project {time=10 min}

!!! why
    The mapping needs two things from the same person in the same space: the cortical surfaces (FreeSurfer, from
    the Anatomy tutorial) and the diffusion data (from the Diffusion MRI preprocessing tutorial). Both were made
    from test001's AC–PC aligned T1, the output of FSL Anat; the diffusion preprocessing registered the diffusion
    data to that T1. A project of their own keeps this tutorial's runs together.

1. In **My Projects**, select **+ Project**, give it a **Title** (for example *Cortex mapping tutorial*) and a
   **Description**, and select **Create project**.
2. Open the project where you ran FreeSurfer in the Anatomy tutorial, go to **2. Data**, tick test001's
   **freesurfer** row, select **Copy (1)** above the table, choose your new project and select **Submit**.

    ![The FreeSurfer output ticked, and Copy (1)](/tutorials/cortex-mapping/copy-freesurfer.webp)

3. Open your Diffusion MRI preprocessing project the same way, tick test001's preprocessed **dwi** row (the one
   whose **Source** is *mrtrix3 preprocess*, 1.37 GB; not the raw AP or PA scans, and not the smaller brain-extracted
   `dwi` from *FSL Brain Extraction (BET) on DWI*) and copy it into the new project.

    ![The preprocessed diffusion data ticked](/tutorials/cortex-mapping/copy-dwi.webp)

!!! video "Copying the preprocessed diffusion data into the new project"
    src: /tutorials/cortex-mapping/copy-dwi-clip.mp4
    poster: /tutorials/cortex-mapping/copy-dwi-clip.webp

!!! see
    Your project's **2. Data** lists two datasets for test001: `dwi` (source mrtrix3 preprocess) and `freesurfer`
    (source Freesurfer 7.3.2).

    ![The two inputs in your project](/tutorials/cortex-mapping/data-two.webp)

!!! check "Your FreeSurfer was run on the T1 from one project and your diffusion data was aligned to the T1 from another. Is that a problem?"
    Only if the two T1s differ. Two runs of FSL Anat with the same settings on the same scan give the same AC–PC
    image, so the spaces agree (in the tutorial account the two files are byte for byte the same size). If you had
    aligned the diffusion data to, say, the original scan instead, the maps would land on the surface shifted and
    rotated, and nothing in the mapping would warn you.

!!! failed
    - **No preprocessed `dwi` in your diffusion project.** Finish the Diffusion MRI preprocessing tutorial first:
      the raw AP and PA scans can't be used here.
    - **No `freesurfer` dataset.** FreeSurfer takes several hours; finish the Anatomy tutorial first.

## Step 2: Fit the diffusion tensor {time=15 min}

!!! why
    The tensor gives FA and MD, the measures most diffusion studies report, so mapping them on the cortex lets you
    compare with that literature. Fit it to the b = 1000 s/mm² shell only: the tensor assumes the signal falls off
    as a simple exponential with b, which holds near b = 1000 and fails at the higher b-values in this dataset.

1. On **2. Data**, tick both rows (freesurfer and dwi) and select **Stage to process (2)**. In **Add to process**,
   choose **Create a new process**, name it *Cortex mapping*, and select **Add and open editor**.

    ![Staging both inputs into a new process](/tutorials/cortex-mapping/stage-to-process.webp)

2. Select **Add App**, search for *DTIFIT*, select the **FSL DTIFIT** card and **Continue with FSL DTIFIT**.

    ![FSL DTIFIT in Select App](/tutorials/cortex-mapping/dtifit-select.webp)

3. **Configure App Settings**: leave **shell** at `1000` and every box unticked (**kurtosis** needs more
   directions, **multishell** fits all shells together). Select **Next**.

    ![FSL DTIFIT's settings: shell 1000](/tutorials/cortex-mapping/dtifit-settings.webp)

4. **Select Inputs**: **dwi** is already your preprocessed diffusion data; leave the optional **mask** empty.
   Select **Next**.

    ![The dwi input, already chosen](/tutorials/cortex-mapping/dtifit-inputs.webp)

5. **Configure Outputs**: tick **Archive Output** and select **Add App**.

    ![Archive Output ticked](/tutorials/cortex-mapping/dtifit-outputs.webp)

!!! video "Launching FSL DTIFIT"
    src: /tutorials/cortex-mapping/dtifit-clip.mp4
    poster: /tutorials/cortex-mapping/dtifit-clip.webp

!!! see
    FSL DTIFIT on the canvas, **Finished** after about 20 minutes, and a `tensor` dataset in **2. Data** with
    `fa`, `md`, `ad` and `rd` maps. Its **Visualize** menu offers **File Viewer** (download the maps) and
    **FSLeyes** (a volume viewer in a remote desktop). The maps should look like this:

    ![test001's FA and MD, coronal and axial slices](/tutorials/cortex-mapping/tensor-test001.webp)

    *test001, FSL DTIFIT on the b = 1000 shell (22 minutes in the tutorial account).*

    - **FA**: white matter bright (the corpus callosum and the corticospinal tract brightest), cortex dark, about
      0.1 to 0.2.
    - **MD**: cerebrospinal fluid (ventricles, sulci) bright; grey and white matter similar and darker.
    - A thin bright FA rim at the edge of the brain: voxels half brain, half outside, where the fit is unreliable.
    - A broken fit shows speckle all over the brain, or FA bright in the ventricles.

!!! check "FA in the cortex is about 0.15 here and about 0.5 in the white matter beneath. Does that mean the cortex has fewer axons?"
    Not necessarily. Low FA means water moves about as easily in every direction. That happens with few neurites,
    or with many neurites pointing every which way, and the cortex has both. FA alone can't separate them; NODDI
    (next step) tries to.

!!! failed
    - **FSL DTIFIT can't be selected.** It needs a `dwi` in the process: stage the diffusion data too.
    - **Failed with "shell not found".** The **shell** value must match a b-value in the data (here `1000`).

## Step 3: Fit NODDI with the cortical setting {time=10 min, then about 1 hour of waiting}

!!! why
    NODDI separates the density of neurites from how spread their directions are, which FA mixes together. Its one
    choice that matters here is **dPar**, the intrinsic parallel diffusivity it assumes for water along a neurite.
    The App's default (0.0017 mm²/s) is the white-matter value; for cortex use 0.0011, as Fukutomi and colleagues
    found[^fukutomi]. With the white-matter value, NDI in cortex comes out biased and its pattern across areas is
    blurred.

1. In the *Cortex mapping* process, select **Add App**, search for *NODDI*, select **Noddi Amico** and
   **Continue with Noddi Amico**; it is further down the list, under *brainlife-app*. (*NODDI Amico (single
   shell)* is for data with only one b-value and isn't offered for this data.)

    ![Noddi Amico in Select App](/tutorials/cortex-mapping/noddi-select.webp)

2. **Configure App Settings**: set **dPar** to `0.0011`, as its description says for cortical mapping. Leave
   **advancedMask** and **debias** off. Select **Next**.

    ![dPar set to 0.0011](/tutorials/cortex-mapping/noddi-settings.webp)

3. **Select Inputs**: **dwi** is your preprocessed data. Select **Next**, tick **Archive Output** and select
   **Add App**. You don't need to wait for FSL DTIFIT: both runs can go at once.

!!! video "Launching Noddi Amico with dPar 0.0011"
    src: /tutorials/cortex-mapping/noddi-clip.mp4
    poster: /tutorials/cortex-mapping/noddi-clip.webp

!!! see
    Noddi Amico **Finished** after 30 to 60 minutes (36 here), with a `noddi` dataset (`ndi`, `odi`, `isovf`,
    `dir`) and a brain `mask` in **2. Data**. The maps should look like this:

    ![test001's NDI, ODI and ISOVF, coronal and axial slices](/tutorials/cortex-mapping/noddi-test001.webp)

    *test001, Noddi Amico with dPar 0.0011.*

    - **NDI**: high in white matter, intermediate in cortex; cortex and white matter clearly separated.
    - **ODI**: low in the corpus callosum and other straight bundles, higher in cortex, where neurites fan out.
    - **ISOVF**: high in the ventricles and along the outside of the cortex, where cerebrospinal fluid is.
    - A bright rim at the edge of the brain and bright NDI low in the brainstem and cerebellum are the fit at
      the edge of the data: ignore them. The mapping only reads values inside the cortical ribbon.

!!! check "Why does ISOVF light up along the outside of the cortex?"
    Partial volume: voxels at the pial surface contain some cerebrospinal fluid, which NODDI's free-water
    compartment takes up. That is useful (it keeps the fluid out of NDI and ODI) and also a warning: those voxels
    hold less cortex than their position suggests.

!!! failed
    - **Noddi Amico isn't offered for your data.** It refuses data tagged `single_shell`. NODDI needs at least two
      non-zero b-values; test001 has three.
    - **Failed.** Read the end of the log (**Run config and logs** → **Logs**). A message about b-values usually
      means the shells weren't recognised; retry once, then ask on the
      [brainlife.io Slack](https://brainlife.slack.com) with the run's link.

## Step 4: Map the measures onto the cortical surface {time=10 min, then about 1 hour of waiting}

!!! why
    This is where the volumes become values on the cortex. Cortex Tissue Mapping converts FreeSurfer's white and
    pial surfaces, builds the midthickness surface between them, and samples each map onto it, weighting voxels by
    a Gaussian 2.5 times the diffusion voxel size wide and counting only voxels inside the cortical ribbon. It
    drops vertices where the b = 0 signal-to-noise ratio is under 10, fills the small holes this leaves from their
    neighbours, and writes everything as a `cortexmap`: GIFTI surfaces, one value per vertex for each measure, and
    the parcellation you choose as surface labels.

1. In the *Cortex mapping* process, select **Add App**, search for *Cortex Tissue Mapping*, select
   **Cortex Tissue Mapping (Native Space)** and **Continue with Cortex Tissue Mapping (Native Space)**.
   (The *(Noddi)* version maps NODDI alone. The *Native & Template Space* versions also warp the surfaces to the
   MNI template; they need FSL Anat's warp in the process and aren't listed without it.) You can add it while the
   two fits are still running: it waits for them.

    ![Cortex Tissue Mapping (Native Space) in Select App](/tutorials/cortex-mapping/map-select.webp)

2. **Configure App Settings**: open **ADVANCED SETTINGS** and check that **fsurfparc** is
   *aparc.a2009s - Destrieux Atlas* (the atlas copied onto the surface) and **snr** is ticked (the signal-to-noise
   mask). Select **Next**.

    ![fsurfparc aparc.a2009s and snr on](/tutorials/cortex-mapping/map-settings.webp)

3. **Select Inputs**: brainlife.io fills them in from the process: **dwi**, **freesurfer**, **noddi** and
   **tensor** (the outputs of the two runs, even before they finish) and **brainmask** (Noddi Amico's brain mask,
   used to compute the signal-to-noise ratio inside the brain only). Leave **cortexmap** empty. Select **Next**,
   tick **Archive Output** and select **Add App**.

    ![The inputs: tensor from FSL DTIFIT, noddi and brainmask from Noddi Amico](/tutorials/cortex-mapping/map-inputs.webp)

!!! video "Launching Cortex Tissue Mapping with the tensor and NODDI"
    src: /tutorials/cortex-mapping/map-clip.mp4
    poster: /tutorials/cortex-mapping/map-clip.webp

!!! see
    The process canvas now shows the whole chain: the two inputs, FSL DTIFIT and Noddi Amico, and Cortex Tissue
    Mapping taking all of them, *Waiting on dependencies* until both fits are done.

    ![The process: inputs, model fits and the mapping](/tutorials/cortex-mapping/map-canvas.webp)

    When it finishes, a `cortexmap` dataset is in **2. Data**: a folder of GIFTI files
    with the surfaces (`surf/`), one map per measure and hemisphere (`func/lh.ndi.func.gii`, …) and the atlas
    (`label/`). Drawn on the surface (next step), the maps look like this:

    ![test001's cortexmap measures on the left hemisphere](/tutorials/cortex-mapping/surface-test001.webp)

    *test001. In the tutorial account the first mapping run got stuck (see "If it failed" below); started again
    from the saved tensor and NODDI, it finished in 14 minutes.*

!!! check "Why does the mapping need the diffusion data itself, when it already has the tensor and NODDI maps?"
    For the signal-to-noise mask: it computes the b = 0 images' mean divided by their standard deviation, voxel by
    voxel, and leaves out vertices where that ratio is below 10.

!!! failed
    - **The noddi input is empty.** Noddi Amico isn't in the process: add it first (step 3). Without NODDI only
      the tensor maps are mapped.
    - **Failed early, about the FreeSurfer license or `mri_info`.** A problem on the computer it ran on: retry.
    - **Requested for hours, with *Synchronizing dependent task directory from … to …*.** FSL DTIFIT and Noddi Amico
      ran on different computers, and the mapping can't fetch one of their outputs. Use the retry button; if it
      stays stuck, ask on the [brainlife.io Slack](https://brainlife.slack.com) with the run's link. (It happened
      while making this tutorial: the run was started again from the archived tensor and NODDI datasets.)

## Step 5: Look at the maps on the cortex {time=15 min}

!!! why
    A map can be computed and still be wrong: surfaces shifted against the diffusion data, a model fit that failed
    in part of the brain, a mask that removed half a lobe. Looking is how you catch it. A `cortexmap` opens on your
    computer in Connectome Workbench; in the browser, the quickest view is a set of pictures from the App
    **Generate images of data mapped to cortical surface**. Draw them on the **inflated** surface: the folded
    midthickness surface hides most of the cortex inside its sulci.

1. Wait for Cortex Tissue Mapping to finish and its `cortexmap` to appear in **2. Data**. Then, in **2. Data**,
   tick the `cortexmap` and `freesurfer` rows, select **Stage to process (2)** and create a new process (for
   example *Cortex mapping (pictures)*). Work from the saved `cortexmap`: added in the first process, straight
   after the mapping, this App and the statistics App fail (see *If it failed*).
2. In the new process, select **Add App**, search for *Generate images of data mapped*, select
   **Generate images of data mapped to cortical surface** and continue.

    ![Generate images of data mapped to cortical surface in Select App](/tutorials/cortex-mapping/images-select.webp)
3. **Configure App Settings**: set **surface** to *inflated - inflated*. Select **Next**; the inputs are your
   **freesurfer** and **cortexmap**. Select **Next** and **Add App**. It takes about five minutes.

    ![surface set to inflated](/tutorials/cortex-mapping/images-settings.webp)

!!! video "Adding the images App on the inflated surface"
    src: /tutorials/cortex-mapping/images-clip.mp4
    poster: /tutorials/cortex-mapping/images-clip.webp

4. When it has finished, select its `images` output in the **Process** panel on the right. The output's window
   shows **Validation** errors (*images.json: expected a file*): this App's pictures don't match what the
   `generic/images` datatype expects today, so they can't be saved to **2. Data** and **Image Tile** shows nothing.
   They are still there, in the process. Select **Visualize** → **File Viewer**.

    ![The images output: validation errors, and the Visualize button](/tutorials/cortex-mapping/test001-images-output.webp)

5. Select a picture's name, for example `cortexmap_lh_lh.ndi.func.gii_lat.jpg` (left hemisphere, NDI, lateral
   view). It opens under the name. **Download** saves all of them.

    ![A picture opened in the File Viewer](/tutorials/cortex-mapping/test001-images-fileviewer.webp)

!!! see
    A lateral and a medial view of each hemisphere for every measure (`ad`, `fa`, `md`, `rd`, `ndi`, `odi`,
    `isovf`, `snr`), each with its colour scale (4th to 96th percentile of that map).

    ![test001's NDI, ODI, FA, MD and ISOVF on the inflated surface](/tutorials/cortex-mapping/surface-test001.webp)

    *test001, surface `inflated`, left hemisphere.*

    What a plausible single-subject result looks like:

    - Patchy, smooth-edged values that change over a few millimetres, the same pattern in both hemispheres. One
      person's map is noisy; the area-to-area pattern Fukutomi and colleagues describe appears clearly only when
      many subjects are averaged.
    - **NDI** a little higher along the central sulcus (motor and somatosensory cortex) than over the rest of the
      lateral surface, and highest on the medial view along the cingulate cortex next to the corpus callosum,
      where white matter is close (partial volume).
    - **FA** low everywhere (about 0.1 to 0.23; cortex is close to isotropic).
    - **MD** and **ISOVF** high in narrow lines where cerebrospinal fluid is close, such as along the central
      sulcus.
    - On the medial view, the hole where the hemispheres join (no cortex there).

    A broken result: values that change in sharp stripes, one hemisphere much brighter than the other, or a map
    that looks like the white-matter map beneath (surfaces misaligned to the diffusion data).

    The `snr` pictures show the b = 0 signal-to-noise that the mask uses. In test001 it is well above 10 almost
    everywhere; it is lowest on the medial view below the frontal lobe, above the sinuses.

    ![test001's b0 signal-to-noise on the inflated surface](/tutorials/cortex-mapping/snr-test001.webp)

!!! check "Where would you expect the signal-to-noise to be lowest, and what does that mean for those regions' values?"
    Next to the air of the sinuses and ear canals: orbitofrontal and inferior temporal cortex. Vertices there are
    masked and filled from their neighbours, so the regions' values rest on fewer real measurements. Step 6's
    table says how many (`goodvertex`).

!!! failed
    - **Failed in a minute or two, the log ending in *cannot create symbolic link './cortexmap/'* and
      *No such file or directory: '././cortexmap/func'*.** The App was given the mapping's output straight from the
      process it ran in, which this App (and the statistics App) can't read today. Use the saved `cortexmap` from
      **2. Data** in a new process, as in action 1.

## Step 6: Compute the values in each cortical region {time=10 min, then about 50 minutes of waiting}

!!! why
    Group studies compare regions, not 150,000 vertices: one value per region per subject, such as mean NDI in the
    precentral gyrus. The statistics App reads the cortexmap and FreeSurfer's parcellations and, for every region,
    computes the mean of every measure over the region's vertices (with FreeSurfer's `mri_segstats`), with the
    region's size, thickness, surface area, grey-matter volume and curvature (`mris_anatomical_stats`).

1. Stage the saved `cortexmap` and `freesurfer` into a process, as in step 5 (or use that step's process), select
   **Add App**, search for *summary statistics of diffusion measures mapped*, select
   **Compute summary statistics of diffusion measures mapped to cortical surface - Freesurfer computations** (the
   second card; the first is an older version without FreeSurfer's anatomical measures) and continue.

    ![The statistics App in Select App](/tutorials/cortex-mapping/stats-select.webp)

2. **Select Inputs**: **cortexmap** and **freesurfer** are filled in; leave the optional **parc_surface** and
   **parc_surf_vertices** empty. Select **Next**, tick **Archive Output** and select **Add App**. It takes 15 to 50
   minutes.

    ![The statistics App's inputs](/tutorials/cortex-mapping/stats-inputs.webp)

!!! video "Adding the statistics App"
    src: /tutorials/cortex-mapping/stats-clip.mp4
    poster: /tutorials/cortex-mapping/stats-clip.webp
3. When it has finished, select its `parc-stats` output in the **Process** panel (or the dataset in **2. Data**),
   **Visualize** → **File Viewer**, open the folder `parc-stats` and select `aparc.a2009s.csv`.

!!! see
    One table per atlas: `aparc.csv` (Desikan–Killiany, 34 regions per hemisphere), `aparc.a2009s.csv` (Destrieux,
    74) and `aparc.DKTatlas.csv`, and `cortex.csv` with all three. One row per region (`lh_G_precentral`,
    `rh_S_calcarine`, …), one column per measure (`fa`, `md`, `ndi`, `odi`, `isovf`, …; diffusivities in
    10⁻³ mm²/s), then `goodvertex` (the fraction of the region's vertices above the signal-to-noise threshold),
    `number_of_vertices`, `surface_area_mm^2`, `gray_matter_volume_mm^3`, `thickness` and curvature.

    ![test001's Destrieux table in the File Viewer](/tutorials/cortex-mapping/test001-stats-table.webp)

    Plotted, mean NDI per region looks like this (one subject: a check that the pipeline works, not a finding):

    ![test001's mean NDI per Destrieux region of the left hemisphere, sorted](/tutorials/cortex-mapping/ndi-regions-test001.webp)

    *test001, from `aparc.a2009s.csv`.* The primary motor, somatosensory and auditory regions (dark bars) sit in
    the upper third, as in Fukutomi and colleagues' group maps; lateral temporal and parietal association cortex
    is lowest. At the very top are orbital and medial regions (gyrus rectus, subcallosal gyrus) next to the
    sinuses and white matter: check them before reading them as tissue.

!!! check "In test001's table, lh_G_rectus has the second-highest NDI (0.43) but goodvertex 0.50. How much would you trust it?"
    Not much. Half of its vertices were below the signal-to-noise threshold (the gyrus rectus sits right above the
    sinuses) and were filled in from their neighbours, so its value rests on half the measurements, near air and
    white matter. Check `goodvertex`, `number_of_vertices` and the region's location before comparing a region
    across subjects.

!!! failed
    - **Failed with no measures found.** The cortexmap has no `func` files: the mapping run in step 4 failed
      partway; look at its log.
    - **Failed about the FreeSurfer license.** A problem on the computer it ran on: use the retry button.
    - **Failed in a minute or two with *cannot create symbolic link './cortexmap/'*.** The App was given the
      mapping's output straight from the process it ran in. Use the saved `cortexmap` from **2. Data**, as in
      step 5.

## What you did, and where to go next

You fitted the tensor and NODDI to test001's diffusion data with the setting cortex needs, sampled every measure
on the midthickness of the cortex with the ribbon-constrained method of the HCP pipelines, checked the maps on the
surface, and reduced them to one value per measure per Destrieux region.

- **More subjects.** Run the same chain for every subject, by hand or as a [pipeline](/docs/tutorial/anat-t1-pipeline-tutorial),
  then compare regions across subjects in a notebook (**4. Analysis**). Keep the regions' vertex counts in the
  comparison.
- **A common surface.** To compare vertex by vertex across people rather than region by region, use the
  *Native & Template Space* mapping (with FSL Anat's warp) or *Resample cortexmap data to a standard mesh*.
- [Diffusion tractography and tractometry](/docs/tutorial/diffusion-tractography): the same measures along white
  matter tracts, the other half of the picture.

[^fukutomi]: Fukutomi H, Glasser MF, Zhang H, et al. Neurite imaging reveals microstructural variations in human cerebral cortical gray matter. *NeuroImage* 182:488–499 (2018). [doi:10.1016/j.neuroimage.2018.02.017](https://doi.org/10.1016/j.neuroimage.2018.02.017)
[^basser]: Basser PJ, Mattiello J, LeBihan D. MR diffusion tensor spectroscopy and imaging. *Biophysical Journal* 66:259–267 (1994). [doi:10.1016/S0006-3495(94)80775-1](https://doi.org/10.1016/S0006-3495(94)80775-1)
[^noddi]: Zhang H, Schneider T, Wheeler-Kingshott CA, Alexander DC. NODDI: practical in vivo neurite orientation dispersion and density imaging of the human brain. *NeuroImage* 61:1000–1016 (2012). [doi:10.1016/j.neuroimage.2012.03.072](https://doi.org/10.1016/j.neuroimage.2012.03.072)
[^amico]: Daducci A, Canales-Rodríguez EJ, Zhang H, et al. Accelerated Microstructure Imaging via Convex Optimization (AMICO) from diffusion MRI data. *NeuroImage* 105:32–44 (2015). [doi:10.1016/j.neuroimage.2014.10.026](https://doi.org/10.1016/j.neuroimage.2014.10.026)
[^guerrero]: Guerrero JM, Adluru N, Bendlin BB, et al. Optimizing the intrinsic parallel diffusivity in NODDI: an extensive empirical evaluation. *PLoS ONE* 14:e0217118 (2019). [doi:10.1371/journal.pone.0217118](https://doi.org/10.1371/journal.pone.0217118)
[^glasser2011]: Glasser MF, Van Essen DC. Mapping human cortical areas in vivo based on myelin content as revealed by T1- and T2-weighted MRI. *Journal of Neuroscience* 31:11597–11616 (2011). [doi:10.1523/JNEUROSCI.2180-11.2011](https://doi.org/10.1523/JNEUROSCI.2180-11.2011)
[^hcp]: Glasser MF, Sotiropoulos SN, Wilson JA, et al. The minimal preprocessing pipelines for the Human Connectome Project. *NeuroImage* 80:105–124 (2013). [doi:10.1016/j.neuroimage.2013.04.127](https://doi.org/10.1016/j.neuroimage.2013.04.127)
[^dale]: Dale AM, Fischl B, Sereno MI. Cortical surface-based analysis I: segmentation and surface reconstruction. *NeuroImage* 9:179–194 (1999). [doi:10.1006/nimg.1998.0395](https://doi.org/10.1006/nimg.1998.0395)
[^destrieux]: Destrieux C, Fischl B, Dale A, Halgren E. Automatic parcellation of human cortical gyri and sulci using standard anatomical nomenclature. *NeuroImage* 53:1–15 (2010). [doi:10.1016/j.neuroimage.2010.06.010](https://doi.org/10.1016/j.neuroimage.2010.06.010)
[^assaf]: Assaf Y. Imaging laminar structures in the gray matter with diffusion MRI. *NeuroImage* 197:677–688 (2019). [doi:10.1016/j.neuroimage.2017.12.096](https://doi.org/10.1016/j.neuroimage.2017.12.096)
