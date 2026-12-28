# V17-07 — PRISM optical matter

[Interactive source](../catalog/examples/prism-optical-matter.html). Exact prior draft source f91f0ee5f74bc8396ada33225a16c2142e220963, blob 171cb1c18a5266fbf8b5eeb4f5c43ceab764abae, SHA-256 f36b012c885ee0be02abcbbb798d2a940e0bf9d882a6196a4340e570eae51c59. Previous documentation checkpoint a856d4dcd2e7b1fac69c15f205c1023a4fa83abc passed [CI 52190555182](https://github.com/S-Pillow/praxis/actions/runs/52190555182). No source edits after owner feedback.

Native WebGL1 programmable fragment shader, original generated 256×256 texture, actual displaced UV and independent RGB sampling, animated interference-inspired iridescence, refraction and thin-film modes. Pointer/tap and keyboard lens movement, intensity, pause and reset, explicit render budgets 240k/650k/1.45M pixels, reduced-motion and static SVG alternatives. Hidden/offscreen suspension and context loss/restoration paths are implemented, not independently browser-verified. No third-party assets or dependencies, physical optics or hardware performance claim.

Existing shader, fluid displacement and MengTo cursor ripple knowledge plus UX-M07/M09/M13–16 and CAP-G04/G05 cover selection. Reuse prior 891-row focused screen and historical full audit; fresh comprehensive comparison still pending. Distinct value is complete original native WebGL composition with actual browser observation. See [evidence](V17-PRISM-EVIDENCE.json).

Local Chromium context creation unavailable; static fallback, mobile fallback layout and no-JS passed. Mesa software GLES compiled/linked and rendered actual shaders: time 28.89%, strength 22.99%, mode 29.54%, center 40.88% changed pixels at luminance delta >=5; same input 0%. Diagnostic only. Owner reports all three quality settings work across desktop browsers; Firefox screenshot confirms WebGL active, High, 1724×841 (1,449,884 pixels), Refraction at 94%, visible spectral texture displacement. Chrome and Edge are inferred from preceding desktop browser context. This supports adopting the exact source as a reference; not general compatibility, GPU acceleration or performance qualification. Browser builds and per-control, context recovery, Safari/mobile/AT, sustained performance remain unverified.

One new example with ten phrases and four relationships; expected 5,512 live records, historical 5,500 unchanged. Candidate CI pending. No new empirical session, main integration or release; canonical AIPF unchanged.

## Candidate closure

Exact candidate b9439e4261e8b134a0b7b635eb598f14c99bff1d passed [CI 52193224716](https://github.com/S-Pillow/praxis/actions/runs/52193224716) on Linux and Windows. Remaining browser and device limitations unchanged.
