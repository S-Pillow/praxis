# V17 publication-boundary hardening

## Scope and baseline

Owner disposition remains not ready to release. Previous independent review identified a late state-change window: source, environment and approval were checked before draft creation, but only the remote tag was checked after draft upload/readback. The candidate addresses this specific boundary. No actual publication, tag, environment configuration, version bump, merge, agent session or canonical AIPF change.

Packaged-resource preflight 3188e5e passed Linux and Windows: seven resource roots per host, 600 checksum entries per host and 427 subprocess calls per host; six archive SHA-256 hashes and staged identity agree. Evidence: V17-PACKAGED-PREFLIGHT-EVIDENCE.json. Actual installed application discovery and model-visible delivery remain unqualified.

## Implementation

Retain existing before-write preflight, exact candidate binding, authorized account and first-attempt gate. Require the remote run_attempt to be 1 as well as the existing runner environment value. After the draft upload and exact downloaded-byte verification, repeat local HEAD/tree/tag, both candidate inventories and release policy identity, protected environment, unchanged recorded approval, current main and remote tag, then reread the exact draft ID and compare stable draft fields and asset identity, size, digest, state and update time where provided. Mutable download counts are not part of the signature. Do not call initial no-existing-release preflight against the intentionally created draft. If a boundary check fails, record publication_boundary_blocked and the error in the existing receipt; leave the exact draft and assets untouched for owner reconciliation. Successful check records publication_boundary_revalidated before the publication PATCH. Existing final readback retained.

This is sequential observation, not an atomic compare-and-publish transaction; remote state may still change after the final observation. Stable remote metadata is not a substitute for actual downloaded-byte verification, and missing metadata does not establish an invariant. No automatic retries, deletion, rollback, approval or new release creation. No claim of live GitHub approval qualification or prevention of direct owner-credential bypass. The owner must configure the documented release environment before a separately authorized release.

## Validation

Extend the existing simulated GitHub test fixture with separate main/tag state, remote attempt and a callback immediately after draft asset download. Test main and tag movement, environment removal, missing or changed approval, remote attempt change, candidate artifact drift, changed draft body and extra asset. In each case require no publication PATCH, retained draft and blocked receipt. Preserve before-write denial assertions and positive single-publication test; extend positive receipt assertion. Add approval test to release PR workflow path filters. Full catalog and release PR regressions must pass on both hosts; candidate and publish jobs must remain skipped on PR. Exact current candidate CI pending. No real release is required or authorized for these tests.


## Verified before AIPF adoption

216fb27 exact tree 33ce0e699e75145e14b71725877248c0f9683ce3 passed catalog run 52271293566 and release PR validation 52271293567 on both hosts, including all nine late-change tests. Candidate and publish jobs skipped. Exact baseline evidence retained with AIPF adoption. No actual release/approval; live approval remains unqualified. The release guard remains unchanged during the framework migration.
