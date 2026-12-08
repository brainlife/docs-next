# Self-paced tutorials: design

Date: 2026-12-08. Owner: Franco Pestilli. Site: `docs-next` (published at brainlife.github.io/docs-next; the
address it will move to, such as connects.brainlife.io/docs, is a later server change outside this work).

## Intent

Turn each tutorial in `content/tutorial/` into a self-paced course. A learner on their own, with no instructor,
opens it, works through it on real data in the current brainlife interface, understands why each step is done, and
can tell at every step whether they got it right.

The tutorials were rewritten twice already (Patrick Filima, 2026-10-29; Franco, 2026-11-24) for the new interface's
words, but they are still mostly text: 9 of 14 have no images, steps say what to click but rarely what the screen
should look like afterwards, and the background is uneven (long in the diffusion tutorials, thin elsewhere).

## Goals

- Every step matches what the live interface shows today, with the same button and tab names.
- Images and short videos wherever they help: every action has a screenshot or a clip, and every step that produces
  something shows what the output should look like.
- Each step starts with why it is done: the neuroscience or imaging reason, in plain words, with a reference.
- The learner can check themselves: a progress checklist, "you should see" images, short questions with answers
  that open on click, and help for when a step fails.
- One tutorial at a time, each finished and reviewed before the next starts.

## Non-goals

- The rest of the docs site (user guide, CLI, Apps pages). Tutorials come first; other pages later.
- The old `brainlife/docs` site (brainlife.io/docs). It is not updated by this work.
- Changes to the brainlife interface itself (no in-app walkthrough).
- Serving `docs-next` at a brainlife.io address.

## Anti-goals (would make it a failure even if it works)

- Screenshots or clips that show a different interface from the one the learner sees, or names that don't match.
- Background that reads like a textbook chapter and buries the steps. The "why" is short and sits next to the step
  it explains; longer material is linked.
