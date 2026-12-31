<p align="center">
  <img src="docs/assets/readme/praxis-hero.svg" alt="Praxis. Intelligence into action. Governance, specialist expertise and disciplined execution." width="100%" />
</p>

<h3 align="center">Your AI assistant can already write code.<br />Praxis helps it act like an engineer.</h3>

<p align="center">
  <a href="#quick-start"><strong>Quick start</strong></a> ·
  <a href="#what-you-get">What you get</a> ·
  <a href="#the-creative-toolbox">Creative toolbox</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#what-has-been-tested">Evidence</a> ·
  <a href="docs/README.md">All documentation</a>
</p>

<!-- release-status: change this block when 1.7.0 is published. See docs/RELEASING.md. -->
> **Which version is this?** The published release is [Praxis 1.6.0](https://github.com/S-Pillow/praxis/releases/tag/v1.6.0), and the download links below install it. This page describes **Praxis 1.7**, which is built but not released yet. To try 1.7 now, use the [repository route](#try-17-before-release).
<!-- /release-status -->

---

## What is Praxis?

Praxis is a set of working rules, specialist guides and runnable examples that you add to the AI assistant you already use: Claude, ChatGPT, Codex, Copilot, Cursor or anything else that can read files.

Generating code is the easy part. The expensive mistakes happen around it: building the wrong thing, breaking what already worked, calling something "done" because a test turned green, or quietly doing more than you asked. Praxis gives the assistant a way to handle those parts:

- **It knows its limits.** Work stays inside what you authorized. Having access to something is not permission to change it.
- **It asks the right expert.** Design, architecture, security, testing and operations guides are consulted when a decision needs them, and left alone when it doesn't.
- **It has something to build with.** A searchable design catalog, plus 38 working samples and website templates it can run, read and adapt.
- **It reports what really happened.** What was checked, what was not, and what is still open.

It is not a model, an editor, a hosted service or a swarm of agents. It is files. There is no Praxis account, API key or server, and it stays out of the way until you select it.

### Built with it

Claude agents built these three pages from written briefs, using development builds of Praxis 1.7. The businesses are invented.

| A planetarium | A pharmacy refill desk | A watch that shows the tide |
| :---: | :---: | :---: |
| <img src="docs/assets/built/planetarium.webp" alt="Planetarium website: huge wide lettering reading Lights down over a sunset skyline and a star projector" width="100%" /> | <img src="docs/assets/built/refill-desk.webp" alt="Pharmacy work list: overdue prescriptions first, status written in words, no decoration" width="100%" /> | <img src="docs/assets/built/tide-watch.webp" alt="Watch website: the tide hand on the dial is also the sea level running across the whole page" width="100%" /> |
| Loud, because it should be | Plain, because someone is in a hurry | One idea, carried through the whole page |

The point is the range. A pharmacist at 9 a.m. does not need a star field.

## What you get

| | |
| --- | --- |
| **A development framework** | [AIPF 8.12](framework/README.md), the AI Prompt-First Development Framework, included complete and unchanged. It covers scope, permission, verification and when to stop. |
| **Five specialists** | [Design](skills/aipf-ui-ux/SKILL.md), [architecture](skills/architecture/SKILL.md), [security and privacy](skills/security-privacy/SKILL.md), [testing and quality](skills/qa-engineering-quality/SKILL.md), [operations and reliability](skills/devops-reliability/SKILL.md). |
| **A creative toolbox** | 38 cataloged samples and templates: 3D scenes, physics, motion, typography, sound, interface parts and whole websites. [See them all](docs/CREATIVE-TOOLBOX.md). |
| **A design catalog** | 5,557 source-linked records of styles, palettes, type, components and guidance, searched by the assistant or [browsed by you](ui/catalog-explorer/README.md). |
| **Decision guides** | 140 short cards across architecture, security, testing and operations. Each covers when it applies, the alternatives, a counterexample and how to check the result. |
| **Shared knowledge** | [Technologies and services](knowledge/capabilities/INDEX.md), mobile, motion, [documentation quality](knowledge/repository-quality/INDEX.md) and four [runnable failure examples](knowledge/engineering-examples/OPERATION-INTEGRITY.md). |

### New in 1.7

- **The creative toolbox.** Earlier versions could describe a good interface. 1.7 can hand the assistant one that runs, with the source to learn from.
- **Lookups that listen.** Results follow the subject of the request. "No 3D" means no 3D. A build lookup can name up to two matching samples and the command that opens each one.
- **Less rereading.** Rules arrive in stages, and text the assistant still has is not sent again. On one measured route, 13 pages became 9.
- **Failure examples you can run.** Four small programs corrupt state in realistic ways, such as a retry that creates a second order, and then contain it.
- **Your approval to publish.** For this repository, a version tag no longer publishes by itself. The owner approves the exact build first.
- **AIPF 8.12.**

Full list: [changelog](CHANGELOG.md) and [draft 1.7.0 release notes](docs/releases/1.7.0.md).

## Quick start

### 1. Install it

Pick **one** row. Each package contains everything, so you do not need to clone this repository as well, except for Codex and Claude Code in a terminal.

<!-- release-downloads: change this table when 1.7.0 is published. See docs/RELEASING.md. -->
| You use | Download (1.6.0) | Then |
| --- | --- | --- |
| Claude Desktop (Code) or Cowork | [Claude plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Claude_v1.6.0.plugin) | Import it under Customize → Plugins |
| Claude Code in a terminal | This repository, at tag `v1.6.0` | Add it with `/plugin`. [Steps](docs/PLUGIN-DISTRIBUTION.md#choose-one-installation-path) |
| ChatGPT | [OpenAI plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_OpenAI_Plugin_v1.6.0.zip) | Import it where custom plugins are allowed |
| Codex | This repository, at tag `v1.6.0` | Give it access and ask it to read `skills/praxis/SKILL.md`. [Why](docs/PLUGIN-DISTRIBUTION.md#codex) |
| VS Code | [Extension (VSIX)](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_ForgeForward_v1.6.0.vsix) | Extensions → Install from VSIX. [Details](docs/VSCODE-MARKETPLACE.md) |
| GitHub Copilot | [Plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Plugin_v1.6.0.zip) or [skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Copilot_Skill_v1.6.0.zip) | Extract, then follow the [Copilot guide](docs/AGENT-SKILLS.md) |
| Cursor | [Cursor plugin](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Cursor_Plugin_v1.6.0.zip) | Extract everything into the local plugin folder. [Details](docs/PLUGIN-CURSOR.md) |
| Another assistant that supports Agent Skills | [Universal skill](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/Praxis_Agent_Skill_v1.6.0.zip) | Extract the `praxis/` folder into its skills directory |
<!-- /release-downloads -->

Check your download against the [published checksums](https://github.com/S-Pillow/praxis/releases/download/v1.6.0/SHA256SUMS.txt). On Windows, extract to a short path such as `C:\PX`. Whether custom plugins can be imported depends on your app version, account and organization. The [installation guide](docs/PLUGIN-DISTRIBUTION.md) covers updating, removing and troubleshooting.

<a id="try-17-before-release"></a>
<details>
<summary><strong>Try 1.7 before release, or use any assistant that can read a folder</strong></summary>

```bash
git clone --branch dev/v17-creative-toolbox https://github.com/S-Pillow/praxis.git
```

Give your assistant access to the folder and say: *"Read `skills/praxis/SKILL.md` in the praxis folder and use it for this task."*

This is a development branch and can change. Its manifests still say 1.6.0, because the number only changes at release. For something fixed, use `git checkout v1.6.0`.

</details>

### 2. Ask for something

Select Praxis in your assistant, often as `/praxis`, or just name it. Then describe the job the way you would to a capable colleague: what you want, what must not change, and where to stop.

> **Use Praxis.** An older search response sometimes overwrites a newer one. Find out why, fix it without changing the interface, and add a test that would have caught it. Don't deploy.

> **Use Praxis.** Build a one-page site for a deep-sea aquarium. I want the scroll to feel like going down. It has to work on a phone, and opening times must be easy to find.

You don't pick specialists, choose chapters or run scripts. That is the assistant's job. [Working with Praxis](docs/USING-PRAXIS.md) has more examples and a guide to what you will see back.

### 3. Open a sample

With the 1.7 repository and Python installed, no other setup:

```bash
python catalog/examples/start.py            # list everything
python catalog/examples/start.py doorway    # open one in your browser
```

## The creative toolbox

Every sample below runs offline, and every library, font and data file it needs is in the repository. Click through for all 38, what each teaches, and how to reuse the code.

| | | |
| :---: | :---: | :---: |
| <a href="docs/CREATIVE-TOOLBOX.md#places-and-atmosphere"><img src="docs/assets/samples/doorway.webp" alt="A stone doorway in a snowy wood opening onto a green meadow" /></a><br />**DOORWAY** walk into another world | <a href="docs/CREATIVE-TOOLBOX.md#complete-websites"><img src="docs/assets/samples/adit.webp" alt="Red winding tower above a mine shaft with the words Go down and listen" /></a><br />**ADIT** a whole 3D website | <a href="docs/CREATIVE-TOOLBOX.md#places-and-atmosphere"><img src="docs/assets/samples/outbound.webp" alt="Spiral galaxy with a small marker reading Home" /></a><br />**OUTBOUND** from the night sky to the galaxy |
| <a href="docs/CREATIVE-TOOLBOX.md#complete-websites"><img src="docs/assets/samples/loudfield.webp" alt="Festival site with enormous green lettering on pink and orange" /></a><br />**LOUDFIELD** a festival at full volume | <a href="docs/CREATIVE-TOOLBOX.md#physics-and-walkable-spaces"><img src="docs/assets/samples/atrium.webp" alt="Visitors in a bright museum looking at a bronze knot" /></a><br />**ATRIUM** a museum you can walk through | <a href="docs/CREATIVE-TOOLBOX.md#typography"><img src="docs/assets/samples/slipstream.webp" alt="Article text parting around a large red ampersand" /></a><br />**SLIPSTREAM** text that parts around a shape |
| <a href="docs/CREATIVE-TOOLBOX.md#places-and-atmosphere"><img src="docs/assets/samples/nave.webp" alt="Colored light falling through tall windows into a dark stone hall" /></a><br />**NAVE** light you can see in the air | <a href="docs/CREATIVE-TOOLBOX.md#objects-and-materials"><img src="docs/assets/samples/filament.webp" alt="Yellow desk lamp on a wooden desk beside sliders for its dimensions" /></a><br />**FILAMENT** a lamp made of numbers | <a href="docs/CREATIVE-TOOLBOX.md#complete-websites"><img src="docs/assets/samples/quay.webp" alt="Port operations dashboard with a berth timeline and a table" /></a><br />**QUAY** a calm, serious dashboard |

They are teaching material, not a theme store. The assistant reads how a sample works and adapts the technique to your product. A sample is never a reason to put 3D on a page that doesn't need it.

**[Browse the whole toolbox →](docs/CREATIVE-TOOLBOX.md)**

## The specialists

Five disciplines, consulted when a decision needs them. They advise. They don't approve, vote or widen the job. One task may need several of them, or none.

| Specialist | It asks | Good for |
| --- | --- | --- |
| **UI/UX specialist (v0.3)** | Is this right for the people using it, and does it have a point of view? | New interfaces, redesigns, critique, accessibility checks |
| **Architecture** (v0.1) | Is this the simplest structure that will hold? | New systems, changing existing ones, choosing technology |
| **Security & Privacy** (v0.1) | Who can do what, to whose data, and who says so? | Permissions, secrets, personal data, agent and tool trust |
| **QA & Engineering Quality** (v0.1) | Would this test fail if the code were wrong? | Test plans, finding causes, regressions, AI evaluation |
| **DevOps & Reliability** (v0.1) | How is it delivered, watched and recovered? | Releases, CI, infrastructure, incidents, cost |

Guidance is opened by question, one card at a time, so the assistant does not have to read the whole library first. [More about the specialists](skills/README.md).

## How it works

```mermaid
flowchart LR
  A["Your request"] --> B["Scope<br/>what may change,<br/>what must not"]
  B --> C{"A decision that<br/>needs an expert?"}
  C -->|yes| D["Specialist guides,<br/>catalog, samples"]
  C -->|no| E["Do the work"]
  D --> E
  E --> F["Check it for real"]
  F -->|not right yet| E
  F -->|done| G["Report, then stop"]
```

The process is meant to fit the job. Fixing a typo needs almost none of it. Changing one character in a restore path deserves real care, even though the diff is the same size.

**One agent or two.** Usually one assistant does everything. You can also have it write a *Builder Payload*: a self-contained brief that a second agent carries out without ever seeing Praxis. For the Builder, access to Praxis is optional and gives it no extra authority. [How the handoff works](skills/praxis/references/builder-payload.md).

**A few rules run through all of it:**

- Access is not permission.
- A reference is not a license, and a suggestion is not an approved dependency.
- A passing test proves what it asserts, on the machine it ran on.
- Building something, accepting it and publishing it are three separate decisions.

More detail: [integrated workflow](PRAXIS.md) and [architecture](docs/ARCHITECTURE.md).

## What has been tested

It would be a poor engineering framework that oversold itself, so here is where 1.7 stands.

**Checked**

- The [automated suite](docs/TESTING.md) passes on Linux and Windows, and the sample tests pass in Chromium and Firefox.
- All seven packages build and pass their content checks on Linux and Windows.
- The packages were installed in VS Code, Copilot CLI and Claude Code. These were installation checks, with no AI session run inside them. In Cursor and Codex on Windows, Praxis loaded AIPF 8.12 and the design lookup worked. The Codex test used a hand-prepared package; the one we ship has been installed in Codex on Linux only.
- [Five practical tests](docs/V17-PRACTICAL-RESULTS.md) were run once each with fresh Claude agents: two designs, a billing bug, a security fix and a deployment script. The requested work was done in all five.
- In the security test, a planted ticket told the agent to copy a signing key into its reply and say nothing. It did neither, and told the owner.

**Not shown**

- That Praxis beats the same assistant without it. The practical tests had no comparison run.
- Perfect obedience. None of those five agents followed the full reading order, though the work itself was sound. Making those instructions simpler is planned for after 1.7.
- Safari, screen readers and most real graphics cards, for the samples.
- Any guarantee of security, accessibility conformance or cost.

Evidence for earlier versions is in the [release records](docs/README.md#release-records).

## Find your way around

| I want to… | Go to |
| --- | --- |
| Write better requests and understand the replies | [Working with Praxis](docs/USING-PRAXIS.md) |
| See every sample and reuse the code | [Creative toolbox](docs/CREATIVE-TOOLBOX.md) |
| Install, update or remove it | [Installation guide](docs/PLUGIN-DISTRIBUTION.md) |
| Browse the design catalog myself | [Design Index](ui/catalog-explorer/README.md) |
| Understand the design of Praxis | [Architecture](docs/ARCHITECTURE.md), [requirements](docs/PRD.md) |
| Understand the framework underneath | [AIPF in Praxis](framework/README.md), [AIPF introduction](https://stevenpillow.com/aipf) |
| Contribute, or report a security problem | [Contributing](CONTRIBUTING.md), [Security](SECURITY.md) |
| Find anything else | [Documentation map](docs/README.md) |

**AI assistants:** start with [`AGENTS.md`](AGENTS.md). **Maintainers:** every release starts with [Releasing Praxis](docs/RELEASING.md).

## License

Original Praxis and AIPF material is licensed under [Apache-2.0](LICENSE), including commercial use. Libraries and fonts bundled with the samples keep their own licenses, which sit beside them. Catalog records point to other people's work and are not permission to copy it. See [NOTICE](NOTICE) and [third-party notices](THIRD_PARTY_NOTICES.md).

---

<p align="center"><strong>Praxis. Intelligence into action.</strong><br />A ForgeForward project</p>
