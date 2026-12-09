---
title: Functional Network Neuroscience
summary: Turn one subject's preprocessed resting-state fMRI into a functional connectome, then threshold it and measure it as a network.
time: about 2 hours (about 1 hour of it waiting for Apps)
level: Advanced
captured: 2026-12-09
before:
- The Introduction to brainlife.io (projects, copying data, running an App)
- The fMRI preprocessing tutorial: test002's resting-state scan preprocessed by fMRIPrep in the subject's own space (T1w), and the FreeSurfer output it used
- Best after Structural Network Neuroscience, which explains the graph Apps in more detail
goals:
- Explain what functional connectivity measures, and how it differs from structural connectivity
- Extract one denoised time series per brain region from preprocessed fMRI, and say why the denoising matters
- Build a correlation matrix, threshold it, and compute modules and graph measures on brainlife.io
- Recognise the main pitfalls: head motion, global signal, thresholds and indirect correlations
---
# Functional Network Neuroscience

## Background: networks from correlated activity

Even at rest, the brain's activity rises and falls slowly, and the BOLD signal of regions that work together rises
and falls together. In 1995 Biswal and colleagues showed that the left and right motor cortex fluctuate in step while
a person lies still in the scanner[^biswal1995]. **Functional connectivity** is the name for such statistical
dependence between the signals of distant regions[^friston2011]; most often it is measured as the **Pearson
correlation** between two regions' time series over a resting-state scan.

Computed for every pair of regions, these correlations fill a **functional connectivity matrix**, and as in the
structural tutorial, the matrix can be read as a network: regions are nodes, correlations are weighted edges. Its
modules are the brain's large-scale **resting-state networks**: visual, somatomotor, dorsal and ventral attention,
frontoparietal control, default mode and others, found in nearly everyone[^yeo2011][^power2011].

![From preprocessed resting-state fMRI to a measured network: the Apps and the datatypes they pass on](/tutorials/network-functional/flow.svg)

By the end you will have test002's correlation matrix, 374 regions by 374, its modules, and a drawing of the
network made by Network Visualization (the drawing below is an example from a public project):

