# Contributing to Praxis

Contributions should make Praxis more useful in practice, without weakening the rules it incorporates or claiming more than the evidence shows.

## Boundaries

- Read [AGENTS.md](AGENTS.md), the [approved product requirements](docs/PRD.md), and the [architecture](docs/ARCHITECTURE.md) before changing behavior. Load the applicable AIPF path through the unified entry.
- Keep work within the current authorization. A specialist, a repository permission, a green test, or an AI recommendation is not authority to expand scope or release.
- Preserve the standalone AIPF product and the exact incorporated framework projection unless an explicitly approved framework-integration change establishes a new identity.
- Preserve existing tests and historical evidence. Add targeted positive and negative regression scenarios for changed behavior; do not weaken assertions or overwrite the original evidence to obtain a pass.
- Do not include credentials, private application data, unreviewed personal paths, or third-party materials without appropriate rights. See [third-party notices](THIRD_PARTY_NOTICES.md).

## Make a change

1. Branch from the branch your work belongs to. Published work is on `main`; 1.7 is on `dev/v17-creative-toolbox` until it is released.
2. Keep the change small enough to review. Implementation, verification and release are separate steps.
3. Run the tests from the full repository root. Commit first, because the packaging tests read the last commit.

   ```bash
   python -m unittest discover -s tests -v
   ```

4. Open a pull request for the owner's review. Say what you checked and what you could not.

The [testing guide](docs/TESTING.md) lists the other suites and the files whose exact content is pinned. If you can't run a check, say so.

## Add a sample

Samples live in `catalog/examples/`, each with a record in `catalog/entries/`. A new one needs to:

- run offline from its own folder, reusing the shared libraries where they fit;
- work with a keyboard, respect reduced motion where it moves, and fail with a readable message when a feature such as WebGL is missing;
- keep the license and source of anything it includes, and appear in [third-party notices](THIRD_PARTY_NOTICES.md);
- have a browser test, and be opened and looked at. A passing test can't tell you that it's ugly;
- appear in the [toolbox guide](docs/CREATIVE-TOOLBOX.md).

Some catalog records point to the commit that introduced their sample, so merge that work with a merge commit, not a squash or rebase.

## Catalog enrichment

The four enrichment workflows are manually dispatched verification jobs. They check out the pinned upstream source, regenerate metadata in an ephemeral checkout, run the regression suite, and fail if tracked content differs. They do not commit or push. A drift failure is a review signal, not authorization to update catalog data. Reproduce the relevant enrichment script locally using the pinned upstream checkout specified in its workflow, review provenance, rights, the exact diff and regression results, and submit any intended catalog changes through a pull request. No automatic enrichment writes to `main` are permitted.

## Documentation and history

Update the matching guide in the same change as the behavior. The [documentation map](docs/README.md) separates current guides from records. Correct a guide freely. Leave a record as it was, and add a dated note if it needs one.

Say plainly what is released and what is not. Don't describe planned specialists, untested apps or unproven benefits as fact.

For a suspected security issue, follow [SECURITY.md](SECURITY.md). This guide does not create access, publication or licensing permission.
