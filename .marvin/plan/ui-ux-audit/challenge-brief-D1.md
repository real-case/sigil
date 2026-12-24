# Challenge brief: D1

- Requirements served: FR-1 (automated UI check renders every sandbox preset of every widget at 320, 480 and 768 px in both themes and reports clipped text, overlapping labels, excess height, excess tab stops and axe A/AA violations); NFR-3 (adds at most 5 minutes to CI).
- Constraints: vitest runs in the `node` environment and cannot measure layout; CI has no browser today; widgets ship as single-file HTML; 118 sandbox presets map 1:1 to Storybook stories; pages under test are in `src/widgets/sandbox` and `.storybook`.
- Chosen option: automated check first, then shared fixes, then a manual audit.
- Decision: a Playwright script with axe-core drives the sandbox page and asserts geometry (clipping, overlap, height, tab stops). It keeps a baseline of known findings, fails CI on new ones, and does not compare screenshots.
- Alternatives considered: Storybook test runner or its vitest addon (reuses stories; second harness coupled to Storybook versions). Vitest browser mode (one runner; still needs Playwright). Pixel comparison (catches any visual change; noisy across machines, does not say what is wrong). No automation, manual checklist only (no new dependency; no regression protection).
