---
title: "Clairvoy: predicting slow recovery after a concussion"
summary: Learn what the Clairvoy App predicts and the science behind it, see how its input is made from diffusion MRI with ezBIDS and brainlife.io's DWI pipeline, run it on one injury from the published study, and read its prediction with its limits in mind.
time: about 45 minutes with the practice data (plus several hours of pipeline processing if you use your own scans)
level: Intermediate
captured: 2026-12-08
before:
- The Introduction to brainlife.io tutorial (staging data and running an App)
- Nothing else to practise: you copy one injury's tract profiles from the published study. To use your own data, a T1-weighted and a diffusion MRI scan of the same person, acquired within about 48 hours of a concussion, that you are allowed to process
goals:
- Explain what Clairvoy predicts, from which measurements, and how well the model performed in the study behind it
- Turn a concussion MRI session into BIDS with ezBIDS and send it to brainlife.io with the DWI pipeline
- Follow the pipeline to the tract profiles Clairvoy reads, and recognise a correct input
- Run Clairvoy and read its result, including what it cannot tell you
---
# Clairvoy: predicting slow recovery after a concussion

!!! video "Clairvoy, from scans to prediction: a narrated walkthrough"
    youtube: TvVmsXITP_0

!!! warning "Research use only"
    Clairvoy is an open-science research tool. It has **not** been cleared by the FDA or validated as a diagnostic
    device, and it must not guide the care of a patient. It was developed with support from the U.S. Department of
    Defense (award W81XWH-20-1-0717, PI: Nicholas L. Port) and the NCAA/DoD CARE Consortium (award W81XWH-14-2-0151,
    PI: Thomas W. McAllister). Clinical researchers and neuroscientists are welcome to evaluate it and send feedback.

## Background: what Clairvoy predicts, and from what

After a concussion, the question patients and families ask first is how long recovery will take. Most collegiate
athletes are cleared to play again within about two weeks, but around 15 % still have symptoms a month later. Recovery
that takes **28 days or more** is the usual definition of **persisting post-concussion symptoms (PPCS)**[^berto].
Knowing early who is at risk would let clinicians plan closer follow-up from the start.

A concussion stretches and shears the brain's long axons, which run in bundles called white matter tracts.
**Diffusion MRI** measures how freely water moves in each part of the brain. Inside a healthy tract water moves easily
along the axons and little across them; the **diffusion tensor** model summarises this in each voxel, and its
**fractional anisotropy (FA)**, from 0 (no preferred direction) to 1 (all along one direction), is a sensitive if
non-specific marker of white matter microstructure[^basser]. Injured or swollen axons tend to lower FA.

Bertò et al.[^berto] analysed diffusion MRI of collegiate athletes from the CARE Consortium[^care], scanned within
48 hours of a concussion (51 injuries with a known return-to-play date; 9 took 28 days or more). On brainlife.io they
reconstructed each brain's tracts and measured FA along 47 major tracts. Lower FA went with longer recovery
(across all white matter, r = −0.38), and in 16 tracts FA alone separated the two groups significantly. A logistic regression
classifier trained on the mean FA of those 16 tracts identified the slow-recovery injuries in held-out data with an
area under the ROC curve of 0.90 (balanced accuracy 0.89; sensitivity 1.0, specificity 0.79). Clairvoy is that
classifier, packaged as an App.

How the prediction is made, step by step:

- **Tracts.** The 16 tracts are association, projection and callosal pathways. On both sides: the inferior
  longitudinal fasciculus, the frontal aslant and two parts of the middle longitudinal fasciculus (to the angular
  gyrus and to the superior parietal lobule). On the left only: the inferior fronto-occipital fasciculus, the uncinate
  and the temporo-thalamic tract. On the right only: the posterior arcuate, the temporo-parietal connection and the
  superior longitudinal fasciculus (parts 1 and 2). And two callosal tracts: the forceps minor and the
  anterior-frontal corpus callosum.
