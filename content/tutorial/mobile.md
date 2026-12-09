---
title: Follow your brainlife.io work from a phone
summary: Check your projects, data and runs from a phone, in the browser or with the brainlife.io app for Android, so a long analysis doesn't keep you at your desk.
time: about 30 minutes, plus the run you follow
level: Beginner
captured: 2026-12-08
before:
- The Introduction tutorial, or any project of yours with data in it
- A phone with a web browser; for the app, an Android phone
- A run to follow: start one from a computer (step 4 of the Introduction) just before you begin
goals:
- Sign in on a phone and make the brainlife.io interface fit its screen
- Find a project, its datasets and a dataset's details on a phone
- Follow a run from Requested to Finished, and tell when it needs you
- Know what the brainlife.io app for Android adds, and what is better done on a computer
---
# Follow your brainlife.io work from a phone

## What brainlife.io on a phone is for

Analyses on brainlife.io run on shared computers, not on your device, and many take a while: FSL Anat about 45
minutes, FreeSurfer several hours, a group of subjects longer still. Once a run is started you don't need to watch
it, but you do want to know when it finishes, whether it failed, and whether its result looks right, so the next
step isn't left waiting until you are back at your desk.

A phone is good for that: checking. Setting up an analysis (choosing data, Apps and settings, building a pipeline)
needs the room of a computer screen; brainlife.io's pages are designed for one. This tutorial shows the checking
part on a phone, in two ways:

