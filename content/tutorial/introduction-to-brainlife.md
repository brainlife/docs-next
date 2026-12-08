---
title: Introduction to brainlife.io
summary: Make your first project, bring in open MRI data, run an analysis App on it and check the result in your browser. No software to install and no data of your own needed.
time: about 90 minutes (about 45 of them waiting for the App to finish)
level: Beginner
captured: 2026-12-08
before:
- A web browser (Chrome, Firefox, Safari or Edge)
- An email address, or a Google, GitHub, ORCID, Apple or university login
goals:
- Explain what a project, a datatype, an App and provenance are on brainlife.io, and why each exists
- Create a project and copy open MRI data into it
- Run an App on a dataset and follow its run until it finishes
- Check the result in a viewer and tell a good result from a bad one
- Trace how any dataset was made, from its provenance
---
# Introduction to brainlife.io

## Background: why brainlife.io works the way it does

Most neuroimaging results come out of long chains of software: a scan is cleaned, aligned, segmented and measured,
each step by a different tool with its own settings. Two labs given the same data and the same question can reach
different answers just from the choices along that chain. When 70 teams analysed one fMRI dataset, no two used the
same pipeline, and their conclusions on several hypotheses disagreed[^narps]. A result is only as trustworthy as our
ability to see, and repeat, exactly how it was made.

brainlife.io is built around that problem[^brainlife]. Four ideas carry it, and you will use each of them in this
tutorial:

- **Projects** hold the data, the analyses and the people working on a study, and decide who can see what.
- **Datatypes** say what kind of data a dataset is (a T1-weighted image, diffusion data, a tractogram), so the platform
  knows which analyses can use it. Data comes in as files of a known shape, as in the BIDS standard[^bids].
- **Apps** are analyses packaged with their software in a container and pinned to a version. Running an App on a
  dataset always uses the same code, on whichever computer runs it.
- **Provenance** is the record brainlife.io keeps for every dataset it makes: which App and version, which settings and
  which input data. Any result can be traced back to the scan it came from.

