---
title: Pipeline Automation
summary: Set up one automation that runs FSL Anat on every subject's T1 in a project, follow its runs, and watch it process a subject you add later, without launching anything by hand.
time: about 2½ hours (about 20 minutes of work; the rest is waiting for the runs, twice)
level: Intermediate
captured: 2026-12-08
before:
- The Introduction to brainlife.io tutorial (projects, copying data, running one App by hand)
- Having seen the Anatomy tutorial helps: this one automates its first step
- A brainlife.io account
goals:
- Explain why an automation, rather than runs launched one by one, keeps a study's processing the same for every subject
- Create an automation: choose the App, its settings, which data it takes and which outputs it keeps
- Switch an automation on and follow its runs per subject, from the automation, the Processes list and the project's Summary
- Check that every subject's output arrived in 2. Data and trace one back to its run
- Add a new subject's data and see the automation process it the same way
---
# Pipeline Automation

## Background: why automate a study's processing

In the Introduction you ran FSL Anat on one scan: you staged the data, picked the App, ticked three settings and
started the run. For one subject that is quick. For forty it is forty times the same clicks, and every one of them is
a chance to do something slightly different: a setting left off, a newer App version on the last ten subjects, the
wrong scan picked for one person. Those differences are not noise you can ignore. The same scans give measurably
different results with a different software version[^gronenschild] or even a different operating system[^glatard],
and when many teams analyse one dataset, their choices along the pipeline change the conclusions[^narps]. A study is
only as consistent as the least careful run in it[^kennedy].

A project's **pipeline** on brainlife.io is the answer: a set of **automations** (also called rules). An automation
says, once, what should happen to every subject:

- **which App, at which version, with which settings** (here FSL Anat (T1) v1.1 with reorient, crop and bias on);
- **which data it takes**: the datatype of each input (here `anat/t1w`), narrowed by tags and annotations when a
  subject has more than one candidate, and optionally by subject or session names;
- **which outputs it keeps**: the outputs it archives back to the project, with the annotations they get.

brainlife.io then checks the project over and over. For every subject (and session) that has the inputs but not yet
the archived outputs, it creates a process named after the subject and runs the App there. When new data arrives,
the next check finds it and runs the same App, version and settings on it. Nobody has to remember how the first
subjects were done.