- **Profiles.** Each tract is resampled into 100 points ("nodes") from end to end, and FA is averaged across its
  streamlines at each node, with streamlines near the tract's core weighted more: a *tract profile*[^yeatman].
- **Features.** Clairvoy averages each profile over nodes 10–89, leaving out the ends where tracts meet grey matter,
  to get one FA value per tract: 16 numbers per injury.
- **Model.** A logistic regression model, trained on the CARE data, turns the 16 numbers into **low** or
  **high** risk of PPCS.

![From a concussion scan to a Clairvoy prediction: ezBIDS, the six Apps of the DWI pipeline, and Clairvoy](/tutorials/clairvoy/pipeline.svg)

!!! note "Limits that come with the model"
    The study is small (51 injuries, only 9 slow recoveries) and has not been tested in an independent group. The
    model saw collegiate athletes scanned on Siemens 3 T scanners with a single-shell protocol (30 directions,
    b = 1000 s/mm²). Its output for other ages, scanners, protocols or kinds of injury is not known, and the App's
    own page says results on other populations are not meaningful.

!!! note "Practice data: the published study's own"
    The study's processed data, the tract profiles of all 73 injuries, are public on brainlife.io in the project
    [*Diffusion tensor analysis of white matter tracts is prognostic of persistent post-concussion symptoms in
    collegiate athletes*](https://connects.brainlife.io/projects/63b2ecb0daffe2c2407ee3c5/data), linked from the paper.
    Injuries are identified only by codes. In step 4 you copy one of them into your own project and run Clairvoy on
    it. Steps 2 and 3 show how the same data are made from your own scans; without scans, read them and continue at
    step 4.

## Step 1: Meet the App {time=5 min}

!!! why "What this is for"
    Before running any App, check what it reads and what it makes. Clairvoy reads one dataset, the tract profiles of
    one injury, and makes no new dataset: its answer is a message on the run.

1. In the left menu select **Apps**, search for *Clairvoy*, and open it (or go straight to
   [the Clairvoy App](https://connects.brainlife.io/apps/64d62738e4d2e9108d7ab094)).
2. Look at **Inputs** and **Outputs**, under the App's description.

![The Clairvoy App: one input, no outputs](/tutorials/clairvoy/app-page.webp)

!!! see
    One input, **tractmeasures** with the tag **profiles** (*Tract Profiles*), and *No outputs*. **Avg runtime** is
    0–2 minutes. **About** lists the 16 tracts and the steps described above.

!!! check "Why does the input have to be tract profiles, and not the diffusion image itself?"
    The model was trained on 16 numbers per injury, the mean FA of 16 named tracts. Only a tract profiles table
    from the same kind of pipeline (named tracts, 100 nodes each, an `fa` column) gives it those numbers.

## Step 2: Turn the scans into BIDS with ezBIDS {time=20 min}

!!! why "What this is for"
    Scanners export DICOM files with their own names for each series. ezBIDS[^ezbids] reads them, recognises the T1
    and the diffusion series, and writes them as a BIDS dataset that brainlife.io can import. It also removes the
    face from the T1 (defacing), so the anatomical image can't be used to recognise the person.

1. Go to [ezBIDS](https://brainlife.io/ezbids/) and select **Get started**. Sign in with your brainlife.io account.

    ![ezBIDS](/tutorials/clairvoy/ezbids.webp)

2. Upload the session's DICOM folder (or a `.zip` of it). ezBIDS lists the series it found and what each is.
3. In **Dataset Description**, give the dataset a name (for example *Concussion evaluation 01*), and check the
   subject and session ids: use codes, never names.
4. At the defacing step, run defacing on the T1, check the result, and choose to use the defaced image.
5. On the last page (**Finalize**), select **Send to Brainlife.io** and, in its menu,
   **Send to brainlife and run DWI Pipeline**. ezBIDS creates a private project on brainlife.io with your data and
   adds the pipeline's automations to it.

!!! see
    After sending, a new private project in **My Projects**. Its **2. Data** holds one `anat/t1w` and one `dwi`
    dataset for your subject.

!!! check "Why should subject ids be codes rather than names, even in a private project?"
    Ids travel with the data into every output, file name and provenance record, and into any publication or copy
    later. A code links to the person only through a key that stays with you.

!!! failed
    - **ezBIDS doesn't find a diffusion series.** Check the series in the upload; a series exported without its
      gradient information (bval/bvec, or the DICOM tags that hold them) can't be used.
    - **There is no Send to Brainlife.io button.** Sign in to ezBIDS with your brainlife.io account first.

## Step 3: Follow the pipeline to the tract profiles {time=5 min, plus hours of processing}

!!! why "What this is for"
    Clairvoy needs the same measurements the model was trained on, so the pipeline repeats the study's
    processing[^berto] with the same six Apps, each run automatically when its inputs appear:

    1. **QSIPrep**[^qsiprep] cleans the diffusion data (denoising, head motion and eddy-current correction) and aligns
       it to the T1.
    2. **FreeSurfer 7.1.1**[^fischl] maps the cortex and its regions from the T1.
    3. **MRtrix3 ACT tractography**[^act] fits the tensor (giving FA) and tracks streamlines through the whole brain,
       using the anatomy to keep them in white matter.
    4. **White Matter Anatomy Segmentation**[^bullock] picks out and names the major tracts from those streamlines.
    5. **Remove Tract Outliers** drops stray streamlines from each tract.
    6. **Tract Analysis Profiles**[^yeatman] samples FA at 100 nodes along each tract: the input Clairvoy reads.

1. Open the new project, then **3. Processing** → **Pipeline**.
2. On the right, **Automations** lists the pipeline's six automations; each runs its App on any subject whose inputs
   are ready.
3. Follow the runs in **3. Processing** → **Processes**, as in the Introduction. The whole chain takes several hours.

!!! see
    Before any data arrive, the **Pipeline** tab of a project is empty, as here:

    ![A project's Pipeline tab, before the pipeline's automations are added](/tutorials/clairvoy/pipeline-tab.webp)

    After ezBIDS sends your data, **Automations** lists the six. When the last one finishes, **2. Data** has a
    `tractmeasures` dataset tagged `profiles` for your subject, made by **Tract Analysis Profiles**.

!!! check "FreeSurfer fails on your subject. Can Clairvoy still run?"
    No. White Matter Anatomy Segmentation needs FreeSurfer's regions to name the tracts, so no tract profiles are
    made. Read FreeSurfer's log, fix the cause (often a poor T1), and rerun it; the later steps then run on their own.

!!! failed
    - **Automations is empty after sending from ezBIDS.** Add the six Apps above as automations yourself
      ([Pipeline automation](/docs/tutorial/anat-t1-pipeline-tutorial)), or run them one by one in a process.
    - **A step fails.** Open its run's **Run config and logs** and read the last lines of the log; retry once. QSIPrep
      and FreeSurfer are the steps that fail most often, usually on scans with strong motion or unusual headers.

## Step 4: Run Clairvoy {time=10 min}

!!! why "What this is for"
    With the tract profiles ready, the prediction itself is quick: Clairvoy reads one table and applies the trained
    model. To practise, you use one injury from the published study, whose profiles were made by the same six Apps.

1. **Practice data** (skip if you made your own in step 3): open the study's
   [2. Data](https://connects.brainlife.io/projects/63b2ecb0daffe2c2407ee3c5/data), tick the **tractmeasures** row
   of the first injury, **1062 / 1** (source *Tract Analysis Profiles*), and select **Copy (1)** above the table.

    ![The study's data, with one injury's tract profiles ticked](/tutorials/clairvoy/study-data.webp)

2. In **Choose a project to copy this data to**, keep **Existing**, select your project and then **Submit**.

    ![Choosing your project as the destination](/tutorials/clairvoy/copy-choose-project.webp)

3. In your project's **2. Data**, tick the `tractmeasures` row and select **Stage to process (1)**. In
   **Add to process**, choose **Create a new process**, name it *Clairvoy prediction*, and select
   **Add and open editor**.

    ![Staging the tract profiles](/tutorials/clairvoy/stage-button.webp)

4. In the process editor select **Add App**. **Select App**: type *Clairvoy* in the search box, select its card
   (Inputs *tractmeasures profiles*, *no outputs*), then **Continue with Clairvoy**.

    ![Finding Clairvoy](/tutorials/clairvoy/app-search.webp)

5. **Configure App Settings**: Clairvoy has no settings; select **Next**.

    ![No settings to choose](/tutorials/clairvoy/app-settings.webp)

6. **Select Inputs**: your tract profiles (**1062 / 1**, *Source: Tract Analysis Profiles*) are already chosen for
   the input **tractmeasures profiles**. Select **Next**.

    ![The input, already chosen](/tutorials/clairvoy/app-inputs.webp)

7. **Configure Outputs**: *This app does not produce any outputs*, so there is nothing to archive. Select
   **Add App** to start the run.

    ![No outputs to archive](/tutorials/clairvoy/app-outputs.webp)

!!! video "The launch, from Add App to a requested run"
    src: /tutorials/clairvoy/launch-clip.mp4
    poster: /tutorials/clairvoy/launch-clip.webp

!!! see
    Clairvoy's window opens on **Run config and logs** with the status **REQUESTED**, *Waiting to be processed by task
    handler*. It then becomes **RUNNING** and **FINISHED**. The prediction itself takes under two minutes, but the job
    may first wait in a cluster's queue: our run took 35 minutes in all. No new dataset appears in **2. Data**: the
    result is a message on the run (step 5).

!!! failed
    - **Clairvoy isn't in the search results.** **Only show compatible apps** is ticked, and your process holds no
      `tractmeasures` dataset tagged `profiles`; stage the tract profiles first.
    - **Failed, with an error while extracting the FA profiles.** The table lacks one of the 16 tracts, an `fa`
      column, or 100 nodes per tract. It was made by a different pipeline, or a tract was not found in this brain
      (check White Matter Anatomy Segmentation's output).

## Step 5: Read the prediction {time=5 min}

!!! why "What this is for"
    The answer is one of two sentences. Reading it correctly means knowing both what it says and what the model
    behind it can support.

1. In the process editor's **Process** panel, Clairvoy shows **Finished** and *Successfully completed in … on* the
   computer that ran it. Select it.

    ![The finished run in the Process panel](/tutorials/clairvoy/run-finished.webp)

2. In Clairvoy's window, select **Result** (next to **Run config and logs**).

!!! see
    For the practice injury, 1062 / 1, a green box: *This injury is at low risk of developing PPCS.*

    ![Clairvoy's result for the practice injury](/tutorials/clairvoy/run-result.webp)

    In general, one of two messages:

    - *This injury is at low risk of developing PPCS.* in a green box: the model expects recovery within 28 days.
    - *This injury is at high risk of developing PPCS.* in a red box: the model expects recovery to take 28 days or
      more. The red colour marks the risk, not a failed run; the run's status is still **Finished**.

    The same sentence is at the end of the run's log (**Run config and logs** → **Logs**).

!!! check "In the study, the model never missed a slow recovery (sensitivity 1.0) but flagged about one in five quick recoveries as slow (specificity 0.79). What does a high-risk result mean, then?"
    That this injury looks like the slow recoveries the model was trained on, not that recovery will be slow. With
    9 slow recoveries among 51 injuries, many high-risk flags in a similar group would be quick recoveries. In a
    research setting, it is a reason to follow the person more closely, never a diagnosis.

!!! check "Your scans come from a GE scanner with 64 directions at b = 2000 s/mm². Can you trust the prediction?"
    Not without checking. FA depends on the scanner and protocol, and the model only saw Siemens data at
    b = 1000 s/mm². Your FA values may be shifted relative to the training data, which moves every prediction.

## What you did, and where to go next

You learned what Clairvoy predicts and from which measurements, prepared concussion MRI with ezBIDS and the DWI
pipeline, ran Clairvoy on the tract profiles and read its message with the limits of a small, single-population
model in mind.

- [Diffusion MRI preprocessing](/docs/tutorial/diffusion-preprocessing) and
  [Diffusion tractography](/docs/tutorial/diffusion-tractography): the steps of the DWI pipeline, one at a time.
- [ezBIDS tutorial](/docs/tutorial/ezBIDS): converting more kinds of data to BIDS.
- Questions and feedback: Nicholas L. Port (Indiana University, [nport@iu.edu](mailto:nport@iu.edu)) and Franco
  Pestilli (The University of Texas at Austin, [pestilli@utexas.edu](mailto:pestilli@utexas.edu)).

[^berto]: Bertò G, Rooks LT, Broglio SP, McAllister TA, McCrea MA, Pasquina PF, Giza C, Brooks A, Mihalik J, Guskiewicz K, Goldman J, Duma S, Rowson S, Port NL, Pestilli F. Diffusion tensor analysis of white matter tracts is prognostic of persisting post-concussion symptoms in collegiate athletes. *NeuroImage: Clinical* 43:103646 (2024). [doi:10.1016/j.nicl.2024.103646](https://doi.org/10.1016/j.nicl.2024.103646)
[^basser]: Basser PJ, Pierpaoli C. Microstructural and physiological features of tissues elucidated by quantitative-diffusion-tensor MRI. *Journal of Magnetic Resonance B* 111:209–219 (1996). [doi:10.1006/jmrb.1996.0086](https://doi.org/10.1006/jmrb.1996.0086)
[^care]: Broglio SP, McCrea M, McAllister T, et al. A national study on the effects of concussion in collegiate athletes and US military service academy members: the NCAA–DoD Concussion Assessment, Research and Education (CARE) Consortium structure and methods. *Sports Medicine* 47:1437–1451 (2017). [doi:10.1007/s40279-017-0707-1](https://doi.org/10.1007/s40279-017-0707-1)
[^yeatman]: Yeatman JD, Dougherty RF, Myall NJ, Wandell BA, Feldman HM. Tract profiles of white matter properties: automating fiber-tract quantification. *PLoS ONE* 7:e49790 (2012). [doi:10.1371/journal.pone.0049790](https://doi.org/10.1371/journal.pone.0049790)
[^ezbids]: Levitas D, Hayashi S, Vinci-Booher S, et al. ezBIDS: guided standardization of neuroimaging data interoperable with major data archives and platforms. *Scientific Data* 11:179 (2024). [doi:10.1038/s41597-024-02959-0](https://doi.org/10.1038/s41597-024-02959-0)
[^qsiprep]: Cieslak M, Cook PA, He X, et al. QSIPrep: an integrative platform for preprocessing and reconstructing diffusion MRI data. *Nature Methods* 18:775–778 (2021). [doi:10.1038/s41592-021-01185-5](https://doi.org/10.1038/s41592-021-01185-5)
[^fischl]: Fischl B. FreeSurfer. *NeuroImage* 62:774–781 (2012). [doi:10.1016/j.neuroimage.2012.01.021](https://doi.org/10.1016/j.neuroimage.2012.01.021)
[^act]: Smith RE, Tournier JD, Calamante F, Connelly A. Anatomically-constrained tractography: improved diffusion MRI streamlines tractography through effective use of anatomical information. *NeuroImage* 62:1924–1938 (2012). [doi:10.1016/j.neuroimage.2012.06.005](https://doi.org/10.1016/j.neuroimage.2012.06.005)
[^bullock]: Bullock D, Takemura H, Caiafa CF, et al. Associative white matter connecting the dorsal and ventral posterior human cortex. *Brain Structure and Function* 224:2631–2660 (2019). [doi:10.1007/s00429-019-01907-8](https://doi.org/10.1007/s00429-019-01907-8)
