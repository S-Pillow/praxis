# V17 preservation-aware accessibility correction

Baseline 98b6d22 passed Linux and Windows regression and coverage. Technology evidence retained separately; paper-material WebGL demo remains a source-coverage gap. No technology or catalog changes in this increment.

The mixed-intent accessible-console request failed two expectations because the style-cue guard interpreted preserved typography as a new style request. In focused build lookup only, allow the existing narrow accessibility route when all style mentions are explicitly protected in preservation segments or their continuations. Active style actions, requested identity, new-design cues, rebrand/restyle and ambiguous style mentions keep normal routing. Existing narrow correction route remains guideline-only with its existing one-result behavior. No forced redesign, no new lookup authority, no change to ranking or ordinary recommendation contract. The new source identity fa24075a7d11b95a065237fde2b665ab40552e81d9ab00ebb847a67f491e7d17 is pinned in the existing historical benchmark test; all frozen output assertions preserved.

Predeclare 13 author-generated cases covering preservation, ordinary focused repair, new designs, active typography, rebrand and nonvisual controls. Replay all 26 frozen mixed-intent cases against exact prior runtime on unchanged catalog; require only accessible-console changes and both failed controls corrected. Compare ordinary outputs for new cases. Retain prior 98 individual and 18 mixed-focus checks. Technology replay recognizes exactly this declared scope correction while preserving its other guards. No empirical agent sessions, actual accessibility qualification, canonical AIPF changes or release. Candidate CI pending.


## Initial failure and scoped repair

1bf2882: both regression hosts failed one of 399 tests (one skip), and coverage failed 12/13 fresh routing controls. The original accessible-console correction passed both expectations; all other 25 frozen cases and all 13 ordinary outputs unchanged. The negated-change control (`Correct keyboard focus without changing the typography.`) failed because the repair verb and the explicit preservation phrase were evaluated as one segment. Preserve the failed observation; split an explicit NEGATED_CHANGE match from preceding repair text before local style-cue analysis. No test expectation changed. Reviewed new recommender identity 0f9549d3c74405057ee85ce61c0daaf4ad9e437b8853befcc8a3ab781be639ac; historical benchmark comparison remains intact. Repaired candidate requires fresh CI.


Repaired 822ebc0 passed Linux/Windows 52247302522 and coverage 52247295026: 13/13 new cases, 13/13 ordinary unchanged, only accessible-console changed of 26 frozen cases; target checks both passed. Exact log summary retained in V17-ACCESSIBILITY-PRESERVATION-REPAIR-EVIDENCE.json. No actual accessibility certification.
