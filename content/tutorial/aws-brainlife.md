---
title: Cloud computing and storage with brainlife.io (AWS)
summary: See where brainlife.io runs your Apps and keeps your data, how a project chooses its computers, how to bring your own (including AWS Batch), how to browse data that lives in the cloud, and how to take a dataset into your own AWS account.
time: about 60 minutes
level: Intermediate
captured: 2026-12-08
before:
- The Introduction to brainlife.io tutorial (a project with a dataset in it)
- For step 6 only, an AWS account of your own; nothing in this tutorial creates AWS resources or costs money
goals:
- Tell which computers run your project's Apps, and change it in the project's settings
- Explain what registering a private resource (SSH or AWS Batch) involves and who can do it
- Find public datasets that live in the cloud and browse a project stored on Amazon S3
- Move a dataset and its record from brainlife.io to your own AWS account without putting keys where they don't belong
---
# Cloud computing and storage with brainlife.io (AWS)

## Background: storage, compute and the job in between

brainlife.io separates three things that a laptop keeps together: **where data is stored**, **where an analysis
runs**, and **the record of what was done**[^brainlife]. A project's datasets sit in storage; when you run an App,
brainlife.io's workflow service (Amaretti) copies the inputs to a compute resource, runs the App's container there,
and archives the outputs back into your project with their provenance. Because the App is a container pinned to a
version, the same job gives the same result whichever computer runs it[^abcd].

That separation is what lets brainlife.io use the cloud. Storage can be brainlife.io's own, a project stored on
Amazon S3, or a public archive that already lives in the cloud (DANDI, BossDB and OpenNeuro keep their data on AWS
through its Open Data program[^opendata]). Compute can be the public resources everyone shares, or a
private resource registered for your projects: a cluster reached over SSH, or **AWS Batch** in an AWS account.

![Where brainlife.io keeps data and where it runs Apps: three kinds of storage on the left, your project and its App run in the middle, three kinds of compute on the right](/tutorials/aws/cloud.svg)

In this tutorial you look at each part in the interface, using your own project and one public project stored on S3.
You don't need to enter any credentials, and nothing you do creates resources in an AWS account.

!!! note "Keys and passwords"
    Never paste AWS access keys, secret keys or passwords into a project description, a dataset, a notebook in
    **4. Analysis** or an App's settings. Anyone who can open the project could read them. Step 6 shows how to move
    data with keys that stay on your own computer or in an AWS role.

## Step 1: See where your Apps run {time=5 min}

!!! why "What this is for"
    Every App run is a job on some computer, and that computer decides how long the job waits, how fast it runs and
    who else could see its temporary files. By default your projects use brainlife.io's **public resources**,
    clusters and servers shared by all users. Knowing them helps you read a run's details ("Resource Used") and
    understand why a job sometimes waits in **Requested**.

1. In the left menu, under **Explore**, select **Public Resources**.
2. Read the list: each resource has a name, a short description, its health and how many jobs it is running out
   of how many it accepts (for example *21 / 80 running*).

![The Public Resources page](/tutorials/aws/public-resources.webp)

!!! see
    A handful of resources marked **Healthy**. Some run Apps (the clusters), others do specific jobs: the
    *brainlife upload / validator* checks every uploaded dataset against its datatype, and the *Visualization
    Server* runs desktop viewers in your browser. Select one to open its page, with the Apps it may run and its
    recent jobs.

!!! check "Your FSL Anat run from the Introduction waited 20 minutes in Requested. What does that tell you?"
    That every public resource that can run FSL Anat was full (all its slots running), so the job queued until a
    slot freed up. Nothing was wrong with the job. The run's details show which resource finally ran it.

## Step 2: Check which resources your project may use {time=5 min}

!!! why "What this is for"
    Each project decides where its jobs may run. Most projects use public resources. A project with sensitive data,
    or with a lab's own allocation, can switch public resources off and use only private resources enabled for it,
    so its data never leaves computers the lab controls.

