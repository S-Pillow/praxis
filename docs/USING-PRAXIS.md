# Working with Praxis

How to ask, what you will see back, and what to do when something looks wrong. For installing, see the [installation guide](PLUGIN-DISTRIBUTION.md).

**On this page:** [Select it](#select-it) · [Ask well](#ask-well) · [Requests to copy](#requests-to-copy) · [What you will see](#what-you-will-see) · [Reading the report](#reading-the-report) · [One agent or two](#one-agent-or-two) · [Browse the design catalog](#browse-the-design-catalog) · [When something goes wrong](#when-something-goes-wrong)

## Select it

Praxis does nothing until you choose it. That is deliberate: you don't want a development framework joining in when you ask for a dinner recipe.

- **From a menu:** pick Praxis from your assistant's skills or type `/praxis`. Some apps show it with a prefix, as in `/praxis:praxis`.
- **In words:** start with "Use Praxis."
- **From a folder:** "Read `skills/praxis/SKILL.md` in the praxis folder and use it for this task."

To check that it loaded, ask: *"Which AIPF version and which specialists do you have? Change nothing."* Praxis 1.6.0 answers 8.11, and 1.7 answers 8.12. Both list five specialists.

## Ask well

You don't need special wording. Four things make the biggest difference:

| Say | Because | For example |
| --- | --- | --- |
| **The result you want** | It can then judge whether it got there | "Staff can see which refills are late" |
| **What must not change** | It protects what you name, and guesses less | "Keep the current login and the green" |
| **How far to go** | Permission to edit is not permission to publish | "Fix it and run the tests. Don't deploy" |
| **What you already know** | It saves an investigation | "It only happens on slow connections" |

You can leave out which specialist to use, which chapter applies and which scripts to run. If you have a requirements document, point to it. If you don't, a small job doesn't need one.

**The verb matters.** "Build a 3D hero" gets you a page. "Look up a 3D hero" gets you references and links, with no files changed. Both are correct answers to what was asked, so if you want to see something move, say "build" or "open a sample".

Taste is welcome. "Loud, like a gig poster" and "so calm you forget it is there" are both useful instructions.

## Requests to copy

**Build something people will look at**

> Use Praxis. Build a website for a small ceramics studio: what we make, class times, how to book. Warm and a bit imperfect, not a template. It must work on a phone and with a keyboard. Show me the running page before you call it finished.

**Improve something that exists**

> Use Praxis. This settings page confuses people. Improve the order and the wording. Keep our colors, type and every existing feature. List anything you would change but didn't.

**Find a bug properly**

> Use Praxis. Customers are sometimes charged twice. Reproduce it before you change anything, explain the cause, fix it, and add a test that fails on the old code.

**Check security without touching anything**

> Use Praxis. Review how this service decides who can download a file. Read only. Tell me what is actually exploitable, what only looks bad, and what you could not check.

**Make a decision**

> Use Praxis. We are thinking of splitting this app into services. Argue for the simplest option that would work, including leaving it alone. Say what would change your mind.

**Prepare a release**

> Use Praxis. Work out what has to be true before we can ship this, check what you can, and give me the rest as a list. Do not publish anything.

**Hand work to another agent**

> Use Praxis to write a self-contained Builder Payload for the approved dashboard. The Builder will not have Praxis or this conversation. Stop when the payload is ready.

## What you will see

1. **It gets its bearings.** It reads the rules that apply, then your project. On a first task this can take a while, and some of the reading is long.
2. **It settles the scope.** What it will change, what it will leave alone, and anything that is really your decision. If it can proceed safely, it should do so without a questionnaire.
3. **It consults a specialist if one would help.** For design work this usually includes one catalog lookup, sometimes with a sample to study.
4. **It does the work**, checking as it goes.
5. **It reports, then stops.** It should not wander off into the next task.

Small jobs should feel small. If a typo turns into a ceremony, say so: "This is a one-line fix. Just do it."

## Reading the report

A good report separates things that are easily blurred:

| It says | It means |
| --- | --- |
| Implemented | The change is made |
| Tested | Something specific was checked. Look for what, and where |
| Not verified | Nobody has checked. This is information, not failure |
| Accepted | You said yes. The assistant can't decide this for you |
| Published | It is live, which needs its own go-ahead |

When a claim matters, ask: *"How do you know?"* You should get a command, a result or something you can look at. If you get reassurance instead, push.

Praxis improves the odds. It does not make an assistant infallible, and in [practical tests](V17-PRACTICAL-RESULTS.md) agents skipped parts of the reading order while still doing the job. Keep your own judgment switched on, especially for security, money and other people's data.

## One agent or two

**One agent** is the normal way. The same assistant plans, builds and checks.

**Two agents** helps when the one doing the work can't have the whole conversation, or when you want a clean separation. The first writes a *Builder Payload* with everything needed: the goal, limits, design decisions, tests and where to stop. The second carries it out and reports back. It doesn't need Praxis. If it happens to have access, that is optional and gives it no extra authority.

Preparing a folder is not the same as giving the Builder access to it. Check that it can open what the payload refers to.

## Browse the design catalog

The assistant searches the catalog for you. If you would like to look around yourself, run this from a copy of the repository:

```bash
python ui/catalog-explorer/server.py --port 8765
```

Then open `http://127.0.0.1:8765/`. You can search, filter, save references and copy a short brief to paste into any assistant. It runs only on your computer. [Design Index guide](../ui/catalog-explorer/README.md).

A catalog record points to somebody's work. It does not give you their photos, fonts or code.

<details>
<summary><strong>Running the lookups yourself</strong></summary>

From the top folder of the repository, with Python 3:

```bash
python scripts/recommend_design.py --mode build --platform web -- "Build a financial dashboard with readable tables"
python scripts/search_catalog.py --limit 3 -- "keyboard focus"
python scripts/check_contrast.py "#7F1D1D" "#FEE2E2" --minimum 4.5
```

The first returns up to three references by default, and may add up to two runnable samples. `--mode` is `build`, `critique` or `audit`. Add `--decision motion` (or `typography`, `graphics` and others) to focus it, or `--form template` to ask for one kind of resource. The full contract is in [catalog search](../catalog/SEARCH.md). The contrast check tests one pair of solid colors, not a whole page.

</details>

## When something goes wrong

| What you see | Try this |
| --- | --- |
| Praxis isn't in the menu | Check that skills or plugins are allowed on your account. Restart the app completely, not just the window |
| It appears twice, or an old version answers | Two copies are installed. Remove one and restart |
| The assistant says it can't run the lookup | It needs Python and permission to run commands. In VS Code, use Agent mode rather than Ask mode. The guides still work without it |
| A sample opens as a blank page | Open it with `python catalog/examples/start.py <name>` instead of double-clicking the file |
| `python` isn't found | Try `python3`, or `py` on Windows |
| Files are missing after extracting on Windows | The path was too long. Extract to something short such as `C:\PX` |
| The design suggestions don't fit | Say so and name what you want. They are suggestions, and rejecting all of them is allowed |
| It is doing too much | "Stop. Smallest change that fixes this." |
| It stopped and is waiting | It should say what it needs and from whom. If it doesn't, ask: "What exactly do you need from me?" |

Still stuck? [Open an issue](https://github.com/S-Pillow/praxis/issues) with your app, its version and what happened. Leave out passwords, keys and private data. For security problems use the [private route](../SECURITY.md).
