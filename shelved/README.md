# Games kept, not served

Sky Marvels (`sky`), Lagoon Mystery (`lagoon`), Fever Isles (`fever`), Malga (`malga`) and Ripalta (`ripalta`) were taken off
the site on 2027-01-02. Nothing here is published (the site is `docs/`) or run by the tests. The branch `shelved-five` is the
whole repository as it was just before, with the shared code those games ran on.

## Bring a game back

1. `git mv shelved/docs/<id> docs/<id>` and its tests back: `shelved/test/...` to the same path under `test/`.
2. Add its id to `IDS` in `docs/shared/games.js`, and its entry in `test/record.browser.mjs` (Lagoon Mystery also in
   `test/rules/browser.mjs`); `git show shelved-five:<file>` has the old lines.
3. Check that its color in `about.js` is still unused, run the tests, then release as in [GAMES.md](../GAMES.md). Set `version`
   above the one in `about.js` first: `tools/release.mjs` takes a returning game for a new one.

Unfinished work from before stays on the branches `sky-improvements`, `fever-isles-wip`, `ripalta-2` and `lagoon-better`.