- A tutorial that only works with an instructor, or with data the learner cannot get.
- Media that cannot be refreshed when the interface changes without redoing it by hand.
- Anything in an image or clip that identifies a person: no faces in brain images (use slices and renderings that
  can't be turned into a face), no real names, emails or tokens on screen.

## Approaches considered

1. **Media recorded automatically** from the live interface by a script (screenshots plus short silent clips).
   Consistent, quick to refresh; no narration.
2. **Narrated videos recorded by people**, posted on YouTube. Best teaching; slow to make and goes out of date with
   every interface change.
3. **Both (chosen by Franco).** Approach 1 for every step; existing brainlife talks and lectures embedded in the
   "why" parts; a slot at the top of each tutorial for a narrated overview when someone records one. The tutorial is
   complete without waiting on anyone.

Page style, also chosen by Franco: **course-style pages** (learning goals, time, "why", screenshots, expected
outputs, a progress checklist, self-check questions, help when a step fails), over plain improved pages (no
feedback for the learner) or a walkthrough inside the brainlife interface (much more work and needs interface
changes).

## The tutorial page

Each tutorial has this shape:

1. **Header**: title, one-line purpose, time to complete, level, what you need first (other tutorials, an account),
   and 3–5 learning goals ("by the end you can …").
2. **Overview video slot**: a narrated overview when one exists; otherwise the slot is hidden.
3. **Background**: the science of the whole pipeline in a few short paragraphs and one diagram of the steps
   (inputs → Apps → outputs, with datatypes named), with references.
4. **Steps**, each with:
   - a checkbox and time estimate;
   - **Why**: two to five sentences on why the step is done and what goes wrong without it, with a reference;
   - **Do**: numbered actions, each with a screenshot (the control to use marked) or a short clip;
   - **You should see**: an image of the expected result (a viewer, a plot, a run's status), with what to look for
     in it;
   - **Check yourself**: one or two questions, answers open on click;
   - **If it failed**: the common causes and what to do.
5. **Wrap-up**: what you made, how it connects to the next tutorial, further reading.

Progress (ticked steps) is kept in the learner's browser only (`localStorage`, wrapped so the page works without
it). No accounts, no tracking.

## How the page is built

- Tutorials stay Markdown in `content/tutorial/`, rendered by `lib/markdown.ts` (marked, with MkDocs-style `!!!`
  admonitions already supported).
- New Markdown blocks, added to `lib/markdown.ts` in the same `!!!` style so authors don't write HTML: `!!! why`,
  `!!! see` (you should see), `!!! check` (question with an answer that opens), `!!! failed` (if it failed), and a
  `!!! video` block for clips (local MP4 with poster image, controls, no autoplay, captions underneath) and YouTube
  embeds (youtube-nocookie).
- Step checkboxes, the time line and the learning-goals header come from a small front-matter block per tutorial
  and the step headings; one client component renders progress. `components/EzBidsGuide.tsx` is a precedent for a
  page with its own component.
- Pictures and clips live in the repo: `public/tutorials/<tutorial>/` (screenshots as PNG/WebP, clips as H.264 MP4
  at most a few MB each, a poster frame per clip). Narrated or long videos go to YouTube and are embedded.

## How the media is made

- A capture script (Playwright, in `scripts/`) signs in with a brainlife account and walks the tutorial's steps in
  the live interface, saving each screenshot and recording each clip. Clips are trimmed and encoded with ffmpeg.
  One script per tutorial, re-run when the interface changes.
- Learners' data comes from the public tutorial projects: "Tutorial" (`5e7638f6de643b02832a8246`, 18 datasets) and
  "Brainlife User Tutorial" (`5ae916e7f446980028b15eb3`, 23 datasets). Each tutorial names the project and the
  datasets to copy.
- Long Apps (FreeSurfer, QSIPrep, tractography) are not run during capture: the clip shows launching the run, and
  "you should see" images come from finished runs in the tutorial projects or in a project made for capture.
  Quick Apps may be run live on Franco's account.
- Screenshots hide account details (name, email, avatar) and never show a token.

## Order

1. Introduction to brainlife (every other tutorial builds on it). It also sets the page components, the capture
   script and the style for the rest.
2. Anatomy (T1w preprocessing). 3. Diffusion preprocessing. 4. Diffusion tractography and tractometry.
5. fMRI preprocessing. 6. Network neuroscience, structural. 7. Network neuroscience, functional.
8. Cortex tissue mapping. 9. pRF mapping. 10. Pipelines (anat T1 pipeline tutorial).
11. Tool tutorials: ezBIDS, mobile, AWS, Clairvoy.

Each tutorial is its own pull request, reviewed and merged before the next starts. Franco reads each one as a
learner before it merges.

## Calls made by Claude (open to change)

- **Interface host:** captures and links target connects.brainlife.io, which serves brainlife-lite (brainlife.io
  serves a separate Next.js site). Sign-in stays at brainlife.io/auth, as the interface itself sends it there.
  Captures run against production; if the interface changes while a tutorial's PR is open, re-run its capture
  script before merging.
- **Capture account and where it runs:** run by hand on Franco's laptop with his brainlife token
  (`~/.config/brainlife/jwt`), never in CI and never committed. Account details are masked in every image and
  clip. A dedicated capture account can replace this later without changing the scripts beyond the token.
- **Reference outputs for long Apps:** at the start of each tutorial, check whether the tutorial projects already
  hold finished runs of its pipeline. If not, list the runs needed and ask Franco before launching them (they use
  his compute allocation). The project holding them is public, so learners can open the reference outputs and
  compare, not only look at a picture.
- **Tutorial data:** both tutorial projects are public (checked 2026-12-08). Copying into a new project is checked
  during the Introduction capture; whether a later tutorial's data is there is checked at that tutorial's start.
- **Account creation (Introduction, step A):** no throwaway accounts. The sign-in and sign-up pages are captured
  empty (public pages, no personal data), so they still refresh automatically.
- **Tool tutorials (ezBIDS, mobile, AWS, Clairvoy):** "Why" becomes "What this tool is for"; the rest of the shape
  stays. Whether the separate ezBIDS guide page (`/using_ezBIDS`, `EzBidsGuide.tsx`) merges into the ezBIDS tutorial
  is decided when that tutorial starts. The components built for the Introduction don't depend on it.
- **Repo size:** media is kept small (WebP screenshots, short H.264 clips) and the total is watched against the
  1 GB GitHub Pages limit (`public/img` is already about 72 MB).

- Progress kept in the browser only; no learner accounts or analytics.
- Clips silent with captions; local MP4 rather than YouTube for step clips.
- References: the paper behind each App or method, plus a review where one helps; linked, not reproduced.
- Level and time estimates are written by the author after walking the tutorial once.

## Left to the builder

- The exact Markdown syntax for the new blocks and front matter, within the `!!!` style.
- Image format and sizes, clip length and encoding settings, within "a few MB per clip".
- Which tutorial project datasets each tutorial uses, as long as the learner can copy them.
- Wording of questions and failure help.