- **In the browser**, at [connects.brainlife.io](https://connects.brainlife.io), on any phone. Nothing to install.
- **With the brainlife.io app for Android**, which adds push notifications when a run changes status.

![Start a run on a computer, follow it from a phone](/tutorials/mobile/flow.svg)

Every step below was checked on a phone-sized screen (390 × 844 points, the size of a common iPhone) on
2026-12-08. The screenshots show a practice project with the ezBIDS sample data and one FSL Anat run; yours shows
your own project.

## Step 1: Sign in on your phone {time=3 min}

!!! why
    Your phone needs to be signed in to the same account as your computer: the projects and runs are the
    account's, and the phone shows the same ones. The browser remembers the sign-in, so you do this once.

1. On your phone, open [connects.brainlife.io](https://connects.brainlife.io) and tap **Login**, or open the
   [sign-in page](https://brainlife.io/auth/) directly.
2. Sign in the way you did on your computer: Google, ORCID, Globus, GitHub, Apple, your institution, or your
   username or email and password.

![The sign-in page on a phone](/tutorials/mobile/signin.webp)

!!! see
    The **Dashboard**, with the left menu open across most of the screen.

!!! failed
    - **You land on an empty dashboard.** You signed in with a different method than on your computer, which can
      make a second account. Sign out and sign in again with the method you use on your computer.
    - **The sign-in page keeps coming back.** Allow cookies for brainlife.io, or leave private browsing.

## Step 2: Make room on the screen {time=2 min}

!!! why
    The interface is laid out for a wide screen: its left menu, with names, takes more than half of a phone's
    width and squeezes every page beside it. Collapsed to icons, it leaves the page most of the screen. The
    browser remembers your choice.

1. Tap the **☰** button at the top of the menu, next to **brainlife.io**.

    ![The menu, open, and the button that collapses it](/tutorials/mobile/menu-open.webp)

!!! see
    A narrow column of icons on the left and the dashboard readable beside it. The icons are the same menu, top
    to bottom: Dashboard, My Projects, My Publications, My Resources, My Apps, My Datatypes, then the public
    pages. Tap the brainlife.io logo at the top to open the menu again.

    ![The dashboard with the menu collapsed](/tutorials/mobile/dashboard.webp)

!!! check "You see the icons but forget which is which. How do you find My Projects?"
    Open the menu with the logo at the top, tap **My Projects**, then collapse the menu again. Or open
    `connects.brainlife.io/projects?scope=mine` directly; a bookmark on your home screen saves the typing.

## Step 3: Read your dashboard {time=3 min}

!!! why
    The dashboard answers the first question you have away from your desk: is everything going as expected? It
    counts your data, your runs of the last 30 days and how many of them succeeded, and the compute they used.
    **Ask SKAI** takes questions in plain words, such as *Did any of my runs fail this week?*

1. Scroll down past **Ask SKAI** to the tiles.

    ![The runs of the last 30 days](/tutorials/mobile/dashboard-runs.webp)

!!! see
    **Runs, last 30 days**, with the share that succeeded and a line of runs per day; **Data in your projects**;
    **Compute used, last 30 days**; and further down, **Runs per month** with **Running now** in blue.

!!! check "The runs tile says 95% succeeded. What do you do next?"
    One run in twenty failed. Find it: ask SKAI *Did any of my runs fail this week?*, or open the project you were
    working on and look at its **3. Processing** (step 5).

## Step 4: Find a project's data {time=5 min}

!!! why
    When a run finishes, its results arrive in your project as new datasets. Checking them is the second thing
    you'll do from a phone: are they there, with the subject and tags you expect?

1. Tap the folder icon (**My Projects**) and tap your project's card.

    ![My Projects on a phone](/tutorials/mobile/projects.webp)

2. Tap **2. Data**. Each row is a dataset: its subject on the left, then its datatype. Swipe the table sideways
   to see the source, date, size and annotations.

    ![A project's data on a phone](/tutorials/mobile/project-data.webp)

3. Tap a row's datatype to open its details.

!!! see
    The dataset's datatype and annotations at the top, its **Details** (subject, description, which run produced
    it, its size and who stored it) and the **Provenance (history)** tab beside it. The icons above open it in a
    viewer, download it, copy it, run an App on it, or delete it.

    ![A dataset's details on a phone](/tutorials/mobile/dataset-details.webp)

!!! failed
    - **The details box is cut off on the right.** It is wider than the phone's screen; swipe it sideways to
      reach the close **×**, or tap **Close** at the bottom.
    - **A viewer is hard to use on the phone.** Viewers need a big screen; use them on a computer.

## Step 5: Follow a run {time=5 min, then the run's own time}

!!! why
    A run moves through **Requested** (waiting for a computer), **Running** and then **Finished** or **Failed**.
    Its status line says what it is doing now, so a run stuck for hours in a queue, or one that failed in its
    first minute, is something you can act on right away instead of discovering it the next day.

1. In your project, tap **3. Processing**, then **Processes**. Each row is a process; tap the one you started.

    ![The project's processes](/tutorials/mobile/processes.webp)

2. A panel opens beside the list. It is too narrow to read on a phone: tap **Editor**.

    ![The process panel, and the Editor button](/tutorials/mobile/process-panel.webp)

!!! see
    On a phone the editor lists the process's **Apps** and **Data** instead of drawing them on a canvas. Under
    **Apps**, your App with its status (here **Running**) and what it is doing (here waiting in the queue for a
    computer). Under **Data**, the input with a green tick and the outputs to come, greyed out until the run
    makes them.

    ![A run in progress, in the editor on a phone](/tutorials/mobile/run-running.webp)

!!! check "The status has said Requested for two hours. Is the run broken?"
    Probably not. Requested means waiting for a free computer; on busy days that takes time. A run that fails says
    **Failed**, with the reason in its status line. Pull down to reload the page to see the latest status.

!!! failed
    - **The status doesn't change.** The page shows the status when it loaded; reload it.
    - **Failed.** Tap the App's line to open its details (next step): **Run config and logs** has the status, the
      **Logs** to read and the retry button (the circular arrows). A run that fails again is easier to debug on a
      computer.

## Step 6: Check the finished run {time=5 min}

!!! why
    Finished means the App ended without an error and its outputs passed brainlife.io's checks for their
    datatypes. Seeing them listed in your project tells you the next step can start.

1. Reload the editor when the run has had time to finish (FSL Anat takes about an hour; this one took 92
   minutes, mostly waiting in a queue and aligning to the template).

    ![The finished run](/tutorials/mobile/run-finished.webp)

2. Tap the App's line. Its details open: **Run config and logs** shows the status, how long it took and where it
   ran, with **Configs** (the settings used), **Logs** and **Event History** to open. The circular arrows retry
   the run; the bin deletes it. Close it with the red **×**.

    ![The run's details on a phone](/tutorials/mobile/run-details.webp)

3. Tap **2. Data**: the run's outputs are in the project.

    ![The run's outputs in the project](/tutorials/mobile/data-after-run.webp)

!!! see
    **Finished** next to the App, with how long it took and where it ran, and a green tick on each output under
    **Data**. In **2. Data**, the new rows for the subject (for FSL Anat: three `anat/t1w`, two `transform/nifti` and
    a `raw` folder); swipe the table sideways to see **FSL Anat (T1)** as their source.

!!! check "The run finished. Does that mean the result is good?"
    Not yet. Finished means the software ran and the files have the right shape. Whether the brain is aligned or
    the surfaces follow the cortex is for you to judge in a viewer, which is a job for a computer screen (the
    Introduction's step 6).

## Step 7: The brainlife.io app for Android {time=10 min}

!!! why
    The browser shows a run's status when you look. The app tells you without looking: it sends a push
    notification when a run in a project you follow changes status, so a failure at night or a result on a
    Saturday reaches you. It also shows your projects, datasets and processes in screens made for a phone.

1. On an Android phone, install [brainlife.io from Google Play](https://play.google.com/store/apps/details?id=com.brainlife.mobile).
   There is no iPhone version in Apple's App Store yet; on an iPhone, use the browser as above.
2. Open it and sign in: **Sign In** with your username or email and password, or Google, GitHub, ORCID or Apple
   (these open your phone's browser to sign in and come back to the app).
3. Open a project and, under **Quick Actions**, switch on **Notifications**. Allow notifications when Android asks.
4. **View Processes** in the same place lists the project's processes and their status.

!!! see
    Your projects, the same as on the web. With **Notifications** on, a notification arrives when a run in that
    project changes status; tapping it opens the project.

!!! failed
    - **No notifications arrive.** Check that Android allows notifications for brainlife.io (the phone's
      Settings → Apps → brainlife.io → Notifications), and that **Notifications** is on in the project.
    - **Sign-in with Google, GitHub, ORCID or Apple doesn't come back to the app.** Use the same method as on your
      computer, or your username and password.

## What you did, and where to go next

You signed in on a phone, made the interface fit its screen, read your dashboard, found a project's data and a
dataset's details, and followed a run until it finished. On Android, you can now be told when it does.

- [Introduction to brainlife.io](/docs/tutorial/introduction-to-brainlife): starting a run, and checking its
  result in a viewer (computer).
- [Pipeline automation](/docs/tutorial/anat-t1-pipeline-tutorial): runs that start by themselves when new data
  arrives, the kind you most want to follow from a phone.
- [ezBIDS](/docs/tutorial/ezBIDS): bringing your own data into a project.

Questions or problems: the [brainlife.io Slack](https://brainlife.slack.com). brainlife.io is described in
Hayashi et al. (2024)[^brainlife].

[^brainlife]: Hayashi S, Caron BA, Heinsfeld AS, et al. brainlife.io: a decentralized and open-source cloud platform to support neuroscience research. *Nature Methods* 21:809–813 (2024). [doi:10.1038/s41592-024-02237-2](https://doi.org/10.1038/s41592-024-02237-2)
