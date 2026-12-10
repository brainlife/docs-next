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

By the end you will have test001's connectivity matrices, its graph measures, and a view of the network that shows
its modules and hubs:

![The end result: test001's streamline count and density matrices](/tutorials/network-structural/matrices.webp)

![The end result: test001's strongest connections, coloured by module, and one hub's connections](/tutorials/network-structural/network-backbone.webp)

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

    ![The tractogram ticked in the Tractography tutorial's project](/tutorials/network-structural/copy-track-select.webp)

!!! see
    The parcellation you copied: 374 regions, one colour each (axial slices of test001, from its own file).

    ![test001's HCP-MMP parcellation](/tutorials/network-structural/parcellation.webp)

    Your project's **2. Data** tab with two rows for test001: **track/tck** (1.67 GB: 1.5 million streamlines) and
    **parcellation/volume** (annotation *hcp-mmp-b*). The rows under test002 belong to the functional tutorial.

    ![The two inputs in the network project](/tutorials/network-structural/data-inputs.webp)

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

1. In **2. Data**, tick the **track/tck** and **parcellation/volume** rows of test001 and select **Stage to process
   (2)**. Choose **Create a new process**, name it *Structural network* and select **Add and open editor**.

    ![Staging the two inputs into a new process](/tutorials/network-structural/stage.webp)

2. Select **Add App** and search for *Structural Connectome*. Two Apps are offered; select **Structural Connectome
   MRTrix3 (SCMRT)** (not the one ending *- No labels or weights*), then **Continue with Structural Connectome
   MRTrix3 (SCMRT)**.

    ![SCMRT in the App search](/tutorials/network-structural/app-search.webp)

3. **Configure App Settings**: keep **inverse_length** *Enabled* (the *length* and *denlen* matrices then weight
   each streamline by one over its length). The search distances for assigning streamline ends to regions are under
   **ADVANCED SETTINGS** (4 mm by default). Select **Next**.

    ![SCMRT's settings](/tutorials/network-structural/app-settings.webp)

4. **Select Inputs**: **track** is your tractogram and **parc** your parcellation, both chosen for you. The other
   inputs are optional (tissue measures such as FA, to weight edges by microstructure); leave them empty. Select
   **Next**.

    ![SCMRT's inputs: the tractogram and the parcellation](/tutorials/network-structural/app-inputs.webp)

5. **Configure Outputs**: tick **Archive Output**, then select **Add App**.

    ![Archive Output ticked](/tutorials/network-structural/app-outputs.webp)

!!! video "Adding SCMRT and starting the run"
    src: /tutorials/network-structural/launch-clip.mp4
    poster: /tutorials/network-structural/launch-clip.webp

!!! see
    The run **Finished** in the **Process** panel (11 minutes for test001), and new datasets in **2. Data**: four
    **conmat** rows (annotations *count*, *density*, *length*, *denlen*), a **labels** row (which pair each
    streamline was assigned to) and a **raw** row with every matrix as a CSV file.

    ![SCMRT's outputs, the density conmat highlighted](/tutorials/network-structural/data-conmat.webp)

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

    ![The density matrix in the File Viewer](/tutorials/network-structural/file-viewer.webp)

2. Download the CSV, or open a notebook in **4. Analysis**, and plot it as an image. A few lines of Python are enough:

    ```python
    import numpy as np, matplotlib.pyplot as plt
    m = np.loadtxt("correlation.csv", delimiter=",")
    plt.imshow(np.log10(m + 1e-6), cmap="viridis"); plt.colorbar(label="log10 density"); plt.show()
    ```

!!! see
    test001's count and density matrices, drawn from these files on a log scale (the weights span several orders of
    magnitude). Regions 1–180 are the left cortex, 181–360 the right, and 361–374 the subcortical regions; dark
    cells have no streamline.

    ![test001's count and density matrices](/tutorials/network-structural/matrices.webp)

    - Of the 1.5 million streamlines, 1.29 million end in two different regions and count towards an edge. Half the
      pairs of regions (37,639 of 69,751) have at least one streamline; the median connected pair has 5.
    - Two bright squares along the diagonal: each hemisphere is densely connected within itself, and most strongly
      between neighbouring regions (the bright band along the diagonal).
    - The left–right squares are much darker: only 11 % of the streamlines cross between hemispheres. Within them,
      the faint diagonal line joins matching regions; 66 % of the 180 left–right mirror pairs are connected.
    - The thin bright rows and columns at the end are the subcortical regions (thalamus, caudate, putamen), which
      connect to much of the cortex. Density makes them stand out more than count does, because it divides by
      their small volume.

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

1. In the process editor, select **Add App**, search for *Conmat to network* and select **Conmat to network 0.2.1**
   (the card without a version is the older 0.2). It has no settings; select **Next**.
2. **Select Inputs**: the process holds four conmats, so none is chosen for you. Open **select one dataset...** and
   pick the one tagged *density*. You can do this before SCMRT has finished: the editor adds the App, and its run
   starts when the input is ready. Select **Next**, tick **Archive Output** and select **Add App**.

    ![Choosing the density conmat](/tutorials/network-structural/conmat2network-choose.webp)

!!! see
    A new **network** dataset, annotated *density*, in **2. Data** about two minutes later. It holds the same weights
    as the density matrix, stored as 374 named nodes and 37,639 weighted edges.

    ![The network dataset](/tutorials/network-structural/data-network.webp)

!!! failed
    - **The count matrix went in.** The input list shows all four conmats. Check the annotation before **Next**.

## Step 5: Find the modules {time=5 min, then a few minutes waiting}

!!! why
    Brain networks are **modular**: regions form groups with many connections inside and few between, such as visual,
    sensorimotor and default-mode systems. **Modularity** *Q* measures how much more within-module weight a split
    has than a random network with the same degrees[^newman2006]. **Network Communities** finds the split that makes
    *Q* largest with the Louvain algorithm[^blondel2008]. Network Measurements needs these modules to compute
    modularity and each region's participation coefficient in the next step.

1. **Add App** → **Network Communities 0.3.1**. Keep **method** *Louvain*; under **ADVANCED SETTINGS** the
   **louvain-quality-function** is *Modularity* (louvain-resolution, 1, is only used by other quality functions).
   Select **Next**.

    ![Network Communities: method Louvain](/tutorials/network-structural/communities-settings.webp)

2. **Select Inputs**: the **network** from Step 4 (source **Conmat to network 0.2.1**) is chosen. Select **Next**,
   tick **Archive Output** and select **Add App**.

!!! see
    A new **network** dataset with annotation **communities**: every region now carries a module number. Ordering
    the matrix by module shows the result: blocks of strong connections along the diagonal, one per module, and the
    modularity *Q* of the split (above about 0.3 is usually taken as clear modular structure).

    ![test001's density matrix ordered by module](/tutorials/network-structural/modules.webp)

    test001's network splits into 5 modules (Q = 0.46). Four lie within one hemisphere: in each hemisphere, one
    module of frontal and prefrontal regions and one of sensorimotor, auditory, parietal and occipital regions. The
    fifth joins the cingulate, medial and motor regions of both hemispheres, linked across the midline by the corpus
    callosum.

    *These modules were computed with networkx's Louvain (the same method and settings) from the Step 4 network,
    because Network Communities could not run on brainlife's public computers when this page was written (see below).*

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

1. **Add App** → **Network Measurements 0.2.1**. Its one setting, **richClubPercentage** (80: the rich club is
   tested among the 20 % highest-degree regions), is under **ADVANCED SETTINGS**; keep it. Select **Next**.
2. **Select Inputs**: pick the network whose source is **Network Communities 0.3.1** (tags *communities*,
   *density*). Tick **Archive Output** and select **Add App**.

    ![Choosing the network with modules](/tutorials/network-structural/measurements-choose.webp)

    While Network Communities cannot run (see Step 5), add a second Network Measurements the same way with the
    Step 4 network (source **Conmat to network 0.2.1**) as its input: it gives every measure except modularity and
    participation. The results below come from that run.

!!! see
    A **network** dataset annotated **measurements** (two minutes for test001). Its `network.json.gz` holds every
    measure per region, and the network-wide ones in its metadata. Three of them for test001's 374 regions:

    ![Degree, strength and clustering of test001's regions](/tutorials/network-structural/measures.webp)

    - **Degree**: on average a region has streamlines to 201 of the other 373; the thalami reach 368 and 361. With
      every edge kept, however weak, degree mostly says how many places tractography reached.
    - **Strength** tells the weighted story: the caudate nuclei (about 20) and the putamen (11–13) stand far above
      the cortex (median about 3): small structures with many streamline ends.
    - **Clustering** is high (0.71 on average; computed on the edges, ignoring weights): a dense network is clustered
      almost by construction.
    - **Network-wide**: rich-club coefficient 0.97 (the top 20 % by degree are almost all connected to each other)
      and assortativity −0.05.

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

1. **Add App** → **Network Visualization 0.2.1**. Keep **color-property** and **size-property** at *degree* and
   **plot-labels** *Enabled*.
2. **Select Inputs**: pick the network whose source is **Network Measurements 0.2.1** and whose tags include
   *communities*. Tick **Archive Output** and select **Add App**.

    The process now holds the whole chain. In the **Process** panel each App shows its status: finished, running,
    or **Requested** and *Waiting on dependencies* until the one before it finishes.

    ![The chain in the Process panel](/tutorials/network-structural/chain-requested.webp)
3. When it finishes, open the new **pdf** dataset (annotation *visualization*) with **Visualize** → **File Viewer**
   and open `report.pdf`.

!!! see
    `report.pdf` holds the drawing: a few hundred regions placed by their connections, coloured and sized by degree.

    ![A structural network drawn by Network Visualization: example](/tutorials/network-structural/network-drawing.webp)

    *Example: Network Visualization's drawing of a structural network in the same atlas, from the public project
    Diffusion MRI (subject 41). test001's run was waiting for a computer when this page was written (see Step 5).*

    With every edge drawn, a network of a few hundred nodes is a hairball. Keeping only the strongest edges makes the
    structure readable. Below, test001's network with its strongest 3 % of edges, each region coloured by the module
    Louvain finds in it, and on the right the connections of its best-connected region:

    ![test001's strongest connections: modules, and one hub's connections](/tutorials/network-structural/network-backbone.webp)

    What to look for:

    - **Modules are compact and anatomical.** Each colour forms its own cluster, and all 10 modules lie within one
      hemisphere: the visual and parietal regions of each side form their own module, for example, and the right
      auditory cortex another.
      The strongest streamline connections are between neighbouring regions, which tractography also finds most
      easily.
    - **Hubs reach across modules.** The best-connected region here, the left caudate (a subcortical node), has 54
      strong connections spread over 5 modules: a connector between parts of the cortex rather than a member of one.
    - **The threshold is a choice.** At 3 % the network falls into 10 modules (Q = 0.70). Keeping 10 % of the edges
      gives 8 (Q = 0.59); keeping all of them, 5 (Q = 0.46, Step 5). Compare networks only at the same threshold.

    *Drawn from test001's density matrix with networkx (spring layout); not an output of the App.*

    Then trace where the measures came from: the measurements dataset's **Provenance (history)** tab (select its row
    in **2. Data**) shows the whole chain. Zoomed on its last steps: the copied parcellation and tractogram, SCMRT
    (*app-sift2-connectome-generation*), Conmat to network and Network Measurements.

    ![The provenance of test001's measures](/tutorials/network-structural/provenance.webp)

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
