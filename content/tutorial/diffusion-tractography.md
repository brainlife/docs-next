---
title: Diffusion tractography and tractometry
summary: From one person's preprocessed diffusion MRI to a whole-brain tractogram, the major white matter tracts, and measurements along each tract you can compare across people. Six Apps, with what each can and cannot tell you.
time: about 2 hours of your time, plus about 7 hours of processing (mostly tractography and tract segmentation), best spread over two sittings
level: Intermediate
captured: 2026-12-10
before:
- The Introduction to brainlife.io tutorial (copying data, staging it, running an App, the viewers)
- The AC-PC aligned T1 and the FreeSurfer output of subject test001, from the Introduction and Anatomical preprocessing tutorials
- The preprocessed diffusion data of test001 and its brain mask, from the Diffusion MRI preprocessing tutorial
goals:
- Explain what the tensor and constrained spherical deconvolution models assume, and why tractography uses the second
- Say what anatomically constrained, probabilistic tractography adds, and what a tractogram can and cannot show
- Run tractography, tract segmentation and outlier removal on one subject and judge the tracts in WMC NiiVue
- Explain what a tract profile is and why it is more informative than a whole-tract average
- Produce tract profiles and macrostructure statistics ready for group analysis
---
# Diffusion tractography and tractometry

## Background: from water diffusion to white matter tracts

White matter is made of axons packed into bundles, the **tracts**, that connect distant parts of the brain. MRI
cannot see single axons, which are a few micrometres wide, but diffusion MRI can see their effect on water: in a
bundle, water moves more easily along the axons than across them. Measuring that preference in many directions, in
every 1.5 mm voxel, is what lets us follow tracts through the brain without opening it[^hayashi].

Where this tutorial ends: one person's major tracts, each named and in its own colour, ready to be measured. These
are test001's, made with the steps below:

