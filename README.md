<p align="center"><img src=".github/readme/hero.svg" alt="Meet Samvaad. One idea, many ways in." width="100%"></p>

**Samvaad is a learning tool that runs entirely on the student's own device.** It explains one idea in several ways, tracks which explanations are followed by right answers, gives students a place to practise speaking, and lets them explain ideas to people who see things differently.

No OpenAI. No external AI. No pretrained models. No accounts, tracking or dependencies: just HTML, CSS and JavaScript in [`docs/`](docs).

[Tour](#tour) · [How it learns](#how-it-learns) · [Neural network](#the-neural-network) · [Voice](#voice) · [Data](#data-and-privacy) · [Results](#measured-results) · [Limits](#known-limits) · [Publish](#put-it-on-github-pages) · [Test](#run-and-test)

## Tour

| Home | Learn |
| --- | --- |
| ![Home page with one suggestion and four sections](.github/readme/home.png) | ![Lesson on reflection of light, shown as a diagram](.github/readme/lesson.png) |
| One suggestion at a time, always with its reason. Nothing happens without a yes. | 10 Class 8 science ideas, each as a story, an analogy, steps and a diagram, with 5 questions. |

| Express | |
| --- | --- |
| ![Conversation with a skeptic about phases of the Moon](.github/readme/listener.png) | **Three listeners for every idea:** a curious child, a skeptic and a confused friend. Replies branch, then the student reflects on what that listener needed.<br><br>**Prepare** plans sessions and makes calendar files.<br><br>**Reflect** shows "What I know about you", with evidence, and lets the student correct or delete each item. |

## How it learns

<p align="center"><img src=".github/readme/loop.svg" alt="The loop: explain, react, answer a new question, update, then choose the next explanation" width="100%"></p>

- **Bayesian Knowledge Tracing** estimates how well each idea is known.
- **Thompson sampling** chooses the next explanation. It is rewarded only when the student gets a *new* question right.
- It starts from made-up example students and shifts to the student's own results. After four answers for a kind of explanation, both count equally.
- What a student **likes** and what **helps them answer** are kept apart. There is no "learning style".

```mermaid
flowchart LR
  A[Explanation] --> B{How does this sound?}
  B -- Makes sense --> C[New question]
  B -- Too easy --> D[Typed question]
  B -- Too hard --> E[One-line idea + another way]
  B -- Another way --> A
  E --> A
  C --> F{Checked}
  D --> F
  F -- right or not quite --> G[Mastery + what helps]
  F -- not sure --> H[Shown a good answer, not counted]
  G --> A
```

## The neural network

<p align="center"><img src=".github/readme/neural.svg" alt="384 inputs, 16 hidden units and one confidence, leading to right, not sure or not quite" width="100%"></p>

Typed answers are checked by small neural networks written from scratch in [`neural.js`](docs/js/neural.js), including the backpropagation. They are trained in seconds by [`tools/build.mjs`](tools/build.mjs) on 289 example answers written for this project.

It says **"not sure"** instead of guessing, and the student can press **"The checker got this wrong"**, which removes that verdict from everything.

## Voice

<p align="center"><img src=".github/readme/voice.svg" alt="Listen, turn sound into MFCC numbers, then compare with the student's own samples" width="100%"></p>

Samvaad asks before using the microphone. It measures volume, pauses and talking time, and listens for key words the student has recorded three times each. **It never claims to know what was meant or whether it was right.** Read-aloud uses only voices that run on the device.

## Data and privacy

Everything is stored in the browser's IndexedDB. A security policy tells the browser to block connections to any other server.

```mermaid
erDiagram
  students ||--o{ attempts : answers
  students ||--o{ feedback : reacts
  students ||--o{ mastery : has
  students ||--o{ speaking_sessions : practises
  students ||--o{ suggestions : receives
  students ||--o{ plans : approves
  students ||--o{ voice_templates : records
  concepts ||--|{ explanations : has
  concepts ||--|{ questions : has
  questions ||--o{ attempts : "answered in"
```

Made-up example students live in a separate database. The student can delete one pattern, one recording or everything.

## Measured results

| Part | Right | Wrong | Not sure | Caution |
| --- | --- | --- | --- | --- |
| Typed answers, blind set of 79 | **53** | 1 | 25 | Written before the network, but by the same author |
| Same set, without the neural network | 45 | 1 | 33 | |
| Cross-validation, 289 answers | 128 | 14 | 147 | Used to choose the settings |
| Trick answers, 33 | 12 | 3 | 18 | Follows wording, not logic. The simpler model alone made 2 mistakes here |

Key words, on three synthetic voices: 77% of 180 found, with 6% false alarms. The limit was tuned on these clips, so expect worse with real students, noise and accents.

**What the automated tests cover:** the learning maths, the database, all 64 orders of three reactions, 21 other languages and many odd inputs to the answer checker, names in several scripts, double clicks, wrong addresses, 400 random clicks, a fake microphone, blocked outside requests, and loading with the server switched off.

## Known limits

- **No teacher has checked the lessons, and no student has tried them.** Start with [TEACHER_FACTS.md](TEACHER_FACTS.md).
- Not yet tried on real phones, or in Safari, Firefox or Edge.
- **Lessons and answer checking are in English only.** Answers in other languages get "not sure".
- **It does not detect moods or emotions.** It knows a lesson felt too hard only if the student says so.
- It does not understand speech. Listener replies are scripted.
- A website cannot run once it is fully closed.
- Browsers can clear stored data, and there is no backup. Data is not encrypted, so anyone using the same browser profile can see it.

## Put it on GitHub Pages

1. Commit and push `docs/` to the `main` branch.
2. On GitHub, open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, then `main` and `/docs`. Save.
4. After a minute or two, open `https://<username>.github.io/<repository>/`.

Choose `/docs`, not the root: the root holds the old project and its archive.

## Run and test

Needs Node 22 or later. There is nothing to install.

```bash
node tests/serve.mjs
```
```bash
node --test tests/*.test.mjs
```
```bash
node tests/browser-run.mjs
```

The first serves the app at <http://localhost:4173/Samvaad/>. The second runs the logic tests. The third drives the real app in headless Chrome, including IndexedDB, a fake microphone and loading with the server switched off. On a Mac, the voice tests use the `say` command to make speech; elsewhere the browser voice test has no spoken audio and will fail.

**After changing any file in `docs/` or the training examples, run this.** Otherwise installed copies won't update:

```bash
node tools/build.mjs
```

It retrains the answer checker, rewrites `TEACHER_FACTS.md` and updates the offline file list. If you edit `content.js`, also raise `CONTENT_VERSION`.

## How it is organised

| File | Job |
| --- | --- |
| `docs/js/content.js` | 10 concepts: explanations, questions, listeners, facts |
| `docs/js/db.js`, `seed.js` | IndexedDB tables; made-up example students |
| `docs/js/engine.js` | Bayesian Knowledge Tracing, Thompson sampling, question choice |
| `docs/js/neural.js` | Neural network from scratch, and the final verdict on typed answers |
| `docs/js/classifier.js`, `model.js` | Word features and simpler model; all trained weights |
| `docs/js/agent.js` | Patterns, suggestions, planner, `.ics` files |
| `docs/js/voice.js`, `speak.js` | Measurement, MFCC, DTW, microphone; speaking page |
| `docs/js/lesson.js`, `express.js`, `pages.js`, `app.js`, `ui.js` | Interface |
| `docs/sw.js` | Offline support |
| `tools/training.mjs` | Hand-written training and held-out answers |

## Decisions made along the way

**Design.** The opening sequence, colours, particle background, dashboard tiles and dock follow the original homepage. "Your cognitive twin" became "One idea, many ways in", because the app is not a twin of anyone. Small grey text is lighter so it is readable. The original fonts (Inter and Newsreader) were fetched when the old site was built and are not in this repository, so the app uses them if installed and otherwise the bundled Geist and a local serif. To restore them, add the font files to `docs/fonts/` and an `@font-face` rule to `styles.css`.

**Study time.** The app does not ask for a free time slot. It is meant to be there whenever the student is on their device, so suggestions are for *now*: "Yes" starts the activity and "Change it" can plan it for later, which also saves a calendar file. Alerts are optional and work while Samvaad is open behind other windows. A website cannot run once it is fully closed. On a computer, Chrome and Edge can start an installed app at sign-in.

**Data.** One learner per browser profile. Mock students live in a separate database (`samvaad-mock`), and every row is flagged. An extra table, `voice_templates`, holds key-word samples as MFCC numbers. Perspective sessions are stored in `speaking_sessions`. Mastery is recalculated from stored answers, so deleting or disputing an answer takes full effect.

**Mastery.** BKT settings were chosen by hand (learn 0.15, slip 0.10, guess 0.25 for choice, 0.10 for typed and 0.50 for repeated questions). They are not fitted to real students. "Not sure" answers don't count.

**Choosing explanations.** Mock data counts as four answers per kind, so the student's own results carry equal weight after four. Only the first *new* question after an explanation counts as a reward. Reactions are shown but don't steer the choice. A correction adds two imaginary answers.

**Answer checker.** Each typed question has three small neural networks and one logistic-regression model, and their confidence is averaged. The networks alone judged more answers but were overconfident, so they were not used by themselves. The 85% limit was chosen by cross-validation, not on the blind set. The app says "not sure" below that limit, when almost no word is familiar, or when a known word is negated in a new way.

**Voice.** Volume is relative to the microphone's maximum. A pause is 0.3 seconds or more. Echo and noise processing are requested off so that volume is meaningful. Sound is kept only if the student presses "Keep recording".

**Privacy.** A Content-Security-Policy tells the browser to block connections to any other server. The web host can still see that the files were downloaded.

---

The rest of this repository (`app/`, `components/`, `lib/`, `supabase/` and so on) is the earlier Next.js version, which uses Azure, Supabase and PostHog. The new app shares no code with it. See [LEGACY_README.md](LEGACY_README.md).
