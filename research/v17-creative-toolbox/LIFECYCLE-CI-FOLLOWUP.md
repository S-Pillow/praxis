# Lifecycle CI follow-up

Run 52688378542: Linux, Windows and retrieval passed; original five browser cases passed, new remount case failed at first disabled-fieldset assertion. Playwright's isDisabled/isEnabled semantics are intended for supported controls and descendants, not the fieldset element itself. Check fieldset.disabled directly; preserve the same required state and all remount visual assertions. No production change in this fix. CI pending.