1. Open one of your projects (**My Projects**). On **1. Overview**, find **Resources** on the right.

    ![The project's Resources section on its overview](/tutorials/aws/project-resources.webp)

2. Select **Edit** at the top right, then the **Resources** tab. Here are the two settings:
    - **Allow this project to use public resources**: on by default. Turn it off and jobs in the project run only
      on its private resources.
    - **Private resources**: add a resource you own or administer to let it run this project's jobs. The list is
      empty until you have one (step 3). Changes here are saved immediately.

    ![The project's Resources settings](/tutorials/aws/settings-resources.webp)

3. Leave the settings as they are and select **Cancel**.

!!! see
    On the overview, **Using public resources** (green) and *No private resources are enabled for this project.* In
    the settings, the box ticked and the private resources list empty.

!!! check "You switch off public resources in a project that has no private resource. What happens to the next App you run?"
    It can't run: there is no computer it is allowed to use. It waits in **Requested**. Switch public resources
    back on, or enable a private resource first.

!!! failed
    - **There is no Edit button.** Only a project's admins can change its settings; ask one of them (they are listed
      on **1. Overview**).

## Step 3: Bring your own compute: SSH or AWS Batch {time=10 min}

!!! why "What this is for"
    A private resource gives your projects their own computers: no waiting behind other users, your institution's
    data rules, or hardware the public resources don't have (GPUs, more memory). brainlife.io connects to it either
    over **SSH** (a login node of an HPC cluster with Slurm or PBS, or a plain server) or through **AWS Batch** (a job
    queue in an AWS account, which starts cloud machines only while there are jobs to run).

1. In the left menu, select **My Resources**. A new account sees *You do not have access to any private resources
   yet.*

    ![My Resources, with no resources yet](/tutorials/aws/my-resources.webp)

2. Registering a resource needs permission from the brainlife.io team. With it, a **+ Resource** button appears
   next to **Registering resources**, and opens **Create New Resource** with:
    - **Resource Type**: **SSH (traditional HPC)** or **AWS Batch**. It can't be changed later.
    - **Resource Name**: any name you will recognise.
    - **Projects**: the projects whose members' jobs may run on it (you must be an admin of each).
    - **Active**: untick to pause the resource without deleting it.

    Then **Create Resource** opens the resource's settings, where you choose the Apps it may run.

3. For **AWS Batch**, the connection to your AWS account (its region, job queue, compute environment, job
   definition, and the memory and time each job gets by default) is set up together with the brainlife.io team,
   not typed into the interface. Once it is set up, the resource's page shows those settings under
   **Configuration**, and the region and job queue under its name. No keys are shown there.

!!! see
    Today, as a new user: the empty **My Resources** page above and its **Registering resources** link. Once you
    have a resource, it is listed here with its health, and it appears in your projects' **Private resources**
    (step 2).

!!! check "Your lab has an AWS account and sensitive data. Which two settings keep its jobs off shared computers?"
    An AWS Batch resource registered for the lab's project, added under the project's **Private resources**, and
    **Allow this project to use public resources** switched off.

!!! failed
    - **No + Resource button.** Your account can't register resources yet. Write to the brainlife.io team (see
      [Registering resources](/docs/resources/register)) with what you want to connect.

## Step 4: Find data that already lives in the cloud {time=10 min}

!!! why "What this is for"
    Much open neuroscience data is already in the cloud: neurophysiology and microscopy in DANDI, electron and
    light microscopy in BossDB, MRI in OpenNeuro, and multimodal data in EMBER. brainlife.io lists these archives
    side by side with its own Dataset Library, so you can find a dataset without downloading it to your own
    computer first.

1. In the left menu, select **Public Datasets**.
2. Use the source buttons under the search box (**All sources**, **DANDI**, **EMBER**, **BossDB**, **OpenNeuro**,
   **Dataset Library**) to see one archive at a time; the number is how many datasets each has. Try **BossDB**.
3. Type a word in **Search datasets…** (for example *retina*) or pick a **Datatype**.

![Public Datasets, with its source buttons](/tutorials/aws/public-datasets.webp)

!!! see
    A list of datasets with their archive, identifier, size and date; select one to open its page with its files
    and, where brainlife.io can show it, a viewer.

!!! check "Why can a dataset of tens of gigabytes open in a viewer in your browser without being downloaded?"
    The viewer reads only the pieces it needs (one region, one zoom level) straight from cloud storage. Formats such
    as OME-Zarr are made for that: the image is cut into chunks at several resolutions (step 5).

## Step 5: Browse a project stored on S3 {time=10 min}

!!! why "What this is for"
    Some projects keep their files on Amazon S3 as they came from the instrument (folders of TIFFs, movies, Zarr
    stores) instead of as datasets of a datatype. brainlife.io shows them in two views: **Files**, the folders and
    files as stored, and **Project Data**, the ones already registered as datasets that Apps and viewers can use.

1. Open the public project [Axonal Connectomics](https://connects.brainlife.io/projects/69cedeb363098641be65ffb2/data-s3),
   a light-sheet microscopy project stored on S3. Its **2. Data** tab opens on **Files**.

    ![The Files view of a project stored on S3](/tutorials/aws/s3-files.webp)

2. Select the folder **tiffs**. Each file has three actions: **Visualize** (the eye), **Download**, and
   **Use with apps**, which registers the file as a dataset of a datatype so Apps can read it (in your own projects).

!!! video "Opening a folder in a project stored on S3"
    src: /tutorials/aws/s3-browse-clip.mp4
    poster: /tutorials/aws/s3-browse-clip.webp

3. Switch to **Project Data**. These rows are datasets of datatype **ome-zarr**. Select the **Visualize** (eye)
   icon on the first row.

    ![Project Data: the datasets registered from the S3 files](/tutorials/aws/s3-project-data.webp)

!!! see
    A choice of viewers for OME-Zarr, **Neuroglancer** and **Niivue**, which read the image straight from S3:

    ![The viewers offered for an OME-Zarr dataset](/tutorials/aws/s3-viewers.webp)

    An OME-Zarr store is a folder: in the common (Zarr v2) layout, `.zattrs` and `.zgroup` (JSON) describe the image, and numbered folders `0`,
    `1`, … hold the same image at decreasing resolutions, each cut into chunk files[^omezarr]. A viewer reads the
    coarse level first and fetches finer chunks only where you zoom.

!!! check "What is the difference between a file in Files and a row in Project Data?"
    A row in **Project Data** has a datatype, a subject and provenance, so Apps and pipelines can use it. A file in
    **Files** is only stored; **Use with apps** turns it into a dataset.

!!! failed
    - **The project opens on a table, not on folders.** Use the **Files** / **Project Data** switch at the top right.
    - **The viewer stays blank.** Large images take a while to load their first chunks; wait, or try **Niivue**.

## Step 6: Take a dataset to your own AWS account {time=20 min}

!!! why "What this is for"
    Sometimes you need brainlife.io data next to your own cloud work: a SageMaker notebook, a model trained on EC2,
    an AWS Batch job of your own. Move it with its record, so you can still say exactly how it was made, and with AWS
    credentials that live in an AWS role or on your own computer, never in the data or in brainlife.io.

1. Find the dataset's id. In your project's **2. Data**, select a dataset's row to open it (here the test001 T1 from
   the Introduction). The id is the last part of the page address, also shown at the end of the breadcrumb at the
   top.

    ![A dataset open in its window; its id ends the breadcrumb](/tutorials/aws/dataset-id.webp)

