---
title: Convert MRI data to BIDS with ezBIDS
summary: Turn a folder of scanner files from two people into a validated BIDS dataset in your browser, with task events and participant details, then send it to brainlife.io. Sample data provided; nothing to install.
time: about 60 minutes
level: Beginner
captured: 2026-12-08
before:
- A web browser (Chrome or Firefox work best) and a brainlife.io account (the Introduction tutorial shows how to make one)
- About 250 MB of free disk space for the sample data
- For the last step, a brainlife.io project to send the data to (any project you made, for example in the Introduction)
goals:
- Explain what BIDS is and why analysis tools and archives expect it
- Upload scanner files to ezBIDS and check what it guessed about each one
- Name scans, link field maps to the runs they correct and attach task events, so the dataset says what it holds
- Tell an ezBIDS error from a warning and fix both
- Finalize a dataset, check it with the BIDS validator, and download it or send it to brainlife.io
---
# Convert MRI data to BIDS with ezBIDS

## What ezBIDS is for

A scanner names files after its own protocol: `anat-T1w_20200122142947_2.nii.gz`, `func_task-bart_20200122142947_13.nii.gz`.
Every lab, scanner and technician names things differently, so every analysis script has to be taught where each
scan is and what it is. The **Brain Imaging Data Structure (BIDS)** removes that work: one agreed set of folder
names, file names and metadata files that says what each scan is (`sub-01/anat/sub-01_T1w.nii.gz`), who it belongs
to and how it was acquired[^bids]. Tools that read BIDS (fMRIPrep, MRIQC, the BIDS Apps) and archives that accept it
(OpenNeuro[^openneuro], brainlife.io[^brainlife]) can then take a dataset without being told anything about it.

Writing BIDS by hand means knowing the specification well. **ezBIDS** does most of it for you[^ezbids]. You upload
the scanner's files; it converts DICOM images with dcm2niix[^dcm2niix], reads each scan's metadata, and guesses what
the scan is and what it should be called. Then it walks you through its guesses page by page: you confirm them, fix
what it got wrong and add what a computer can't know (who the authors are, which field map corrects which run,
which columns of your task logs hold the event times). At the end it writes the dataset and checks it with the
official BIDS validator.

![How ezBIDS turns scanner files into a BIDS dataset](/tutorials/ezbids/flow.svg)

In this tutorial you convert a small study: two people, each with a T1-weighted anatomical scan, two spin-echo
field maps, and functional runs of a risk-taking task (`bart`) and of rest. For a reference to every field on every
page, keep the [ezBIDS user documentation](/using_ezBIDS) open alongside.

!!! video "A narrated walkthrough of ezBIDS by the brainlife.io team (recorded on an earlier version: the pages look different, the steps are the same)"
    youtube: mY3_bmt_e80

## Step 1: Get the sample data {time=10 min}

!!! why
    You need scans whose answers are known, without privacy risks. The ezBIDS team shares a small sample made for
    this tutorial: two volunteers scanned on a Siemens Prisma, already converted from DICOM with dcm2niix (so each
    image is a `.nii.gz` with a `.json` file of its scan settings) and with no names or birth dates in it. ezBIDS
    takes raw DICOM folders the same way.

