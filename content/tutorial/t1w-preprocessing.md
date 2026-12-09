---
title: Anatomy (T1w)
summary: From four subjects' aligned T1 images to cortical surfaces, three atlases of the cortex, thickness, area and volume in every region, and a first look across subjects.
time: about 2 hours of work, plus FreeSurfer's 3 to 5½ hours (or a shortcut that skips the wait)
level: Beginner to Intermediate
captured: 2026-12-09
before:
- The Introduction to brainlife.io tutorial (your project, with test001's T1 aligned by FSL Anat)
- A brainlife.io account
goals:
- Explain what FreeSurfer reconstructs from a T1 image, and why the cortex is studied as a folded surface
- Run FreeSurfer 7.3.2 on four subjects and say what each of its settings is for
- Check the surfaces and parcellations, and recognise a failed reconstruction
- Explain what an atlas (parcellation) is, why several exist, and carry the HCP-MMP atlas onto a subject's cortex
- Compute thickness, area and volume in every region and compare four subjects in a notebook
---
# Anatomy (T1w)

## Background: the cortex as a folded sheet

The cerebral cortex is a sheet of grey matter 1.5 to 4.5 mm thick, folded into ridges (gyri) and grooves (sulci) so
that about 2,000 cm² of it fit in the skull; two thirds of it is hidden in the sulci. In a T1-weighted image the
cortex is the darker band between the bright white matter inside and the dark cerebrospinal fluid outside. Many
questions about the brain are questions about this sheet: how thick it is in one place, how much area a region
covers, how it differs between people or changes with age and disease.

Measuring a sheet in a block of voxels is hard. Two points on opposite banks of a sulcus can be a millimetre apart
in the image and several centimetres apart along the cortex, and a voxel at the edge mixes grey matter with white
matter or fluid. **FreeSurfer**[^dale][^fischl2012] solves this by reconstructing the sheet itself. From the T1 it
removes the skull, labels each voxel as white matter, grey matter or fluid, and fits two meshes of about 150,000
points (vertices) per hemisphere:

- the **white surface**, the boundary between white and grey matter;
- the **pial surface**, the outer boundary of the cortex, against the fluid.

The two meshes have the same vertices, so the distance between matching points is the **cortical thickness** at
that point[^thickness], and each triangle has an area. FreeSurfer also makes an **inflated** surface (the same mesh
blown up so the sulci open, for looking at) and a **sphere**, onto which every subject's folding pattern is aligned
to an average brain[^sphere]. That alignment is what lets an atlas drawn on one brain be carried onto another.

![test001's left hemisphere: the white surface, the pial surface and the inflated surface (sulci dark)](/tutorials/anatomy/surfaces.webp)

*Drawn from the files of test001's FreeSurfer output in the tutorial account; your own test001 should look the
same.*

**Parcellations** (or atlases) divide the cortex into named regions, so measures can be reported per region and
compared across people. There is no single right way to divide it, and each atlas answers a different question:

- **Desikan–Killiany** (`aparc`, 34 regions per hemisphere) follows gyri, from sulcus to sulcus; it was drawn by hand
  on 40 brains and is the most used atlas for thickness studies[^desikan]. FreeSurfer's **DKT** atlas (`aparc.DKTAtlas`)
  is a revised version with more consistent boundaries.
- **Destrieux** (`aparc.a2009s`, 74 per hemisphere) separates the gyri from the sulci, with the names anatomists
  use[^destrieux].
- **HCP-MMP** (180 per hemisphere) comes from the Human Connectome Project: areas whose borders agree across
  cortical thickness, myelin, function and connectivity in 210 people[^glasser]. FreeSurfer does not make it; the
  **Multi-Atlas Transfer Tool** carries it from the average brain onto each subject's own surface.

![The same left hemisphere divided by the Desikan–Killiany, Destrieux and HCP-MMP atlases](/tutorials/anatomy/atlases.webp)

**Regional statistics** turn all this into numbers: for each region, its mean thickness, its area, its grey-matter
volume and its folding. One table per subject is what group analyses start from.

![From aligned T1s to cortical surfaces, atlases, regional statistics and a comparison across subjects](/tutorials/anatomy/flow.svg)

In this tutorial you run the whole chain for four practice subjects, as brainlife.io keeps the provenance of each
step[^brainlife]. FreeSurfer takes several hours per subject; step 3 shows how to carry on with a finished result
while yours runs.

## Step 1: Bring four subjects' aligned T1s into one process {time=15 min}

!!! why
    One brain shows you the method; a comparison needs several, processed the same way. FreeSurfer expects a T1
    that is already AC–PC aligned and cropped, as FSL Anat made test001's in the Introduction. You aligned one
    subject there, so here you copy the other three subjects' aligned T1s, made with the same App and settings,
    from the public reference project. (To practise, you can also copy their raw T1s from the **Tutorial** project
    and run FSL Anat on them, exactly as in the Introduction; it takes about an hour.)

1. Open the public project **brainlife tutorials: reference results**
   ([direct link to its data](https://connects.brainlife.io/projects/6b18d40b0931a8a24230e49d/data)).
2. Tick the **anat/t1w** rows of **test002**, **test003** and **test004** (source **FSL Anat (T1)**), select
   **Copy (3)** above the table, choose your project (*My first brainlife project*) and select **Submit**.

    ![The three aligned T1s ticked in the reference project, and the Copy button](/tutorials/anatomy/ref-copy-t1.webp)

3. In your project's **2. Data**, tick the four aligned T1s: for each subject, the `anat/t1w` row whose source is
   **FSL Anat (T1)** and whose tags (hover over **+2**) are `preprocessed` and `acpc_aligned`. Select
   **Stage to process (4)**.

    ![The four aligned T1s ticked, and Stage to process](/tutorials/anatomy/stage-four.webp)

4. In **Add to process**, choose **Create a new process**, name it *Anatomy*, and select **Add and open editor**.

    ![Creating the process Anatomy](/tutorials/anatomy/stage-new-process.webp)

!!! see
    The editor of *Anatomy*, with four data nodes on the canvas, one per subject, and the same four `anat/t1w`
    datasets in the **Process** panel on the right.

    ![The process Anatomy, with the four aligned T1s](/tutorials/anatomy/editor-four.webp)

!!! check "Why use FSL Anat's aligned T1 rather than the scan as it came from the scanner?"
    FreeSurfer registers the brain to a template early on (the Talairach step) and assumes the head is roughly
    upright; a tilted or uncropped image is the commonest reason that step fails. The aligned image also puts
    every later output (surfaces, parcellations, the volumes other tutorials make) in the same AC–PC space.

!!! failed
    - **Only one `anat/t1w` per subject, with source Siemens Patch Testing, CAM-CAN or similar.** Those are the raw
      scans. Copy the aligned ones from the reference project (step 2).
    - **Stage to process is greyed out.** Tick at least one row first.

## Step 2: Launch FreeSurfer on each subject {time=15 min}

!!! why
    FreeSurfer's `recon-all` runs about thirty stages in a row: intensity normalisation, skull stripping,
    registration to the Talairach template, segmentation of white matter and subcortical structures, then the
    white and pial surfaces, inflation, the sphere, registration to the average brain, and finally the
    parcellations and their statistics[^fischl2012]. The App runs all of it on one T1 and gives you back the
    whole FreeSurfer folder (datatype `neuro/freesurfer`) and three parcellations as volumes.

1. In the editor of *Anatomy*, select **Add App**, search for *Freesurfer 7.3.2*, select its card and then
   **Continue with Freesurfer 7.3.2**.

    ![Freesurfer 7.3.2 in the App search](/tutorials/anatomy/fs-search.webp)

2. **Configure App Settings**: leave every setting as it is (all off). What they are for:
    - **hires**: for images with voxels smaller than 1 mm (such as 7T); much slower.
    - **notalcheck**: skips the Talairach check, only when a run failed there and you have checked the alignment.
    - **cw256**: crops a field of view larger than 256 mm, needed by some high-resolution images.
    - **hippocampal** and **thalamicnuclei**: extra segmentations of the hippocampal subfields and thalamic nuclei,
      for studies of those structures; each adds time.
    - **localGI**: the local gyrification index, a measure of folding; adds time.

    ![FreeSurfer's settings, all left off](/tutorials/anatomy/fs-settings.webp)

3. Select **Next**. **Select Inputs**: open the **t1** list and choose **test001**'s `anat/t1w` (tags
   `preprocessed`, `acpc_aligned`). Leave the optional **t2** empty: these subjects' T2 images are not aligned.

    ![Choosing test001's aligned T1 as the input t1](/tutorials/anatomy/fs-inputs-choose.webp)

4. Select **Next**. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

    ![Archive Output ticked, and Add App](/tutorials/anatomy/fs-outputs.webp)

5. Repeat steps 1 to 4 for **test002**, **test003** and **test004**, choosing each subject's T1 in step 3.

!!! video "Adding FreeSurfer for test001, from Add App to Archive Output"
    src: /tutorials/anatomy/fs-launch-clip.mp4
    poster: /tutorials/anatomy/fs-launch-clip.webp

!!! see
    Four **Freesurfer 7.3.2** nodes on the canvas, one per subject, each linked to its T1. In the **Process**
    panel each run goes from **Requested** to **Running** within minutes, with the stage it is in underneath
    (for example *Processing left hemi*).

    ![A FreeSurfer run under way: Running, processing the left hemisphere](/tutorials/anatomy/fs-running.webp)

!!! check "Why run FreeSurfer separately on each subject instead of once on all four?"
    Each reconstruction depends only on that person's image: one App run per T1 keeps each subject's result,
    log and provenance separate, and a failure in one subject doesn't stop the others. The runs go to different
    computers at the same time, so four take about as long as one.

## Step 3: The wait, and the shortcut {time=5 min, or 3 to 5½ hours}

!!! why
    FreeSurfer is slow: the tutorial account's four runs took between 3 and 5½ hours each on brainlife.io's public
    computers. You don't have to wait to learn the rest. The reference project holds the finished FreeSurfer output
    of each subject, made by the same App with the same settings as yours: copy those, carry on, and compare them
    with your own runs when they finish.

1. To follow your runs: **3. Processing** → **Processes** → *Anatomy*; the **Process** panel shows each run's
   status and stage. You can close the page; the runs continue.
2. To take the shortcut: open the [reference project's data](https://connects.brainlife.io/projects/6b18d40b0931a8a24230e49d/data),
   tick the four **freesurfer** rows (source **Freesurfer 7.3.2**), select **Copy (4)**, choose your project and
   select **Submit**.

    ![The four freesurfer rows ticked in the reference project, and your project chosen](/tutorials/anatomy/ref-copy-fs.webp)

3. In your project's **2. Data**, tick the four copied **freesurfer** rows and select **Stage to process (4)**.
   Choose **Add to an existing process**, pick *Anatomy* and select **Add and open editor**.

    ![Adding the FreeSurfer outputs to the process Anatomy](/tutorials/anatomy/stage-existing.webp)

!!! see
    Your project's **2. Data** lists a `freesurfer` row for each subject, with three `parcellation/volume` rows
    beside it if the run was your own (the parcellations as volumes). In the **Process** panel a finished run says
    **Finished** with its time; select it and open **Run config and logs** for its settings and log.

    ![A finished FreeSurfer run: about 4 hours for test001](/tutorials/anatomy/fs-finished.webp)

    ![The run's details: Finished, the configs and the log (blurred here: its first lines name the person who set up the computer)](/tutorials/anatomy/fs-logs.webp)

!!! check "You copied test001's FreeSurfer output from the reference project. Whose run does its provenance show?"
    The reference project's: the copy points to the same stored data, and its provenance still records the run
    that made it (the App, version, settings and input). That is why a copied result can be trusted as much as
    your own: you can see exactly how it was made.

!!! failed
    - **A run failed.** Open it in the **Process** panel, then **Run config and logs** → **Logs**, and read the
      last lines. *ERROR: Talairach failed* means the registration to the template failed: check the T1 is
      aligned, then run it again with **notalcheck** on. A failure in skull stripping or surface placement often
      comes from a scan with strong motion or a bright bias field. Retry once (the circular arrows); if it fails
      again, use the reference result and ask on the [brainlife.io Slack](https://brainlife.slack.com).
    - **Requested for a long time.** The shared computers are busy; the run starts when one is free.

## Step 4: Look at the surfaces and the parcellations {time=15 min}

!!! why
    A reconstruction can finish and still be wrong: a pial surface that cuts into the cortex or swells into the
    skull, a white surface that misses a gyrus, a lost temporal pole. Every measure in the next steps comes from
    these surfaces, so check them first. FreeSurfer's own viewer, FreeView, opens in your browser.

1. In **2. Data**, find test001's **freesurfer** row (hover over **+2** to see its tags) and select its
   **Visualize** (eye) icon.

    ![test001's FreeSurfer output in 2. Data](/tutorials/anatomy/data-freesurfer.webp)

2. Choose **FreeView**. It starts on a remote computer and opens in a panel in a minute or two, with the pial and
   white surfaces of both hemispheres in 3D, the T1 and its segmentation (`aparc+aseg`), and slice views.

    ![The Visualize menu of a FreeSurfer output: File Viewer and FreeView](/tutorials/anatomy/fs-visualize.webp)

3. To look at the surfaces alone: choose the single-view layout and the 3D view in the toolbar, and untick the
   four volumes in the layer list. Drag in the view to turn the brain. Select a surface in the layer list and pick
   an **Annotation** (for example `aparc`) to colour it by region.

!!! see
    FreeView's 3D view of test001's pial surfaces:

    ![FreeView in the browser: test001's pial surfaces in 3D](/tutorials/anatomy/freeview.webp)

    The same subject's surfaces and cortical thickness, drawn from its FreeSurfer files:

    ![test001's white, pial and inflated surfaces](/tutorials/anatomy/surfaces.webp)

    ![test001's cortical thickness on the inflated left hemisphere](/tutorials/anatomy/thickness.webp)

    Thickness is 2.5 mm on average in test001's left hemisphere: thinnest around the calcarine sulcus (primary
    visual cortex, about 1.8 mm) and on the postcentral gyrus (2.2 mm), thickest in the entorhinal cortex and the
    temporal pole (3.2 to 3.3 mm), the pattern known from many studies. A good reconstruction follows the folds
    everywhere, the pial surface hugging the outside of the grey matter; the frontal and temporal poles are
    complete. A bad one has holes, spikes or flat patches where a surface left the cortex.

!!! check "Thickness is the distance between two surfaces. Which error in the pial surface would make a region look thicker than it is?"
    A pial surface that spills past the grey matter into the dura or the fluid outside. Every vertex there gets a
    larger white-to-pial distance, so the region's thickness goes up although the cortex hasn't changed. That is
    why a thickness difference is only believable once the surfaces have been checked.

!!! failed
    - **FreeView stays on a status page.** It is waiting for a free visualisation computer, or copying the data
      (FreeSurfer's output is about 350 MB). Give it a few minutes; close the panel and open it again if it doesn't
      start.
    - **You see slices with a face in them.** That is FreeView's default four-view layout; switch to the single 3D
      view as in step 3.

## Step 5: Map the HCP-MMP atlas onto each subject {time=10 min, plus 10 min of runs}

!!! why
    FreeSurfer labelled the cortex with two atlases of gyri and sulci. The HCP-MMP atlas divides it into many more,
    smaller areas defined by function and connectivity as well as anatomy[^glasser]. The **Multi-Atlas Transfer
    Tool** (maTT) carries an atlas from the average brain to a subject through the sphere registration FreeSurfer
    made[^sphere]: each vertex of the subject's surface takes the label of the matching point on the average.

1. In the editor of *Anatomy*, select **Add App**, search for *Multi-Atlas Transfer Tool*, select its card and then
   **Continue with Multi-Atlas Transfer Tool**.

    ![The Multi-Atlas Transfer Tool in the App search](/tutorials/anatomy/matt-search.webp)

2. **Configure App Settings**: choose **hcp-mmp-b** for **atlas**. (The other choices are other published atlases:
   Yeo's 17 networks, Gordon's 333 areas and the Schaefer atlases at several resolutions.)

    ![The atlas setting with hcp-mmp-b chosen](/tutorials/anatomy/matt-settings.webp)

3. **Select Inputs**: for **fsin**, choose test001's **freesurfer**.

    ![Choosing test001's FreeSurfer output as the input fsin](/tutorials/anatomy/matt-inputs.webp)

4. **Configure Outputs**: tick **Archive Output**, then **Add App**. Repeat for test002, test003 and test004.

!!! see
    After about 10 minutes the run is **Finished**, with four outputs per subject on the canvas: the atlas as a
    volume (`parcellation/volume`), as labels on the surface (`surface/data`), a brain `mask`, and the surfaces it
    was drawn on (`surface/vertices`).

    ![A finished maTT run, followed here by the statistics of step 6](/tutorials/anatomy/matt-finished.webp)

    The HCP-MMP areas follow the subject's own folds:

    ![The HCP-MMP atlas on test001's surface, beside FreeSurfer's two atlases](/tutorials/anatomy/atlases.webp)

!!! note
    The `surface/vertices` output stays in the process (marked **NOT SAVED** on the canvas) instead of appearing in
    **2. Data**: the App writes the surfaces in a layout that brainlife.io's datatype check doesn't accept yet.
    The next step uses it from the process, so add the statistics App to *Anatomy* too.

!!! check "Why carry the atlas through the sphere instead of copying the labelled average brain onto the subject's image?"
    People's folds differ in shape and position. Aligning the volumes would put a label from one gyrus onto the
    neighbouring sulcus in many people. Aligning the folding patterns on the sphere matches sulcus to sulcus, so
    each area lands on the same part of the folding pattern in every subject.

## Step 6: Compute regional statistics {time=10 min, plus a few minutes of runs}

!!! why
    The surfaces hold a value at every vertex; a study usually asks about regions. **Compute Anatomical
    Statistics** uses FreeSurfer's `mris_anatomical_stats` to summarise each region of each atlas (Desikan–Killiany,
    Destrieux, DKT and the HCP-MMP labels from step 5): number of vertices, surface area (mm²), grey-matter
    volume (mm³), mean thickness and its spread, curvature and folding indices. The result is a table per
    subject, the input of most group analyses.

1. In the editor of *Anatomy*, select **Add App**, search for *Compute Anatomical Statistics* and continue with it.
   It has no settings to change: select **Next**.

    ![Compute Anatomical Statistics in the App search](/tutorials/anatomy/stats-search.webp)

2. **Select Inputs**: for **parc_surface** and **parc_surf_vertices**, choose test001's outputs of the
   Multi-Atlas Transfer Tool (`surface/data` and `surface/vertices`); for **freesurfer**, test001's freesurfer.
   Check that all three say **test001**.

    ![The three inputs, all test001, taken from the process](/tutorials/anatomy/stats-inputs.webp)

3. **Configure Outputs**: tick **Archive Output**, then **Add App**. Repeat for the other three subjects.

!!! video "Adding Compute Anatomical Statistics for test003, from Add App to the requested run"
    src: /tutorials/anatomy/stats-launch-clip.mp4
    poster: /tutorials/anatomy/stats-launch-clip.webp

!!! see
    The run finishes in a few minutes, and two new datasets per subject appear in **2. Data**: `parc-stats` (the
    tables) and `raw` (FreeSurfer's own statistics files).

    ![The parc-stats dataset of test001 in 2. Data](/tutorials/anatomy/data-stats.webp)

    Open a `parc-stats` with **Visualize** → **File Viewer**: one CSV per atlas (`aparc.csv` for Desikan–Killiany,
    `aparc.a2009s.csv`, `aparc.DKTatlas.csv`, `parc.csv` for the HCP-MMP atlas, and `cortex.csv` with all of
    them), one row per region and hemisphere, with columns such as `thickness`, `surface_area_mm^2` and
    `gray_matter_volume_mm^3`.

    ![aparc.csv of test001 in the File Viewer](/tutorials/anatomy/stats-files.webp)

    Plotted, test001's thickness per region runs from about 1.5 mm to 4 mm, and the two hemispheres agree closely:

    ![test001's mean thickness in each Desikan–Killiany region, left and right](/tutorials/anatomy/stats-one.webp)

!!! check "Region A has a larger grey-matter volume than region B but the same thickness. What else must differ?"
    Its area. Grey-matter volume is roughly thickness times area, so with equal thickness a larger volume means a
    larger surface. Thickness and area vary independently across people and are shaped by different genes, which
    is why studies usually report them separately rather than volume alone.

!!! failed
    - **The inputs belong to different subjects.** The wizard lists every matching dataset in the process; pick the
      same subject for all three, or the statistics mix one brain's labels with another's surfaces.
    - **parc_surf_vertices has nothing to choose.** The maTT output is only in the process where maTT ran: add the
      statistics App to that process (step 5's note).
    - **Failed within a few minutes, with "oom_kill" in the log.** The computer ran out of memory while preparing
      the App's software (it happened to two of the tutorial account's four runs), not on your data. Retry it (the
      circular arrows).

## Step 7: Compare the four subjects {time=20 min}

!!! why
    With one table per subject, the question becomes how the subjects compare. Four practice subjects, scanned on
    different scanners, are enough to learn how to put the tables together and plot them; they are far too few,
    and too different in how they were scanned, to say anything about brains. This step shows the method, not a
    finding. A real comparison needs a sample sized for the question, the same scanner and protocol, or a model
    for the differences.

1. Download the four tables with the brainlife.io command line. Install it and sign in once
   ([Installing the CLI](/docs/cli/install), then `bl login`). For each subject, open its `parc-stats` in
   **2. Data** (select the row): the dataset's id ends the breadcrumb at the top of the page. Download each into a
   folder named after its subject:

    ![test001's tables open in the dataset window; the id at the end of the breadcrumb](/tutorials/anatomy/stats-dataset-id.webp)

    ```bash
    bl data download --id <test001's parc-stats id> --directory ./test001
    bl data download --id <test002's parc-stats id> --directory ./test002
    bl data download --id <test003's parc-stats id> --directory ./test003
    bl data download --id <test004's parc-stats id> --directory ./test004
    ```

    Each folder then holds `parc-stats/aparc.csv` and the other tables. (The **Download** icon in the dataset
    window will do the same once [brainlife-lite#476](https://github.com/brainlife/brainlife-lite/issues/476) is
    fixed; today its menu does nothing.)

2. Open a Python notebook. On brainlife.io this is **4. Analysis** → **New analysis** → **Python3** under
   **Blank Template Notebooks** → **Create**; any Jupyter notebook on your own computer works the same way. Put
   (or upload) the four folders next to the notebook.

    ![The New analysis dialog with the Python3 template chosen](/tutorials/anatomy/analysis-new.webp)

3. Run this in a cell. It reads the four `aparc.csv` tables into one, keeps the left hemisphere and plots each
   subject's thickness per region, regions ordered from thinnest to thickest:

    ```python
    import glob
    import pandas as pd
    import matplotlib.pyplot as plt

    # one folder per subject (test001, ...), each holding the parc-stats folder from its download
    df = pd.concat(pd.read_csv(f) for f in glob.glob('*/parc-stats/aparc.csv'))
    lh = df[df.hemisphere == 'lh'].copy()
    lh['region'] = lh.structureID.str.replace('lh_', '', regex=False)
    table = lh.pivot(index='region', columns='subjectID', values='thickness')
    table = table.loc[table.mean(axis=1).sort_values().index]
    print(table.round(2).head())
    ax = table.plot(marker='o', figsize=(11, 4))
    ax.set_xticks(range(len(table)), table.index, rotation=70, ha='right')
    ax.set_ylabel('mean thickness (mm)')
    plt.tight_layout()
    ```

!!! see
    A table whose first rows are the thinnest regions (pericalcarine, cuneus, lingual: the visual cortex) and a
    plot with one line per subject:

    ![Mean thickness per Desikan–Killiany region, left hemisphere, one line per practice subject](/tutorials/anatomy/group.webp)

    The lines rise together: the same regions are thin or thick in every subject, the pattern of the cortex.
    Where they part, the differences mix the person with the scanner each was scanned on.

!!! check "One subject's thickness is lower than the others' in almost every region. Is that subject's cortex thinner?"
    Not necessarily. A difference across all regions at once often comes from the scan rather than the brain:
    a different scanner, resolution or contrast moves the grey–white boundary FreeSurfer finds. With four
    subjects from different scanners you cannot separate the two, which is why this step shows the method and
    not a result.

!!! failed
    - **The notebook stays on "Waiting to be processed by task handler".** It is waiting for a computer to run on;
      notebooks need one assigned to your account. Run the same code in Jupyter on your own computer meanwhile.
    - **`glob` finds no files.** The folders are not next to the notebook: the path must be
      `test001/parc-stats/aparc.csv`.
    - **`bl: command not found`.** Install Node.js and the CLI first ([Installing the CLI](/docs/cli/install)).

## What you did, and where to go next

You reconstructed the cortex of four subjects with FreeSurfer (or took the reference results while yours ran),
checked the surfaces, divided the cortex with three atlases, measured every region and put the four subjects side
by side. Each step is an App run with its provenance, so anyone can see how each number was made.

- [Pipeline Automation](/docs/tutorial/anat-t1-pipeline-tutorial): run these Apps automatically for every new
  subject of a study, instead of adding each run by hand.
- [Cortex Tissue Mapping](/docs/tutorial/cortex-tissue-mapping): map diffusion measures onto the surfaces you made.
- [Diffusion MRI preprocessing](/docs/tutorial/diffusion-preprocessing): diffusion data aligned to the same T1, for
  tractography between the regions of these atlases.

[^dale]: Dale AM, Fischl B, Sereno MI. Cortical surface-based analysis. I. Segmentation and surface reconstruction. *NeuroImage* 9:179–194 (1999). [doi:10.1006/nimg.1998.0395](https://doi.org/10.1006/nimg.1998.0395)
[^fischl2012]: Fischl B. FreeSurfer. *NeuroImage* 62:774–781 (2012). [doi:10.1016/j.neuroimage.2012.01.021](https://doi.org/10.1016/j.neuroimage.2012.01.021)
[^thickness]: Fischl B, Dale AM. Measuring the thickness of the human cerebral cortex from magnetic resonance images. *PNAS* 97:11050–11055 (2000). [doi:10.1073/pnas.200033797](https://doi.org/10.1073/pnas.200033797)
[^sphere]: Fischl B, Sereno MI, Tootell RBH, Dale AM. High-resolution intersubject averaging and a coordinate system for the cortical surface. *Human Brain Mapping* 8:272–284 (1999). [doi:10.1002/(SICI)1097-0193(1999)8:4<272::AID-HBM10>3.0.CO;2-4](https://doi.org/10.1002/(SICI)1097-0193(1999)8:4%3C272::AID-HBM10%3E3.0.CO;2-4)
[^desikan]: Desikan RS, Ségonne F, Fischl B, et al. An automated labeling system for subdividing the human cerebral cortex on MRI scans into gyral based regions of interest. *NeuroImage* 31:968–980 (2006). [doi:10.1016/j.neuroimage.2006.01.021](https://doi.org/10.1016/j.neuroimage.2006.01.021)
[^destrieux]: Destrieux C, Fischl B, Dale A, Halgren E. Automatic parcellation of human cortical gyri and sulci using standard anatomical nomenclature. *NeuroImage* 53:1–15 (2010). [doi:10.1016/j.neuroimage.2010.06.010](https://doi.org/10.1016/j.neuroimage.2010.06.010)
[^glasser]: Glasser MF, Coalson TS, Robinson EC, et al. A multi-modal parcellation of human cerebral cortex. *Nature* 536:171–178 (2016). [doi:10.1038/nature18933](https://doi.org/10.1038/nature18933)
[^brainlife]: Hayashi S, Caron BA, Heinsfeld AS, et al. brainlife.io: a decentralized and open-source cloud platform to support neuroscience research. *Nature Methods* 21:809–813 (2024). [doi:10.1038/s41592-024-02237-2](https://doi.org/10.1038/s41592-024-02237-2)
