---
title: Structural Network Neuroscience
summary: Turn one subject's whole-brain tractogram and cortical parcellation into a structural connectome, then measure it as a network: hubs, modules and how they fit together.
time: about 2 hours (about 45 minutes of it waiting for Apps)
level: Advanced
captured: 2026-12-09
before:
- The Introduction to brainlife.io (projects, copying data, running an App)
- A cortical parcellation of test001 from the Anatomical preprocessing tutorial (Multi-Atlas Transfer Tool, atlas hcp-mmp-b)
- A whole-brain tractogram of test001 from the Diffusion tractography tutorial
goals:
- Explain what a structural connectome is: which brain regions are the nodes, what the edges count, and how the weights are made
- Build one subject's connectivity matrices from a tractogram and a parcellation, and read them
- Turn a matrix into a network and compute its modules and graph measures on brainlife.io
- Say what degree, strength, clustering, modularity and participation mean for a brain region, and where they mislead
---
# Structural Network Neuroscience

## Background: the brain as a network

A **connectome** is a map of the connections of a nervous system[^sporns2005]. At the scale MRI can see, the map is
drawn between brain regions, not neurons: the cortex is divided into a few hundred regions, and two regions count as
connected when white matter pathways run between them. Written down, the map is a square table, the **connectivity
matrix**: one row and one column per region, and in cell *(i, j)* how strongly region *i* is connected to region *j*.
Read as a **graph**, each region is a **node** and each non-zero cell an **edge** with a **weight**[^bullmore2009].

The graph view is what makes the map useful. Graph theory has measures for questions neuroscientists ask: which
regions are hubs, linked to many others? Do regions form modules, tightly linked groups with few links between them?
How many steps does a signal need to cross the brain? These measures, defined for brains in a few reviews that are
still the best place to start[^rubinov2010][^fornito2013], have shown, for example, a densely interconnected "rich
club" of hub regions that holds the cortex together[^vandenheuvel2011] and a core of medial regions found in every
person's connectome[^hagmann2008].

![From a tractogram and a parcellation to a measured network: the Apps and the datatypes they pass on](/tutorials/network-structural/flow.svg)

Three choices make the network, and each changes every number you compute from it:

- **The nodes: a parcellation.** Here the cortex of each hemisphere is divided into the 180 regions of the
  HCP multi-modal parcellation (HCP-MMP 1.0), drawn by Glasser and colleagues from cortical thickness, myelin, function
  and connectivity together[^glasser2016]. The Multi-Atlas Transfer Tool maps it onto one subject's cortex from their
  FreeSurfer surfaces, and adds 14 subcortical regions from FreeSurfer's segmentation (thalamus, caudate, putamen,
  pallidum, hippocampus, amygdala and accumbens, left and right): 374 nodes in all, listed in the parcellation's
  `label.json` (left cortex 1–180, right cortex 181–360, subcortex 361–374). Coarser or finer parcellations give
  networks with different sizes, densities and hubs, so results are only comparable within one
  parcellation[^zalesky2010].
- **The edges: streamlines between regions.** Tractography draws lines along the most likely paths of axon bundles.
  Every streamline that starts in region *i* and ends in region *j* adds to the edge *(i, j)*. Anatomically constrained
  tractography (ACT), used in the Tractography tutorial, keeps only streamlines that run through white matter and end
  in grey matter, as axons do[^act].
- **The weights.** A raw streamline **count** depends on how many streamlines were seeded and on region size: a big
  region catches more streamline ends. The **density** weight divides each count by the two regions' volumes, so large
  and small regions are compared fairly[^hagmann2008]. This tutorial measures the density network.