![One automation turns each subject's T1 into its own run and its own outputs; a subject added later is handled the same way](/tutorials/pipeline/flow.svg)

Each run is an ordinary brainlife.io run, so each output carries its own **provenance**: the subject's input dataset,
the App and version, every setting, and when and where it ran[^brainlife]. An automation gives you the same record
you got by hand in the Introduction, for every subject, made the same way.

In this tutorial you build that for three subjects, then add a fourth.

## Step 1: Make a project and bring in three subjects {time=10 min}

!!! why
    An automation belongs to a project and looks only at that project's data: every subject in it that has the
    right input is a candidate. A fresh project keeps this tutorial's runs apart from the one you made in the
    Introduction (whose aligned T1 would otherwise be a second `anat/t1w` candidate for test001).

1. In **My Projects**, select **+ Project**, give it a **Title** (for example *Pipeline automation tutorial*) and a
   **Description**, and select **Create project**, as in the Introduction.

    ![The Create project dialog, filled in](/tutorials/pipeline/create-project.webp)

2. Open the public **Tutorial** project's data with
   [this direct link](https://connects.brainlife.io/projects/5e7638f6de643b02832a8246/data). Tick the `anat/t1w` row
   of **test001**, the `anat/t1w` row of **test002** marked **run-01** (test002 has two T1 scans; take only the
   first) and the `anat/t1w` row of **test003**. Leave test004 for later.
3. Select **Copy (3)** above the table, choose your new project and select **Submit**.

    ![Three T1 scans ticked in the Tutorial project, and the Copy (3) button](/tutorials/pipeline/copy-select.webp)

!!! see
    Your project's **2. Data** tab lists three `anat/t1w` datasets, one for each of test001, test002 (annotated
    `run-01`) and test003.

    ![Three subjects' T1s in your project](/tutorials/pipeline/data-three.webp)

!!! check "Why copy only test002's run-01 and not both of its T1 scans?"
    The automation runs once per subject. With two `anat/t1w` datasets for test002 it can't tell which one you mean,
    so it would stop and ask (you'll see where in step 4). One T1 per subject keeps the first run simple; filters
    are how you choose when a subject does have several.

!!! failed
    - **You copied test004 too.** Fine: the automation will process it with the others, and step 6 has nothing new
      to pick up. To follow step 6 as written, tick its row in **2. Data** and select **Delete (1)** before step 3.
    - **You copied both of test002's T1s.** Delete the **run-02** one in your project's **2. Data**.

## Step 2: Add an automation {time=10 min}

!!! why
    This is the one time you choose the App, its version and its settings. Everything you set here is applied,
    unchanged, to every subject the automation ever runs on, so it is worth reading each stage. The stages are the
    same four as when you added FSL Anat by hand in the Introduction, with two differences: inputs are described
    (a datatype, filters) rather than picked one by one, and each output says whether it is archived.

1. Open **3. Processing** → **Pipeline**. It is empty: no automations yet. Select **+ Automation**.

    ![The empty Pipeline tab and the + Automation button](/tutorials/pipeline/pipeline-empty.webp)

2. **Select App** (in *Add New Automation to Pipeline*): search for *FSL Anat*, select the **FSL Anat (T1)** card
   and then **Continue with FSL Anat (T1)**. The card shows the App's version (**v1.1**): the automation keeps
   this version for every run.

    ![Choosing FSL Anat (T1)](/tutorials/pipeline/rule-select.webp)

3. **Configure App Settings**: tick **reorient**, **crop** and **bias**, as in the Introduction. Leave **seg** and
   **subcortseg** off and the **template** at *MNI152_1mm*. Select **Next**.

    ![reorient, crop and bias switched on](/tutorials/pipeline/rule-settings.webp)

4. **Configure Inputs**: leave everything as it is and look at what it says. **Global Subject & session filters**
   would limit the automation to some subjects (a regular expression such as `^test00[12]$`); empty means all.
   Under **Configure inputs**, the App's one input, **t1** (`anat/t1w`), shows **3 matching datasets**: one per
   subject. **Filter by Datatype Tag** and **Filter by Annotation** are for subjects with more than one match. Select
   **Next**.

    ![The input t1 matches 3 datasets](/tutorials/pipeline/rule-inputs.webp)

5. **Configure Outputs**: each output of FSL Anat has an **Archive this output** box. Three are ticked already
   (the App's defaults): **acpc**, the T1 aligned to the AC–PC line, and the two warps to the template. Leave them.
   Each has the **Annotations** box filled with today's date (for example `12_8_2026`); every dataset the automation
   archives gets it, so you can find them later. Select **Complete**.

    ![Archive this output, ticked for the aligned T1, with its annotation](/tutorials/pipeline/rule-outputs.webp)

!!! video "Creating the automation, from + Automation to Complete"
    src: /tutorials/pipeline/create-rule-clip.mp4
    poster: /tutorials/pipeline/create-rule-clip.webp

!!! see
    A message *New automation created (FSL Anat (T1))!*, and the automation's window, which says
    **This automation is inactive.** In the **Automations** list on the right, FSL Anat (T1) is marked **Inactive**,
    and on the canvas its box is pale.

!!! check "Archive this output says: “Submit the app if this output data does not already exist for the subject/session.” What does that mean for a subject that already has an aligned T1 from this automation?"
    Nothing runs for it. The archived outputs are how the automation knows a subject is done: it looks only at
    subjects where one of them is missing. (It also never starts a second run for a subject it has already run,
    even a failed one: a failed run waits for you to look at it and retry.)

!!! failed
    - **0 matching datasets** in **Configure Inputs**. The data isn't in this project yet (step 1), or the App you
      chose expects a different datatype.
    - **Continue with … isn't there.** Select the card first; the button appears below the list.

## Step 3: Switch the automation on {time=2 min}

!!! why
    New automations start switched off. That gives you a moment to check them before anything runs: switching one
    on can start a run for every subject in the project at once, and those runs use compute.

1. On **Pipeline**, select **FSL Anat (T1)** in the **Automations** list on the right (or its box on the canvas).
   The automation's window opens. Select **All automations** at its top left.

    ![The automation's window: This automation is inactive](/tutorials/pipeline/rule-inactive.webp)

2. The list shows your automation, *Untitled automation*, with its inputs, its archived outputs (and their
   annotation), and its settings under **Configs**. Turn on the switch marked **Inactive**.

    ![The switch, before](/tutorials/pipeline/rule-switch.webp)

!!! see
    *Automation updated*, the switch on and marked **Active**, and **Active** in the Automations list.

    ![The automation, active](/tutorials/pipeline/rule-active.webp)

!!! check "You find a typo in a setting after switching an automation on. What should you do first?"
    Switch it off, then fix it with **Edit**. Runs already started keep the old settings. To redo those subjects,
    delete their processes in **Processes** and their outputs in **2. Data**, then switch the automation on again:
    it finds them unprocessed and runs them with the fixed settings.

## Step 4: Follow the runs {time=about 60 min}

!!! why
    Within a minute or two of switching on, brainlife.io finds your three subjects and starts one run each, on
    whichever shared computer is free. You can follow them three ways: from the automation (which subjects it has
    started, which it is waiting for, which need you), from the **Processes** list (one process per subject) and
    from the project's **Summary** (everything at a glance).

1. In the automation's window (select it in the **Automations** list), open the tab
   **Processing in progress**. It lists the subjects whose runs are under way.

    ![Processing in progress: test001, test002, test003](/tutorials/pipeline/rule-progress.webp)

    The other tabs: **Waiting for data** (subjects missing an input), **Requires attention** (subjects where an
    input matched more than one dataset, waiting for you to choose) and **Complete**.

2. Open **3. Processing** → **Summary**: **Running: 3**, **Active automations: 1**, the computer the runs are on,
   and **Needs action: 0**.

    ![The project's Summary while the runs are under way](/tutorials/pipeline/processing-summary.webp)

3. Open **Processes**. The automation made one process per subject, named after it (test001, test002, test003),
   with a robot icon (*This process was created from your automation*).

    ![One process per subject](/tutorials/pipeline/processes-list.webp)

4. Select **test001**. Its editor shows the same picture as your process in the Introduction: the subject's T1,
   FSL Anat with its outputs, and on the right the run's status.

    ![test001's process: FSL Anat running](/tutorials/pipeline/process-run.webp)

5. Wait. Each run takes about an hour (50 to 70 minutes here), and they run side by side.

!!! see
    All three subjects move to **Complete (3)** in the automation's window, **Completed: 3** on the Summary, and each
    process shows FSL Anat **Finished**.

    ![Complete: every subject done](/tutorials/pipeline/rule-complete.webp)

!!! failed
    - **Nothing in any tab after five minutes.** Check the switch is **Active** (step 3).
    - **A subject under Requires attention.** It has more than one dataset matching an input (for example both of
      test002's T1s). The project's **Summary** counts it under **Needs action**, where you can choose the dataset;
      or add a filter to the automation (**Edit** → **Inputs**, for example annotation `run-01`).
    - **A run Failed.** Open that subject's process, select **FSL Anat (T1)** and read the last lines of its log
      (**Run config and logs** → **Logs**), then use the retry button next to the status.

## Step 5: Check the outputs and where they came from {time=10 min}

!!! why
    The automation did what you would have done by hand, three times. Check it the same way: are the outputs there
    for every subject, and does each one record how it was made? The provenance is per subject: test002's aligned
    T1 points to test002's scan and to the run in test002's process, with the automation's settings.

1. Open **2. Data**. Under each subject, below its original T1, are the archived outputs: the aligned
   `anat/t1w` (tags `preprocessed`, `acpc_aligned`) and two `transform/nifti` warps, all with **FSL Anat (T1)** as
   their source and today's date in **Annotations**.

    ![Three subjects' outputs in 2. Data](/tutorials/pipeline/data-outputs.webp)

2. Select test002's aligned T1 to open it, and open **Provenance (history)**.

    ![The provenance of test002's aligned T1](/tutorials/pipeline/output-provenance.webp)

!!! see
    For every subject the same set of outputs, from the same App version and settings. The provenance runs from
    test002's original scan, through the FSL Anat run, to the aligned T1.

!!! check "A reviewer asks whether every subject was preprocessed with the same settings. Where do you show them?"
    The automation's **Configs** (one set of settings for all) and, for any one subject, the provenance of its
    output (the settings that run actually used). Both say the same thing because the automation started every run.

!!! check "Open the automation again and select Edit, then Inputs. It now says 6 matching datasets, not 3. Why, and why isn't that a problem?"
    The aligned T1s are `anat/t1w` too, so each subject now has two candidates. It isn't a problem because these
    subjects are done: the automation only looks for inputs where an archived output is missing. If you later
    chain another automation on the aligned T1s, filter its input by datatype tag `acpc_aligned`.

## Step 6: Add a subject and let the automation find it {time=about 60 min}

!!! why
    Studies grow: participants are scanned over months, and a second site sends data late. With the automation on,
    you don't launch anything for a new subject; you bring the data in. The new subject gets exactly the App,
    version and settings the first ones got, which is what keeps a study consistent as it grows.

1. In the Tutorial project's data, tick test004's `anat/t1w` row, select **Copy (1)** and copy it to your project.

    ![test004's T1 copied into your project](/tutorials/pipeline/data-new.webp)

2. Open the automation's window (**Pipeline** → **FSL Anat (T1)** in the Automations list → **All automations**)
   and switch it off and on again. Data you upload is noticed on its own, but data *copied* from another project
   keeps its original date, so today brainlife.io misses it until the automation itself changes; switching it off
   and on counts as a change.

    ![The switch: off and on again after copying](/tutorials/pipeline/rule-active.webp)

3. Within a few minutes, open the automation's window again, or **Processes**.

!!! see
    test004 under **Processing in progress**, a fourth process named *test004* in **Processes**, and, about an hour
    later, test004 under **Complete** with its outputs in **2. Data**. You did not open the App or touch a setting.

    ![The automation's new run: test004 in progress, the first three complete](/tutorials/pipeline/newdata-rule-progress.webp)

    ![A fourth process, test004, made by the automation](/tutorials/pipeline/newdata-processes-list.webp)

!!! check "You switch the automation off before copying test004. What happens, and what happens when you switch it on again?"
    Nothing runs while it is off: test004 just sits in **2. Data**. When you switch it on, the next check finds
    test004 without the archived outputs and starts its run, as if it had arrived then.

!!! failed
    - **test004 doesn't appear.** Make sure test004's T1 is in your project (not only in the Tutorial project), and
      switch the automation off and on again (step 2): copied data isn't noticed until the automation changes.

## What you did, and where to go next

You described FSL Anat's preprocessing once, as an automation, and brainlife.io ran it for every subject in the
project, kept every output with its provenance, and ran it again, unchanged, on a subject you added later.

**Chaining automations.** A pipeline is usually several automations, each taking the previous one's outputs. A second
automation (for example **Freesurfer 7.3.2**, which takes an `anat/t1w`) finds FSL Anat's aligned T1 when its input
is filtered by datatype tag `acpc_aligned` (or by the annotation you gave the output). Its **Waiting for data** tab
then lists the subjects whose FSL Anat run hasn't finished yet; each one starts as soon as its input is archived. The
**Pipeline** canvas draws the chain from one automation's outputs to the next one's inputs.

- [Anatomy](/docs/tutorial/t1w-preprocessing): the Apps that follow FSL Anat (FreeSurfer, parcellations, regional
  statistics), each of which can become an automation like this one.
- [Diffusion MRI preprocessing](/docs/tutorial/diffusion-preprocessing) and
  [Functional MRI preprocessing](/docs/tutorial/fmri-preprocessing-tutorial): longer pipelines, where automating
  them per subject saves the most time.

[^brainlife]: Hayashi S, Caron BA, Heinsfeld AS, et al. brainlife.io: a decentralized and open-source cloud platform to support neuroscience research. *Nature Methods* 21:809–813 (2024). [doi:10.1038/s41592-024-02237-2](https://doi.org/10.1038/s41592-024-02237-2)
[^narps]: Botvinik-Nezer R, et al. Variability in the analysis of a single neuroimaging dataset by many teams. *Nature* 582:84–88 (2020). [doi:10.1038/s41586-020-2314-9](https://doi.org/10.1038/s41586-020-2314-9)
[^gronenschild]: Gronenschild EHBM, Habets P, Jacobs HIL, et al. The effects of FreeSurfer version, workstation type, and Macintosh operating system version on anatomical volume and cortical thickness measurements. *PLoS ONE* 7:e38234 (2012). [doi:10.1371/journal.pone.0038234](https://doi.org/10.1371/journal.pone.0038234)
[^glatard]: Glatard T, Lewis LB, Ferreira da Silva R, et al. Reproducibility of neuroimaging analyses across operating systems. *Frontiers in Neuroinformatics* 9:12 (2015). [doi:10.3389/fninf.2015.00012](https://doi.org/10.3389/fninf.2015.00012)
[^kennedy]: Kennedy DN, Abraham SA, Bates JF, et al. Everything matters: the ReproNim perspective on reproducible neuroimaging. *Frontiers in Neuroinformatics* 13:1 (2019). [doi:10.3389/fninf.2019.00001](https://doi.org/10.3389/fninf.2019.00001)
