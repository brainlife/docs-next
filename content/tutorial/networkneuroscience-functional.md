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

By the end you will have, for test002, a correlation matrix and its modules like these (examples from public
projects; this tutorial's own results replace them once its run is captured):

![The end result: a resting-state correlation matrix in the HCP-MMP atlas (example from the public project Diffusion MRI (subject 41, the same HCP-MMP atlas))](/tutorials/network-functional/matrix.webp)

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
    - **func/task** annotated *preprocessed*, source **fMRIPrep - Volume Output**;
    - **mask** annotated *bold* (*brain*, *bold*, *func*), source **fMRIPrep - Volume Output**;
    - **regressors**, source **fMRIPrep - Volume Output**;
    - **freesurfer**, source **Freesurfer 7.3.2**.

    *Screenshot coming: The four fMRIPrep and FreeSurfer datasets ticked. It is captured when this step is run for the tutorial.*

!!! note "Clip coming"
    Clip coming: Copying the four datasets into the network project. It is recorded when this step is run for the tutorial.

!!! see
    Four rows for test002 in your network project's **2. Data**: **freesurfer**, **func/task**, **mask** and
    **regressors**.

    *Screenshot coming: The four inputs in the network project. It is captured when this step is run for the tutorial.*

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

1. Tick the **freesurfer** row, select **Stage to process (1)**, create a process named *Functional network* and
   select **Add and open editor**.
2. **Add App** → search *Multi-Atlas* → **Multi-Atlas Transfer Tool**. In **Configure App Settings**, set **atlas**
   to *hcp-mmp-b*. Select **Next**, check that **fsin** is test002's freesurfer, select **Next**, tick
   **Archive Output** and select **Add App**.

    *Screenshot coming: MaTT with atlas hcp-mmp-b. It is captured when this step is run for the tutorial.*

!!! see
    About 10 minutes later, new rows in **2. Data** annotated *hcp-mmp-b*: a **parcellation/volume** (the one you
    need), a **mask** and the parcellation on the cortical surface.

    *Screenshot coming: The parcellation in the project. It is captured when this step is run for the tutorial.*

    The parcellation itself: 374 regions, one colour each. Here it is on test001, the structural tutorial's subject;
    test002's follows its own folds but looks alike.

    ![The HCP-MMP parcellation on test001 (axial slices, front at the top, left on the left)](/tutorials/network-functional/parcellation.webp)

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

1. In the editor, **Add App** → **fMRI Timeseries Extraction**. Keep the defaults (**strategy** *36P*, **lowpass**
   0.08, **highpass** 0.008, **inspace** *data*: the parcellation is resampled to the BOLD voxels).
2. **Select Inputs**: **fmri** the preprocessed func/task, **parc** the *hcp-mmp-b* parcellation from Step 2,
   **confounds** the regressors, **mask** the bold mask. The parcellation is an output of MaTT in the same process,
   so you can add this App before MaTT finishes: it starts when its inputs are ready.
3. Tick **Archive Output** and select **Add App**.

    *Screenshot coming: fMRI Timeseries Extraction's inputs. It is captured when this step is run for the tutorial.*

!!! see
    A **timeseries** dataset (and a cleaned func/task image). Its `timeseries.tsv.gz` has one column per region and one
    row per volume. Four regions drawn from it: slow fluctuations of a few cycles per minute, as the 0.008–0.08 Hz
    filter leaves.

    ![Denoised time series of four regions: example](/tutorials/network-functional/timeseries.webp)

    *Example: fMRI Timeseries Extraction (36P, the same defaults) on subject 01 of the public project "Networks: Depression vs healthy participants" (OpenNeuro ds002748, 100 volumes, FreeSurfer regions); test002's own replaces it once this tutorial's run is captured. With 30 minutes of data,
    test002's series are about seven times longer.*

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

1. **Add App** → **Time series to network** (version *0.2.1*). Keep **method** *correlation*.
2. **Select Inputs**: the **timeseries** from Step 3. Tick **Archive Output** and select **Add App**.

!!! see
    A **network** dataset. Its matrix, ordered as the parcellation (left cortex, right cortex, subcortex):

    ![A resting-state correlation matrix in the HCP-MMP atlas: example](/tutorials/network-functional/matrix.webp)

    *Example from the public project *Diffusion MRI* (subject 41, the same HCP-MMP atlas), made with the fMRI to Connectivity Matrices App; test002's own replaces it once this tutorial's run is captured.*

    - Positive and negative correlations are about equally common here, because global signal regression centres
      the correlations near zero. The strongest are between matching left and right regions (the red diagonal lines
      in the off-diagonal squares).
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

1. **Add App** → **Network Preprocess** (version *0.2.1*). Set **transform** to *positive*, **percentile** to
   *0.1* and tick **retain-weights** (keep the correlations as weights rather than 1s). Leave **threshold** empty.
2. **Select Inputs**: the **network** from Step 4. Tick **Archive Output** and select **Add App**.

    *Screenshot coming: Network Preprocess settings. It is captured when this step is run for the tutorial.*

!!! see
    A **network** dataset annotated **network-preprocess**, its matrix now mostly empty:

    ![A matrix after Network Preprocess: example](/tutorials/network-functional/matrix-thresholded.webp)

    *Example: Network Preprocess on subject 01 of the public project "Networks: Depression vs healthy participants" (OpenNeuro ds002748, 100 volumes, FreeSurfer regions), run with other settings than yours (the strongest 5 % of edges by
    absolute value, positive and negative kept as two layers, shown red and blue); test002's own replaces it once this tutorial's run is captured.*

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

1. **Add App** → **Network Communities** (version *0.3.1*), defaults (*louvain*, *modularity*, resolution 1); input:
   the *network-preprocess* network. Archive and add.
2. **Add App** → **Network Measurements** (version *0.2.1*), **richClubPercentage** 80; input: the network annotated
   *communities*. Archive and add.

!!! see
    Two more **network** datasets, annotated **communities** and **measurements**. Ordering the matrix by module shows
    the modules as blocks along the diagonal; each region also gets a degree and a participation coefficient:

    ![Modules and participation: example](/tutorials/network-functional/modules.webp)

    *Example: Network Communities (Louvain) and Network Measurements on subject 01 of the public project "Networks: Depression vs healthy participants" (OpenNeuro ds002748, 100 volumes, FreeSurfer regions); test002's own replaces it once this tutorial's run is captured. Left: |r| ordered by module,
    each module boxed. Right: degree against participation coefficient; regions with zero participation keep all
    their edges inside one module.*

!!! check "Clustering is higher in this network than in a random network with the same degrees. Does that prove the brain is locally specialised?"
    Not on its own. Correlation networks are clustered by construction, because correlations are transitive: a
    random set of time series turned into a correlation network is clustered too. Compare with null models made from
    the time series themselves, not only with random graphs[^zalesky2012].

!!! failed
    - **Modularity is missing from the measures.** Network Measurements ran on the Step 5 network instead of the one
      annotated *communities*.

## Step 7: Draw the network, and compare {time=10 min}

!!! why
    The drawing shows the modules as clusters. Comparing it with the structural network shows what this tutorial's
    background says in words: both networks are modular, but the functional one is denser, more clustered and
    organised by systems that span both hemispheres.

1. **Add App** → **Network Visualization** (version *0.2.1*), defaults; input: the *measurements* network. Archive and
   add.
2. When it finishes, open the **pdf** dataset with **Visualize** → **File Viewer** → `report.pdf`.

!!! see
    `report.pdf` holds the drawing and the matrix ordered by module:

    ![Network Visualization's report: example](/tutorials/network-functional/network-drawing.webp)

    *Example: Network Visualization on subject 01 of the public project "Networks: Depression vs healthy participants" (OpenNeuro ds002748, 100 volumes, FreeSurfer regions), coloured by module (this tutorial's default colours by degree);
    test002's own replaces it once this tutorial's run is captured.*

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