![How a dataset moves through brainlife.io: from a project's data, through an App run, to a new dataset you can view and trace](/tutorials/introduction/flow.svg)

In this tutorial you follow one T1-weighted MRI scan through that whole path.

## Step 1: Sign in {time=5 min}

!!! why
    Everything you do on brainlife.io belongs to an account: your projects, your runs and the record of what you did.
    The account is also what other people add to their projects when they share data with you.

1. Go to [connects.brainlife.io](https://connects.brainlife.io/) and select **Login** at the bottom of the left menu,
   or open the [sign-in page](https://brainlife.io/auth/) directly.
2. Sign in with Google, ORCID, Globus, GitHub, Apple or your institution, or with your username or email and a
   password. New here? Select **Sign Up** at the bottom of the box.

![The sign-in page](/tutorials/introduction/signin.webp)

!!! see
    After signing in you land on your **Dashboard**: your projects, data, runs and compute at a glance. On a new
    account every count is zero; the one below already shows the project made in the next step.

    ![The dashboard of a new account](/tutorials/introduction/dashboard.webp)

!!! failed
    - **The sign-in page keeps coming back.** Allow cookies for brainlife.io, or try a private window.
    - **"Email not confirmed".** Open the confirmation email brainlife.io sent you (check spam), then sign in again.

## Step 2: Create a project {time=5 min}

!!! why
    A project is the unit of a study. It holds the data and every analysis of it, and its members decide who can
    open it. Keeping a study in one place is what lets brainlife.io show, later, everything that was done to its data.

1. In the left menu, select **My Projects**.
2. Select **+ Project** at the top right.
3. Give it a **Title** (for example, *My first brainlife project*) and a short **Description** of what it is for.
   Both are required.
4. Select **Create project**.

![The Create project dialog, filled in](/tutorials/introduction/create-project.webp)

!!! see
    Your new project opens on its **1. Overview** tab, with a lock next to its name (new projects are private) and
    a note that its runs use brainlife.io's public computers. Along the top are the five numbered tabs you will use
    for every study:

    ![The project's five tabs](/tutorials/introduction/project-tabs.webp)

    - **1. Overview**: what the project is about, its people, and the papers to cite for the Apps you ran.
    - **2. Data**: every dataset in the project.
    - **3. Processing**: the Apps you run and the automations that run Apps for you.
    - **4. Analysis**: Jupyter notebooks for statistics across subjects.
    - **5. Publications**: releases of your results with a DOI.

!!! check "Why keep a study's data and analyses in one project rather than downloading the data and analysing it on your laptop?"
    Because the project keeps the record. Every App run in it is stored with its inputs, App version and settings,
    so you (or a reviewer) can see later exactly how each result was produced and run it again. On a laptop, that
    record lives only in your notes.

## Step 3: Copy practice data into your project {time=10 min}

!!! why
    Every analysis needs data, and every dataset on brainlife.io has a **datatype**. The datatype says what the files
    are, so brainlife.io can offer you only the Apps that can read them. You will copy a T1-weighted anatomical
    image, datatype `neuro/anat/t1w`, the image most MRI analyses start from: it shows the brain's anatomy in high
    resolution, with grey matter darker than white matter.

    You don't need data of your own. You'll copy an open practice scan from the public **Tutorial** project. Copying
    doesn't duplicate files: your project points to the same stored data.

1. Open your project's **2. Data** tab and select **+ Project Data**.

    ![The Project Data menu](/tutorials/introduction/data-menu.webp)

2. Choose **Copy Data From another Project**. This opens the list of public projects. Open the one named
   **Tutorial**; the quickest way is [this direct link to its data](https://connects.brainlife.io/projects/5e7638f6de643b02832a8246/data).
3. On its **2. Data** tab, tick the box on subject **test001**'s first row, the one with datatype **anat/t1w**.
4. Select **Copy (1)** above the table, choose **My first brainlife project**, and select **Submit**.

    ![Choosing your project as the destination](/tutorials/introduction/copy-choose-project.webp)

!!! video "Copying the T1 scan from the Tutorial project into yours"
    src: /tutorials/introduction/copy-dataset-clip.mp4
    poster: /tutorials/introduction/copy-dataset-clip.webp

!!! see
    One row in the **Project Data** table: subject `test001`, datatype `anat/t1w`.

    ![The copied dataset in your project](/tutorials/introduction/data-table-after-copy.webp)

!!! check "You also see T2-weighted and diffusion data in the Tutorial project. Why does it matter that each has its own datatype?"
    Apps declare which datatypes they read and write. Because the T1 is labelled `neuro/anat/t1w`, brainlife.io
    offers it only to Apps that expect a T1 image, and an App made for diffusion data can't be run on it by
    mistake.

!!! failed
    - **You can't find the Tutorial project.** Several public projects have "tutorial" in their name. Use the
      direct link in step 2.
    - **You copied the wrong scan** (for example `anat/t2w`). In your project's **2. Data**, tick it and select
      **Delete (1)**, then copy again.
    - **Nothing appears in your project.** Reload the page after a few seconds.

## Step 4: Run FSL Anat on the scan {time=10 min}

!!! why
    A raw T1 image comes straight from the scanner. Before it can be compared with other brains or used to guide
    other analyses, it needs preparing, and FSL Anat[^fsl] does the main steps:

    - **Orientation and cropping.** Heads sit at different angles in the scanner, and the field of view usually
      includes the neck. FSL Anat turns the image to the standard orientation and crops away the neck, which later
      steps would otherwise try to align as if it were brain.
    - **Bias field.** The scanner's coils don't record every part of the head equally, so the same tissue can look
      brighter in one place than another. FSL Anat estimates this smooth shading and removes it, so intensity
      reflects tissue, not position.
    - **Alignment.** It aligns the brain to the AC–PC line (the line between two landmarks deep in the brain, the
      anterior and posterior commissures), so left, right, up and down mean the same thing in every subject. It
      also warps a copy onto a standard template brain (MNI152), the common space where results from many people
      are compared.

1. In your project's **2. Data**, tick the box on your `anat/t1w` row and select **Stage to process (1)** above the
   table.

    ![Staging the scan for processing](/tutorials/introduction/stage-button.webp)

2. In **Add to process**, choose **Create a new process**, name it *Anatomical preprocessing*, and select
   **Add and open editor**. A *process* is a workspace where you put data and the Apps that run on it.

    ![Creating a new process](/tutorials/introduction/stage-to-process.webp)

3. The process editor opens with your scan on its canvas. Select **Add App**.

    ![The process editor, before any App is added](/tutorials/introduction/editor.webp)

4. **Select App**: search for *FSL Anat*, select the **FSL Anat (T1)** card, then **Continue with FSL Anat (T1)**.
   Only Apps that can read the data in your process can be selected.

    ![Finding FSL Anat](/tutorials/introduction/app-search.webp)

5. **Configure App Settings**: every setting starts switched off. Tick **reorient**, **crop** and **bias**, the
   three corrections explained above. Leave **seg** and **subcortseg** (tissue and subcortical segmentation) off
   for now, and the **template** at *MNI152_1mm*. Select **Next**.

    ![FSL Anat's settings with reorient, crop and bias switched on](/tutorials/introduction/app-settings.webp)

6. **Select Inputs**: your test001 T1 is already chosen for the input **t1**. Select **Next**.

    ![The input, already chosen](/tutorials/introduction/app-inputs.webp)

7. **Configure Outputs**: tick **Archive Output**. It starts off, and without it the results are not saved to your
   project. Select **Add App** to start the run.

    ![Archive Output ticked](/tutorials/introduction/app-outputs.webp)

!!! video "The whole launch, from Add App to a requested run"
    src: /tutorials/introduction/launch-app-clip.mp4
    poster: /tutorials/introduction/launch-app-clip.webp

!!! see
    FSL Anat appears on the canvas, linked to your scan and to the outputs it will make. In the **Process** panel on
    the right its status is first **Requested** (brainlife.io is finding a computer), then, within minutes,
    **Running**, with what it is doing underneath.

    ![The run under way: Running, with its current stage](/tutorials/introduction/run-requested.webp)

!!! check "Why correct the bias field before aligning the brain to the template?"
    Alignment works by matching intensities between the scan and the template. If one side of the head is
    artificially brighter, the same tissue looks different on each side and the match is pulled off. Correcting the
    shading first makes the same tissue look the same everywhere.

## Step 5: Follow the run {time=about 50 min}

!!! why
    Apps run on shared computers, not in your browser, so you can close the page and come back. Each run moves
    through **Requested** (waiting for a computer), **Running** and then **Finished** or **Failed**. Its log is the
    App's own output, the first place to look when something goes wrong. When it finishes, brainlife.io checks
    each output against its datatype and only then files it in your project.

1. Open **3. Processing** → **Processes** and select *Anatomical preprocessing*. In the **Process** panel on the
   right, FSL Anat shows its status and what it is doing (for example *fnirt nonlinear alignment*).
2. Wait. FSL Anat takes about 45 minutes on this scan; a good moment to reread the background above.

    ![The finished run in the Process panel](/tutorials/introduction/run-finished.webp)

3. When it says **Finished**, select **FSL Anat (T1)** in the panel, open **Run config and logs**, and expand
   **Logs** to see what the App did.

    ![The run's details and log](/tutorials/introduction/run-logs.webp)

!!! see
    **Finished**, with the time it took and the computer that ran it. A few minutes later, six new datasets appear
    in your project's **2. Data**, all with **FSL Anat (T1)** as their source: three `anat/t1w` images (aligned,
    bias-corrected, and warped to the template), two transforms and a folder of everything else.

    ![The outputs in your project, with the aligned T1's tags shown](/tutorials/introduction/data-after-run.webp)

!!! failed
    - **Requested for a long time.** The shared computers may be busy; the run starts when one is free.
    - **Failed.** In **Run config and logs**, read the last lines of **Logs**: they usually name the problem. Then
      use the retry button (the circular arrows) next to the status. If it fails again, ask on the
      [brainlife.io Slack](https://brainlife.slack.com) with the run's link.
    - **Finished, but no new datasets.** You probably left **Archive Output** off in step 4. Add the App again with
      it ticked.

## Step 6: Look at the result {time=10 min}

!!! why
    An App finishing is not the same as an App working. Looking at the output is how you catch a failed
    alignment or shading left in the image, before those errors spread into every later analysis.

1. On **2. Data**, find the new `anat/t1w` dataset tagged `acpc_aligned`: three new rows are `anat/t1w`, so hover
   over each row's **+2** to see its tags. Select that row's **Visualize** (eye) icon.
2. Choose **Volume Viewer**. It opens in a panel and shows the image in three planes: sagittal, coronal and axial.

    ![Choosing the Volume Viewer](/tutorials/introduction/visualize-menu.webp)

3. Move through the slices: click in any plane, or type slice numbers in the **I**, **J** and **K** boxes under
   the images.

!!! video "Moving through axial slices of the aligned T1"
    src: /tutorials/introduction/viewer-clip.mp4
    poster: /tutorials/introduction/viewer-clip.webp

!!! see
    Compare the aligned image with the scan you started from (coronal and axial planes):

    ![Before: the original T1](/tutorials/introduction/viewer-before.webp)

    ![After: the T1 aligned and bias-corrected by FSL Anat](/tutorials/introduction/viewer.webp)

    A good result:

    - the brain sits upright and centred, with the midline straight up and down in the coronal view;
    - white matter is equally bright from front to back and side to side;
    - most of the neck is cropped away below the brain.

    A bad one has a tilted midline (alignment failed) or one side brighter than the other (bias field left in).

!!! check "The brain looks fine but is tilted 15° in the coronal view. Which step went wrong, and why does it matter later?"
    The alignment. Later steps assume every subject's brain is in the same standard orientation: a tilted brain
    lands in the wrong place when compared with an atlas or with other subjects.

## Step 7: Read the provenance {time=5 min}

!!! why
    Months from now, you or a reviewer will ask how this image was made. The provenance answers without anyone's
    notes: it records the input dataset, the App, its version and every setting. This is the record that makes a
    brainlife.io result reproducible.

1. On **2. Data**, select the aligned T1's row (the one tagged `acpc_aligned`) to open it.

    ![The aligned T1's details](/tutorials/introduction/dataset-details.webp)

2. Open the **Provenance (history)** tab.

    ![The aligned T1's provenance](/tutorials/introduction/dataset-provenance.webp)

!!! see
    A chain from left to right: the person who first uploaded the scan, the original dataset, your copy of it, the
    FSL Anat run (**app-fsl-anat**) and the dataset you opened. **Details** shows what produced it (FSL Anat (T1)),
    where it ran and who stored it; its tags `preprocessed` and `acpc_aligned` tell later Apps what has already
    been done to it.

!!! check "A colleague runs FSL Anat on the same scan next year and gets a slightly different image. What would you compare first?"
    The two provenance records: the App version and the settings (in the run's **Configs**). If those match, the
    difference comes from somewhere the record can point to, such as a different input dataset.

## What you did, and where to go next

You signed in, made a project, copied an open T1 scan into it, preprocessed it with FSL Anat on a shared computer,
checked the result in a viewer and traced how it was made. Every tutorial that follows uses these same steps on
more data and more Apps.

- [Anatomical preprocessing (T1w)](/docs/tutorial/t1w-preprocessing): cortical surfaces, parcellations and regional
  measures from the image you just aligned.
- [Diffusion MRI preprocessing](/docs/tutorial/diffusion-preprocessing): cleaning diffusion data before tractography.
- [Functional MRI preprocessing](/docs/tutorial/fmri-preprocessing-tutorial): preparing fMRI for analysis.

[^brainlife]: Hayashi S, Caron BA, Heinsfeld AS, et al. brainlife.io: a decentralized and open-source cloud platform to support neuroscience research. *Nature Methods* 21:809–813 (2024). [doi:10.1038/s41592-024-02237-2](https://doi.org/10.1038/s41592-024-02237-2)
[^narps]: Botvinik-Nezer R, et al. Variability in the analysis of a single neuroimaging dataset by many teams. *Nature* 582:84–88 (2020). [doi:10.1038/s41586-020-2314-9](https://doi.org/10.1038/s41586-020-2314-9)
[^bids]: Gorgolewski KJ, et al. The brain imaging data structure, a format for organizing and describing outputs of neuroimaging experiments. *Scientific Data* 3:160044 (2016). [doi:10.1038/sdata.2016.44](https://doi.org/10.1038/sdata.2016.44)
[^fsl]: Jenkinson M, Beckmann CF, Behrens TEJ, Woolrich MW, Smith SM. FSL. *NeuroImage* 62:782–790 (2012). [doi:10.1016/j.neuroimage.2011.09.015](https://doi.org/10.1016/j.neuroimage.2011.09.015)