![test001's parcellation: each colour is one node of the network. Axial slices, front at the top, left hemisphere on the left; the patches in the middle of the first slice are subcortical regions (caudate and thalamus)](/tutorials/network-structural/parcellation.webp)

By the end you will have, for test001, a connectivity matrix and a drawing of the network like these (examples from
another person in the public project *Diffusion MRI*, made with the same atlas):

![The end result: a structural connectivity matrix (log density) and the network drawn from it](/tutorials/network-structural/matrices.webp)

![The end result: the same network drawn by Network Visualization](/tutorials/network-structural/network-drawing.webp)

Streamlines are not axons. Tractography misses some true connections and invents others, especially between nearby
regions and along sharp turns[^maierhein2017], and streamline counts are only loosely related to the number of axons
or to how well a connection conducts[^yeh2021]. A structural connectome is a model, and its measures are best compared
between people or conditions processed the same way, not read as absolute facts about the brain.

This tutorial follows one subject, **test001**, the subject of the Diffusion preprocessing and Tractography tutorials.
The [Functional Network Neuroscience](/docs/tutorial/networkneuroscience-functional) tutorial builds a network the same
way from resting-state fMRI, for test002, because test001 has no fMRI scan.

## Step 1: Bring the tractogram and the parcellation together {time=10 min}

!!! why
    An App reads its inputs from one project, and both inputs must belong to the same subject and sit in the same
    space: the tractogram's streamline ends must land in the parcellation's regions. Both were made from the same
    AC-PC-aligned T1 of test001 (FSL Anat in the Introduction), so they line up. Copying doesn't duplicate files; your
    project points to the same stored data, and each copy keeps its provenance.

1. Make a new project for this tutorial (**My Projects** → **+ Project**), for example *Network neuroscience
   tutorial*.
2. Open the project that holds your test001 parcellation (in the Anatomical preprocessing tutorial, *My first brainlife
   project*), go to **2. Data** and tick the **parcellation/volume** row whose **Source** is **Multi-Atlas Transfer
   Tool** and whose annotation starts with *hcp-mmp*. Select **Copy (1)** above the table.

    ![The MaTT parcellation ticked, and the Copy button](/tutorials/network-structural/copy-parc-select.webp)

3. In **Choose a project to copy this data to**, keep **Existing**, select your new project and select **Submit**.

    ![Choosing the project for this tutorial](/tutorials/network-structural/copy-choose-project.webp)

!!! video "Copying the parcellation into the network project"
    src: /tutorials/network-structural/copy-parc-clip.mp4
    poster: /tutorials/network-structural/copy-parc-clip.webp

4. Do the same for the tractogram: in your Tractography tutorial's project, tick the **track/tck** row of test001
   (source **mrtrix3 - WMC Anatomically Constrained Tractography (ACT)**) and copy it into the same project.

    *Screenshot coming: The tractogram ticked in the Tractography tutorial's project. It is captured when this step is run for the tutorial.*

!!! see
    The parcellation you copied: 374 regions, one colour each (axial slices of test001, from its own file).

    ![test001's HCP-MMP parcellation](/tutorials/network-structural/parcellation.webp)

    Your project's **2. Data** tab with two rows for test001: **parcellation/volume** (annotation *hcp-mmp-b*) and
    **track/tck**.

    *Screenshot coming: The two inputs in the network project. It is captured when this step is run for the tutorial.*

!!! check "Why not use FreeSurfer's own parcellation (aparc, 68 regions) instead of HCP-MMP?"
    You could, and the App would run. But the network would have 68 cortical nodes instead of 360, with different hubs,
    modules and path lengths. Neither is "right": the parcellation is part of the question you ask. What matters is to
    use the same one for every subject you compare, and to say which one you used.

!!! failed
    - **No hcp-mmp parcellation in your earlier project.** Run the **Multi-Atlas Transfer Tool** on your test001
      `freesurfer` dataset with **atlas** set to *hcp-mmp-b* (about 10 minutes), as in the Anatomical preprocessing
      tutorial.
    - **Your project isn't in the Copy list.** Only projects where you are an administrator or member are listed. Type
      part of its name in **Search for projects**.

## Step 2: Build the connectome {time=10 min, then about 15 min waiting}

!!! why
    **Structural Connectome MRTrix3 (SCMRT)** runs MRtrix3's `tck2connectome`[^mrtrix]: for each streamline it finds
    the region at each end (searching up to 4 mm from the end point, since streamlines stop at the grey–white matter
    border, a little short of the cortical labels), and adds the streamline to that pair's edge. It writes four
    matrices: **count** (streamlines per pair), **density** (count divided by the two regions' volumes), **length**
    (count weighted by one over each streamline's length) and **denlen** (both corrections).

1. In **2. Data**, tick the **parcellation/volume** and **track/tck** rows and select **Stage to process (2)**.
   Create a new process named *Structural network* and select **Add and open editor**.

    *Screenshot coming: Staging the two inputs. It is captured when this step is run for the tutorial.*

2. Select **Add App**, search for *Structural Connectome*, and select **Structural Connectome MRTrix3 (SCMRT)**. Several
   versions are listed: pick the one named exactly that, without *SIFT2*, *No labels or weights* or *deprecated*.

    *Screenshot coming: The SCMRT App in the search results. It is captured when this step is run for the tutorial.*

3. **Configure App Settings**: keep the defaults (**assignment_radial_search** 4 mm). Select **Next**.

    *Screenshot coming: SCMRT's settings. It is captured when this step is run for the tutorial.*

4. **Select Inputs**: **track** is your tractogram and **parc** your parcellation. The other inputs are optional
   (tissue measures such as FA, to weight edges by microstructure); leave them empty. Select **Next**.

    *Screenshot coming: SCMRT's inputs. It is captured when this step is run for the tutorial.*

5. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

    *Screenshot coming: Archive Output ticked. It is captured when this step is run for the tutorial.*

!!! note "Clip coming"
    Clip coming: Adding SCMRT and starting the run. It is recorded when this step is run for the tutorial.

!!! see
    The run **Finished** in the **Process** panel after about 10 to 20 minutes, and new datasets in **2. Data**: four
    **conmat** rows (annotations *count*, *density*, *length*, *denlen*), a **labels** row (which streamline went to
    which pair) and a **raw** row with every matrix as a CSV file. Each conmat holds a matrix like the one in
    [Step 3](#step-3-read-the-connectivity-matrices).

    ![What a density conmat holds: example matrix](/tutorials/network-structural/matrices.webp)

    *Screenshot coming: SCMRT's outputs in the project. It is captured when this step is run for the tutorial.*

!!! failed
    - **Failed with an error about the parcellation.** The parcellation must be a volume (`parcellation/volume`) in the
      same space as the tractogram. A parcellation in MNI space, or of another subject, does not line up.
    - **Finished in seconds with empty matrices.** The tractogram and the parcellation don't overlap. Check that both
      come from test001 and from the same AC-PC-aligned T1.

## Step 3: Read the connectivity matrices {time=15 min}

!!! why
    Before measuring a network, look at it. A matrix plot shows at a glance whether the connectome is plausible: most
    streamlines should connect regions within a hemisphere, nearby regions should be more connected than distant ones,
    and the two hemispheres should look alike.

1. On **2. Data**, select the **conmat** row annotated *density* and its **Visualize** (eye) icon, then
   **File Viewer**. The matrix is `csv/correlation.csv` (the name is historical: it holds streamline densities, not
   correlations), with the region names in `label.json`.

    *Screenshot coming: The density matrix in the File Viewer. It is captured when this step is run for the tutorial.*

2. Download the CSV, or open a notebook in **4. Analysis**, and plot it as an image. A few lines of Python are enough:

    ```python
    import numpy as np, matplotlib.pyplot as plt
    m = np.loadtxt("correlation.csv", delimiter=",")
    plt.imshow(np.log10(m + 1e-6), cmap="viridis"); plt.colorbar(label="log10 density"); plt.show()
    ```

!!! see
    A density matrix drawn on a log scale (the weights span several orders of magnitude). Regions 1–180 are the left
    cortex, 181–360 the right, and the last rows and columns the subcortical regions.

    ![A structural density matrix: example from the public project Diffusion MRI (subject 41, the same HCP-MMP atlas; its matrix was made with the older Network Matrices App)](/tutorials/network-structural/matrices.webp)

    *Example from the public project *Diffusion MRI* (subject 41, the same HCP-MMP atlas; its matrix was made with the older Network Matrices App); test001's own matrix replaces it once this tutorial's run is captured.*

    - Two bright squares along the diagonal: each hemisphere is densely connected within itself.
    - The off-diagonal squares are much darker: fewer streamlines cross between hemispheres, mostly through the corpus
      callosum, and they join mainly matching regions (the faint diagonal line inside them).
    - In the example, 31 % of all possible pairs have at least one streamline: a sparse but not empty network.

!!! check "Region A has twice as many streamlines to region B as region C has to region D. Is A–B a stronger connection?"
    Not necessarily. A and B may simply be larger, or closer together (tractography finds short connections more
    easily), or have more streamlines seeded near them. Density weights correct for region size; nothing in the
    matrix corrects for tractography's own biases. Compare edges between people, not between pairs of regions.

!!! check "Why are the left–right squares so dark, when the corpus callosum has about 200 million axons?"
    Tractography loses many crossing fibres: those leaving the corpus callosum fan out and cross the large association
    and projection tracts, and the tracking algorithm stops or turns. Interhemispheric connections are known to be
    under-represented in tractography connectomes.

## Step 4: Turn the matrix into a network {time=5 min, then about 5 min waiting}

!!! why
    The graph Apps read networks in one format (`generic/network`, a JSON graph file), whatever the source: structural,
    functional, or another species. **Conmat to network** converts the matrix and keeps the region names, so the
    measures computed later stay attached to named regions.

1. In the process editor, select **Add App** and choose **Conmat to network** (the *0.2.1* version is the current
   one).
2. **Select Inputs**: **conmat** is the conmat annotated *density*. Select **Next**, tick **Archive Output** and
   select **Add App**.

    *Screenshot coming: Conmat to network, with the density matrix as its input. It is captured when this step is run for the tutorial.*

!!! see
    A new **network** dataset in **2. Data**, a few minutes later. It holds the same weights as the density matrix,
    stored as nodes (with their region names) and weighted edges:

    ![The matrix the network holds: example](/tutorials/network-structural/matrices.webp)

    *Screenshot coming: The network dataset. It is captured when this step is run for the tutorial.*

!!! failed
    - **The count matrix went in.** The input list shows all four conmats. Check the annotation before **Next**.

## Step 5: Find the modules {time=5 min, then a few minutes waiting}

!!! why
    Brain networks are **modular**: regions form groups with many connections inside and few between, such as visual,
    sensorimotor and default-mode systems. **Modularity** *Q* measures how much more within-module weight a split
    has than a random network with the same degrees[^newman2006]. **Network Communities** finds the split that makes
    *Q* largest with the Louvain algorithm[^blondel2008]. Network Measurements needs these modules to compute
    modularity and each region's participation coefficient in the next step.

1. **Add App** → **Network Communities** (version *0.3.1*). Keep **method** *louvain*, **louvain-quality-function**
   *modularity* and **louvain-resolution** *1*.
2. **Select Inputs**: the **network** from Step 4. Tick **Archive Output** and select **Add App**.

    *Screenshot coming: Network Communities' settings. It is captured when this step is run for the tutorial.*

!!! see
    A new **network** dataset with annotation **communities**: every region now carries a module number. Ordering
    the matrix by module shows the result: blocks of strong connections along the diagonal, one per module, and the
    modularity *Q* of the split (above about 0.3 is usually taken as clear modular structure).

    ![Modules found by Network Communities: example](/tutorials/network-structural/modules.webp)

    *Example: Network Communities and Network Measurements on a functional network (subject 01 of the public project
    "Networks: Depression vs healthy participants", FreeSurfer regions). Left: the matrix ordered by module, each
    module boxed. Right: each region's degree and participation coefficient. test001's structural modules replace it
    once this tutorial's run is captured.*

!!! failed
    - **The run stays Requested: "No resource currently available to run this task".** When this page was written
      (December 2026), Network Communities 0.3.1 and Network Visualization 0.2.1 were not enabled on any of
      brainlife.io's public computers, so their runs wait without starting, and Network Measurements waits on them.
      Run Network Measurements on the Step 4 network instead (every measure except modularity and participation), and
      ask on the [brainlife.io Slack](https://brainlife.slack.com) for the two Apps to be enabled.

!!! check "You run Network Communities twice and get slightly different modules. Is something wrong?"
    No. Louvain starts from a random order of nodes, and brain networks have many near-equal splits. Studies run it
    many times and keep a consensus. Large changes between runs mean the modular structure is weak.

## Step 6: Measure the network {time=10 min, then about 15 min waiting}

!!! why
    **Network Measurements** computes, for every node and for the whole network[^rubinov2010]:

    - **Degree**: how many regions a region is connected to; **strength**: the sum of its edge weights. High-degree
      regions are candidate hubs.
    - **Clustering coefficient**: how often a region's neighbours are connected to each other. High clustering means
      local, specialised processing.
    - **Betweenness**: how many shortest paths between other regions pass through it: a bridge.
    - **Participation coefficient**: how evenly a region's edges spread across modules[^guimera2005]. Connector hubs
      (high participation) link modules; provincial hubs keep their edges inside one.
    - **Network-wide**: averages of the above, assortativity, the **rich-club** coefficient and, from the modules,
      **modularity**.

1. **Add App** → **Network Measurements** (version *0.2.1*). Keep **richClubPercentage** at 80 (the rich club is
   tested among the 20 % highest-degree regions).
2. **Select Inputs**: the **network** annotated *communities*. Tick **Archive Output** and select **Add App**.

    *Screenshot coming: Network Measurements' input. It is captured when this step is run for the tutorial.*

!!! see
    A **network** dataset annotated **measurements**. Its `network.json.gz` holds every measure per region. The
    distributions of three of them over the regions:

    ![Degree, strength and clustering of each region: example](/tutorials/network-structural/measures.webp)

    *Example computed with the same definitions (binary degree and clustering, summed weights) from the matrix of
    the public project *Diffusion MRI* (subject 41, the same HCP-MMP atlas; its matrix was made with the older Network Matrices App); test001's own measures replace it once this tutorial's run is captured.* Most regions connect to 50–200
    others; a few with far higher degree and strength are the hub candidates.

!!! check "Betweenness is computed with the weights as distances. Why is that a problem for a density network?"
    In a density network a larger weight means a stronger connection, but a shortest-path algorithm reads a larger
    weight as a longer road. Strong edges then look far apart and weak ones close. For path-based measures, weights
    must first be turned into lengths (for example 1/weight), or the network binarised; read weighted betweenness from
    this App with that in mind.

!!! failed
    - **Modularity and participation are missing.** The input was the network from Step 4, not the one annotated
      *communities* from Step 5. Run it again on the right input.

## Step 7: Draw the network {time=10 min}

!!! why
    A drawing does not prove anything, but it shows the structure the numbers summarise: whether modules separate,
    whether a few hubs dominate. **Network Visualization** draws the network with a force-directed layout, in which
    connected nodes pull together, so modules appear as clusters.

1. **Add App** → **Network Visualization** (version *0.2.1*). Keep **color-property** and **size-property** at
   *degree*.
2. **Select Inputs**: the **network** annotated *measurements*. Tick **Archive Output** and select **Add App**.
3. When it finishes, open the new **pdf** dataset (annotation *visualization*) with **Visualize** → **File Viewer**
   and open `report.pdf`.

!!! see
    A network of a few hundred regions placed by their connections. In a dense structural network the two
    hemispheres separate as two lobes of the drawing, joined by fewer edges.

    ![A structural network drawn by Network Visualization: example](/tutorials/network-structural/network-drawing.webp)

    *Example: Network Visualization's drawing of the structural network in the public project *Diffusion MRI* (subject 41, the same HCP-MMP atlas; its matrix was made with the older Network Matrices App); test001's replaces it once this
    tutorial's run is captured.*

    With every edge drawn, a network of a few hundred nodes is a hairball. Keeping only the strongest edges makes the
    structure readable. Below, the same example network with its strongest 3 % of edges, each region coloured by the
    module Louvain finds in it, and on the right the connections of its best-connected region:

    ![The same network, strongest edges only: modules, and one hub's connections](/tutorials/network-structural/network-backbone.webp)

    What to look for:

    - **Modules are compact and mostly anatomical.** Each colour forms its own cluster, and 15 of the 19 modules lie
      within one hemisphere: early visual areas (V1–V4) of the left hemisphere form one module, for example. The
      strongest streamline connections are mostly between neighbouring regions, which tractography finds most easily.
    - **Hubs reach across modules.** The best-connected region here, the left caudate (a subcortical node), has 17
      strong connections spread over 3 modules: a connector between parts of the cortex rather than a member of one.
    - **The threshold is a choice.** At 3 % the network falls into many small modules (Q = 0.83). Keeping 10 % of
      the edges gives 11 modules (Q = 0.70); keeping all of them, 8 (Q = 0.60). Compare networks only at the same
      threshold.

    *Drawn from the same public example matrix with networkx (spring layout); not an output of the App.*

    Then trace where it came from: the **pdf** dataset's **Provenance (history)** tab shows the whole chain, from the
    two copied inputs through SCMRT, Conmat to network, Network Communities and Network Measurements.

    *Screenshot coming: The drawing's provenance. It is captured when this step is run for the tutorial.*

!!! check "Two regions sit close together in the drawing. Are they close in the brain?"
    Not necessarily. The layout places nodes by their connections, not their positions in the head. Two regions
    close in the drawing share many connections; they may be far apart in the brain.

## What you made, and where to go next

You copied a parcellation and a tractogram into one project, built test001's structural connectome, read its
matrices, turned it into a network and measured its modules, hubs and clustering. Every number traces back, through
the provenance, to the two scans it came from.

- [Functional Network Neuroscience](/docs/tutorial/networkneuroscience-functional): the same graph Apps on a network
  made from resting-state fMRI.
- Group studies: run the same chain on every subject with an automation (the
  [Pipeline Automation](/docs/tutorial/anat-t1-pipeline-tutorial) tutorial), then compare measures in
  **4. Analysis**. **Extract network statistics and connectivity matrices from network datatype** writes the measures
  and matrices of a *measurements* network as CSV tables for that.
- Further reading: Sporns, *Networks of the Brain* (MIT Press, 2010); Fornito, Zalesky and Bullmore,
  *Fundamentals of Brain Network Analysis* (Academic Press, 2016).

[^sporns2005]: Sporns O, Tononi G, Kötter R. The human connectome: a structural description of the human brain. *PLoS Computational Biology* 1:e42 (2005). [doi:10.1371/journal.pcbi.0010042](https://doi.org/10.1371/journal.pcbi.0010042)
[^bullmore2009]: Bullmore E, Sporns O. Complex brain networks: graph theoretical analysis of structural and functional systems. *Nature Reviews Neuroscience* 10:186–198 (2009). [doi:10.1038/nrn2575](https://doi.org/10.1038/nrn2575)
[^rubinov2010]: Rubinov M, Sporns O. Complex network measures of brain connectivity: uses and interpretations. *NeuroImage* 52:1059–1069 (2010). [doi:10.1016/j.neuroimage.2009.10.003](https://doi.org/10.1016/j.neuroimage.2009.10.003)
[^fornito2013]: Fornito A, Zalesky A, Breakspear M. Graph analysis of the human connectome: promise, progress, and pitfalls. *NeuroImage* 80:426–444 (2013). [doi:10.1016/j.neuroimage.2013.04.087](https://doi.org/10.1016/j.neuroimage.2013.04.087)
[^vandenheuvel2011]: van den Heuvel MP, Sporns O. Rich-club organization of the human connectome. *Journal of Neuroscience* 31:15775–15786 (2011). [doi:10.1523/JNEUROSCI.3539-11.2011](https://doi.org/10.1523/JNEUROSCI.3539-11.2011)
[^hagmann2008]: Hagmann P, Cammoun L, Gigandet X, et al. Mapping the structural core of human cerebral cortex. *PLoS Biology* 6:e159 (2008). [doi:10.1371/journal.pbio.0060159](https://doi.org/10.1371/journal.pbio.0060159)
[^glasser2016]: Glasser MF, Coalson TS, Robinson EC, et al. A multi-modal parcellation of human cerebral cortex. *Nature* 536:171–178 (2016). [doi:10.1038/nature18933](https://doi.org/10.1038/nature18933)
[^zalesky2010]: Zalesky A, Fornito A, Harding IH, et al. Whole-brain anatomical networks: does the choice of nodes matter? *NeuroImage* 50:970–983 (2010). [doi:10.1016/j.neuroimage.2009.12.027](https://doi.org/10.1016/j.neuroimage.2009.12.027)
[^act]: Smith RE, Tournier J-D, Calamante F, Connelly A. Anatomically-constrained tractography: improved diffusion MRI streamlines tractography through effective use of anatomical information. *NeuroImage* 62:1924–1938 (2012). [doi:10.1016/j.neuroimage.2012.06.005](https://doi.org/10.1016/j.neuroimage.2012.06.005)
[^maierhein2017]: Maier-Hein KH, Neher PF, Houde J-C, et al. The challenge of mapping the human connectome based on diffusion tractography. *Nature Communications* 8:1349 (2017). [doi:10.1038/s41467-017-01285-x](https://doi.org/10.1038/s41467-017-01285-x)
[^yeh2021]: Yeh C-H, Jones DK, Liang X, Descoteaux M, Connelly A. Mapping structural connectivity using diffusion MRI: challenges and opportunities. *Journal of Magnetic Resonance Imaging* 53:1666–1682 (2021). [doi:10.1002/jmri.27188](https://doi.org/10.1002/jmri.27188)
[^mrtrix]: Tournier J-D, Smith R, Raffelt D, et al. MRtrix3: a fast, flexible and open software framework for medical image processing and visualisation. *NeuroImage* 202:116137 (2019). [doi:10.1016/j.neuroimage.2019.116137](https://doi.org/10.1016/j.neuroimage.2019.116137)
[^newman2006]: Newman MEJ. Modularity and community structure in networks. *PNAS* 103:8577–8582 (2006). [doi:10.1073/pnas.0601602103](https://doi.org/10.1073/pnas.0601602103)
[^blondel2008]: Blondel VD, Guillaume J-L, Lambiotte R, Lefebvre E. Fast unfolding of communities in large networks. *Journal of Statistical Mechanics* P10008 (2008). [doi:10.1088/1742-5468/2008/10/P10008](https://doi.org/10.1088/1742-5468/2008/10/P10008)
[^guimera2005]: Guimerà R, Amaral LAN. Functional cartography of complex metabolic networks. *Nature* 433:895–900 (2005). [doi:10.1038/nature03288](https://doi.org/10.1038/nature03288)
