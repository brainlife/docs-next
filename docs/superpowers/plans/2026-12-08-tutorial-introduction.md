# Self-paced tutorial 1: Introduction to brainlife — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild `content/tutorial/introduction-to-brainlife.md` as the first course-style, self-paced tutorial, and
build the shared pieces every later tutorial reuses (new Markdown blocks, tutorial header, progress checklist, video,
capture scripts).

**Architecture:** Tutorials stay Markdown. `lib/markdown.ts` gains new `!!!` blocks and reads a small front-matter
block; `app/docs/[...slug]/page.tsx` renders a tutorial header and a client progress component when the page has
front matter. Media is captured from the live interface (connects.brainlife.io) by Playwright scripts in
`scripts/capture/`, encoded with ffmpeg, and stored in `public/tutorials/introduction/`.

**Tech Stack:** Next.js 16 (static export), TypeScript, marked 15, Tailwind 4, Node 25 `node:test` (type stripping),
Playwright (new devDependency, for capture only), ffmpeg (on the author's machine).

**Spec:** `docs/superpowers/specs/2026-12-08-self-paced-tutorials-design.md`

## Global Constraints

- Site: `docs-next` only. Interface host in links and captures: `https://connects.brainlife.io`; sign-in pages at `https://brainlife.io/auth/`.
- Practice data: public project "Tutorial" `5e7638f6de643b02832a8246` (its `neuro/anat/t1w` datasets).
- Progress is kept only in the learner's browser (`localStorage`), and the page works when storage is unavailable.
- Step clips: H.264 MP4, silent, captions on the page, a poster image each, at most 5 MB per clip. Screenshots: WebP, at most 400 KB each.
- Step clips are local files; YouTube only for narrated or long videos, embedded from `youtube-nocookie.com`.
- No account details on any image or clip (name, email, avatar masked), never a token; no faces in brain images.
- Capture runs by hand on Franco's machine with the token in `~/.config/brainlife/jwt`; never in CI, never committed.
- No new runtime dependencies. One new devDependency: `playwright`.
- Each step's button and tab names must match brainlife-lite as deployed; check them against `~/git/brainlife/brainlife-lite/src` and the live site.
- Workspace rules: branch `tutorials-self-paced`, pull request for review, no deploys.

## Review Focus

1. **Storage blocked** (private window, blocked site data): the checklist still renders and ticks, nothing throws, progress just isn't kept. Test in Task 3.
2. **A clip that doesn't load** (slow link, missing file): the poster and caption still show and nothing autoplays. `preload="none"`, `poster` set. Test in Task 2.
3. **Dark mode**: every new box is readable in dark mode; each block's classes include `dark:` variants. Test in Task 2.
4. **Phone width**: videos and embeds scale to the column, with no horizontal scroll. `w-full` on video, `aspect-video w-full` on iframes. Test in Task 2.
5. **The learner's screen differs from the capture** (interface changed): the header shows "Screens captured on <date>", and each step names the button text as well as showing it. Test in Task 3; wording checked in Task 6.

---

### Task 1: Make the Markdown pipeline testable

**Files:**
- Modify: `lib/markdown.ts:1-4` (imports)
- Modify: `tsconfig.json` (`compilerOptions.allowImportingTsExtensions: true`)
- Modify: `package.json` (script `"test": "node --test tests/"`)
- Create: `tests/markdown.test.mjs`

**Interfaces:**
- Produces: `npm test` runs every `tests/*.test.mjs` with Node's runner; tests import `../lib/markdown.ts` directly.

- [ ] **Step 1: Write the test that records today's behaviour**

```js
// tests/markdown.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { processMarkdown } from '../lib/markdown.ts';

test('a tip admonition renders its title and body', () => {
    const { html } = processMarkdown('!!! tip "Linking Accounts"\n    Connect providers.\n');
    assert.match(html, /Linking Accounts/);
    assert.match(html, /Connect providers\./);
    assert.match(html, /border-emerald-500/);
});

test('the first h1 is the page title', () => {
    assert.equal(processMarkdown('# Introduction to brainlife.io\n\ntext').title, 'Introduction to brainlife.io');
});
```

- [ ] **Step 2: Run it and see it fail**

Run: `npm test`. Expected: fails with `Cannot find package '@/components'` (alias imports don't resolve under Node).

- [ ] **Step 3: Change the two imports**

`import type { TocHeading } from '../components/TableOfContents';` and `import { getAssetPath } from './basePath.ts';`. Add `allowImportingTsExtensions: true` to `tsconfig.json` (already `noEmit`).

- [ ] **Step 4: Run tests and a build**

Run: `npm test` → 2 pass. Run: `npm run build` → completes (a static export in `out/`).

- [ ] **Step 5: Commit** — `git commit -m "test: run lib/markdown.ts under node:test"`

---

### Task 2: New tutorial blocks

**Files:**
- Modify: `lib/markdown.ts` (`parseAdmonitions`: new types before the generic box)
- Create: `lib/tutorialBlocks.ts` (HTML for each block)
- Test: `tests/tutorialBlocks.test.mjs`

**Interfaces:**
- Consumes: `getAssetPath` from `./basePath.ts`.
- Produces (all return an HTML string; `body` is already-indented Markdown with the indentation removed, and stays Markdown for marked to render):
  - `whyBlock(title: string, body: string): string`, for `!!! why ["Title"]`. Default title "Why".
  - `seeBlock(title: string, body: string): string`, for `!!! see`. Default title "You should see".
  - `checkBlock(question: string, body: string): string`, for `!!! check "Question"`. A `<details>` with the summary `Check yourself: <question>` and the answer inside.
  - `failedBlock(title: string, body: string): string`, for `!!! failed`. A `<details>` titled "If it failed", closed.
  - `videoBlock(caption: string, body: string): string`, for `!!! video "Caption"`. The body holds `src: /tutorials/...mp4` and `poster: /tutorials/...webp`, or `youtube: <id>`.
  - `escapeHtml(text: string): string`

- [ ] **Step 1: Write the failing tests**

```js
// tests/tutorialBlocks.test.mjs (imports processMarkdown from ../lib/markdown.ts)
test('why block', () => {
    const { html } = processMarkdown('!!! why\n    Brains sit at different angles.\n');
    assert.match(html, /data-block="why"/); assert.match(html, />Why</); assert.match(html, /different angles/);
});
test('see block default title', () => assert.match(processMarkdown('!!! see\n    x\n').html, /You should see/));
test('check block is a details with the question as summary', () => {
    const { html } = processMarkdown('!!! check "Why align first?"\n    Because ...\n');
    assert.match(html, /<details[^>]*data-block="check"/); assert.match(html, /<summary[^>]*>Check yourself: Why align first\?<\/summary>/);
});
test('failed block is closed details', () => {
    const { html } = processMarkdown('!!! failed\n    Open the logs.\n');
    assert.match(html, /<details[^>]*data-block="failed"/); assert.doesNotMatch(html, /<details[^>]*open/);
});
test('local clip: controls, no autoplay, preload none, poster, full width, caption', () => {
    const { html } = processMarkdown('!!! video "Copy a dataset"\n    src: /tutorials/introduction/copy.mp4\n    poster: /tutorials/introduction/copy.webp\n');
    assert.match(html, /<video[^>]*controls/); assert.doesNotMatch(html, /autoplay/);
    assert.match(html, /preload="none"/); assert.match(html, /poster="\/tutorials\/introduction\/copy\.webp"/);
    assert.match(html, /class="[^"]*w-full/); assert.match(html, /type="video\/mp4"/); assert.match(html, /Copy a dataset/);
});
test('youtube clip uses the no-cookie host and scales', () => {
    const { html } = processMarkdown('!!! video "Overview"\n    youtube: mY3_bmt_e80\n');
    assert.match(html, /https:\/\/www\.youtube-nocookie\.com\/embed\/mY3_bmt_e80/); assert.match(html, /aspect-video w-full/);
});
test('every new box has dark-mode classes', () => {
    for (const t of ['why', 'see', 'check "q"', 'failed']) assert.match(processMarkdown(`!!! ${t}\n    x\n`).html, /dark:/);
});
test('captions are escaped', () => {
    assert.doesNotMatch(processMarkdown('!!! video "<b>x</b>"\n    youtube: abc\n').html, /<b>x<\/b>/);
});
```

- [ ] **Step 2: Run** `npm test` → the new tests fail (`data-block` missing).

- [ ] **Step 3: Implement the five builders in `lib/tutorialBlocks.ts` and dispatch to them from `parseAdmonitions` by `type`**

Use the brainlife tokens already used by the generic box (`bl-accent`, `bl-band`, `bl-ink`, `bl-line`), plus `dark:` variants as the existing warning/tip boxes do. A video with neither `src` nor `youtube` renders nothing; log a warning at build time.

- [ ] **Step 4: Run** `npm test` → all pass; `npm run lint` → clean.

- [ ] **Step 5: Commit** — `git commit -m "feat: why, see, check, failed and video blocks for tutorials"`

---

### Task 3: Tutorial header, step timing and the progress checklist

**Files:**
- Create: `lib/tutorialMeta.ts` (front matter and step headings)
- Create: `components/TutorialHeader.tsx` (server component)
- Create: `components/TutorialProgress.tsx` (`'use client'`)
- Create: `lib/progressStore.ts` (pure storage logic, no React)
- Modify: `lib/markdown.ts` (`processMarkdown` returns `tutorial?: TutorialMeta`; step headings get attributes)
- Modify: `app/docs/[...slug]/page.tsx` (render the header and progress when `tutorial` is set)
- Test: `tests/tutorialMeta.test.mjs`, `tests/progressStore.test.mjs`

**Interfaces:**
- Produces:
  - `interface TutorialMeta { title: string; summary: string; time: string; level: string; before: string[]; goals: string[]; captured: string; overviewYoutube?: string }`
  - `parseTutorialMeta(raw: string): { meta: TutorialMeta | null; body: string }`. Front matter sits between `---` lines at the very top, as `key: value` lines and `- item` lists under `before:` and `goals:`. No YAML library.
  - Step headings: `## Step N: Title {time=10 min}` renders as an `h2` with `data-step="N"` and `data-time="10 min"`, the `{time=…}` text removed. The step's TOC entry text drops it too.
  - `progressStore(storage: Pick<Storage,'getItem'|'setItem'> | null, key: string)` returns `{ load(): string[]; save(done: string[]): void }`. It never throws: if storage is null or a call throws, `load` returns `[]` and `save` does nothing.
  - Storage key `bl-tutorial:<slug>`, value a JSON array of step numbers.
  - `<TutorialProgress slug={string} />` finds `[data-step]` headings after mount, puts a checkbox in each with the label "Done", and shows a sticky line "N of M steps done".
  - `<TutorialHeader meta={TutorialMeta} />` shows the summary, time, level, "Before you start" list, "By the end you can" list, the overview video when `overviewYoutube` is set, and "Screens captured on <captured>".

- [ ] **Step 1: Write the failing tests**

```js
// tests/tutorialMeta.test.mjs
const raw = '---\ntitle: Introduction to brainlife\nsummary: Your first project.\ntime: 60 min\nlevel: Beginner\ncaptured: 2026-12-09\nbefore:\n- A web browser\ngoals:\n- Create a project\n- Run an App\n---\n# Introduction to brainlife\n';
test('front matter is read and removed', () => {
    const { meta, body } = parseTutorialMeta(raw);
    assert.deepEqual(meta.goals, ['Create a project', 'Run an App']); assert.equal(meta.time, '60 min');
    assert.equal(meta.captured, '2026-12-09'); assert.ok(body.startsWith('# Introduction'));
});
test('no front matter, no meta', () => assert.equal(parseTutorialMeta('# Page\n').meta, null));
test('step heading carries number and time', () => {
    const { html, headings } = processMarkdown('## Step 2: Copy the data {time=5 min}\n');
    assert.match(html, /data-step="2"/); assert.match(html, /data-time="5 min"/);
    assert.doesNotMatch(html, /\{time=/); assert.equal(headings[0].text, 'Step 2: Copy the data');
});
// tests/progressStore.test.mjs
test('round trip', () => { const m = new Map(); const s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
    progressStore(s, 'k').save(['1','3']); assert.deepEqual(progressStore(s, 'k').load(), ['1','3']); });
test('blocked storage never throws', () => { const bad = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); } };
    assert.deepEqual(progressStore(bad, 'k').load(), []); assert.doesNotThrow(() => progressStore(bad, 'k').save(['1'])); });
test('null storage and junk values', () => { assert.deepEqual(progressStore(null, 'k').load(), []);
    assert.deepEqual(progressStore({ getItem: () => '{bad', setItem() {} }, 'k').load(), []); });
```

- [ ] **Step 2: Run** `npm test` → the new tests fail.

- [ ] **Step 3: Implement** `parseTutorialMeta`, the step-heading handling in the `renderer.heading` of `processMarkdown`, `progressStore`, the two components and the page change. `TutorialProgress` reads `window.localStorage` inside `try`, so a throw passes `null`.

- [ ] **Step 4: Run** `npm test`, `npm run lint`, `npm run build` → all pass. Then `npm run dev` and open a scratch page with front matter: tick a step, reload, and it stays ticked. In a private window it ticks but isn't kept. At 375 px wide there's no horizontal scroll.

- [ ] **Step 5: Commit** — `git commit -m "feat: tutorial header, step times and a progress checklist kept in the browser"`

---

### Task 4: Capture toolkit

**Files:**
- Modify: `package.json` (devDependency `playwright`, pinned exact; script `"capture": "node scripts/capture/run.mjs"`)
- Create: `scripts/capture/session.mjs`, `scripts/capture/media.mjs`, `scripts/capture/run.mjs`
- Modify: `.gitignore` (`scripts/capture/.raw/`)
- Test: `tests/captureMedia.test.mjs`

**Interfaces:**
- Produces:
  - `openSession({ baseUrl = 'https://connects.brainlife.io', signedIn = true, width = 1440, height = 900 }) → { page, context, close() }`. When signed in, it reads the token from `~/.config/brainlife/jwt` and sets `localStorage.jwt` before the first navigation (the way brainlife-lite's `AuthContext` stores it). Every page gets a mask stylesheet that blurs the account name, email and avatar; the selectors come from brainlife-lite's header and user menu.
  - `shot(page, name, { outDir, clip?, highlight? })` writes `<outDir>/<name>.webp`. `highlight` is a selector that gets an outline ring for the shot.
  - `startClip(context)` / `endClip(page, name, { outDir, trimStart?, trimEnd? })` record with Playwright `recordVideo`, then write `<name>.mp4` and `<name>.webp` (the poster frame).
  - `encodeArgs(input, output, { trimStart = 0, trimEnd }) → string[]` is the ffmpeg argument list: H.264, `-an`, `-movflags +faststart`, `crf 28`, scaled to a width of 1280.
  - `run.mjs <tutorial> [--phase launch|results]` imports `scripts/capture/<tutorial>.mjs` and calls its `default({ session, shot, startClip, endClip, phase, outDir: 'public/tutorials/<tutorial>' })`, then prints each file and its size. It exits non-zero if a screenshot is over 400 KB or a clip over 5 MB.

- [ ] **Step 1: Write the failing test**

```js
test('encode args make a silent, web-ready H.264 clip', () => {
    const a = encodeArgs('in.webm', 'out.mp4', { trimStart: 1.5 });
    assert.ok(a.includes('-an')); assert.ok(a.includes('libx264')); assert.ok(a.includes('+faststart'));
    assert.deepEqual(a.slice(a.indexOf('-ss'), a.indexOf('-ss') + 2), ['-ss', '1.5']); assert.equal(a.at(-1), 'out.mp4');
});
```

- [ ] **Step 2: Run** → it fails (module missing).
- [ ] **Step 3: Implement** the three modules. Install the dependency with `npm i -D -E playwright`; its browsers are already in `~/Library/Caches/ms-playwright`.
- [ ] **Step 4: Run** `npm test` → pass. Smoke test: a throwaway tutorial module that shots `https://brainlife.io/auth/` signed out, plus one signed-in shot of the dashboard. Open both and confirm the account name and avatar are blurred. Delete the throwaway module and its files.
- [ ] **Step 5: Commit** — `git commit -m "feat: capture scripts for tutorial screenshots and clips"`

---

### Task 5: Capture the Introduction

**Files:**
- Create: `scripts/capture/introduction.mjs`
- Create: `public/tutorials/introduction/*` (generated media)

**Interfaces:**
- Consumes: the Task 4 toolkit.
- Produces: the media names Task 6 uses. One `name` per bullet below; screenshots are `.webp`, clips are `.mp4` plus a `.webp` poster.

The capture project is a private project named `Introduction tutorial (capture)` on Franco's account, made by the script if it doesn't exist; its id is printed. The App is FSL Anat (T1) `5e3c87ae9362b7166cf9c7f4` on the "Tutorial" project's first `neuro/anat/t1w` dataset.

Phase `launch` (minutes):
- `signin` (signed out, https://brainlife.io/auth/), `signup` (the empty sign-up form)
- `dashboard`, `my-projects`
- `create-project` (the modal filled with the example title and description; a clip of the same, `create-project-clip`)
- `project-tabs` (the five numbered tabs, highlighted)
- `data-menu` (the Project Data menu open), then a clip `copy-dataset-clip` (copy from "Tutorial" to the capture project) and the shot `data-table-after-copy`
- `stage-to-process`, `app-search`, `app-settings`, `app-inputs`, `app-outputs`; clip `launch-app-clip` (from selecting the dataset to the run starting)
- `run-requested` (status of the new run)

Phase `results` (run it after the FSL Anat run finishes, about 30–60 minutes later):
- `run-finished`, `run-logs`, `run-results`
- `visualize-menu`, then the viewer: `viewer-axial` and `viewer-three-planes` (choose slices without the face: axial at mid-brain, never a mid-sagittal head view), clip `viewer-clip` (scroll through slices)
- `dataset-provenance`, `dataset-tags`

- [ ] **Step 1: Check the names.** Before writing selectors, look up each button and tab label used above in `~/git/brainlife/brainlife-lite/src` (for example `grep -rn "Stage to process" src`) and on the live site. Write down every label that differs from the current tutorial text; Task 6 uses the live labels.
- [ ] **Step 2: Write `introduction.mjs`** with the two phases. Use role and text selectors (`getByRole('button', { name: 'Add App' })`), not CSS classes.
- [ ] **Step 3: Run** `npm run capture -- introduction --phase launch`. Expected: every file listed with its size, exit 0. Open each image: the labels match the live site, nothing personal shows.
- [ ] **Step 4: Wait for the run** (check its status on connects.brainlife.io), then run `npm run capture -- introduction --phase results` and open each image the same way. Check that no viewer image shows a face.
- [ ] **Step 5: Commit** — `git commit -m "media: Introduction tutorial screenshots and clips (captured <date>)"`

---

### Task 6: Rewrite the Introduction

**Files:**
- Modify: `content/tutorial/introduction-to-brainlife.md` (full rewrite)
- Modify: `lib/docsNavigation.ts` only if the title changes
- Test: `tests/introduction.test.mjs`

**Interfaces:**
- Consumes: the blocks (Task 2), front matter and step headings (Task 3), media names (Task 5).

Content, in order (copy is the author's; these are the decisions):
- Front matter: time is measured when walking it in Step 3 (about 60–90 min, including the wait for the run); level is Beginner; `before` is a web browser and an email or institutional login; 4–5 goals (create an account and project, copy open data, run an App, check the result in a viewer, read a dataset's provenance); `captured` is the Task 5 date; no `overviewYoutube` unless a brainlife introduction video is found on the brainlife YouTube channel.
- Background: what brainlife is for (reproducible analysis: data typed by datatype, analyses as versioned Apps, every output carrying its provenance), with one diagram of project → data → App → output → viewer/provenance (an SVG drawn for this page in `public/tutorials/introduction/`). References: Hayashi et al., *Nature Methods* 21:809–813 (2024); Botvinik-Nezer et al., *Nature* 582:84–88 (2020) for why provenance matters; Gorgolewski et al., *Scientific Data* 3:160044 (2016) for BIDS.
- Steps: `## Step 1: Sign in {time=…}`, then Create a project, Copy practice data, Run FSL Anat, Wait for and read the run, Look at the result, Read the provenance. Each step has a `!!! why`, numbered actions with that step's shots and clips, a `!!! see`, one or two `!!! check`, and a `!!! failed`.
- Run FSL Anat's "why" covers what AC-PC alignment, bias-field correction and brain extraction each fix and why later tools need them, citing Jenkinson et al., *NeuroImage* 62:782–790 (2012).
- The "see" for the viewer says what a good result looks like (the brain upright, mid-line vertical, even intensity, the skull removed) and what a bad one looks like.
- Wrap-up: what was made, then links to the next tutorials as they are today.
- Every link to the interface uses `https://connects.brainlife.io`; there are no `../img/` references left.

- [ ] **Step 1: Write the failing test** against the built page:

```js
// tests/introduction.test.mjs: reads out/docs/tutorial/introduction-to-brainlife/index.html (build with NEXT_PUBLIC_BASE_PATH='')
test('every step has why, see, check and failed', () => { /* count data-step headings; each section between headings has one data-block="why", "see", "failed" and at least one "check" */ });
test('every image and clip exists and is within budget', () => { /* each /tutorials/introduction/ src and poster resolves to a file in public/; .webp ≤ 400 KB, .mp4 ≤ 5 MB */ });
test('no old images or old host links', () => { /* no "/img/" src; no href to "https://brainlife.io/project" */ });
test('the header shows the capture date', () => { /* matches /Screens captured on \d{4}-\d{2}-\d{2}/ */ });
```

- [ ] **Step 2: Run** `NEXT_PUBLIC_BASE_PATH='' npm run build && npm test` → the new tests fail.
- [ ] **Step 3: Write the tutorial.**
- [ ] **Step 4: Walk it as a learner.** Build, open the page, and follow every step on connects.brainlife.io with a fresh project, timing each step and filling in the `{time=…}` values. Fix any step that doesn't match. Run `npm test` → all pass; `npm run lint` → clean.
- [ ] **Step 5: Commit and open the PR.** `git commit -m "docs: Introduction tutorial as a self-paced course"`; push `tutorials-self-paced`; `gh pr create -R brainlife/docs-next` with reviewers `nicoalee` and `tjgrafft`. The body links the spec and plan and includes three screenshots of the new page. Franco reads it as a learner before merging.