![The end result: test002's resting-state correlation matrix in the HCP-MMP atlas](/tutorials/network-functional/matrix.webp)

![The end result: the network drawn by Network Visualization, coloured by module, with its matrix (example from subject 01 of the public project "Networks: Depression vs healthy participants" (OpenNeuro ds002748, 100 volumes, FreeSurfer regions))](/tutorials/network-functional/network-drawing.webp)

A functional connection is not a structural one. Two regions can be strongly correlated with no direct white matter
pathway between them, because they share a third partner or a common input. Structure constrains function, and the
two networks are related but far from identical[^honey2009]. Three properties of functional networks shape every step
of this tutorial:

- **The signal is mostly noise to remove.** Head motion, breathing and the heartbeat change the BOLD signal in many
  regions at once and create correlations that have nothing to do with neural activity. Small head movements alone
  can make nearby regions look more connected and distant ones less[^power2012]. The time series must be cleaned
  (**denoised**) before correlating[^ciric2017].
- **The matrix is full.** Every pair of regions has some correlation, positive or negative. A network for graph
  measures needs a decision about which edges to keep (a **threshold**), and that decision changes the
  measures[^vandenheuvel2017].
- **Correlations are transitive.** If A correlates with B and B with C, A and C correlate too. This inflates
  clustering in correlation networks compared with structural ones[^zalesky2012].

This tutorial follows one subject, **test002**, from the Midnight Scan Club dataset (OpenNeuro ds000224), whose
participants were scanned at rest for 30 minutes at a time[^gordon2017]. Long scans make individual networks much
more reliable. It is a different person from the structural tutorial's test001 (test001 has no fMRI; test002 has no
diffusion data), so the two connectomes cannot be compared region by region; the [last step](#step-7-draw-the-network-and-compare)
compares their overall shape.

## Step 1: Bring the preprocessed fMRI together {time=10 min}

!!! why
    The time-series App needs four things from the same subject, in the same space: the preprocessed BOLD series,
    a brain mask for it, the confounds file that fMRIPrep wrote (motion and other nuisance signals, one column per
    signal), and a parcellation. The first three come from your fMRIPrep run. The parcellation will be made in Step 2
    from the FreeSurfer output that fMRIPrep used, so that it sits in the same T1 space as the BOLD series.

1. Make a new project for this tutorial (**My Projects** → **+ Project**), or reuse the one from the structural
   tutorial.
2. Open your fMRI preprocessing project, go to **2. Data**, and under **test002** tick the four rows below, then
   select **Copy (4)**, choose your network project and select **Submit**:
    - **func/task** with annotation *space-T1w*, source **fMRIPrep - Volume Output** (the preprocessed BOLD);
    - **mask** with tag *brain* and **+2** more (hover: *bold*, *func*), source **fMRIPrep - Volume Output**: the
      BOLD mask. The other mask, tagged *anat* *brain*, is the T1's;
    - **regressors**, source **fMRIPrep - Volume Output**;
    - **freesurfer**, source **Freesurfer 7.3.2**.

    ![The four datasets ticked in the fMRI preprocessing project](/tutorials/network-functional/copy-select.webp)

!!! video "Copying fMRIPrep's outputs into the network project (the FreeSurfer output had been copied the same way already, so three rows here)"
    src: /tutorials/network-functional/copy-clip.mp4
    poster: /tutorials/network-functional/copy-clip.webp

!!! see
    The rows for test002 in your network project's **2. Data**: **freesurfer**, **func/task**, **mask** and
    **regressors** (the screen below was taken later, with the outputs of Steps 2 and 3 among them).

    ![The inputs in the network project](/tutorials/network-functional/data-inputs.webp)

!!! failed
    - **Two func/task rows.** fMRIPrep's output is annotated *preprocessed*; the other is the raw scan. Copy the
      preprocessed one only.
    - **fMRIPrep ran with space MNI152…** Then the BOLD is in template space, and a parcellation made from the
      subject's FreeSurfer won't line up. Run fMRIPrep again with **space** *T1w*, or use a parcellation in the same
      template space.

## Step 2: Parcellate the cortex {time=5 min, then about 10 min waiting}

!!! why
    The nodes are brain regions, defined here as in the structural tutorial: the 360 cortical regions of the HCP
    multi-modal parcellation[^glasser2016] plus 14 subcortical regions from FreeSurfer, 374 in all. The
    **Multi-Atlas Transfer Tool** maps the atlas from a template brain onto this subject's own cortical surface,
    so each region follows test002's folds. Regions should be functionally uniform: if one region straddles two
    systems, its average time series mixes them and its correlations blur.

1. On **2. Data**, tick the **freesurfer** row and select **Stage to process (1)**. Choose **Create a new process**,
   name it *Functional network* and select **Add and open editor**.

    ![Staging test002's FreeSurfer output into a new process](/tutorials/network-functional/stage-fs.webp)

2. In the editor, select **Add App** and search for *Multi-Atlas*. Select the **Multi-Atlas Transfer Tool** card
   (version 0.0.10), then **Continue with Multi-Atlas Transfer Tool**.

    ![The Multi-Atlas Transfer Tool in the App search](/tutorials/network-functional/matt-search.webp)

3. **Configure App Settings**: open the **atlas** list and choose *hcp-mmp-b*. Select **Next**.

    ![atlas set to hcp-mmp-b](/tutorials/network-functional/matt-settings.webp)

4. **Select Inputs**: **fsin** is already test002's freesurfer (the only one in the process). Select **Next**.

    ![The FreeSurfer input, already chosen](/tutorials/network-functional/matt-inputs.webp)

5. **Configure Outputs**: tick **Archive Output** and select **Add App**.

    ![Archive Output ticked](/tutorials/network-functional/matt-outputs.webp)

!!! video "Adding the Multi-Atlas Transfer Tool and starting the run"
    src: /tutorials/network-functional/matt-launch-clip.mp4
    poster: /tutorials/network-functional/matt-launch-clip.webp

!!! see
    The App on the canvas, linked to the FreeSurfer input and to the four outputs it will make; in the **Process**
    panel it is **Requested**, then **Running**.

    ![MaTT requested in the Functional network process](/tutorials/network-functional/matt-requested.webp)

    About 10 minutes later, new rows in **2. Data** annotated *hcp-mmp-b*: a **parcellation/volume** (the one you
    need), a **mask** and the parcellation on the cortical surface. Rows still being stored show a turning icon
    instead of a size for a minute or two.

    ![MaTT's outputs for test002, the parcellation/volume highlighted](/tutorials/network-functional/data-parc.webp)

    The parcellation itself, drawn from its file: 374 regions, one colour each, following test002's own folds.

    ![test002's HCP-MMP parcellation (axial slices, front at the top, left on the left)](/tutorials/network-functional/parcellation.webp)

!!! failed
    - **MaTT failed.** It needs a complete FreeSurfer run (`recon-all` with surfaces). Read the end of its log; a
      FreeSurfer output from version 5 is not accepted by fMRIPrep either.

## Step 3: Extract one time series per region {time=10 min, then about 10 min waiting}

!!! why
    **fMRI Timeseries Extraction** does three things[^ciric2017]:

    - **Nuisance regression.** It removes from every voxel's signal what can be predicted from the confounds. The
      default strategy, *36P*, uses 36 regressors: the 6 head-motion parameters, the mean white matter, CSF and
      global signals, their temporal derivatives, and the squares of all of these[^satterthwaite2013]. It is one of
      the strategies that best removes motion artefacts from connectivity in benchmarks. The global signal part is
      debated: it removes widespread noise, and some neural signal with it, and it shifts correlations towards
      negative values[^murphy2017].
    - **Band-pass filtering**, keeping 0.008–0.08 Hz, where resting-state fluctuations are strongest.
    - **Averaging** the cleaned voxels of each region into one time series.

1. Put the three fMRIPrep datasets into the process: on **2. Data**, tick the **func/task**, **mask** and
   **regressors** rows, select **Stage to process (3)**, choose **Add to an existing process**, pick
   *Functional network* and select **Add and open editor**.

    ![Staging fMRIPrep's outputs into the existing process](/tutorials/network-functional/stage-existing.webp)

2. **Add App** → search *Timeseries* → **fMRI Timeseries Extraction** (version 0.1.6) → **Continue with fMRI
   Timeseries Extraction**.
3. **Configure App Settings**: keep the defaults: **strategy** *36P - Satterthwaite 36 parameter strategy*,
   **smoothfwhm** 0 (no smoothing), **tr** empty (read from the dataset: 2.2 s), **lowpass** 0.08, **highpass** 0.008.
   Select **Next**.

    ![fMRI Timeseries Extraction's settings](/tutorials/network-functional/ts-settings.webp)

4. **Select Inputs**: with one dataset of each kind in the process, all four are chosen for you: **fmri** the
   func/task (*preprocessed*, *space-T1w*), **parc** the parcellation from MaTT, **confounds** the regressors and
   **mask** the BOLD mask (*func*). Check each **Source**, then select **Next**.

    ![The first two inputs](/tutorials/network-functional/ts-inputs.webp)

    ![The confounds and the mask](/tutorials/network-functional/ts-inputs-2.webp)

5. **Configure Outputs**: tick **Archive Output** and select **Add App**.

!!! video "Adding fMRI Timeseries Extraction and starting the run"
    src: /tutorials/network-functional/ts-launch-clip.mp4
    poster: /tutorials/network-functional/ts-launch-clip.webp

!!! see
    A **timeseries** dataset (and the cleaned func/task image), a few minutes later. Its `timeseries.tsv.gz` has one
    column per region (374) and one row per volume (818, one every 2.2 s: 30 minutes). Four of test002's regions,
    drawn from it:

    ![Denoised time series of four of test002's regions](/tutorials/network-functional/timeseries.webp)

    Slow fluctuations, a few cycles per minute, as the 0.008–0.08 Hz filter leaves. Left and right V1 rise and fall
    together (r = 0.87 over the 30 minutes); the motor and default-mode regions follow their own course (r between
    −0.27 and −0.01 with V1). That shared rhythm between the two V1s is functional connectivity.

!!! check "Why can't you simply correlate the raw BOLD signals of two regions?"
    Because much of what they share is not neural: head motion, breathing and the heartbeat change the signal in
    many regions at once and make them correlate. Without denoising, a subject who moved more would look "more
    connected" between nearby regions.

!!! failed
    - **Failed: the parcellation and the BOLD don't overlap.** Check that fMRIPrep ran with **space** *T1w* and that
      the parcellation was made from the FreeSurfer output fMRIPrep used.
    - **Failed early, about the TR.** The App reads the repetition time from the BOLD dataset; if it can't, set **tr**
      (2.2 s for this scan) and run it again.

## Step 4: Correlate the regions {time=5 min, then a few minutes waiting}

!!! why
    **Time series to network** computes the Pearson correlation between every pair of regions' time series: 374 × 373
    / 2 = 69,751 correlations, from −1 to 1. The result is a full, signed, weighted network. Other measures are
    offered (partial correlation, precision, covariance); partial correlation removes the part of a correlation
    explained by all other regions, closer to direct connections, but it needs far more time points to estimate
    well.

1. **Add App** → search *Time series to network* → **Time series to network 0.2.1** (the card without a version
   number is the older 0.2). Keep **method** *Correlation - Use Pearson correlation*; select **Next**.

    ![Time series to network: method Correlation](/tutorials/network-functional/ts2net-settings.webp)

2. **Select Inputs**: **timeseries** is the output of Step 3, chosen already, even if that run hasn't finished: the
   editor lets you add the next App now, and it starts when its input is ready. Select **Next**, tick
   **Archive Output** and select **Add App**.

    ![Its input, the time series from Step 3](/tutorials/network-functional/ts2net-inputs.webp)

!!! see
    A **network** dataset (about 1 MB) a few minutes later. Its matrix, drawn from its `network.json.gz`, ordered as
    the parcellation (left cortex, right cortex, subcortex):

    ![test002's correlation matrix](/tutorials/network-functional/matrix.webp)

    - Positive and negative correlations are equally common (50 % each; mean r = 0.02), because global signal
      regression centres the correlations near zero.
    - The thin red diagonal lines in the left–right squares are matching regions of the two hemispheres: mean
      r = 0.46 between a region and its mirror image, against 0.01 for other left–right pairs.
    - Red blocks along the diagonal are groups of regions that work together: the systems that the modules will
      find in Step 6.
    - Unlike the structural matrix, no cell is empty.

!!! check "Region A and region C correlate at r = 0.5, but have no white matter pathway between them. How?"
    Through others: both may be connected to region B, or receive a common input (for example from the thalamus).
    Functional connectivity is statistical; it does not say that a direct connection exists.

## Step 5: Keep the strongest connections {time=5 min, then a few minutes waiting}

!!! why
    Most graph measures are defined for networks with non-negative weights and are dominated by weak edges in a full
    matrix. **Network Preprocess** keeps a chosen part of the edges. Here it keeps the **positive** correlations and,
    of those, the strongest 10 % (a *proportional* threshold): every subject's network then has the same number of
    edges, so differences in measures aren't just differences in how many edges were kept. The price: in a subject
    with weaker connectivity overall, weaker and noisier edges get in[^vandenheuvel2017]. Studies check that results
    hold over a range of thresholds.

1. **Add App** → **Network Preprocess 0.2.1**. Set **transform** to *Positive - Uses only positive weights* (the
   default is *Absolute Values*), tick **retain-weights** (it shows *Enabled*: the correlations stay as weights
   rather than becoming 1s), and type *0.1* in **percentile** (keep the top 10 %). Leave **threshold** empty and the
   **ADVANCED SETTINGS** as they are. Select **Next**.

    ![Network Preprocess: Positive, retain-weights, percentile 0.1](/tutorials/network-functional/preprocess-settings.webp)

2. **Select Inputs**: the **network** from Step 4 is chosen. Select **Next**, tick **Archive Output** and select
   **Add App**.

!!! see
    A **network** dataset annotated **network-preprocess**, its matrix now mostly empty: 3,456 edges of 69,751
    (half of them were positive, and 10 % of those are kept), every one with r ≥ 0.37. The blocks and the
    left–right lines survive; the weak, noisy correlations are gone.

    ![test002's matrix after Network Preprocess](/tutorials/network-functional/matrix-thresholded.webp)

!!! check "Why not threshold at a fixed r, say 0.3, for every subject?"
    You can (the **threshold** setting), and it keeps every edge with the same meaning. But subjects with generally
    higher correlations, often from more head motion, then get denser networks, and many graph measures change with
    density alone. A proportional threshold fixes density instead. Neither choice is neutral.

## Step 6: Find modules and measure the network {time=10 min, then about 15 min waiting}

!!! why
    The same two Apps as in the structural tutorial. **Network Communities** splits the network into modules that
    maximise modularity (Louvain)[^blondel2008]; in a functional network these should resemble resting-state
    networks. **Network Measurements** then computes degree, strength, clustering, betweenness, the participation
    coefficient and network-wide summaries[^rubinov2010]. Regions with high participation link several systems.

1. **Add App** → **Network Communities 0.3.1**. Keep **method** *Louvain*; under **ADVANCED SETTINGS** the
   **louvain-quality-function** is *Modularity* (louvain-resolution, 1, is only used by other quality functions).
   Select **Next**.

    ![Network Communities: method Louvain](/tutorials/network-functional/communities-settings.webp)

2. **Select Inputs**: the process now holds two networks, so none is chosen for you. Open **select one dataset...**
   and pick the one whose source is **Network Preprocess 0.2.1** (tags *network-preprocess*, *time series*). Select
   **Next**, tick **Archive Output**, **Add App**.

    ![Choosing the thresholded network](/tutorials/network-functional/communities-choose.webp)

3. **Add App** → **Network Measurements 0.2.1**. Its one setting, **richClubPercentage** (80), is under
   **ADVANCED SETTINGS**; keep it. For the input pick the network whose source is **Network Communities 0.3.1**.
   Archive and **Add App**.

    ![Choosing the network with modules for Network Measurements](/tutorials/network-functional/measurements-choose.webp)

!!! see
    Two more **network** datasets, annotated **communities** and **measurements**. The measures are in the
    measurements network's `network.json.gz`, one set per region and one for the whole network. For test002:

    ![Degree, strength and clustering of test002's 374 regions](/tutorials/network-functional/measures.webp)

    - **Degree**: on average each region keeps 18 of its 373 possible edges, but a few keep around 60: the hubs,
      here regions of the posterior parietal and lateral occipital cortex (L_PGp, R_IPS1, L_IP0, R_V3CD). 11 regions
      keep none: none of their correlations is in the top 10 %.
    - **Clustering**: 0.55 on average; the neighbours of a region are usually connected to each other.
    - **Network-wide** (in the file's metadata): assortativity 0.59 (hubs link to hubs) and rich-club coefficient
      0.40.

    The modules: test002's thresholded network split by Louvain, regions ordered by module (left), and the same
    network drawn with connected regions pulled together, coloured by module (right):

    ![test002's modules](/tutorials/network-functional/modules.webp)

    Six large modules (Q = 0.64), each spanning both hemispheres, unlike the mostly one-sided structural modules.
    They match known resting-state systems: one holds V1 and the dorsal visual and parietal areas, one the
    somatomotor and auditory cortex (areas 1–4, A1), one the default-mode regions (posterior cingulate, medial
    prefrontal), one the cingulo-opercular regions with the thalamus, one frontoparietal control regions, one the
    medial temporal lobe with hippocampus and amygdala.

    *The modules here were computed with networkx's Louvain (the same method, modularity, resolution 1) from the
    thresholded network, because Network Communities could not run on brainlife's public computers when this page
    was written (see If it failed).*

!!! check "Clustering is higher in this network than in a random network with the same degrees. Does that prove the brain is locally specialised?"
    Not on its own. Correlation networks are clustered by construction, because correlations are transitive: a
    random set of time series turned into a correlation network is clustered too. Compare with null models made from
    the time series themselves, not only with random graphs[^zalesky2012].

!!! failed
    - **Modularity is missing from the measures.** Network Measurements ran on the Step 5 network instead of the one
      annotated *communities*.
    - **Network Communities stays Requested: "No resource currently available to run this task".** When this page
      was written (December 2026), Network Communities 0.3.1 and Network Visualization 0.2.1 were not enabled on any
      of brainlife.io's public computers, so their runs wait without starting; Network Measurements then waits on
      them too. Add a second Network Measurements with the Step 5 network as its input to get every measure except
      modularity and participation, and ask on the [brainlife.io Slack](https://brainlife.slack.com) for the two Apps
      to be enabled.

## Step 7: Draw the network, and compare {time=10 min}

!!! why
    The drawing shows the modules as clusters. Comparing the two kinds of connectome shows what the background says
    in words: both are modular, but the structural one is sparse, mostly within each hemisphere and between
    neighbouring regions, while the functional one is full before thresholding and organised in systems that span
    both hemispheres.

1. **Add App** → **Network Visualization 0.2.1**. Keep **color-property** and **size-property** at *degree* and
   **plot-labels** *Enabled* (typing *community* in **color-property** colours the nodes by module instead). For the
   input pick the network whose source is **Network Measurements 0.2.1**. Archive and **Add App**.

    ![Network Visualization's settings](/tutorials/network-functional/visualization-settings.webp)

    The process now holds the whole chain. In the **Process** panel each App shows its status: finished, running,
    or **Requested** and *Waiting on dependencies* until the one before it finishes.

    ![The chain in the Process panel](/tutorials/network-functional/chain-requested.webp)

2. When it finishes, open the **pdf** dataset with **Visualize** → **File Viewer** → `report.pdf`.

!!! see
    `report.pdf` holds the drawing and the matrix ordered by module:

    ![Network Visualization's report: example](/tutorials/network-functional/network-drawing.webp)

    *Example: Network Visualization on subject 01 of the public project "Networks: Depression vs healthy participants"
    (OpenNeuro ds002748, 100 volumes, FreeSurfer regions), coloured by module (this tutorial's default colours by
    degree). test002's run of Network Visualization was waiting for a computer when this page was written (see Step
    6, If it failed); its drawing, made with networkx, is in Step 6.*

    Structural and functional connectivity of one person, side by side, in the same atlas:

    ![Structural and functional matrices of the same person](/tutorials/network-functional/compare.webp)

    *From the public project *Diffusion MRI* (subject 41, the same HCP-MMP atlas), which holds both for one person.* The structural matrix is sparse and almost empty between the
    hemispheres; the functional one is full, signed, and strongly linked between matching left and right regions.
    Over the pairs that have streamlines, the two agree only moderately (r = 0.29 between log density and
    correlation in this example)[^honey2009].

!!! check "Left and right V1 are strongly correlated but have few streamlines between them. Is one of the two connectomes wrong?"
    Not necessarily. The two V1s receive matching input from the eyes at the same time, so their activity correlates
    with or without a direct connection; tractography also under-counts callosal streamlines. They measure different
    things.

## What you made, and where to go next

You copied fMRIPrep's outputs into a new project, parcellated test002's cortex, extracted denoised regional time
series, correlated them, thresholded the matrix and measured its modules and hubs, and compared it with a structural
network built with the same Apps.

- The choices to test in your own study: the parcellation, the denoising strategy (*24aCompCor* avoids global signal
  regression), the threshold. Run each on every subject with an automation (the
  [Pipeline Automation](/docs/tutorial/anat-t1-pipeline-tutorial) tutorial) and compare in **4. Analysis**.
- **Extract network statistics and connectivity matrices from network datatype** writes the measures and matrix of a
  *measurements* network as CSV tables.
- Further reading: the reviews by Bullmore and Sporns[^bullmore2009] and Fornito, Zalesky and Breakspear[^fornito2013].

[^biswal1995]: Biswal B, Yetkin FZ, Haughton VM, Hyde JS. Functional connectivity in the motor cortex of resting human brain using echo-planar MRI. *Magnetic Resonance in Medicine* 34:537–541 (1995). [doi:10.1002/mrm.1910340409](https://doi.org/10.1002/mrm.1910340409)
[^friston2011]: Friston KJ. Functional and effective connectivity: a review. *Brain Connectivity* 1:13–36 (2011). [doi:10.1089/brain.2011.0008](https://doi.org/10.1089/brain.2011.0008)
[^yeo2011]: Yeo BTT, Krienen FM, Sepulcre J, et al. The organization of the human cerebral cortex estimated by intrinsic functional connectivity. *Journal of Neurophysiology* 106:1125–1165 (2011). [doi:10.1152/jn.00338.2011](https://doi.org/10.1152/jn.00338.2011)
[^power2011]: Power JD, Cohen AL, Nelson SM, et al. Functional network organization of the human brain. *Neuron* 72:665–678 (2011). [doi:10.1016/j.neuron.2011.09.006](https://doi.org/10.1016/j.neuron.2011.09.006)
[^honey2009]: Honey CJ, Sporns O, Cammoun L, et al. Predicting human resting-state functional connectivity from structural connectivity. *PNAS* 106:2035–2040 (2009). [doi:10.1073/pnas.0811168106](https://doi.org/10.1073/pnas.0811168106)
[^power2012]: Power JD, Barnes KA, Snyder AZ, Schlaggar BL, Petersen SE. Spurious but systematic correlations in functional connectivity MRI networks arise from subject motion. *NeuroImage* 59:2142–2154 (2012). [doi:10.1016/j.neuroimage.2011.10.018](https://doi.org/10.1016/j.neuroimage.2011.10.018)
[^ciric2017]: Ciric R, Wolf DH, Power JD, et al. Benchmarking of participant-level confound regression strategies for the control of motion artifact in studies of functional connectivity. *NeuroImage* 154:174–187 (2017). [doi:10.1016/j.neuroimage.2017.03.020](https://doi.org/10.1016/j.neuroimage.2017.03.020)
[^vandenheuvel2017]: van den Heuvel MP, de Lange SC, Zalesky A, et al. Proportional thresholding in resting-state fMRI functional connectivity networks and consequences for patient-control connectome studies: issues and recommendations. *NeuroImage* 152:437–449 (2017). [doi:10.1016/j.neuroimage.2017.02.005](https://doi.org/10.1016/j.neuroimage.2017.02.005)
[^zalesky2012]: Zalesky A, Fornito A, Bullmore E. On the use of correlation as a measure of network connectivity. *NeuroImage* 60:2096–2106 (2012). [doi:10.1016/j.neuroimage.2012.02.001](https://doi.org/10.1016/j.neuroimage.2012.02.001)
[^gordon2017]: Gordon EM, Laumann TO, Gilmore AW, et al. Precision functional mapping of individual human brains. *Neuron* 95:791–807 (2017). [doi:10.1016/j.neuron.2017.07.011](https://doi.org/10.1016/j.neuron.2017.07.011)
[^glasser2016]: Glasser MF, Coalson TS, Robinson EC, et al. A multi-modal parcellation of human cerebral cortex. *Nature* 536:171–178 (2016). [doi:10.1038/nature18933](https://doi.org/10.1038/nature18933)
[^satterthwaite2013]: Satterthwaite TD, Elliott MA, Gerraty RT, et al. An improved framework for confound regression and filtering for control of motion artifact in the preprocessing of resting-state functional connectivity data. *NeuroImage* 64:240–256 (2013). [doi:10.1016/j.neuroimage.2012.08.052](https://doi.org/10.1016/j.neuroimage.2012.08.052)
[^murphy2017]: Murphy K, Fox MD. Towards a consensus regarding global signal regression for resting state functional connectivity MRI. *NeuroImage* 154:169–173 (2017). [doi:10.1016/j.neuroimage.2016.11.052](https://doi.org/10.1016/j.neuroimage.2016.11.052)
[^blondel2008]: Blondel VD, Guillaume J-L, Lambiotte R, Lefebvre E. Fast unfolding of communities in large networks. *Journal of Statistical Mechanics* P10008 (2008). [doi:10.1088/1742-5468/2008/10/P10008](https://doi.org/10.1088/1742-5468/2008/10/P10008)
[^rubinov2010]: Rubinov M, Sporns O. Complex network measures of brain connectivity: uses and interpretations. *NeuroImage* 52:1059–1069 (2010). [doi:10.1016/j.neuroimage.2009.10.003](https://doi.org/10.1016/j.neuroimage.2009.10.003)
[^bullmore2009]: Bullmore E, Sporns O. Complex brain networks: graph theoretical analysis of structural and functional systems. *Nature Reviews Neuroscience* 10:186–198 (2009). [doi:10.1038/nrn2575](https://doi.org/10.1038/nrn2575)
[^fornito2013]: Fornito A, Zalesky A, Breakspear M. Graph analysis of the human connectome: promise, progress, and pitfalls. *NeuroImage* 80:426–444 (2013). [doi:10.1016/j.neuroimage.2013.04.087](https://doi.org/10.1016/j.neuroimage.2013.04.087)