![test001's 61 white matter tracts in WMC NiiVue](/tutorials/tractography/tracts-all.webp)

This tutorial goes from that measurement to numbers you can compare between people, in four ideas:

- **A model of the signal in each voxel.** The **diffusion tensor**[^basser] describes diffusion in a voxel as one
  ellipsoid. It gives the familiar measures: fractional anisotropy (**FA**, 0 = no preferred direction, 1 = all along
  one), mean (**MD**), axial (**AD**) and radial (**RD**) diffusivity. But one ellipsoid has one main direction, and
  most white matter voxels contain two or more crossing bundles. **Constrained spherical deconvolution
  (CSD)**[^tournier2007] instead estimates a *fibre orientation distribution*: how much fibre points in each
  direction. It resolves crossings, so it is the model tractography follows; the tensor is kept for its measures.
- **Tractography.** Starting from seed points, an algorithm steps from voxel to voxel along the fibre orientations,
  drawing **streamlines**: lines that follow the most likely paths of axon bundles[^mrtrix]. *Deterministic*
  tracking always takes the strongest direction; *probabilistic* tracking samples among the possible directions at
  each step, so it can follow fanning and crossing bundles at the price of more false paths. **Anatomically
  constrained tractography (ACT)**[^act] uses the T1 image to tell white matter, grey matter and fluid apart, and
  only keeps streamlines that run through white matter and end in grey matter, as axons do. Combining several
  tracking settings, **ensemble tractography**[^ensemble], recovers tracts that any single setting misses.
- **Segmentation.** A whole-brain tractogram is a million unnamed streamlines. **White Matter Anatomy
  Segmentation**[^bullock] sorts them into named tracts (the arcuate, the corticospinal tract, the uncinate…) with
  anatomical rules: which FreeSurfer regions a streamline must start, end and pass in. Streamlines that stray from
  their tract's core are then removed as outliers.
- **Tractometry.** A **tract profile**[^yeatman] samples a measure such as FA at the same number of points
  ("nodes") from one end of a tract to the other, so the same point can be compared across people. Diffusion
  properties change a lot along a tract (where it crosses another bundle, near its ends), so a whole-tract average
  mixes very different tissue and can hide a local difference; a profile keeps it.

![From preprocessed diffusion MRI to tract profiles: the inputs, the six Apps and the datatypes each makes](/tutorials/tractography/pipeline.svg)

!!! note "What tractography can and cannot show"
    Streamlines are a model's best guess at where bundles run, not traced axons. Tractography reliably finds the
    major tracts, but it also produces plausible-looking bundles that don't exist: in a challenge with a synthetic
    brain whose true tracts were known, most methods found most real bundles and many false ones[^maierhein]. The
    number of streamlines in a tract depends on the tracking settings and on the tract's shape, not only on how many
    axons it has, so it is not a measure of "connection strength"[^jones]. Reading streamlines with the anatomy in
    mind, and measuring tissue along well-known tracts rather than counting streamlines, is how this tutorial uses
    them.

You run each App on one subject, test001, in your own project. Every step can be queued as soon as the previous
App has been added (brainlife.io waits for its inputs), but this tutorial asks you to look at each result first.

## Step 1: Bring the four inputs into one project {time=10 min}

!!! why
    An App can only use data in the project it runs in, and the Apps here need four inputs made in earlier tutorials:
    the preprocessed diffusion data and its brain mask, the AC-PC aligned T1 and FreeSurfer's output. All of them
    must be in the **same space**: the diffusion preprocessing aligned the diffusion data to this same T1, and
    FreeSurfer ran on it, so a streamline's position in the diffusion data points to the right place in FreeSurfer's
    regions. Copying doesn't duplicate files; your project points to the same stored data, and the provenance keeps
    the link.

1. In **My Projects**, create a project for this tutorial (for example *Tractography tutorial*), as in the
   Introduction.
2. Open **My first brainlife project** (where you ran FSL Anat and FreeSurfer), go to **2. Data**, and tick two rows of
   subject **test001**: the `anat/t1w` from **FSL Anat (T1)** tagged `acpc_aligned` (hover over **+2** to see the
   tags) and the `freesurfer` row. Select **Copy (2)** above the table.

    ![The AC-PC aligned T1 and FreeSurfer ticked, and the Copy button](/tutorials/tractography/copy-anat-select.webp)

3. In **Choose a project to copy this data to**, keep **Existing**, select your tractography project, and select
   **Submit**.

    ![Choosing the tractography project as the destination](/tutorials/tractography/copy-choose-project.webp)

4. Do the same from your diffusion preprocessing project: tick test001's `dwi` row from **mrtrix3 preprocess**
   (tags `preprocessed` and `PA`, about 1.4 GB) and the `mask` row from **FSL Brain Extraction (BET) on DWI**
   (tags `dwi` and `brain`), select **Copy (2)** and choose the same project.

    ![The preprocessed dwi ticked in the diffusion preprocessing project](/tutorials/tractography/copy-dwi-select.webp)

!!! see
    Your project's **2. Data** lists four rows for test001: `anat/t1w` (**FSL Anat (T1)**), `freesurfer`, `dwi`
    tagged `preprocessed` and `mask` tagged `dwi` and `brain`.

!!! check "Why not copy the original T1 from the Tutorial project instead of the AC-PC aligned one?"
    Because the diffusion data were aligned to the AC-PC aligned T1, and FreeSurfer ran on it. An original T1 sits in
    a different position: the tissue map made from it would not line up with the diffusion data, and tractography
    would stop and start streamlines in the wrong places.

!!! failed
    - **The `dwi` row has no `preprocessed` tag.** You copied the raw scan. The tractography App only accepts
      preprocessed diffusion data; copy the output of the preprocessing App instead.
    - **You skipped an earlier tutorial.** Its data isn't in any public project yet: do the Anatomical preprocessing
      and Diffusion MRI preprocessing tutorials first (both run on test001).

## Step 2: Model the diffusion and track the whole brain {time=15 min, plus about 3 hours of processing}

!!! why
    This App fits **constrained spherical deconvolution**[^tournier2007] (with several b-values, as here, the
    multi-tissue version[^msmt], which also separates grey matter and fluid) and follows its fibre orientations to
    track the whole brain[^mrtrix]. It makes a five-tissue image from the T1 and tracks **anatomically
    constrained**, **probabilistic** streamlines[^act] (MRtrix3's iFOD2): seeded at the boundary between grey and
    white matter, stopped and backtracked when they would end in white matter or run into fluid, and kept only if they
    are 25–220 mm long and bend less than 35° per step. Its default is 1.5 million streamlines: enough to fill small
    tracts, at the price of a long run.

1. In your project's **2. Data**, tick the four test001 rows and select **Stage to process (4)**. Choose
   **Create a new process**, name it *Tractography*, and select **Add and open editor**. (Your table has only these
   four rows at this point; the one below was taken at the end of the tutorial.)

    ![The four inputs ticked, ready to stage](/tutorials/tractography/stage-inputs.webp)

2. Select **Add App**. **Select App**: search for *Anatomically Constrained Tractography*, select
   **mrtrix3 - WMC Anatomically Constrained Tractography (ACT)**
   ([its page](https://connects.brainlife.io/apps/5e9dced9f1745d6994f692c0)), then **Continue with** it.

    ![Finding the ACT App](/tutorials/tractography/wizard-act-search.webp)

3. **Configure App Settings**: keep the defaults (**min_length** 25, **max_length** 220, **curvs** 35,
   **num_fibers** 1500000, **do_prb2** enabled). **ens_lmax** and the other options are under
   **ADVANCED SETTINGS**; leave them as they are (see the note below). Select **Next**.

    ![The tracking settings](/tutorials/tractography/wizard-act-settings.webp)

4. **Select Inputs**: **dwi** is already your preprocessed `dwi` (*Source: mrtrix3 preprocess*) and **anat** your
   AC-PC aligned T1 (*Source: FSL Anat (T1)*). Select **Next**.

    ![The two inputs, chosen](/tutorials/tractography/wizard-act-inputs.webp)

5. **Configure Outputs**: tick **Archive Output** (it covers all three outputs: the tractogram, a tensor and the
   CSD), then select **Add App**.

    ![Archive Output ticked](/tutorials/tractography/wizard-act-outputs.webp)

!!! tip "You can queue the next Apps now"
    An App's input can be an output that is still being made. Its row shows a paper-plane icon and *Source:* the App
    that will make it, as in the next steps. You can add the Apps of steps 3 to 6 right away; each waits for its
    inputs (**Waiting on dependencies**) and starts on its own. The **Process** panel lists each App with its
    status. Check each result as it arrives.

    ![Apps queued in the process, each waiting for the one before](/tutorials/tractography/process-queued.webp)

!!! note "Ensemble tractography"
    Every tracking setting has blind spots: a low curvature limit misses tracts that turn sharply, a high one makes
    more false turns. **Ensemble tractography**[^ensemble] tracks with several settings and pools the streamlines,
    which recovers tracts no single setting finds. In this App, switching **ens_lmax** on tracks at every spherical
    harmonic order up to the maximum, and several values in **curvs** (for example `5 10 20 40 90`) track at each
    curvature. The run takes as many times longer as there are settings.

!!! see
    After about three hours (test001's run took 2 h 47 min), **Finished**, and three new datasets: `track/tck` (the
    whole-brain tractogram, 1.67 GB), `csd` and `tensor`.

    test001's tractogram, drawn here as a browser can't: a random sample of 40,000 of its 1.5 million streamlines,
    showing only the parts inside a 12 mm coronal slab and a 12 mm axial slab through the middle of the brain,
    coloured by direction. Look for the red corpus callosum arching across the midline, the blue corticospinal tracts
    running down to the brain stem, and the green bundles running front to back:

    ![A random sample of test001's tractogram in a coronal and an axial slab, coloured by direction](/tutorials/tractography/tractogram.webp)

    The CSD's fibre orientations, in **Niivue** (Visualize on the `csd` row): each glyph is one voxel's fibre
    orientation distribution, drawn over the diffusion image. Where bundles cross, a glyph has two or three lobes:

    ![test001's CSD glyphs in Niivue](/tutorials/tractography/csd.webp)

!!! check "In the CSD view, some voxels show one lobe and some show two or three crossing lobes. What would the tensor give in the crossing voxels?"
    One ellipsoid, pointing along an average of the crossing directions and flatter than either bundle (lower
    FA). Tracking along it would follow a direction that no bundle takes, which is why tractography follows the CSD
    and not the tensor.

!!! failed
    - **Failed with "Incorrect count. Tractography failed."** The tracker didn't reach the requested number of
      streamlines in its time limit, usually because the T1 and the diffusion data are not aligned (the seeds fall
      outside white matter). Check that both inputs come from the same preprocessing, then retry.
    - **5ttgen fails.** The tissue segmentation of the T1 failed; if your T1 is already skull-stripped, switch
      **premask** on.
    - **The tractogram's Niivue viewer never finishes loading.** A million and a half streamlines (about 1.7 GB) are
      too many for a browser; the picture above was drawn from a sample of them. You will look at the tracts, which
      are subsets, in the next step.

## Step 3: Segment the tractogram into tracts {time=10 min, plus about 3 hours of processing}

!!! why
    A tractogram doesn't say which streamline belongs to which tract. **White Matter Anatomy Segmentation**[^bullock]
    applies anatomical rules to each streamline, using the FreeSurfer regions (the Destrieux atlas) its ends and its
    path fall in: for example, an arcuate streamline must run between the temporal and the frontal lobes, arching
    around the Sylvian fissure. Rules written by anatomists make the result reproducible across people and labs, and
    each tract keeps its standard name (`leftArc`, `rightCST`, `forcepsMajor`…).

1. In the process editor, select **Add App**, search for *White Matter Anatomy Segmentation*
   ([its page](https://connects.brainlife.io/apps/5cc73ef44ed9df00317f6288)), select it and **Continue with** it.
   It has no settings to change; select **Next**.

    ![Finding White Matter Anatomy Segmentation](/tutorials/tractography/wizard-wma-search.webp)

2. **Select Inputs**: **freesurfer** is your FreeSurfer output and **tracks** the tractogram from step 2 (here still
   being made, hence the paper-plane icon).

    ![FreeSurfer and the tractogram as inputs](/tutorials/tractography/wizard-wma-inputs.webp)

3. **Configure Outputs**: tick **Archive Output**, then **Add App**.
4. When it has finished, on **2. Data** select the Visualize (eye) icon on the new `wmc` row and choose
   **WMC NiiVue**.
5. In WMC NiiVue, set **Show** to *3D only*. Drag to rotate, scroll to zoom. Under **Groups**, select **Hide all**,
   then tick a few tracts to see them alone: for example `leftArc`, `leftCST`, `leftILF`, `leftUncinate`,
   `forcepsMajor` and `forcepsMinor`.

!!! see
    61 named tracts, each in its own colour, over FreeSurfer's brain surfaces; the number next to each is how many of
    its streamlines the viewer draws (at most 1000 per tract, to stay fast). test001's tracts:

    ![test001's 61 tracts in WMC NiiVue](/tutorials/tractography/tracts-all.webp)

    With a few tracts chosen, check that each runs where the anatomy says it should: the arcuate arching from the
    temporal lobe around to the frontal lobe, the corticospinal tract descending from the motor cortex to the brain
    stem, the forceps crossing the midline at the back (major) and front (minor) of the corpus callosum:

    ![Six of test001's tracts chosen in the Groups panel](/tutorials/tractography/tracts-some.webp)

!!! check "One of your tracts has only a handful of streamlines and the same tract on the other side has hundreds. Does that mean the person has a weak connection on that side?"
    Not by itself. Streamline counts depend on the tract's shape, crossing fibres and the tracking settings, not
    only on its axons[^jones]. A tract with very few streamlines is more likely a tracking failure, and its
    measurements will be noisy; note it and treat its profile with caution.

!!! failed
    - **The App fails right away.** The two inputs must be in the same space: the FreeSurfer output must come from
      the same AC-PC aligned T1 the diffusion data were aligned to (step 1).
    - **WMC NiiVue shows an error.** Close it and open it again; the first opening stages the data and can time out.

## Step 4: Remove outlier streamlines {time=5 min, plus about 20 minutes of processing}

!!! why
    Rules let through some streamlines that pass the right regions by an odd path: a loop, a detour through another
    bundle, a streamline much longer than the rest. They are few, but they pull measurements taken along the tract
    towards tissue that isn't the tract. **Remove Tract Outliers** computes each tract's core and drops streamlines
    more than 4 standard deviations from it, or 4 standard deviations from the mean length, repeating up to 5 times,
    as in AFQ[^yeatman].

1. **Add App**: search for *Remove Tract Outliers* ([its page](https://connects.brainlife.io/apps/5cc9eca04b5e4502275edba6)).
2. Keep the settings (**centroidSD** 4, **lengthSD** 4, **maxIter** 5) and select **Next**.

    ![Remove Tract Outliers' settings](/tutorials/tractography/wizard-outliers-settings.webp)

3. **Select Inputs**: **classification** is the `wmc` from step 3, **wbfg** the tractogram from step 2.
4. Tick **Archive Output**, then **Add App**.
5. When it has finished, open the new `wmc` (tagged `cleaned`) in **WMC NiiVue**. Under **Compare related
   datasets**, select **Add dataset** and add the `wmc` from step 3 to see both side by side.

!!! see
    A second `wmc` tagged `cleaned`. Each tract keeps its shape with fewer stray streamlines. For test001's left
    arcuate, 793 of 8,039 streamlines were removed. Drawn here from every streamline of the tract (the viewer shows a
    sample of 1000), seen from the left with the front on the left: the removed ones (orange) are mostly the longest,
    running past the tract's ends into the temporal and frontal lobes, plus a few loops; the kept ones form the
    tract's core:

    ![test001's left arcuate: the streamlines Remove Tract Outliers removed and the ones it kept](/tutorials/tractography/arcuate-before-after.webp)

!!! check "Why use standard deviations from the tract's own core, rather than a fixed distance in millimetres?"
    Tracts differ in width: a few millimetres away is far for the thin uncinate and normal for the broad
    corticospinal tract. Measuring from each tract's own spread applies the same standard to each.

## Step 5: Fit the tensor and measure tract profiles {time=15 min, plus about 20 minutes of processing}

!!! why
    A tract profile[^yeatman] resamples each tract into a fixed number of nodes from one end to the other and, at
    each node, averages FA, MD, RD and AD across the tract's streamlines, weighting those near the core more. The
    same node then means the same place in every person's tract, so profiles can be compared point by point. This
    matters because diffusion measures change along a tract (FA drops where another bundle crosses, and near the
    cortex): averaging the whole tract would mix those parts, and a difference confined to one segment, the kind a
    local injury or a developmental change produces, could disappear in the average.

    The measures come from the **diffusion tensor**[^basser], fitted here by **FSL DTIFIT**[^fsl] on the b = 1000
    shell only. The tensor assumes that the signal falls off with b-value as in free (Gaussian) diffusion, which holds
    up to about b = 1000 s/mm²; at higher b-values, like this dataset's shells near b = 1750 and 2500, it doesn't, and
    mixing them changes FA and MD. Fitting on b ≤ 1000 also keeps the numbers comparable with most published
    tensor studies, which acquired a single shell near b = 1000[^jones]. (The ACT App of step 2 also outputs a tensor,
    fitted on all shells with a kurtosis term; this tutorial doesn't use it.)

1. **Add App**: search for *FSL DTIFIT* ([its page](https://connects.brainlife.io/apps/5e7f90e9dd840e81aae91906)),
   select it and **Continue with** it.

    ![Finding FSL DTIFIT](/tutorials/tractography/wizard-dtifit-search.webp)

2. **Configure App Settings**: keep **shell** at *1000* and the other options off. Select **Next**.

    ![FSL DTIFIT's settings, with the b = 1000 shell](/tutorials/tractography/wizard-dtifit-settings.webp)

3. **Select Inputs**: **dwi** is your preprocessed `dwi`, **mask** the brain mask (*Source: FSL Brain Extraction
   (BET) on DWI*). Select **Next**, tick **Archive Output** and select **Add App**.

    ![The diffusion data and its brain mask as inputs](/tutorials/tractography/wizard-dtifit-inputs.webp)

4. **Add App**: search for *Tract Analysis Profiles* ([its page](https://connects.brainlife.io/apps/5ed02b780a8ed88a57482c92)).
5. **Configure App Settings**: set **numnodes** to *100* (the default is 200), the number most published
   tract-profile studies use. Leave **fiberbased**, under **ADVANCED SETTINGS**, off: it would weight all
   streamlines equally.

    ![numnodes set to 100](/tutorials/tractography/wizard-profiles-settings.webp)

6. **Select Inputs**: for **tensor** the one tagged `fsl` (*Source: FSL DTIFIT*), **tck** the tractogram, and for
   **afq** the `wmc` tagged `cleaned` (*Source: Remove Tract Outliers*). Two datasets fit each of these inputs: open
   the list and choose the right one. The optional NODDI, myelin and quantitative MRI inputs stay empty.

    ![DTIFIT's tensor and the cleaned classification chosen](/tutorials/tractography/wizard-profiles-inputs.webp)

7. Tick **Archive Output** for both outputs, then **Add App**.
8. When it has finished, open the new `images` row (tagged `tract_profiles`) with **Image Tile**.

!!! see
    From DTIFIT, a `tensor` tagged `fsl`. Its FA map (no viewer in the browser reads the `tensor` datatype yet;
    this image was drawn from the dataset's `fa.nii.gz`): bright, high-anisotropy white matter in the corpus callosum
    and the long tracts, dark grey matter and fluid:

    ![test001's FA in a coronal and an axial slice](/tutorials/tractography/fa.webp)

    From Tract Analysis Profiles, a `tractmeasures` dataset tagged `profiles` (a table: one row per tract and node,
    one column per measure) and an `images` dataset with one plot per tract and measure. In test001's forceps, FA is
    highest in the middle, where the callosal fibres run parallel, and falls towards the ends, where they fan into
    the cortex. (The plots' axis labels swap the units of FA and MD; FA has none.)

    ![test001's tract profiles of AD, FA, MD and RD in Image Tile](/tutorials/tractography/profiles.webp)

    What a single average would hide, from the same table: the left arcuate's FA profile against its whole-tract
    mean. FA ranges from 0.24 at the ends to 0.60 at node 78, all summarised as 0.50:

    ![The left arcuate's FA profile, with its whole-tract mean](/tutorials/tractography/profile-leftarc-fa.webp)

!!! note "A viewer for profiles"
    A NiiVue viewer that colours each tract by FA and plots its profile next to it is being added to the **Visualize**
    menu of the `wmc` datatype. Until it appears there, use **Image Tile** and the table.

!!! check "Two groups have the same mean FA in the left arcuate, but their profiles differ between nodes 30 and 50. What does each summary tell you?"
    The mean says the tract as a whole is similar. The profiles say one segment differs, and point to where to look:
    for example where the arcuate crosses another bundle, or where an injury is. The mean hid it because higher and
    lower nodes elsewhere balanced it out.

!!! failed
    - **Failed with "Error in main (line 182)"**, and *Size inputs must be scalar* in the log. The App wizard
      currently sends a number you type as text, and this App can't read **numnodes** as text. A fix is pending.
      Until it is live, add the App again and leave **numnodes** at its default (200): the profiles then have 200
      nodes instead of 100, which works the same way.
    - **FSL DTIFIT can't be selected.** The brain mask isn't in the process: stage it from **2. Data** with
      **Stage to process**, choosing **Add to an existing process** and your *Tractography* process.
    - **Failed.** Read the last lines of the log in **Run config and logs**. A tract with very few streamlines
      (see the counts in step 3) is a common cause; retry once, and if it fails again ask on the
      [brainlife.io Slack](https://brainlife.slack.com) with the run's link.
    - **A profile is flat or full of gaps.** The tract has too few streamlines to average; treat it as missing.

## Step 6: Measure the tracts' size and shape {time=5 min, plus about 35 minutes of processing}

!!! why
    Besides the tissue along a tract, its macrostructure (how many streamlines it has, how long they are, how much
    volume they cover) is a check on the tractography: a tract much shorter or smaller than its partner on the other
    side, or than other people's, flags a tracking or segmentation problem before you trust its profile. These
    numbers depend on the tracking settings, so compare them only between data processed the same way[^jones].

1. **Add App**: search for *Tractography quality check* ([its page](https://connects.brainlife.io/apps/5cc9c6b44b5e4502275edb4b)).
2. **Select Inputs**: **wbfg** the tractogram, **classification** the `wmc` tagged `cleaned` (choose it in the
   list, as in step 5).

    ![The tractogram and the cleaned classification as inputs](/tutorials/tractography/wizard-qc-inputs.webp)

3. Tick **Archive Output**, then **Add App**.
4. When it has finished, open the `tractmeasures` row tagged `macro` with **File Viewer** and select
   `tractmeasures.csv`.

!!! see
    A table with one row for the whole brain (`wbfg`) and one per tract: **StreamlineCount**, **volume**,
    **averageStreamlineLength** and its standard deviation, and more. test001's:

    ![test001's macrostructure table in File Viewer](/tutorials/tractography/macro.webp)

!!! check "test001's left arcuate has 7,246 streamlines and the right 5,336. Is the left arcuate a third larger?"
    Not necessarily. A larger left arcuate is common in right-handed people, but streamline counts are not axon
    counts[^jones]: they also depend on how easily each side is tracked. Compare the volumes (75,963 and 72,208
    here: much closer), and compare people only when their data were tracked the same way.

## What you did, and where to go next

From one person's preprocessed diffusion MRI you made a whole-brain tractogram and the tensor and CSD models,
named the major tracts, cleaned them, and measured FA, MD, RD and AD along each, with a table of their sizes. Run the
same Apps on every subject (a [pipeline automation](/docs/tutorial/anat-t1-pipeline-tutorial) does it for you) and
the profiles are ready for group statistics.

![test001's data at the end of the tutorial](/tutorials/tractography/data-final.webp)

(This project also keeps a second, earlier pair of tract-profile datasets from a first run, which used the ACT
App's tensor.)

- [Group analysis](/docs/user/groupanalysis): load the `tractmeasures` tables of many subjects into a Jupyter
  notebook (**4. Analysis**) and compare profiles node by node.
- [Clairvoy](/docs/tutorial/using-clairvoy): a model that reads FA profiles like these to predict slow recovery
  after a concussion.
- [Structural network neuroscience](/docs/tutorial/networkneuroscience-structural): the whole-brain tractogram as a
  map of connections between cortical regions.

[^hayashi]: Hayashi S, Caron BA, Heinsfeld AS, et al. brainlife.io: a decentralized and open-source cloud platform to support neuroscience research. *Nature Methods* 21:809–813 (2024). [doi:10.1038/s41592-024-02237-2](https://doi.org/10.1038/s41592-024-02237-2)
[^basser]: Basser PJ, Mattiello J, LeBihan D. MR diffusion tensor spectroscopy and imaging. *Biophysical Journal* 66:259–267 (1994). [doi:10.1016/S0006-3495(94)80775-1](https://doi.org/10.1016/S0006-3495(94)80775-1)
[^tournier2007]: Tournier J-D, Calamante F, Connelly A. Robust determination of the fibre orientation distribution in diffusion MRI: non-negativity constrained super-resolved spherical deconvolution. *NeuroImage* 35:1459–1472 (2007). [doi:10.1016/j.neuroimage.2007.02.016](https://doi.org/10.1016/j.neuroimage.2007.02.016)
[^msmt]: Jeurissen B, Tournier J-D, Dhollander T, Connelly A, Sijbers J. Multi-tissue constrained spherical deconvolution for improved analysis of multi-shell diffusion MRI data. *NeuroImage* 103:411–426 (2014). [doi:10.1016/j.neuroimage.2014.07.061](https://doi.org/10.1016/j.neuroimage.2014.07.061)
[^mrtrix]: Tournier J-D, Smith R, Raffelt D, et al. MRtrix3: a fast, flexible and open software framework for medical image processing and visualisation. *NeuroImage* 202:116137 (2019). [doi:10.1016/j.neuroimage.2019.116137](https://doi.org/10.1016/j.neuroimage.2019.116137)
[^act]: Smith RE, Tournier J-D, Calamante F, Connelly A. Anatomically-constrained tractography: improved diffusion MRI streamlines tractography through effective use of anatomical information. *NeuroImage* 62:1924–1938 (2012). [doi:10.1016/j.neuroimage.2012.06.005](https://doi.org/10.1016/j.neuroimage.2012.06.005)
[^ensemble]: Takemura H, Caiafa CF, Wandell BA, Pestilli F. Ensemble tractography. *PLoS Computational Biology* 12:e1004692 (2016). [doi:10.1371/journal.pcbi.1004692](https://doi.org/10.1371/journal.pcbi.1004692)
[^maierhein]: Maier-Hein KH, Neher PF, Houde J-C, et al. The challenge of mapping the human connectome based on diffusion tractography. *Nature Communications* 8:1349 (2017). [doi:10.1038/s41467-017-01285-x](https://doi.org/10.1038/s41467-017-01285-x)
[^jones]: Jones DK, Knösche TR, Turner R. White matter integrity, fiber count, and other fallacies: the do's and don'ts of diffusion MRI. *NeuroImage* 73:239–254 (2013). [doi:10.1016/j.neuroimage.2012.06.081](https://doi.org/10.1016/j.neuroimage.2012.06.081)
[^bullock]: Bullock D, Takemura H, Caiafa CF, et al. Associative white matter connecting the dorsal and ventral posterior human cortex. *Brain Structure and Function* 224:2631–2660 (2019). [doi:10.1007/s00429-019-01907-8](https://doi.org/10.1007/s00429-019-01907-8)
[^yeatman]: Yeatman JD, Dougherty RF, Myall NJ, Wandell BA, Feldman HM. Tract profiles of white matter properties: automating fiber-tract quantification. *PLoS ONE* 7:e49790 (2012). [doi:10.1371/journal.pone.0049790](https://doi.org/10.1371/journal.pone.0049790)
[^fsl]: Jenkinson M, Beckmann CF, Behrens TEJ, Woolrich MW, Smith SM. FSL. *NeuroImage* 62:782–790 (2012). [doi:10.1016/j.neuroimage.2011.09.015](https://doi.org/10.1016/j.neuroimage.2011.09.015)