2. On the machine where you want the data (an EC2 instance, a SageMaker terminal, or your own computer), with
   Node.js installed, [install the brainlife.io CLI](/docs/cli/install) and sign in with `bl login`. Then download
   the dataset and save its record (datatype, tags and provenance) next to it:

    ```bash
    bl data download --id <dataset-id> --directory ./t1
    bl data query --id <dataset-id> --json > ./t1/brainlife-record.json
    ```

    For a project stored on S3 (step 5), list and download its files with `bl data query --project <project-id> --s3`
    and `bl data download --project <project-id> --path <folder/file> --directory ./files`
    ([details](/docs/cli/download)).

3. Copy the folder into **your own** S3 bucket with the AWS command line. On EC2 or SageMaker, give the machine an
   IAM role that may write to that bucket, so no keys are typed at all; on your own computer, `aws configure` keeps
   them in your home folder.

    ```bash
    aws s3 cp ./t1 s3://<your-bucket>/brainlife/test001/ --recursive
    ```

    Replace `<your-bucket>` with a bucket in your account. To use the data in a notebook, copy it back the same way
    (`aws s3 cp s3://<your-bucket>/brainlife/test001/ . --recursive`).

!!! see
    After step 2, a folder `t1` with the image (`t1.nii.gz`, 13 MB for test001) and `brainlife-record.json`. After
    step 3, `aws s3 ls s3://<your-bucket>/brainlife/test001/` lists the same two files.

!!! check "A colleague asks how the T1 in your bucket was made. What do you give them?"
    The record you saved with it: its `prov` field names the App, the run and the input dataset it came from, and
    the dataset id leads back to the full chain on the dataset's **Provenance (history)** tab on brainlife.io. Keep it
    next to the data in the bucket.

!!! failed
    - **The Download button in the dataset's window doesn't start a download.** As of December 2026 its menu
      entries (**This Dataset**, `provenance.json`, …) do nothing in the interface; use `bl data download` as above.
    - **`bl: command not found`.** Install Node.js and the CLI first ([Installing the CLI](/docs/cli/install)).
    - **`AccessDenied` from `aws s3 cp`.** The machine's role (or your configured user) may not write to that
      bucket; ask your AWS administrator to allow `s3:PutObject` on it.

## What you did, and where to go next

You saw where brainlife.io runs Apps and how a project chooses its computers, what a private SSH or AWS Batch
resource involves, where cloud-hosted public data is listed, how a project stored on S3 shows its files and
datasets, and how to move a dataset with its record into your own AWS account.

- [Registering resources](/docs/resources/register): preparing a cluster or server for brainlife.io Apps.
- [Downloading data with the CLI](/docs/cli/download): datasets, BIDS, publications and S3 files.
- [Amaretti](/docs/technical/amaretti): how brainlife.io sends jobs to resources, including AWS Batch.

[^brainlife]: Hayashi S, Caron BA, Heinsfeld AS, et al. brainlife.io: a decentralized and open-source cloud platform to support neuroscience research. *Nature Methods* 21:809–813 (2024). [doi:10.1038/s41592-024-02237-2](https://doi.org/10.1038/s41592-024-02237-2)
[^abcd]: The App contract brainlife.io uses to start, monitor and stop an App on any resource: [ABCD specification](https://github.com/brainlife/abcd-spec).
[^opendata]: [Registry of Open Data on AWS](https://registry.opendata.aws/), which hosts DANDI, BossDB, OpenNeuro and other neuroscience archives.
[^omezarr]: Moore J, Basurto-Lozada D, Besson S, et al. OME-Zarr: a cloud-optimized bioimaging file format with international community support. *Histochemistry and Cell Biology* 160:223–251 (2023). [doi:10.1007/s00418-023-02209-1](https://doi.org/10.1007/s00418-023-02209-1)