1. Open the [ezBIDS tutorial data folder](https://drive.google.com/drive/folders/18Y0SuSAevh2pu7Wuv3BFnbrLZNlVMeJr)
   and select **Download** (no Google account needed). Unzip the file you get.
2. Check that you have a folder **ezBIDS_tutorial_data** with two folders in it:

```
ezBIDS_tutorial_data/
├── data/            imaging files: sub-01/ and sub-02/, 28 .nii.gz + .json pairs each
│   └── sub-01/
│       ├── anat-T1w_20200122142947_2.json / .nii.gz       T1-weighted anatomy
│       ├── fmap-SE-AP_20200122142947_3.json / .nii.gz     spin-echo field map, phase-encoded A→P
│       ├── fmap-SE-PA_20200122142947_4.json / .nii.gz     the same, P→A
│       ├── func_task-bart_…_5 … _14.json / .nii.gz        bart task runs and their single-band references
│       ├── func_task-rest_…_7 … _16.json / .nii.gz        rest runs and their references
│       └── localizer_…_i00001 … i00003.json / .nii.gz     the scanner's positioning scans
└── logs/            the bart task's timing: sub-01/ and sub-02/, task-bart_run-1.csv and run-2.csv
```

!!! see
    238 MB of imaging data in `data` (56 files) and four small `.csv` files in `logs`. Each CSV has one row per trial,
    with columns `tStart`, `Dur`, `Recog`, `StimCat` and `task`.

!!! failed
    - **Drive splits the download into several zips.** Unzip them all into the same folder.
    - **You don't see a `data` folder.** Some unzip tools add an extra folder level; look one level deeper.

## Step 2: Upload the imaging data {time=10 min}

!!! why
    ezBIDS runs on brainlife.io's servers, so the files are uploaded first. There it converts any DICOM, reads every
    scan's metadata and groups scans that were acquired the same way. Everything you do on the next pages starts
    from these guesses.

1. Go to [brainlife.io/ezbids](https://brainlife.io/ezbids/) and select **Get started**. If you are not signed in,
   brainlife.io asks you to sign in first.

    ![The ezBIDS home page](/tutorials/ezbids/landing.webp)

2. Under **Start a new conversion**, select **Choose folder…** and pick the **data** folder inside
   `ezBIDS_tutorial_data` (not the logs; they come later). You can also drag the folder onto the box. Your browser
   asks you to confirm the upload of 56 files.

    ![Choosing the folder to upload](/tutorials/ezbids/dashboard.webp)

3. Keep the page open while it uploads (about 2 minutes on a good connection), then while ezBIDS analyses the files.

    ![The upload under way](/tutorials/ezbids/uploading.webp)

!!! see
    **Analysis complete!** and an **Object List (28)**: the 28 images ezBIDS found, each a `.json` and `.nii.gz`
    pair. Select any object to look at it in the **NIfTI viewer** or read its **Metadata** (shown here). The steps on
    the left are the pages you will go through.

    ![Analysis complete](/tutorials/ezbids/analysis-complete.webp)

!!! check "Why does ezBIDS count 28 objects when the folder has 56 files?"
    Each object is one image: the picture itself (`.nii.gz`) and its sidecar of scan settings (`.json`). BIDS keeps
    the same pairing, so the two files travel together through the conversion.

!!! failed
    - **The upload stops or the page reloads.** Start again from **Get started**. A session that never finished its
      upload can't be resumed; one that did shows under **Previous sessions** on the same browser.
    - **You closed the tab halfway through the pages.** Reopening the session from **Previous sessions** keeps the
      upload but starts again at page 1: your edits are kept only in the open page until **Finalize**. Plan to go
      through to the end in one sitting (about 30 minutes).
    - **Fewer than 28 objects.** Some files were not uploaded; check that you chose the `data` folder and that it
      holds both `sub-01` and `sub-02`.

## Step 3: Describe the dataset {time=5 min}

!!! why
    `dataset_description.json` is the dataset's title page: its name, the BIDS version, who made it, its licence and
    how to cite it. Archives show it, and the people who reuse your data read it first. ezBIDS fills in what it can;
    the rest only you know.

1. Select **Next**. On **Dataset description**, replace *Untitled* in **Dataset name** with *ezBIDS tutorial*.
2. In **Authors**, type your name and press **Enter**: each name becomes a tag, one per author.
3. Fill in more if you like (a **License** such as *CC0-1.0*, **Funding**). Only the fields with a red asterisk are
   required.

![The dataset description, with a name and an author](/tutorials/ezbids/description.webp)

!!! see
    The new name in **Dataset name** and your name as a tag in **Authors**. **BIDS version** (1.9.0) and **Dataset
    type** (raw) are filled in for you.

!!! check "The validator will later warn that there is only one author. Should you add a fake second one to silence it?"
    No. A warning is advice, not an error: it reminds you to list every contributor. If you are the only author,
    the dataset is still valid BIDS.

## Step 4: Check subjects and sessions {time=3 min}

!!! why
    BIDS names every file after its subject (and, for people scanned on several visits, its session). ezBIDS reads
    the subject from the scan headers or, as here, from folder names like `sub-01`. A mistake on this page puts
    someone's scans under someone else's name.

1. Select **Next**. **Subject mapping** lists each person it found with the BIDS subject it will use.
2. Check that **Directory** `data/sub-01` maps to **sub-** `01` and `data/sub-02` to `02`. Leave **ses-** empty:
   each person was scanned once.

![Subject mapping](/tutorials/ezbids/subjects.webp)

!!! see
    Two rows, `01` and `02`, with no session. **PatientName** shows `n/a` because the sample has no names in it.

!!! check "When would you fill in a session?"
    When the same person was scanned on separate visits (for example before and after a treatment). Each visit gets
    its own `ses-` label, so the files from different days don't overwrite each other.

## Step 5: Map the series {time=10 min}

!!! why
    A *series* is one kind of scan, acquired the same way for everyone (the T1 of each subject, say). Fixing a
    series here fixes it for all subjects at once. Two things need you:

    - **Entities**, the `key-value` parts of a BIDS name. Adding `acquisition-mprage` to the T1 records which T1
      sequence (MPRAGE) was used, which matters when a study has several.
    - **IntendedFor** on field maps. The fast echo-planar images used for fMRI are stretched where the head's
      magnetic field is uneven (near the sinuses and ear canals). Two spin-echo images with opposite phase-encoding
      directions (AP and PA) measure that distortion, so it can be undone[^topup]. Processing tools such as
      fMRIPrep[^fmriprep] apply a field map only to the runs it lists in **IntendedFor**.

1. Select **Next**. **Series Mapping** lists eight series on the left, each with its datatype and suffix
   (`anat/T1w`, `fmap/epi`, `func/bold`, …). The localizers (#0) are set to *exclude*: they only position the head.

    ![The series ezBIDS found](/tutorials/ezbids/series-list.webp)

2. Select **#1 anat-T1w** and type *mprage* in **acquisition-**.

    ![The T1 series, labelled as an MPRAGE acquisition](/tutorials/ezbids/series-t1.webp)

3. Select **#2 fmap-SE-AP**. It shows **1 warning**: field maps should list the runs they correct.

    ![The field map's warning, and its IntendedFor box](/tutorials/ezbids/series-fmap-warning.webp)

4. Open **IntendedFor** and choose **(#5) func/bold** and **(#7) func/bold** (the bart and rest runs). Select
   somewhere outside the list to close it.

    ![Choosing the runs the field map corrects](/tutorials/ezbids/intendedfor-menu.webp)

5. Do the same for **#3 fmap-SE-PA**.

!!! video "Linking both field maps to the functional runs"
    src: /tutorials/ezbids/intendedfor-clip.mp4
    poster: /tutorials/ezbids/intendedfor-clip.webp

!!! see
    No more warnings on the left. #1 carries the tag `acquisition-mprage`, and each field map lists
    `(#5) func/bold` and `(#7) func/bold`.

    ![A field map with its IntendedFor set](/tutorials/ezbids/series-fmap-done.webp)

!!! check "Why not add the T1 (#1) to the field maps' IntendedFor too?"
    The distortion the field maps measure belongs to echo-planar images (the functional runs and their single-band
    references). The T1 is acquired with a different, undistorted sequence, so applying the correction to it would
    distort it instead.

!!! failed
    - **The IntendedFor list closes after one choice.** Open it again and choose the second run.
    - **A red badge** instead of a gold one is an error, not a warning: ezBIDS won't let you finish until it is
      fixed. Select the series and read the red message at the top.

## Step 6: Add the task events {time=5 min}

!!! why
    An fMRI run of a task is only useful with its timing: when each trial started and how long it lasted. BIDS
    stores this as an `events.tsv` next to each run. ezBIDS reads your task software's logs and matches each file to
    its run from the subject, task and run in its path (`logs/sub-01/task-bart_run-1.csv`).

1. Select **Next**. On **Events Mapping**, select **Choose File** and pick the **logs** folder.

    ![Uploading the task logs](/tutorials/ezbids/events-upload.webp)

2. Under **Column Mapping**, tell ezBIDS which column is which: for **Onset\*** choose **tstart**, for
   **Duration\*** choose **dur**. The menus show a few values of each column to help.

    ![The log's columns, with sample values](/tutorials/ezbids/events-columns-menu.webp)

!!! see
    **tstart** in **Onset\*** and **dur** in **Duration\***, both in seconds. The other fields are optional.

    ![Onset and duration mapped](/tutorials/ezbids/events-mapped.webp)

!!! check "The rest runs have no log. Is that a problem?"
    No. Resting-state runs have no trials, so there are no events to record. Only task runs need an `events.tsv`.

!!! failed
    - **"Please specify duration column"** when you select **Next**: choose a column for **Duration\***.
    - **Your own logs aren't matched to runs.** Put subject, task and run in the file path, as in the sample, or as
      columns in the file.

## Step 7: Review every file {time=5 min}

!!! why
    The series page set defaults; this page shows the result for each file, subject by subject, in the order they
    were acquired. It is the place to catch the one run that went differently: a repeated scan, a run stopped
    early, a field map that belongs to one run only.

1. Select **Next**. **Object Mapping** lists every object of `sub-01`, then `sub-02`. Notice the
   `acquisition-mprage` tag on each T1, the run numbers ezBIDS added to the functional runs, and the
   `func/events` objects from your logs.

    ![Object Mapping, subject by subject](/tutorials/ezbids/review.webp)

2. Select **Next**. ezBIDS stops with **Failed: Please correct all issues.**: in `sub-02`, the two field maps show a
   red **1**.

    ![ezBIDS refuses to continue](/tutorials/ezbids/review-blocked.webp)

3. Select `sub-02`'s **fmap-SE-AP**. The red message says a field map, **#3 fmap/epi**, is in its **IntendedFor**,
   which BIDS doesn't allow. Remove it with its **×** and keep the four `func/bold` runs.

    ![Removing the field map from the IntendedFor list](/tutorials/ezbids/review-fix.webp)

4. Do the same for `sub-02`'s **fmap-SE-PA**.

!!! see
    No red badges left, and **Next** takes you on to **Deface**. Each field map of both subjects lists four runs:
    bart and rest, runs 1 and 2.

!!! check "Why did sub-01's field maps come out right and sub-02's not?"
    The series page sets IntendedFor by series, and ezBIDS turns that into each subject's own files. Here that
    translation added the wrong file for sub-02 (an ezBIDS slip, seen on 2026-12-08). Catching what the
    defaults got wrong for one subject is what this page is for. Checking each subject, not only the series, is how you find it.

!!! failed
    - **Still blocked after the fix.** Look for any other red badge in the list, including under `sub-01`.

## Step 8: Deface and participant details {time=5 min}

!!! why
    A T1 image shows the face, and faces in MRI scans can be matched to photographs[^faces]. Before sharing a
    dataset, anatomical images are *defaced*: the face is removed and the brain kept. **Participants Info** records
    one row per person (`participants.tsv`), the variables most analyses compare across people.

1. Select **Next**. **Deface** says **No defacing tool is available on this server.**: the web version of ezBIDS
   can't deface right now, so **Run Deface** is greyed out. Select **Next** to go on.

    ![The Deface page](/tutorials/ezbids/deface.webp)

2. On **Participant Metadata**, ezBIDS proposes `sex` and `age`. In the **participants.tsv** table, enter *M* and
   *30* for `sub-01`, *F* and *26* for `sub-02`.

    ![Participant details filled in](/tutorials/ezbids/participants.webp)

!!! see
    Both rows filled in. You can add columns (handedness, group) with **Add New Column**.

!!! check "This dataset stays on your computer for now. When must you deface it?"
    Before anyone outside the study can open it: a public archive, a collaborator, a shared project. Do it with
    pydeface or quickshear on your own computer, or with aimport (ezBIDS's local importer, in beta), which defaces
    before anything leaves your machine.

## Step 9: Finalize and check the result {time=5 min}

!!! why
    Until now ezBIDS has only kept your decisions. **Finalize** applies them: it writes every file under its BIDS
    name, adds `dataset_description.json`, `participants.tsv` and the `events.tsv` files, and runs the BIDS
    validator, which reports anything that breaks the standard (errors) or is advised against (warnings).

1. Select **Next**, then the green **Finalize**. Leave **Save all acquisitions set to 'exclude'…** ticked: the
   localizers are kept in an `excluded` folder that BIDS tools ignore.

    ![The Finalize page](/tutorials/ezbids/finalize.webp)

2. Wait a few seconds for **All Done!**

    ![All Done, with the download and send buttons](/tutorials/ezbids/finalize-done.webp)

!!! see
    **BIDS Structure** shows the new tree: `sub-01/anat/sub-01_acq-mprage_T1w.nii.gz`,
    `sub-01/fmap/sub-01_dir-AP_epi.nii.gz`, `sub-01/func/sub-01_task-bart_run-1_bold.nii.gz` with its
    `_events.tsv`, and the same for `sub-02`.

    ![The BIDS tree and the validator's output](/tutorials/ezbids/finalize-results.webp)

!!! check "Compare `func_task-bart_20200122142947_5.nii.gz` with `sub-01_task-bart_run-1_bold.nii.gz`. What does the new name tell a program that the old one didn't?"
    The subject (`sub-01`), the task (`bart`), which run it is (`run-1`) and what kind of image it is (`bold`, a
    functional time series), all in a form any BIDS tool can read without being told your naming habits.

!!! failed
    - **bids-validator output shows `[ERR] Quick validation failed`** with a line starting with a dot (the session's
      name). On brainlife.io's ezBIDS the validator currently checks the wrong folder, so this message says nothing
      about your dataset (seen on 2026-12-08). Check the downloaded dataset yourself (next step).
    - **Red errors naming your files.** Go **Back** to the page that sets what they name, fix it, return and select
      **Rerun Finalize Step**.

## Step 10: Take the dataset further {time=10 min}

!!! why
    A BIDS dataset is meant to move: to your lab's server, to an analysis platform, to a public archive. ezBIDS can
    send it directly. It can also save your choices, so the next subjects of the same study convert with almost no
    clicks.

1. Select **Download BIDS** for a zip of the dataset, and **Download configuration/template** for
   `ezBIDS_template.json`. Next time, put the template in the folder you upload: ezBIDS reapplies this study's
   choices (the `mprage` label, the field maps, the events columns).
2. Check the download with the [BIDS validator](https://bids-standard.github.io/bids-validator/) in your browser
   (nothing is uploaded). The zip also holds `validator.json`, ezBIDS's own validation record, which the validator
   reports as not part of BIDS: delete it first.
3. To work on the data in brainlife.io, select **Send to Brainlife.io** → **Send to brainlife**.

    ![The Send to Brainlife.io menu](/tutorials/ezbids/send-menu.webp)

4. In the **Import ezBIDS Dataset** dialog choose **Import to an existing Project**, pick your project (or
   **Create a new Project**), and select **Submit**. The dialog is brainlife.io's earlier interface; if a notice
   about storage migration shows behind it, ignore it.

    ![Choosing the project to import into](/tutorials/ezbids/send-existing.webp)

    ![Submitting the import](/tutorials/ezbids/send-submit.webp)

!!! see
    The import starts as a run of **brainlife/app-bids-import**, first **RUNNING**. Select **Close**; the import
    goes on without the page.

    ![The import running](/tutorials/ezbids/send-submitted.webp)

    About ten minutes later your project's **2. Data** on [connects.brainlife.io](https://connects.brainlife.io/)
    lists 12 datasets, six per subject: the T1 (`anat/t1w`, annotated `acq-mprage`), the field maps (`fmap`) and the
    four functional runs (`func/task`, annotated with their task and run), each ready for the Apps that read it.

    ![The imported datasets in the project](/tutorials/ezbids/brainlife-data.webp)

!!! check "Why send BIDS to brainlife.io rather than upload each NIfTI file yourself?"
    BIDS already says what each file is, so the import gives each one the right datatype (`neuro/anat/t1w`,
    `neuro/func/task`, …), subject and annotations, and keeps each scan's metadata with it. Uploaded by hand,
    you would type all of that, file by file.

!!! failed
    - **The import fails.** In the dialog, open **Files / Logs** and read the end of the log, then select
      **Re-submit**. If it fails again, ask on the [brainlife.io Slack](https://brainlife.slack.com) with your
      ezBIDS session ID (shown at the top of the dialog).
    - **Send to OpenNeuro** needs an OpenNeuro account and publishes to a public archive: deface first.

## What you did, and where to go next

You turned scanner output from two people into a BIDS dataset: you named the scans, linked the field maps to the
runs they correct, attached the task's timing and the participants' details, checked the result with the BIDS
validator, and sent it to brainlife.io.

- [ezBIDS user documentation](/using_ezBIDS): every page and field, the data types ezBIDS supports (MRI, PET, MEG),
  running ezBIDS on your own computer, and how to cite it.
- [fMRI preprocessing](/docs/tutorial/fmri-preprocessing-tutorial): the next thing to do with functional runs and
  their field maps.
- [Introduction to brainlife.io](/docs/tutorial/introduction-to-brainlife): projects, Apps and provenance, if you
  started here.

Questions or problems: the [brainlife.io Slack](https://brainlife.slack.com) or an
[ezBIDS issue on GitHub](https://github.com/brainlife/ezbids/issues).

[^bids]: Gorgolewski KJ, et al. The brain imaging data structure, a format for organizing and describing outputs of neuroimaging experiments. *Scientific Data* 3:160044 (2016). [doi:10.1038/sdata.2016.44](https://doi.org/10.1038/sdata.2016.44)
[^ezbids]: Levitas D, Hayashi S, Vinci-Booher S, et al. ezBIDS: Guided standardization of neuroimaging data interoperable with major data archives and platforms. *Scientific Data* 11:179 (2024). [doi:10.1038/s41597-024-02959-0](https://doi.org/10.1038/s41597-024-02959-0)
[^dcm2niix]: Li X, Morgan PS, Ashburner J, Smith J, Rorden C. The first step for neuroimaging data analysis: DICOM to NIfTI conversion. *Journal of Neuroscience Methods* 264:47–56 (2016). [doi:10.1016/j.jneumeth.2016.03.001](https://doi.org/10.1016/j.jneumeth.2016.03.001)
[^openneuro]: Markiewicz CJ, et al. The OpenNeuro resource for sharing of neuroscience data. *eLife* 10:e71774 (2021). [doi:10.7554/eLife.71774](https://doi.org/10.7554/eLife.71774)
[^brainlife]: Hayashi S, Caron BA, Heinsfeld AS, et al. brainlife.io: a decentralized and open-source cloud platform to support neuroscience research. *Nature Methods* 21:809–813 (2024). [doi:10.1038/s41592-024-02237-2](https://doi.org/10.1038/s41592-024-02237-2)
[^topup]: Andersson JLR, Skare S, Ashburner J. How to correct susceptibility distortions in spin-echo echo-planar images: application to diffusion tensor imaging. *NeuroImage* 20:870–888 (2003). [doi:10.1016/S1053-8119(03)00336-7](https://doi.org/10.1016/S1053-8119(03)00336-7)
[^fmriprep]: Esteban O, et al. fMRIPrep: a robust preprocessing pipeline for functional MRI. *Nature Methods* 16:111–116 (2019). [doi:10.1038/s41592-018-0235-4](https://doi.org/10.1038/s41592-018-0235-4)
[^faces]: Schwarz CG, et al. Identification of anonymous MRI research participants with face-recognition software. *New England Journal of Medicine* 381:1684–1686 (2019). [doi:10.1056/NEJMc1908881](https://doi.org/10.1056/NEJMc1908881)
